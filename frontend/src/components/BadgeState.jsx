import { CheckCircle2, Circle, CircleDot } from "lucide-react";

const stateLabels = {
  Completed: "Solved",
  "In Progress": "Attempted",
  "Not Started": "Todo",
};

function StatusIcon({ status }) {
  if (status === "Completed") {
    return <CheckCircle2 size={14} strokeWidth={1.8} aria-hidden="true" />;
  }
  if (status === "In Progress") {
    return <CircleDot size={14} strokeWidth={1.8} aria-hidden="true" />;
  }
  return <Circle size={14} strokeWidth={1.5} style={{ opacity: 0.45 }} aria-hidden="true" />;
}

function BadgeState({ status = "Completed", className = "" }) {
  const safeStatus = String(status || "Completed").trim() || "Completed";
  const label = stateLabels[safeStatus] || safeStatus;
  const statusSlug = safeStatus.toLowerCase().replace(/\s+/g, "-");

  return (
    <span className={`av-badge-state av-state-${statusSlug} ${className}`.trim()}>
      <StatusIcon status={status} />
      <span>{label}</span>
    </span>
  );
}

export default BadgeState;
