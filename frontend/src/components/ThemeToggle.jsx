import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import "./ThemeToggle.css";

export function ThemeToggle({ className = "" }) {
  const { toggleTheme, isDark } = useTheme();

  return (
    <button
      type="button"
      className={`av-theme-toggle ${isDark ? "is-dark" : ""} ${className}`.trim()}
      onClick={toggleTheme}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
    >
      <span className="av-theme-toggle__icon-wrapper">
        {isDark ? (
          <Sun className="av-theme-toggle__icon--sun" size={16} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <Moon className="av-theme-toggle__icon--moon" size={16} strokeWidth={2.2} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}

export default ThemeToggle;

