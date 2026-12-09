import { Check, Circle, X } from "lucide-react";

const STATUS_PRESENTATION = {
  completed: { label: "Done", Icon: Check },
  incomplete: { label: "Incomplete", Icon: X },
  "not-started": { label: "Not Started", Icon: Circle },
};

function BadgeProblemStatus({ status = "not-started", className = "" }) {
  const presentation =
    STATUS_PRESENTATION[status] ?? STATUS_PRESENTATION["not-started"];
  const { Icon } = presentation;

  return (
    <span
      className={`problem-progress-badge problem-progress-badge--${status} ${className}`.trim()}
      aria-label={presentation.label}
    >
      <span className="problem-progress-badge__marker" aria-hidden="true">
        <Icon size={12} strokeWidth={2.4} />
      </span>
      <strong>{presentation.label}</strong>
    </span>
  );
}

export default BadgeProblemStatus;
