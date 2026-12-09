import { useEffect, useRef, useState } from "react";
import { Clock, Lock, User } from "lucide-react";
import { api, getToken } from "../services/api.js";
import ThemeToggle from "./ThemeToggle.jsx";
import "./components.css";

const NAV_ITEMS = [
  { id: "problems", label: "Problems", href: "#problems" },
  { id: "visualize", label: "Visualize", href: "#visualize" },
  { id: "learn", label: "Learn", href: "#learn" },
];

function NavigationBar({
  active = "Problems",
  userName = "Your name",
  isAuthenticated: propAuth,
  className = "",
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const isAuthenticated =
    propAuth !== undefined
      ? propAuth
      : Boolean(getToken()) && localStorage.getItem("algoviz-auth") === "true";

  useEffect(() => {
    if (!isMenuOpen && !isAccountMenuOpen) return undefined;

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      setIsMenuOpen(false);
      setIsAccountMenuOpen(false);
    };

    const handleClickOutside = (event) => {
      if (
        isAccountMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target)
      ) {
        setIsAccountMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isAccountMenuOpen, isMenuOpen]);

  const closeMenu = () => {
    setIsMenuOpen(false);
    setIsAccountMenuOpen(false);
  };

  const trimmedName = String(userName || "").trim();
  const initial = (trimmedName && trimmedName !== "Your name" ? trimmedName.charAt(0) : "U").toUpperCase();

  return (
    <>
      <header className={`av-navigation-bar ${isMenuOpen ? "is-menu-open" : ""} ${className}`.trim()}>
      <div className="av-nav-left">
        <a className="av-brand" href="#problems" onClick={closeMenu}>
          <span className="av-brand-mark" aria-hidden="true">
            <img src="/assets/algoviz-logo.png" alt="" className="av-brand-logo-img" />
          </span>
          <span className="av-brand-title">Algo<strong>Viz</strong></span>
        </a>

        <nav className="av-nav-items" id="av-primary-navigation" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const normActive = (active || "").toLowerCase();
            const isActive =
              item.label.toLowerCase() === normActive ||
              item.id.toLowerCase() === normActive ||
              ((normActive === "analyze" || normActive === "visualize") &&
                (item.id === "visualize" || item.id === "analyze"));

            return (
              <a
                className={isActive ? "is-active" : ""}
                href={item.href}
                key={item.id}
                onClick={closeMenu}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      </div>

      <div className="av-nav-right">
        {isAuthenticated ? (
          <>


            <div ref={userMenuRef} className={`av-user ${isAccountMenuOpen ? "is-account-menu-open" : ""}`}>
              <button
                className="av-user-avatar-button"
                type="button"
                aria-label="Open account menu"
                aria-expanded={isAccountMenuOpen}
                aria-controls="av-account-menu"
                onClick={() => setIsAccountMenuOpen((current) => !current)}
              >
                <span className="av-user-avatar-initial">{initial}</span>
              </button>
              <span className="av-user-name">{userName}</span>

              {isAccountMenuOpen && (
                <div className="av-account-menu" id="av-account-menu">
                  <div className="av-account-menu__header">
                    <span className="av-account-menu__name">{userName}</span>
                    <span className="av-account-menu__sub">AlgoViz Member</span>
                  </div>
                  <a href="#profile" onClick={closeMenu}>
                    <User size={15} strokeWidth={2} aria-hidden="true" />
                    <span>Profile &amp; Solutions</span>
                  </a>
                  <a
                    href="#profile?tab=security"
                    onClick={(e) => {
                      e.preventDefault();
                      closeMenu();
                      if (window.location.hash.startsWith("#profile")) {
                        window.history.replaceState(null, "", "#profile?tab=security");
                      } else {
                        window.location.hash = "#profile?tab=security";
                      }
                      window.dispatchEvent(new CustomEvent("algoviz:open-security"));
                    }}
                  >
                    <Lock size={15} strokeWidth={2} aria-hidden="true" />
                    <span>Security</span>
                  </a>
                  <a href="#history" onClick={closeMenu}>
                    <Clock size={15} strokeWidth={2} aria-hidden="true" />
                    <span>Submission History</span>
                  </a>
                  <button
                    type="button"
                    className="av-account-menu__logout"
                    onClick={() => {
                      closeMenu();
                      window.location.hash = "#landing";
                      api.logout().catch(() => {});
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="av-auth-actions">
            <a href="#login" className="av-auth-btn av-auth-btn--login" onClick={closeMenu}>
              Sign In
            </a>
            <a href="#register" className="av-auth-btn av-auth-btn--register" onClick={closeMenu}>
              Register
            </a>
          </div>
        )}

        <ThemeToggle className="av-theme-toggle--compact" />

        <button
          className="av-menu-toggle"
          type="button"
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMenuOpen}
          aria-controls="av-primary-navigation"
          onClick={() => setIsMenuOpen((current) => !current)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
      </div>
      </header>
      <div className="av-navigation-spacer" aria-hidden="true" />
    </>
  );
}

export default NavigationBar;
