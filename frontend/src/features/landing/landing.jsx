import { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  Check,
  ChevronRight,
  Play,
  Sparkles,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext.jsx";
import SmoothSortVisualizer from "../visualizer/SmoothSortVisualizer.jsx";
import "./landing.css";

const HERO_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260508_064122_c4750c0e-7476-4b44-94a2-a85a65c63bf2.mp4";

const gradientStyle = {
  backgroundImage:
    "linear-gradient(to right, #091020 0%, #0B2551 12.5%, #A4F4FD 32.5%, #00d2ff 50%, #0B2551 67.5%, #091020 87.5%, #091020 100%)",
  backgroundSize: "200% auto",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  WebkitTextFillColor: "transparent",
  filter: "url(#c3-noise)",
};

// Shared Primitives
function ActionButton({ label = "Explore Problems", href = "#problems", full = false, icon: Icon = Play }) {
  return (
    <a
      href={href}
      className={`group inline-flex items-center justify-center gap-2 rounded-full bg-white text-black font-medium text-sm px-5 py-3 transition-all hover:bg-white/90 active:scale-[0.98] ${
        full ? "w-full" : ""
      }`}
    >
      <Icon className="w-4 h-4 fill-current" aria-hidden="true" />
      <span>{label}</span>
      <ChevronRight
        className="w-4 h-4 transition-transform group-hover:translate-x-[1px]"
        aria-hidden="true"
      />
    </a>
  );
}

function SectionEyebrow({ label, tag }) {
  return (
    <div className="inline-flex items-center gap-2.5 text-xs text-white/70">
      <span className="w-1.5 h-1.5 rounded-full bg-white" />
      <span className="font-medium tracking-wide">{label}</span>
      {tag && (
        <span className="px-2 py-0.5 rounded-full border border-white/10 text-white/50">
          {tag}
        </span>
      )}
    </div>
  );
}

const ECOSYSTEM_NAMES = [
  "Google",
  "OpenAI",
  "DeepMind",
  "ARC Prize",
  "LlamaIndex",
  "Stanford",
  "Cohere",
  "Jane Street",
];

const TRACK_CARDS = [
  {
    tier: "Practice",
    titleStandard: "Problems",
    titleAdvanced: "Challenges",
    descStandard:
      "Browse algorithm challenges and test your solutions with instant feedback.",
    descAdvanced:
      "Tackle medium and hard problems with full trace inspection and submission history.",
    features: [
      "Filter by difficulty, topic & solve status",
      "Two Sum, Binary Search & core classics",
      "Browser-saved temporary code drafts",
      "Submission history & celebration feedback",
      "Direct jump to interactive problem visualizers",
    ],
    cta: "Explore Problems",
    href: "#problems",
    isPro: false,
  },
  {
    tier: "Studio",
    titleStandard: "Visualize",
    titleAdvanced: "Trace Lab",
    descStandard:
      "Write code, run it on the server, and inspect live execution output.",
    descAdvanced:
      "Deep-dive into Java execution traces, variable watches, and runtime metrics.",
    features: [
      "Server-side Java code execution",
      "Captured source line highlighting",
      "Array states & pointer movement playback",
      "Runtime output & execution metrics",
      "Step-forward, pause & reset controls",
    ],
    cta: "Open Studio",
    href: "#visualize",
    isPro: false,
  },
  {
    tier: "Curriculum",
    titleStandard: "12 Paths",
    titleAdvanced: "Mastery",
    descStandard:
      "12 comprehensive curriculums with guided lessons and hands-on practice.",
    descAdvanced:
      "Master Sorting, Trees, Graphs, Greedy, and Dynamic Programming end-to-end.",
    features: [
      "Sorting Invariants & Adjacent Swaps",
      "Trees, Graphs & shortest-path traversals",
      "Greedy strategies & Divide-and-Conquer",
      "Dynamic Programming state transitions",
      "Notebook-style lessons with live visualizers",
    ],
    cta: "Browse Courses",
    href: "#learn",
    isPro: true,
  },
];

export default function LandingPage({ isAuthenticated = false }) {
  const { isDark } = useTheme();
  const [advancedMode, setAdvancedMode] = useState(false);
  const [cookieDismissed, setCookieDismissed] = useState(() => {
    return localStorage.getItem("algoviz-cookie-accepted") === "true";
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleDismissCookie = () => {
    localStorage.setItem("algoviz-cookie-accepted", "true");
    setCookieDismissed(true);
  };

  return (
    <div
      className={`av-landing ${
        isDark ? "" : "av-landing--light"
      } relative min-h-[calc(100vh-54px)] overflow-x-hidden bg-[#0c0c0c] text-white selection:bg-[#3D81E3]/30`}
    >
      {/* Root SVG Noise Filter for Shiny Headline */}
      <svg className="hidden" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="c3-noise">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves="2"
              stitchTiles="stitch"
            />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 0"
            />
            <feComposite in2="SourceGraphic" operator="in" result="noise" />
            <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
          </filter>
        </defs>
      </svg>

      {/* Global Background Video (fixed, behind everything) */}
      <div className="av-video-layer fixed inset-0 z-0 pointer-events-none">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover pointer-events-none opacity-80"
          src={HERO_VIDEO_URL}
        />
        <div className="av-video-scrim absolute inset-0 bg-[#0c0c0c]/45" />
      </div>

      {/* Fixed Vertical Guide Lines at 36rem container edges */}
      <div className="av-guide-line hidden md:block pointer-events-none fixed inset-y-0 left-1/2 -translate-x-[calc(50%+36rem)] w-px bg-white/10 z-[5]" />
      <div className="av-guide-line hidden md:block pointer-events-none fixed inset-y-0 left-1/2 translate-x-[calc(-50%+36rem)] w-px bg-white/10 z-[5]" />

      {/* Main Content Layer */}
      <div className="relative z-10">
        {/* SECTION 2 — HERO */}
        <section
          className="max-w-6xl mx-auto px-6 pt-16 md:pt-24 pb-20 text-center flex flex-col items-center"
          aria-labelledby="algoviz-hero-heading"
        >
          <motion.h1
            id="algoviz-hero-heading"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.8,
              delay: 0.3,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="text-4xl md:text-7xl font-semibold tracking-tight leading-[0.9]"
          >
            <span className="block text-white">Algorithms.</span>
            <span
              className="block animate-shiny pb-2"
              style={gradientStyle}
            >
              Visualized
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5, ease: "easeOut" }}
            className="mt-8 text-white/60 max-w-md text-base leading-[1.5]"
          >
            Practice problems, execution traces, and guided lessons that help you
            understand algorithms at the frontier.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.7, ease: "easeOut" }}
            className="mt-8 flex flex-col items-center gap-3"
          >
            <ActionButton
              label={isAuthenticated ? "Open Problem Set" : "Start Practicing"}
              href="#problems"
              icon={Play}
            />
          </motion.div>
        </section>

        {/* SECTION 4 — INTERACTIVE STUDIO MOCKUP */}
        <section className="max-w-6xl mx-auto px-6 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
            className="av-studio-window relative rounded-2xl overflow-hidden border border-white/10 bg-[#0e1014]/90 backdrop-blur-2xl"
          >
            {/* Title bar */}
            <div className="h-10 px-4 border-b border-white/10 flex items-center justify-between bg-black/30">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
                <span className="w-3 h-3 rounded-full bg-[#28c840]" />
              </div>
              <span className="text-xs text-white/50">AlgoViz — Execution Studio</span>
              <a
                href="#visualize"
                className="text-xs text-white/60 hover:text-white transition-colors"
              >
                Open Studio →
              </a>
            </div>

            {/* Live AlgoViz Visualizer from the Web App */}
            <div className="p-3 md:p-5">
              <SmoothSortVisualizer />
            </div>
          </motion.div>
        </section>

        {/* SECTION 5 — FEATURE SPOTLIGHT (Triage Layout -> AlgoViz Trace & Curriculum Breakdown) */}
        <section className="max-w-6xl mx-auto px-6 py-20 md:py-28">
          <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-start">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            >
              <SectionEyebrow label="Studio" tag="Interactive" />
              <h2 className="mt-5 text-3xl md:text-5xl font-semibold tracking-tight leading-[1.02]">
                Understand every step
                <br />
                in a single pass.
              </h2>
              <p className="mt-6 text-white/60 text-base leading-[1.6] max-w-md">
                Explore supported problems with captured source lines, variables,
                array states, and step controls — plus server-side Java execution
                traces and 12 guided curriculums.
              </p>

              <div className="mt-7 flex flex-wrap gap-2">
                {[
                  "Step Controls",
                  "Variable Watch",
                  "Java Traces",
                  "12 Curriculums",
                ].map((chip) => (
                  <span
                    key={chip}
                    className="text-xs text-white/70 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
              className="liquid-glass rounded-2xl p-5"
            >
              <div className="text-xs text-white/50 mb-4">
                AlgoViz · 12 Learning Paths &amp; Live Visualizers
              </div>
              <div className="space-y-3">
                {[
                  {
                    title: "Interactive Visualizers",
                    count: 2,
                    color: "#ffffff",
                    items: [
                      "Two Sum — Hash Map Lookup",
                      "Binary Search — Pointer Movement",
                    ],
                    href: "#visualizer",
                  },
                  {
                    title: "Code Execution Studio",
                    count: 3,
                    color: "#e5e5e5",
                    items: [
                      "Server-side Java runner",
                      "Runtime metrics & captured source lines",
                    ],
                    href: "#visualize",
                  },
                  {
                    title: "Guided Learning Paths",
                    count: 12,
                    color: "#a3a3a3",
                    items: [
                      "Sorting Invariants & Adjacent Swaps",
                      "Trees, Graphs, Greedy & Dynamic Programming",
                    ],
                    href: "#learn",
                  },
                  {
                    title: "Problem Set & Drafts",
                    count: 42,
                    color: "#525252",
                    items: ["Practice Challenges · Submissions · Local Drafts"],
                    href: "#problems",
                  },
                ].map((group) => (
                  <a
                    key={group.title}
                    href={group.href}
                    className="block liquid-glass rounded-lg p-3 hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="flex items-center gap-2 text-white">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: group.color }}
                        />
                        {group.title}
                      </span>
                      <span className="text-white/40">{group.count}</span>
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-xs text-white/55">
                      {group.items.map((line) => (
                        <div key={line}>{line}</div>
                      ))}
                    </div>
                  </a>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 6 — ECOSYSTEM LOGO CLOUD */}
        <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
          <div className="text-center text-xs uppercase tracking-widest text-white/40">
            Ideas from across the engineering ecosystem
          </div>
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-6 text-center">
            {ECOSYSTEM_NAMES.map((name, i) => (
              <motion.div
                key={name}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="text-sm font-semibold tracking-tight text-white/50 hover:text-white transition-colors"
              >
                {name}
              </motion.div>
            ))}
          </div>
        </section>

        {/* SECTION 8 — C3 WATERMARK & TRACKS SECTION */}
        <section className="c3-pricing-section">
          <svg className="hidden" width="0" height="0" aria-hidden="true">
            <defs>
              <filter id="c3-noise">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.5"
                  numOctaves="2"
                  stitchTiles="stitch"
                />
                <feComponentTransfer>
                  <feFuncA type="linear" slope="0.075" />
                </feComponentTransfer>
                <feComposite in2="SourceGraphic" operator="in" result="noise" />
                <feBlend in="SourceGraphic" in2="noise" mode="overlay" />
              </filter>
            </defs>
          </svg>

          <div className="c3-watermark-container">
            <div className="c3-watermark-main">
              <span className="c3-watermark-line-1">Algorithms.</span>
              <span className="c3-watermark-line-2">Visualized</span>
            </div>
          </div>

          <div className="c3-grid">
            {TRACK_CARDS.map((card) => (
              <div
                key={card.tier}
                className={`c3-card ${card.isPro ? "c3-card-pro" : ""}`}
              >
                <div className="c3-tier-small">{card.tier}</div>
                <div className="c3-tier-large">
                  {advancedMode ? card.titleAdvanced : card.titleStandard}
                </div>
                <p className="c3-desc">
                  {advancedMode ? card.descAdvanced : card.descStandard}
                </p>

                <ul className="c3-list">
                  {card.features.map((feat) => (
                    <li key={feat}>
                      <span className="c3-check">
                        <Check className="w-3.5 h-3.5 text-white" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <a href={card.href} className="c3-btn">
                  {card.cta}
                </a>
              </div>
            ))}
          </div>

          <div className="c3-toggle-wrap">
            <span className="text-sm text-white/60">Advanced View</span>
            <button
              type="button"
              role="switch"
              aria-checked={advancedMode}
              aria-label="Toggle advanced track view"
              onClick={() => setAdvancedMode((prev) => !prev)}
              className={`c3-toggle ${advancedMode ? "active" : ""}`}
            >
              <span className="c3-toggle-knob" />
            </button>
          </div>
        </section>

        {/* SECTION 9 — FINAL CTA */}
        <section className="max-w-6xl mx-auto px-6 py-20 md:py-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="liquid-glass relative overflow-hidden rounded-3xl px-8 py-16 md:py-24 text-center"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                background:
                  "radial-gradient(600px circle at 50% 0%, rgba(255,255,255,0.15), transparent 70%)",
              }}
            />

            <div className="relative z-10">
              <h2 className="text-4xl md:text-6xl font-semibold tracking-tight leading-[1.02]">
                Start practicing algorithms
                <br />
                with AlgoViz.
              </h2>
              <p className="mt-6 text-white/60 max-w-md mx-auto text-sm leading-[1.6]">
                Practice problems, execution traces, and guided lessons that help
                you understand algorithms.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <ActionButton
                  label={isAuthenticated ? "Continue Practicing" : "Get Started for Free"}
                  href={isAuthenticated ? "#problems" : "#register"}
                  icon={Sparkles}
                />
                <a
                  href="#problems"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 text-white text-sm font-medium px-5 py-3 hover:bg-white/5 transition-colors"
                >
                  <span>Explore Problem Set</span>
                  <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </motion.div>
        </section>
      </div>

      {/* Browser storage notice */}
      {!cookieDismissed && (
        <aside
          className="av-cookie-banner fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 liquid-glass rounded-2xl p-4 bg-[#0e1014]/85"
          role="region"
          aria-label="Browser storage notice"
        >
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-white/75 leading-relaxed">
              AlgoViz stores your theme preference, sign-in session, and temporary
              code drafts in this browser.
            </p>
            <button
              type="button"
              onClick={handleDismissCookie}
              className="shrink-0 rounded-full bg-white text-black text-xs font-semibold px-3.5 py-1.5 hover:bg-white/90 transition-colors"
            >
              OK, Got it.
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
