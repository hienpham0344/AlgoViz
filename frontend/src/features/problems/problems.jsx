import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  BookMarked,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Code2,
  Columns3,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  Grid3x3,
  Hash,
  Layers,
  LayoutGrid,
  Network,
  PanelTop,
  RefreshCw,
  ScanLine,
  Search,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Type,
} from "lucide-react";
import { CustomSelect, ProgressView } from "../../components/index.js";
import { api } from "../../services/api.js";
import { isAccepted, profileStats } from "../../services/submissions.js";
import { paginationItems } from "../../services/pagination.js";
import { problemText } from "../../services/problemText.js";
import { hasReferenceTrace } from "../../services/problemCapabilities.js";
import ApiState from "../../components/ApiState.jsx";
import { COURSES } from "../learn/coursesData.js";
import { PROBLEMS as SAMPLE_PROBLEMS } from "./problemData.js";
import "./problems.css";

const TOPIC_TAGS = [
  "All",
  "Array",
  "Hash Table",
  "Two Pointers",
  "Sliding Window",
  "Binary Search",
  "Sorting",
  "Stack",
  "Linked List",
  "Tree",
  "Graph",
  "Dynamic Programming",
];

function getTopicIcon(topic, size = 13) {
  switch (topic) {
    case "All":
      return <LayoutGrid size={size} strokeWidth={2.2} />;
    case "Array":
      return <Columns3 size={size} strokeWidth={2.2} />;
    case "Hash Table":
      return <Hash size={size} strokeWidth={2.4} />;
    case "Two Pointers":
      return <ArrowLeftRight size={size} strokeWidth={2.2} />;
    case "Sliding Window":
      return <ScanLine size={size} strokeWidth={2.2} />;
    case "Binary Search":
      return <Search size={size} strokeWidth={2.2} />;
    case "Sorting":
      return <BarChart3 size={size} strokeWidth={2.2} />;
    case "Stack":
      return <Layers size={size} strokeWidth={2.2} />;
    case "Linked List":
      return <GitCommitHorizontal size={size} strokeWidth={2.2} />;
    case "Tree":
      return <GitFork size={size} strokeWidth={2.2} />;
    case "Graph":
      return <Share2 size={size} strokeWidth={2.2} />;
    case "Dynamic Programming":
      return <Grid3x3 size={size} strokeWidth={2.2} />;
    case "Divide & Conquer":
      return <GitBranch size={size} strokeWidth={2.2} />;
    case "Recursion":
      return <RefreshCw size={size} strokeWidth={2.2} />;
    case "String":
      return <Type size={size} strokeWidth={2.2} />;
    case "Math":
      return <Calculator size={size} strokeWidth={2.2} />;
    case "Design":
      return <SlidersHorizontal size={size} strokeWidth={2.2} />;
    case "Breadth-First Search":
    case "Depth-First Search":
      return <Network size={size} strokeWidth={2.2} />;
    default:
      return <Code2 size={size} strokeWidth={2.2} />;
  }
}

const DIFFICULTY_OPTIONS = [
  { value: "All", label: "All Difficulties" },
  { value: "Easy", label: "Easy", dotColor: "#137333" },
  { value: "Medium", label: "Medium", dotColor: "#b06000" },
  { value: "Hard", label: "Hard", dotColor: "#c5221f" },
];

const STATUS_OPTIONS = [
  { value: "All", label: "All Status" },
  { value: "Attempted", label: "Attempted" },
  {
    value: "Solved",
    label: "Solved",
    icon: <Check size={13} color="#137333" strokeWidth={3} />,
  },
  {
    value: "To Do",
    label: "To Do",
    icon: <Circle size={12} color="#80868b" strokeWidth={2.5} />,
  },
];

const SORT_OPTIONS = [
  { value: "id-asc", label: "ID (1 → N)" },
  { value: "id-desc", label: "ID (N → 1)" },
  { value: "difficulty-asc", label: "Difficulty (Easy → Hard)" },
  { value: "difficulty-desc", label: "Difficulty (Hard → Easy)" },
  { value: "acceptance-desc", label: "Acceptance (High → Low)" },
  { value: "acceptance-asc", label: "Acceptance (Low → High)" },
  { value: "title-asc", label: "Title (A → Z)" },
];



function getDifficultyOrder(difficulty) {
  return { Easy: 1, Medium: 2, Hard: 3 }[difficulty] ?? 0;
}

function filterProblems(problems, filters) {
  const normalizedQuery = filters.query.trim().toLowerCase();

  return problems.filter((problem) => {
    const matchesQuery = normalizedQuery
      ? [problem.id, problem.title, ...problem.topics]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery)
      : true;
    const matchesDifficulty =
      filters.difficulty === "All" || problem.difficulty === filters.difficulty;
    const matchesStatus = filters.status === "All" || problem.status === filters.status;
    const matchesTopic =
      filters.topic === "All" ||
      problem.topics.some((topic) => topic.toLowerCase().includes(filters.topic.toLowerCase()));

    return matchesQuery && matchesDifficulty && matchesStatus && matchesTopic;
  });
}

function sortProblems(problems, sort) {
  return [...problems].sort((first, second) => {
    switch (sort) {
      case "id-desc":
        return second.id - first.id;
      case "id-asc":
        return first.id - second.id;
      case "difficulty-desc": {
        const diff = getDifficultyOrder(second.difficulty) - getDifficultyOrder(first.difficulty);
        return diff !== 0 ? diff : first.id - second.id;
      }
      case "difficulty-asc": {
        const diff = getDifficultyOrder(first.difficulty) - getDifficultyOrder(second.difficulty);
        return diff !== 0 ? diff : first.id - second.id;
      }
      case "acceptance-asc":
        return (first.acceptance ?? 0) - (second.acceptance ?? 0);
      case "acceptance-desc":
        return (second.acceptance ?? 0) - (first.acceptance ?? 0);
      case "title-asc":
        return first.title.localeCompare(second.title);
      default:
        return first.id - second.id;
    }
  });
}

function DifficultyBadge({ difficulty }) {
  const safeDifficulty = difficulty || "Easy";
  return <span className={`diff-badge diff-badge--${safeDifficulty.toLowerCase()}`}>{safeDifficulty}</span>;
}

function DifficultyDonutChart({
  easyTotal,
  medTotal,
  hardTotal,
  easySolved,
  medSolved,
  hardSolved,
}) {
  const total = easyTotal + medTotal + hardTotal;
  const size = 54;
  const strokeWidth = 7;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const easyPct = total > 0 ? Math.round((easyTotal / total) * 100) : 0;
  const medPct = total > 0 ? Math.round((medTotal / total) * 100) : 0;
  const hardPct = total > 0 ? Math.max(0, 100 - easyPct - medPct) : 0;

  const segments = [
    { key: "easy", label: "Easy", fullLabel: "Easy", total: easyTotal, solved: easySolved, pct: easyPct, color: "#059669" },
    { key: "med", label: "Med", fullLabel: "Medium", total: medTotal, solved: medSolved, pct: medPct, color: "#d97706" },
    { key: "hard", label: "Hard", fullLabel: "Hard", total: hardTotal, solved: hardSolved, pct: hardPct, color: "#e11d48" },
  ];

  let offset = 0;

  return (
    <div
      className="banner-stat-donut"
      aria-label={`Difficulty breakdown: Easy ${easyPct}%, Medium ${medPct}%, Hard ${hardPct}%`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="banner-stat-donut__svg"
        role="img"
        aria-hidden="true"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
          className="banner-stat-donut__track"
        />
        {total > 0 &&
          segments.map((seg) => {
            if (seg.total <= 0) return null;
            const segLength = (seg.total / total) * circumference;
            const dashOffset = -offset;
            offset += segLength;
            return (
              <circle
                key={seg.key}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${segLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${center} ${center})`}
              >
                <title>{`${seg.fullLabel}: ${seg.solved}/${seg.total} (${seg.pct}%)`}</title>
              </circle>
            );
          })}
      </svg>

      <div className="banner-stat-donut__legend">
        {segments.map((seg) => (
          <div
            key={seg.key}
            className="banner-stat-donut__legend-item"
            title={`${seg.fullLabel}: ${seg.solved}/${seg.total} (${seg.pct}%)`}
          >
            <span
              className="banner-stat-donut__dot"
              style={{ backgroundColor: seg.color }}
              aria-hidden="true"
            />
            <span className="banner-stat-donut__name">{seg.label}</span>
            <strong className="banner-stat-donut__pct">{seg.pct}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProblemHeroBanner({
  history,
  userName,
  totalCount,
  solvedCount,
  easySolved = 5,
  easyTotal = 8,
  medSolved = 3,
  medTotal = 8,
  hardSolved = 1,
  hardTotal = 4,
  visualizerCount = 0,
  onPickRandom,
}) {
  const [showStats, setShowStats] = useState(true);
  const percent = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;
  const displayName = userName && userName !== "Your name" ? userName : "Guest";

  const activity = profileStats(history, []);
  const weekDays = ["S", "M", "T", "W", "T", "F", "S"];
  const recentDays = activity.cells.slice(-21);
  const activityWeeks = [0, 1, 2].map((week) => recentDays.slice(week * 7, week * 7 + 7)
    .map((day) => ({ active: day.count > 0, label: `${day.date}: ${day.count} submissions` })));
  const totalActiveDays = recentDays.filter((day) => day.count > 0).length;

  return (
    <section className="problemset-banner" aria-label="Welcome Overview">
      <div className="problemset-banner__top">
        <div className="problemset-banner__left">
          <h1 className="problemset-banner__title">Hi, {displayName}!</h1>
          <p className="problemset-banner__desc">Jump back in, or start something new.</p>
        </div>

        <div className="problemset-banner__kpi-group">
          {/* 1. Login streak */}
          <div className="kaggle-kpi-col">
            <span className="kaggle-kpi-label">Practice streak</span>
            <div className="kaggle-kpi-streak-val">
              <span className="kaggle-streak-num">{activity.currentStreak}</span>
            </div>
            <span className="kaggle-kpi-sub">days of consecutive practice</span>
          </div>

          {/* 2. Problem progress */}
          <div className="kaggle-kpi-col kaggle-kpi-col--center">
            <span className="kaggle-kpi-label">Problem progress</span>
            <div className="kaggle-ring-box">
              <ProgressView
                variant="ring"
                value={percent}
                size={56}
                strokeWidth={3.5}
                color="var(--accent-primary-hover)"
                trackColor="var(--border-muted)"
                showValue
                label="Problem progress"
              />
            </div>
            <span className="kaggle-kpi-sub">of the problem catalog</span>
          </div>

          {/* 3. Recent activity (Kaggle 3-week dot matrix) */}
          <div className="kaggle-kpi-col">
            <span className="kaggle-kpi-label">Recent activity</span>
            <div className="kaggle-activity-grid">
              <div className="kaggle-grid-header">
                {weekDays.map((d, i) => (
                  <span key={i} className="kaggle-grid-day-label">{d}</span>
                ))}
              </div>
              <div className="kaggle-grid-matrix">
                {activityWeeks.map((week, wIdx) => (
                  <div key={wIdx} className="kaggle-grid-row">
                    {week.map((day, dIdx) => (
                      <div key={dIdx} className="kaggle-grid-cell">
                        <span
                          className={`kaggle-grid-dot ${day.active ? "is-active" : "is-inactive"} ${day.isToday ? "is-today" : ""}`}
                          title={day.label}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <span className="kaggle-kpi-sub">{totalActiveDays} active days</span>
          </div>
        </div>
      </div>

      {/* Redesigned Lower Metric Shelf */}
      {showStats && (
        <div className="problemset-banner__bottom">
          <div className="banner-stats-grid">
            {/* Stat 1: Solved Problems */}
            <div className="banner-stat-card banner-stat-card--solved">
              <div className="banner-stat-solved-main">
                <div className="banner-stat-header">
                  <span className="banner-stat-icon banner-stat-icon--emerald">
                    <CheckCircle2 size={13} strokeWidth={2.4} />
                  </span>
                  <span className="banner-stat-label">Problems Solved</span>
                </div>
                <div className="banner-stat-value">
                  <strong>{solvedCount}</strong>
                  <span className="banner-stat-denom">/ {totalCount}</span>
                </div>
              </div>

              <DifficultyDonutChart
                easyTotal={easyTotal}
                medTotal={medTotal}
                hardTotal={hardTotal}
                easySolved={easySolved}
                medSolved={medSolved}
                hardSolved={hardSolved}
              />
            </div>

            {/* Stat 2: Interactive Visualizers */}
            <div className="banner-stat-card">
              <div className="banner-stat-header">
                <span className="banner-stat-icon banner-stat-icon--cyan">
                  <Activity size={13} strokeWidth={2.4} />
                </span>
                <span className="banner-stat-label">Visualizer Traces</span>
              </div>
              <div className="banner-stat-value">
                <strong>{visualizerCount}</strong>
                <span className="banner-stat-badge">Supported</span>
              </div>
            </div>

            {/* Stat 3: Study Blueprints & Patterns */}
            <div className="banner-stat-card">
              <div className="banner-stat-header">
                <span className="banner-stat-icon banner-stat-icon--indigo">
                  <BookOpen size={13} strokeWidth={2.4} />
                </span>
                <span className="banner-stat-label">Study Blueprints</span>
              </div>
              <div className="banner-stat-value">
                <strong>6</strong>
                <span className="banner-stat-badge banner-stat-badge--indigo">Guides</span>
              </div>
            </div>

            {/* Stat 4: Mastery Tracks */}
            <div className="banner-stat-card">
              <div className="banner-stat-header">
                <span className="banner-stat-icon banner-stat-icon--amber">
                  <BookMarked size={13} strokeWidth={2.4} />
                </span>
                <span className="banner-stat-label">Curriculum Tracks</span>
              </div>
              <div className="banner-stat-value">
                <strong>{COURSES.length}</strong>
                <span className="banner-stat-badge banner-stat-badge--amber">Courses</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Row with perfectly centered Show / Hide Toggle Button */}
      <div className="problemset-banner__action-row">
        <div className="action-row__spacer" aria-hidden="true" />
        <div className="action-row__center">
          <button
            type="button"
            className={`banner-stats-toggle-btn ${showStats ? "banner-stats-toggle-btn--hide" : "banner-stats-toggle-btn--show"}`}
            onClick={() => setShowStats((prev) => !prev)}
            aria-label={showStats ? "Hide platform summary" : "Show platform summary"}
          >
            <PanelTop size={14} strokeWidth={2.2} />
            <span>{showStats ? "Hide Platform Summary" : "Show Platform Summary"}</span>
            {showStats ? <ChevronUp size={13} strokeWidth={2.5} /> : <ChevronDown size={13} strokeWidth={2.5} />}
          </button>
        </div>
        <div className="action-row__right">
          <button type="button" className="banner-random-btn banner-random-btn--sm" onClick={onPickRandom}>
            <Shuffle size={13} strokeWidth={2.2} />
            <span>Pick Random</span>
          </button>
        </div>
      </div>

    </section>
  );
}

function FilterBar({
  topics = TOPIC_TAGS,
  filters,
  onSearchChange,
  onDifficultyChange,
  onStatusChange,
  onSortChange,
  onTopicChange,
  onReset,
  inputRef,
}) {
  const topicOptions = useMemo(
    () =>
      topics.map((topic) => ({
        value: topic,
        label: topic === "All" ? "All Topics" : topic,
        icon: getTopicIcon(topic, 13),
      })),
    [topics],
  );

  return (
    <div className="problemset-filter-bar">
      <div className="filter-bar__top">
        <div className="filter-search-box">
          <Search className="filter-search-icon" size={16} strokeWidth={2} />
          <input
            ref={inputRef}
            type="search"
            value={filters.query}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search problem title, topic, or #ID..."
            aria-label="Search problems"
          />
          <kbd className="filter-search-kbd">Ctrl+K</kbd>
        </div>

        <div className="filter-selects">
          <CustomSelect
            value={filters.difficulty}
            onChange={onDifficultyChange}
            options={DIFFICULTY_OPTIONS}
            ariaLabel="Filter by difficulty"
          />

          <CustomSelect
            value={filters.status}
            onChange={onStatusChange}
            options={STATUS_OPTIONS}
            ariaLabel="Filter by status"
          />

          <CustomSelect
            value={filters.topic}
            onChange={onTopicChange}
            options={topicOptions}
            ariaLabel="Filter by topic"
          />

          <CustomSelect
            value={filters.sort}
            onChange={onSortChange}
            options={SORT_OPTIONS}
            ariaLabel="Sort problems"
          />

          {(filters.query || filters.difficulty !== "All" || filters.status !== "All" || filters.topic !== "All") && (
            <button type="button" className="filter-reset-btn" onClick={onReset}>
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ProblemRow({ problem, onSolve, onVisualizer }) {
  const isSolved = problem.status === "Solved";

  return (
    <div className="problem-table-row">
      <div className="col-status">
        {isSolved ? (
          <span className="status-dot status-dot--solved" title="Solved" aria-label="Solved">
            <Check size={14} strokeWidth={3} />
          </span>
        ) : (
          <span className="status-dot status-dot--todo" title="To Do" aria-label="To Do" />
        )}
      </div>

      <div className="col-title">
        <div className="title-container">
          <span className="problem-num">#{problem.id}</span>
          <button
            type="button"
            className="problem-name-btn"
            onClick={() => onSolve(problem)}
          >
            {problem.title}
          </button>
        </div>
        <div className="problem-topics-list">
          {problem.topics.map((t) => (
            <span className="topic-chip" key={t}>
              <span className="topic-chip-icon" aria-hidden="true">
                {getTopicIcon(t, 11)}
              </span>
              <span>{t}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="col-visualizer">
        {problem.hasVisualizer ? (
          <button
            type="button"
            className="visualizer-btn"
            onClick={() => onVisualizer(problem)}
            title="Open interactive step-by-step trace"
          >
            <Activity size={12} strokeWidth={2.5} />
            <span>Trace</span>
          </button>
        ) : (
          <span className="visualizer-placeholder">—</span>
        )}
      </div>

      <div className="col-difficulty">
        <DifficultyBadge difficulty={problem.difficulty} />
      </div>

      <div className="col-acceptance">
        <span className="acceptance-pct">{problem.acceptance == null ? "—" : `${problem.acceptance.toFixed(1)}%`}</span>
        <div className="acceptance-bar" aria-hidden="true">
          <div
            className={`acceptance-fill ${
              problem.acceptance >= 55 ? "is-high" : problem.acceptance >= 40 ? "is-med" : "is-low"
            }`}
            style={{ width: `${Math.min(100, Math.max(0, problem.acceptance ?? 0))}%` }}
          />
        </div>
      </div>

      <div className="col-action">
        <button
          type="button"
          className="solve-link-btn"
          onClick={() => onSolve(problem)}
        >
          {problem.action || "Solve"}
          <ArrowRight size={12} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

function Pagination({ page, pageCount, onPageChange }) {
  const safePageCount = Math.max(1, pageCount);

  return (
    <nav className="problemset-pagination" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(1)}
        className="pagination-btn pagination-btn--nav"
        title="First page"
        aria-label="First page"
      >
        «
      </button>

      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="pagination-btn pagination-btn--nav"
        title="Previous page"
        aria-label="Previous page"
      >
        ‹ Prev
      </button>

      <div className="pagination-numbers">
        {paginationItems(page, safePageCount).map((num, index) => num === "ellipsis" ? (
          <span className="pagination-ellipsis" aria-hidden="true" key={`ellipsis-${index}`}>…</span>
        ) : (
          <span className={`pagination-page-item${page === num ? " is-current" : ""}`} key={num}>
            <button
              type="button"
              className={`pagination-num ${page === num ? "is-active" : ""}`}
              onClick={() => onPageChange(num)}
              aria-label={`Page ${num} of ${safePageCount}`}
              aria-current={page === num ? "page" : undefined}
            >
              {num}
            </button>
          </span>
        ))}
      </div>

      <button
        type="button"
        disabled={page >= safePageCount}
        onClick={() => onPageChange(page + 1)}
        className="pagination-btn pagination-btn--nav"
        title="Next page"
        aria-label="Next page"
      >
        Next ›
      </button>

      <button
        type="button"
        disabled={page >= safePageCount}
        onClick={() => onPageChange(safePageCount)}
        className="pagination-btn pagination-btn--nav"
        title="Last page"
        aria-label="Last page"
      >
        »
      </button>
    </nav>
  );
}

function ProblemsSidebar({
  problems,
  history,
  onSolve,
  onVisualizer,
}) {
  const dailyProblem = problems.find((problem) => problem.id === 1) || problems.find((problem) => problem.hasVisualizer) || problems[0] || null;
  const preview = problemText(dailyProblem?.shortDescription || "Practice this problem and explore its reference solutions.")
    .replace(/\s+/g, " ");
  const activity = profileStats(history, []);
  if (!dailyProblem) return null;
  const dailyDifficulty = dailyProblem.difficulty || "Easy";

  return (
    <div className="problems-sidebar">
      <div className="sidebar-card sidebar-card--streak">
        <div className="streak-minimal-header">
          <div className="streak-stat-headline"><strong>{activity.currentStreak}</strong><span>Day Streak</span></div>
          <span className="streak-best-label">{history.length} submissions</span>
        </div>
        <p className="streak-minimal-subtext">Practice regularly to build your streak.</p>
      </div>

      {/* 2. Daily Algorithm Challenge Card */}
      <div className="sidebar-card sidebar-card--daily">
        <div className="sidebar-card__header">
          <div className="daily-badge-wrap">
            <span className="daily-pill">Featured Problem</span>
          </div>

        </div>

        <div className="daily-card-body">
          <h4 className="daily-problem-title">
            #{dailyProblem.id} {dailyProblem.title}
          </h4>
          <div className="daily-problem-meta">
            <span className={`diff-badge diff-badge--${dailyDifficulty.toLowerCase()}`}>
              {dailyDifficulty}
            </span>
            <span className="daily-meta-tag">{dailyProblem.topics?.[0] || "Algorithm"}</span>
            <span className="daily-meta-rate">{dailyProblem.acceptance == null ? "No submissions yet" : `${dailyProblem.acceptance}% pass`}</span>
          </div>
          <p className="daily-problem-hint">
            {preview}
          </p>

          <div className="daily-card-actions">
            <button
              type="button"
              className="daily-btn-solve"
              onClick={() => onSolve(dailyProblem)}
            >
              Solve Challenge →
            </button>
            {dailyProblem.hasVisualizer && <button
              type="button"
              className="daily-btn-trace"
              onClick={() => onVisualizer(dailyProblem)}
              title="Open Interactive Visualizer"
            >
              <Activity size={13} strokeWidth={2.5} />
              Trace
            </button>}
          </div>
        </div>
      </div>

      {/* 3. Interactive Visualizer Showcase */}
      <div className="sidebar-card sidebar-card--visualizers">
        <div className="sidebar-card__header">
          <span className="sidebar-card__title">Interactive Visualizers</span>
          <span className="sidebar-card__badge-cyan">{problems.filter((problem) => problem.hasVisualizer).length} listed</span>
        </div>
        <p className="sidebar-card__caption">
          Inspect algorithmic internal states, memory pointers, and recursion trees step-by-step.
        </p>

        <div className="sidebar-vis-list">
          <button
            type="button"
            className="sidebar-vis-item"
            onClick={() => onVisualizer({ id: 1 })}
          >
            <div className="vis-item-icon">
              <Activity size={14} strokeWidth={2.5} />
            </div>
            <div className="vis-item-info">
              <strong>Two Sum</strong>
              <small>Hash Map Lookup Trace</small>
            </div>
            <span className="vis-item-arrow">→</span>
          </button>

          <button
            type="button"
            className="sidebar-vis-item"
            onClick={() => onVisualizer({ id: 912 })}
          >
            <div className="vis-item-icon">
              <BarChart3 size={14} strokeWidth={2.5} />
            </div>
            <div className="vis-item-info">
              <strong>Sort an Array</strong>
              <small>Merge Sort Recursion Tree</small>
            </div>
            <span className="vis-item-arrow">→</span>
          </button>

          <button
            type="button"
            className="sidebar-vis-item"
            onClick={() => onVisualizer({ id: 704 })}
          >
            <div className="vis-item-icon">
              <Search size={14} strokeWidth={2.5} />
            </div>
            <div className="vis-item-info">
              <strong>Binary Search</strong>
              <small>Pointers & Halving Intervals</small>
            </div>
            <span className="vis-item-arrow">→</span>
          </button>
        </div>
      </div>

      {/* 4. Curated Tracks */}
      <div className="sidebar-card sidebar-card--roadmap">
        <div className="sidebar-card__header">
          <span className="sidebar-card__title">Curated Tracks</span>
        </div>
        <div className="roadmap-mini-list"><a href="#learn">Browse courses and track your lesson progress →</a></div>
      </div>
    </div>
  );
}

function mapProblemsWithHistory(catalogItems, records = []) {
  const safeRecords = Array.isArray(records) ? records : [];
  const solvedIds = new Set(safeRecords.filter((item) => isAccepted(item.status)).map((item) => item.problemId));
  const attemptedIds = new Set(safeRecords.map((item) => item.problemId));
  return catalogItems.map((p) => ({
    ...p,
    difficulty: p.difficulty || "Easy",
    acceptance: typeof p.acceptanceRate === "number" ? Math.round(p.acceptanceRate * 10) / 10 : null,
    topics: p.category ? p.category.split(/,\s*/) : ["Algorithm"],
    status: solvedIds.has(p.id) ? "Solved" : attemptedIds.has(p.id) ? "Attempted" : "To Do",
    action: solvedIds.has(p.id) ? "Review" : "Solve",
    hasVisualizer: hasReferenceTrace(p.id),
  }));
}

function ProblemsPage({ userName = "Your name", isAuthenticated = false, onOpenProblem }) {
  const [filters, setFilters] = useState({
    query: "",
    difficulty: "All",
    status: "All",
    topic: "All",
    sort: "id-asc",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [problemsList, setProblemsList] = useState([]);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sampleNotice, setSampleNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const searchInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadProblems() {
      setIsLoading(true);
      setLoadError("");
      setSampleNotice("");
      const forceRefresh = reloadKey > 0;
      const catalogPromise = api.getProblems("", "", { force: forceRefresh });
      const historyPromise = isAuthenticated
        ? api.getSubmissionHistory({ force: forceRefresh })
        : Promise.resolve([]);

      let catalogItems;
      try {
        const rawCatalog = await catalogPromise;
        if (!active) return;
        catalogItems = Array.isArray(rawCatalog)
          ? rawCatalog
          : Array.isArray(rawCatalog?.content)
          ? rawCatalog.content
          : null;
        if (!catalogItems) throw new Error("Invalid problems response.");
        setProblemsList(mapProblemsWithHistory(catalogItems, []));
        setIsLoading(false);
      } catch (error) {
        if (active) {
          if (!error.status || error.status >= 500) {
            setProblemsList(SAMPLE_PROBLEMS.filter((problem) => [1, 3, 704, 912].includes(problem.id)).map((problem) => ({
              ...problem, status: "To Do", progressStatus: "not-started", action: "Solve", hasVisualizer: hasReferenceTrace(problem.id),
            })));
            setHistory([]);
            setSampleNotice("Live problems are unavailable. Showing sample problems; progress and submissions are not loaded.");
          } else {
            setProblemsList([]);
            setLoadError(error.message);
          }
          setIsLoading(false);
        }
        return;
      }

      if (!isAuthenticated) {
        if (active) setHistory([]);
        return;
      }

      try {
        const records = await historyPromise;
        if (!active) return;
        const safeRecords = Array.isArray(records) ? records : [];
        setHistory(safeRecords);
        setProblemsList(mapProblemsWithHistory(catalogItems, safeRecords));
      } catch {
        if (active) setLoadError("Could not load your progress. Please try again.");
      }
    }
    loadProblems();
    return () => { active = false; };
  }, [isAuthenticated, reloadKey]);

  useEffect(() => {
    const handleShortcut = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const totalProblemsCount = problemsList.length;
  const solvedCount = useMemo(() => {
    return problemsList.filter((p) => p.status === "Solved").length;
  }, [problemsList]);

  const easyTotal = useMemo(() => problemsList.filter((p) => p.difficulty === "Easy").length, [problemsList]);
  const easySolved = useMemo(() => problemsList.filter((p) => p.difficulty === "Easy" && p.status === "Solved").length, [problemsList]);

  const medTotal = useMemo(() => problemsList.filter((p) => p.difficulty === "Medium").length, [problemsList]);
  const medSolved = useMemo(() => problemsList.filter((p) => p.difficulty === "Medium" && p.status === "Solved").length, [problemsList]);

  const hardTotal = useMemo(() => problemsList.filter((p) => p.difficulty === "Hard").length, [problemsList]);
  const hardSolved = useMemo(() => problemsList.filter((p) => p.difficulty === "Hard" && p.status === "Solved").length, [problemsList]);

  const allTopics = useMemo(
    () => ["All", ...new Set(problemsList.flatMap((problem) => problem.topics))],
    [problemsList],
  );
  const visualizerCount = useMemo(
    () => problemsList.filter((problem) => problem.hasVisualizer).length,
    [problemsList],
  );

  const filteredProblems = useMemo(() => {
    return sortProblems(filterProblems(problemsList, filters), filters.sort);
  }, [filters, problemsList]);

  const pageCount = Math.max(1, Math.ceil(filteredProblems.length / pageSize));

  const visibleProblems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredProblems.slice(start, start + pageSize);
  }, [filteredProblems, page, pageSize]);

  const handleSearchChange = (query) => {
    setPage(1);
    setFilters((c) => ({ ...c, query }));
  };

  const handleDifficultyChange = (difficulty) => {
    setPage(1);
    setFilters((c) => ({ ...c, difficulty }));
  };

  const handleStatusChange = (status) => {
    setPage(1);
    setFilters((c) => ({ ...c, status }));
  };

  const handleSortChange = (sort) => {
    setFilters((c) => ({ ...c, sort }));
  };

  const handleTopicChange = (topic) => {
    setPage(1);
    setFilters((c) => ({ ...c, topic }));
  };

  const handleResetFilters = () => {
    setPage(1);
    setFilters({ query: "", difficulty: "All", status: "All", topic: "All", sort: "id-asc" });
  };

  const handleSolve = (problem) => {
    if (onOpenProblem) {
      onOpenProblem(problem);
      return;
    }
    window.location.hash = `problem-details?id=${problem?.id || 1}`;
  };

  const handleOpenVisualizer = (problem) => {
    window.location.hash = `problem-details?id=${problem?.id || 1}&tab=visualizer`;
  };

  const handlePickRandom = () => {
    const candidates = filteredProblems.length > 0 ? filteredProblems : problemsList;
    if (candidates.length === 0) return;
    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    handleSolve(selected);
  };

  const startIndex = filteredProblems.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex =
    filteredProblems.length === 0
      ? 0
      : Math.min(filteredProblems.length, startIndex + visibleProblems.length - 1);

  if (isLoading || (loadError && problemsList.length === 0)) return (
    <main className="problems-page" aria-busy={isLoading}>
      <div className="problems-container">
        <ApiState loading={isLoading} error={loadError} onRetry={() => setReloadKey((key) => key + 1)} label="Loading problems…" page />
      </div>
    </main>
  );

  return (
    <main className="problems-page" id="top">
      <div className="problems-container">
        <ProblemHeroBanner
          history={history}
          userName={userName}
          totalCount={totalProblemsCount}
          solvedCount={solvedCount}
          easySolved={easySolved}
          easyTotal={easyTotal}
          medSolved={medSolved}
          medTotal={medTotal}
          hardSolved={hardSolved}
          hardTotal={hardTotal}
          visualizerCount={visualizerCount}
          onPickRandom={handlePickRandom}
        />

        <ApiState loading={isLoading} error={loadError} onRetry={() => setReloadKey((key) => key + 1)} />
        {sampleNotice && <p className="problems-sample-notice" role="status">{sampleNotice} <button type="button" onClick={() => setReloadKey((key) => key + 1)}>Retry live data</button></p>}
        <div className="problems-main-layout">
          <div className="problems-primary-column">
            <FilterBar
              topics={allTopics}
              filters={filters}
              onSearchChange={handleSearchChange}
              onDifficultyChange={handleDifficultyChange}
              onStatusChange={handleStatusChange}
              onSortChange={handleSortChange}
              onTopicChange={handleTopicChange}
              onReset={handleResetFilters}
              inputRef={searchInputRef}
            />

            <section className="problem-table-container" aria-label="Problems list">
              <div className="problem-table-scroll">
                <div className="problem-table-header" aria-hidden="true">
                  <span className="col-status">Status</span>
                  <span className="col-title">Title &amp; Tags</span>
                  <span className="col-visualizer">Trace</span>
                  <span className="col-difficulty">Difficulty</span>
                  <span className="col-acceptance">Acceptance</span>
                  <span className="col-action">Action</span>
                </div>

                <div className="problem-table-body">
                  {visibleProblems.length > 0 ? (
                    visibleProblems.map((prob) => (
                      <ProblemRow
                        key={prob.id}
                        problem={prob}
                        onSolve={handleSolve}
                        onVisualizer={handleOpenVisualizer}
                      />
                    ))
                  ) : (
                    <div className="problem-table-empty">
                      <p>{isLoading ? "Loading problems…" : loadError ? "Problem data is unavailable." : "No problems match the current filter."}</p>
                      <button type="button" className="filter-reset-btn" onClick={handleResetFilters}>
                        Clear all filters
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="problem-table-footer">
                <div className="problem-footer-left">
                  <span className="problem-count-info">
                    Showing <strong>{startIndex}</strong> – <strong>{endIndex}</strong> of <strong>{filteredProblems.length}</strong> problems
                  </span>
                </div>

                <div className="problem-footer-center">
                  <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
                </div>

                <div className="problem-footer-right">
                  <span className="page-size-label">Rows per page:</span>
                  <CustomSelect
                    value={pageSize}
                    onChange={(val) => {
                      setPageSize(Number(val));
                      setPage(1);
                    }}
                    options={[
                      { value: 5, label: "5 / page" },
                      { value: 10, label: "10 / page" },
                      { value: 20, label: "20 / page" },
                      { value: 50, label: "50 / page" },
                    ]}
                    direction="up"
                    align="right"
                    ariaLabel="Select items per page"
                    className="page-size-select"
                  />
                </div>
              </div>
            </section>
          </div>

          <aside className="problems-sidebar-column">
            <ProblemsSidebar
              problems={problemsList}
              history={history}
              onSolve={handleSolve}
              onVisualizer={handleOpenVisualizer}
            />
          </aside>
        </div>
      </div>

      <footer className="problems-minimal-footer">
        <span>AlgoViz Studio • Interactive Algorithmic Engineering</span>
      </footer>
    </main>
  );
}

export default ProblemsPage;
