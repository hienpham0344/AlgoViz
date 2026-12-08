import { useState, useEffect, useRef, useMemo } from "react";
import { BarChart3, Check, ChevronLeft, ChevronRight, Lightbulb, Pause, Play, RefreshCw, SkipBack, Square, Star, Zap } from "lucide-react";
import {
  generateBubbleSortTrace,
  fetchDebugSteps,
  checkAstToolHealth,
  adaptStepsForVisualizer,
  BUBBLE_SORT_SAMPLE_JAVA,
} from "../../services/astApi";
import "./SmoothSortVisualizer.css";

const PRESET_ARRAYS = {
  default: [5, 2, 8, 1, 9, 3],
  reverse: [9, 8, 6, 4, 2, 1],
  nearly: [1, 2, 5, 4, 7, 9],
  small: [4, 1, 3, 2],
};

const SPEED_CONFIG = {
  "0.5x": { label: "0.5x", durationMs: 1800, animSec: "1.4s" },
  "1x": { label: "1x", durationMs: 1000, animSec: "0.85s" },
  "1.5x": { label: "1.5x", durationMs: 650, animSec: "0.5s" },
  "2x": { label: "2x", durationMs: 450, animSec: "0.32s" },
};

export default function SmoothSortVisualizer({
  initialArray = PRESET_ARRAYS.default,
  autoPlay = false,
  onStepChange,
  onArrayChange,
}) {
  const [currentArray, setCurrentArray] = useState(initialArray);
  const [customInput, setCustomInput] = useState(initialArray.join(", "));
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [viewMode, setViewMode] = useState("bars"); // 'bars' | 'boxes'
  const [speedKey, setSpeedKey] = useState("1x");

  // Trace engine state
  const [trace, setTrace] = useState(() => generateBubbleSortTrace(initialArray));
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);

  // AST backend connectivity
  const [isAstOnline, setIsAstOnline] = useState(false);
  const [traceIsLive, setTraceIsLive] = useState(false);
  const [isFetchingAst, setIsFetchingAst] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    const id = setTimeout(() => {
      setCurrentArray(initialArray);
      setTrace(generateBubbleSortTrace(initialArray));
      setTraceIsLive(false);
      setStepIndex(0);
      if (autoPlay) {
        setIsPlaying(true);
      }
    }, 0);
    return () => clearTimeout(id);
  }, [initialArray, autoPlay]);

  const timerRef = useRef(null);

  // Check AST server health on mount
  useEffect(() => {
    let isMounted = true;
    checkAstToolHealth().then((online) => {
      if (isMounted) setIsAstOnline(online);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const currentStep = useMemo(() => trace[stepIndex] || trace[0] || {}, [trace, stepIndex]);

  // Notify parent of active line / step
  useEffect(() => {
    if (onStepChange && currentStep) {
      onStepChange(currentStep);
    }
  }, [currentStep, onStepChange]);

  // Autoplay ticker with precise timing
  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const speed = SPEED_CONFIG[speedKey];
    timerRef.current = setTimeout(() => {
      setStepIndex((curr) => {
        if (curr >= trace.length - 1) {
          setIsPlaying(false);
          return curr;
        }
        return curr + 1;
      });
    }, speed.durationMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, stepIndex, trace.length, speedKey]);

  // Playback handlers
  const handleTogglePlay = () => {
    if (!isPlaying && stepIndex >= trace.length - 1) {
      setStepIndex(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handlePrev = () => {
    setIsPlaying(false);
    setStepIndex((curr) => Math.max(0, curr - 1));
  };

  const handleNext = () => {
    setIsPlaying(false);
    setStepIndex((curr) => Math.min(trace.length - 1, curr + 1));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStepIndex(0);
  };

  const handleSeek = (e) => {
    setIsPlaying(false);
    setStepIndex(Number(e.target.value));
  };

  // Change preset
  const handlePresetChange = (presetKey) => {
    if (presetKey === "custom") {
      setShowCustomInput(true);
      return;
    }
    setShowCustomInput(false);
    const arr = PRESET_ARRAYS[presetKey] || PRESET_ARRAYS.default;
    setCurrentArray(arr);
    setTrace(generateBubbleSortTrace(arr));
    setTraceIsLive(false);
    setStepIndex(0);
    setIsPlaying(false);
    setCustomInput(arr.join(", "));
    onArrayChange?.(arr);
  };

  // Apply custom array
  const handleApplyCustom = (e) => {
    e.preventDefault();
    const parsed = customInput
      .split(/[,\s]+/)
      .map((n) => parseInt(n.trim(), 10))
      .filter((n) => !isNaN(n));

    if (parsed.length >= 2 && parsed.length <= 15) {
      setCurrentArray(parsed);
      setTrace(generateBubbleSortTrace(parsed));
      setTraceIsLive(false);
      setStepIndex(0);
      setIsPlaying(false);
      onArrayChange?.(parsed);
      setStatusMessage(`Đã áp dụng mảng mới: [${parsed.join(", ")}]`);
      setTimeout(() => setStatusMessage(""), 2500);
    } else {
      setStatusMessage("⚠️ Vui lòng nhập từ 2 đến 15 số nguyên hợp lệ.");
      setTimeout(() => setStatusMessage(""), 3000);
    }
  };

  // Live AST-tool backend sync
  const handleFetchAstLive = async () => {
    setIsFetchingAst(true);
    setStatusMessage("Đang gửi Java code đến AST-tool backend...");
    try {
      const source = BUBBLE_SORT_SAMPLE_JAVA.replace("{5, 2, 8, 1, 9, 3}", `{${currentArray.join(", ")}}`);
      const res = await fetchDebugSteps(source);
      const adapted = adaptStepsForVisualizer(res);
      if (adapted.length > 0) {
        setTrace(adapted);
        setStepIndex(0);
        setIsPlaying(false);
        setIsAstOnline(true);
        setTraceIsLive(true);
        setStatusMessage("✅ Đã đồng bộ trace trực quan từ AST-tool JDI!");
      }
    } catch (err) {
      console.warn("AST-tool live sync failed:", err);
      setIsAstOnline(false);
      setStatusMessage("⚠️ Không kết nối được AST-tool. Dùng engine mô phỏng.");
    } finally {
      setIsFetchingAst(false);
      setTimeout(() => setStatusMessage(""), 3500);
    }
  };

  // Geometry calculations for smooth absolute positioning
  const numsCount = currentStep.items ? currentStep.items.length : currentArray.length;
  const cellWidth = numsCount <= 6 ? 64 : numsCount <= 10 ? 50 : 38;
  const gap = numsCount <= 6 ? 20 : numsCount <= 10 ? 14 : 10;
  const totalWidth = numsCount * cellWidth + (numsCount - 1) * gap;

  // Min and max for bar heights
  const minVal = useMemo(() => {
    const vals = (currentStep.items || []).map((it) => it.value);
    return vals.length ? Math.min(...vals) : 1;
  }, [currentStep.items]);

  const maxVal = useMemo(() => {
    const vals = (currentStep.items || []).map((it) => it.value);
    return vals.length ? Math.max(...vals) : 10;
  }, [currentStep.items]);

  // Compute pointer positions
  const pJ = currentStep.pointers?.j ?? -1;
  const pJNext = pJ >= 0 && pJ < numsCount - 1 ? pJ + 1 : -1;

  const currentDuration = SPEED_CONFIG[speedKey].animSec;

  // Active Pair tracking:
  // Item A (Left) = ALWAYS CYAN (#00e5ff)
  // Item B (Right) = ALWAYS PURPLE (#d946ef)
  const isSwapping = currentStep.type === "SWAPPING";
  const isComparing = currentStep.type === "COMPARE";
  const activePair = currentStep.activePair;

  return (
    <div
      className="smooth-vis-root"
      style={{
        "--vis-cell-width": `${cellWidth}px`,
        "--vis-gap": `${gap}px`,
        "--vis-duration": currentDuration,
      }}
    >
      {/* ---------------- Top Toolbar (Clean Single-Row Layout) ---------------- */}
      <div className="smooth-vis-toolbar">
        <div className="smooth-vis-toolbar__left">
          <span
            className={`smooth-vis-status-pill ${
              isAstOnline
                ? "smooth-vis-status-pill--online"
                : "smooth-vis-status-pill--simulation"
            }`}
            title={
              isAstOnline
                ? "AST backend available"
                : "Simulation Mode: Interactive deterministic execution"
            }
          >
            <span className="smooth-vis-status-dot" />
            <span>{traceIsLive ? "AST Runtime Trace" : "Reference Illustration"}</span>
          </span>

          <div className="smooth-vis-dataset-group">
            <span className="smooth-vis-dataset-label">Dữ liệu:</span>
            <select
              className="smooth-vis-select"
              onChange={(e) => handlePresetChange(e.target.value)}
              defaultValue="default"
              aria-label="Chọn bộ dữ liệu mảng"
            >
              <option value="default">[5, 2, 8, 1, 9, 3] (Mặc định)</option>
              <option value="reverse">[9, 8, 6, 4, 2, 1] (Ngược)</option>
              <option value="nearly">[1, 2, 5, 4, 7, 9] (Gần xếp)</option>
              <option value="small">[4, 1, 3, 2] (Nhỏ)</option>
              <option value="custom">Tự nhập mảng...</option>
            </select>
          </div>
        </div>

        <div className="smooth-vis-toolbar__right">
          <div className="smooth-vis-segmented-control" role="group" aria-label="Kiểu hiển thị">
            <button
              type="button"
              className={`smooth-vis-seg-btn ${viewMode === "bars" ? "is-active" : ""}`}
              onClick={() => setViewMode("bars")}
              title="Hiển thị dạng cột chiều cao"
            >
              <BarChart3 size={13} strokeWidth={2.2} aria-hidden="true" style={{ marginRight: 4, verticalAlign: "-2px" }} /> Cột
            </button>
            <button
              type="button"
              className={`smooth-vis-seg-btn ${viewMode === "boxes" ? "is-active" : ""}`}
              onClick={() => setViewMode("boxes")}
              title="Hiển thị dạng ô hộp"
            >
              <Square size={13} strokeWidth={2.2} aria-hidden="true" style={{ marginRight: 4, verticalAlign: "-2px" }} /> Hộp
            </button>
          </div>

          <button
            type="button"
            className="smooth-vis-sync-btn"
            onClick={handleFetchAstLive}
            disabled={isFetchingAst}
            title="Tạo trace Java từ dữ liệu hiện tại"
          >
            <RefreshCw
              className={isFetchingAst ? "is-spinning" : ""}
              size={13}
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>{isFetchingAst ? "Đang gọi..." : "Sync AST"}</span>
          </button>
        </div>
      </div>

      {/* Custom input bar */}
      {showCustomInput && (
        <form className="smooth-vis-custom-bar" onSubmit={handleApplyCustom}>
          <span>Nhập mảng (cách nhau bởi dấu phẩy):</span>
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Ví dụ: 8, 3, 5, 1, 9"
          />
          <button type="submit">Áp dụng</button>
        </form>
      )}

      {statusMessage && (
        <div style={{ fontSize: "11px", color: "#01e599", padding: "0 8px" }}>
          {statusMessage}
        </div>
      )}

      {/* ---------------- Main Stage & Animated Array ---------------- */}
      <div className="smooth-vis-stage">
        <div className="smooth-vis-stage__header">
          <div className="smooth-vis-metrics">
            <span>
              Pass: <strong>{(currentStep.pointers?.i ?? 0) + 1}</strong>
            </span>
            <span>
              So sánh: <strong className="metric-highlight">{currentStep.compareCount ?? 0}</strong>
            </span>
            <span>
              Hoán đổi: <strong className="metric-highlight">{currentStep.swapCount ?? 0}</strong>
            </span>
            <span>
              Kích thước: <strong>{numsCount}</strong>
            </span>
          </div>

          <span
            className={`smooth-vis-action-tag smooth-vis-action-tag--${
              currentStep.status || "idle"
            }`}
          >
            {currentStep.type === "COMPARE" && <><Zap size={12} strokeWidth={2.2} aria-hidden="true" style={{ marginRight: 4, verticalAlign: "-2px" }} />So sánh (Compare)</>}
            {currentStep.type === "SWAPPING" && <><RefreshCw size={12} strokeWidth={2.2} aria-hidden="true" style={{ marginRight: 4, verticalAlign: "-2px" }} />Đang hoán đổi vị trí</>}
            {currentStep.type === "SWAP_SETTLED" && <><Check size={12} strokeWidth={2.5} aria-hidden="true" style={{ marginRight: 4, verticalAlign: "-2px" }} />Đã đổi chỗ xong</>}
            {currentStep.type === "PASS_END" && <><Check size={12} strokeWidth={2.5} aria-hidden="true" style={{ marginRight: 4, verticalAlign: "-2px" }} />Xong Pass</>}
            {currentStep.type === "SORTED" && <><Star size={12} strokeWidth={2.2} aria-hidden="true" style={{ marginRight: 4, verticalAlign: "-2px" }} />Đã sắp xếp hoàn tất</>}
            {currentStep.type === "IDLE" && "Sẵn sàng"}
          </span>
        </div>

        <div className="smooth-vis-board">
          {/* FLIP-animated Canvas */}
          <div
            className="smooth-vis-array-canvas"
            style={{ width: `${totalWidth}px` }}
          >
            {(currentStep.items || []).map((item) => {
              const posIndex = item.pos;
              const leftPx = posIndex * (cellWidth + gap);

              // Consistent Color Tracking:
              // Left item is ALWAYS Cyan. Right item is ALWAYS Purple.
              // They retain their colors when gliding across!
              const isLeftItem = activePair && item.id === activePair.leftItemId;
              const isRightItem = activePair && item.id === activePair.rightItemId;

              const isSorted =
                currentStep.sortedIndices &&
                currentStep.sortedIndices.includes(posIndex);

              let colorClass = "is-color-default";
              let translateY = 0;

              if (isLeftItem) {
                colorClass = "is-color-cyan";
                if (isSwapping) {
                  translateY = -18; // nhấc nhẹ lên trên và trượt sang phải
                } else if (isComparing) {
                  translateY = -6;
                }
              } else if (isRightItem) {
                colorClass = "is-color-purple";
                if (isSwapping) {
                  translateY = 18; // hạ nhẹ xuống dưới và trượt sang trái
                } else if (isComparing) {
                  translateY = -6;
                }
              } else if (isSorted) {
                colorClass = "is-color-sorted";
              }

              // Bar height calculation for bar mode
              const range = maxVal - minVal || 1;
              const ratio = Math.max(0, Math.min(1, (item.value - minVal) / range));
              const barHeight = Math.round(32 + ratio * 46);

              return (
                <div
                  key={item.id}
                  className={`smooth-vis-item smooth-vis-item--${viewMode} ${colorClass}`}
                  style={{
                    transform: `translate3d(${leftPx}px, ${translateY}px, 0)`,
                    ...(viewMode === "bars" ? { height: `${barHeight}px` } : {}),
                  }}
                >
                  <span className="item-val">{item.value}</span>
                  <span className="item-idx">[{posIndex}]</span>
                </div>
              );
            })}
          </div>

          {/* Dynamic Swap Status Bar at Bottom (HÀNG NGANG DƯỚI CÙNG KHÔNG CHE CỘT) */}
          <div className="smooth-vis-swap-bottom-bar">
            {isSwapping && activePair ? (
              <div className="smooth-vis-swap-pill smooth-vis-swap-pill--swapping">
                <span className="pill-tag pill-tag--cyan">
                  Xanh: {activePair.valLeft}
                </span>
                <span className="pill-arrow">⇄ ĐANG HOÁN ĐỔI ⇄</span>
                <span className="pill-tag pill-tag--purple">
                  Tím: {activePair.valRight}
                </span>
              </div>
            ) : isComparing && activePair ? (
              <div className="smooth-vis-swap-pill">
                <span className="pill-tag pill-tag--cyan">
                  Xanh: {activePair.valLeft}
                </span>
                <span className="pill-arrow">
                  {activePair.valLeft > activePair.valRight
                    ? "> (Sẽ đổi chỗ)"
                    : "≤ (Giữ nguyên)"}
                </span>
                <span className="pill-tag pill-tag--purple">
                  Tím: {activePair.valRight}
                </span>
              </div>
            ) : currentStep.type === "SWAP_SETTLED" && activePair ? (
              <div className="smooth-vis-swap-pill">
                <span className="pill-arrow">✓ ĐÃ ĐỔI CHỖ XONG:</span>
                <span className="pill-tag pill-tag--purple">
                  Tím: {activePair.valRight}
                </span>
                <span className="pill-arrow">ở trước</span>
                <span className="pill-tag pill-tag--cyan">
                  Xanh: {activePair.valLeft}
                </span>
              </div>
            ) : null}
          </div>

          {/* Smooth Pointer Indicators Row */}
          <div
            className="smooth-vis-pointers-row"
            style={{ width: `${totalWidth}px` }}
          >
            {pJ >= 0 && (
              <div
                className="smooth-vis-pointer-marker"
                style={{
                  transform: `translate3d(${pJ * (cellWidth + gap)}px, 0, 0)`,
                }}
              >
                <b>↑</b>
                <span>j (Xanh)</span>
              </div>
            )}

            {pJNext >= 0 && (
              <div
                className="smooth-vis-pointer-marker smooth-vis-pointer-marker--j-next"
                style={{
                  transform: `translate3d(${pJNext * (cellWidth + gap)}px, 0, 0)`,
                }}
              >
                <b>↑</b>
                <span>j+1 (Tím)</span>
              </div>
            )}
          </div>
        </div>

        {/* ---------------- Explainer Banner ---------------- */}
        <div className="smooth-vis-explainer">
          <div className="smooth-vis-explainer__left">
            <span className="smooth-vis-explainer__icon">
              {currentStep.type === "SWAPPING" ? <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" /> : currentStep.type === "COMPARE" ? <Zap size={14} strokeWidth={2.2} aria-hidden="true" /> : <Lightbulb size={14} strokeWidth={2.2} aria-hidden="true" />}
            </span>
            <p className="smooth-vis-explainer__text">
              <strong>{currentStep.comparison || "Thực thi"}:</strong>{" "}
              {currentStep.annotation || currentStep.context || "Đang xử lý bước chạy..."}
            </p>
          </div>
        </div>
      </div>

      {/* ---------------- Playback Controls Footer ---------------- */}
      <div className="smooth-vis-controls">
        <div className="smooth-vis-controls__playback">
          <button
            type="button"
            className="smooth-vis-btn"
            onClick={handleReset}
            title="Quay lại bước đầu (Reset)"
          >
            <SkipBack size={13} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="smooth-vis-btn"
            onClick={handlePrev}
            disabled={stepIndex <= 0}
            title="Lùi một bước"
          >
            <ChevronLeft size={14} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="smooth-vis-btn smooth-vis-btn--primary"
            onClick={handleTogglePlay}
            title={isPlaying ? "Tạm dừng" : "Phát chuyển động"}
          >
            {isPlaying ? <Pause size={13} fill="currentColor" aria-hidden="true" /> : <Play size={13} fill="currentColor" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="smooth-vis-btn"
            onClick={handleNext}
            disabled={stepIndex >= trace.length - 1}
            title="Tiến một bước"
          >
            <ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>

        {/* Timeline Scrubber */}
        <div className="smooth-vis-timeline">
          <input
            type="range"
            min="0"
            max={Math.max(0, trace.length - 1)}
            value={stepIndex}
            onChange={handleSeek}
            aria-label="Thanh trượt tiến độ bước chạy"
          />
          <span className="smooth-vis-timeline__label">
            Bước <strong>{stepIndex + 1}</strong> / {trace.length}
          </span>
        </div>

        {/* Speed Controller Pills */}
        <div className="smooth-vis-speed-pills">
          <span>Tốc độ:</span>
          {Object.entries(SPEED_CONFIG).map(([key]) => (
            <button
              type="button"
              key={key}
              className={`smooth-vis-speed-btn ${speedKey === key ? "is-active" : ""}`}
              onClick={() => setSpeedKey(key)}
            >
              {key}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
