import { useState } from "react";
import { AlertCircle, Code2, User } from "lucide-react";
import ProgressView from "../../components/ProgressView.jsx";
import { api } from "../../services/api.js";
import "./auth.css";

function AuthPage({ mode = "login", onAuthenticated }) {
  const isRegistering = mode === "register";
  const [form, setForm] = useState({ username: "", name: "", email: "", password: "" });
  const [errorState, setErrorState] = useState({ mode, message: "" });
  const [loading, setLoading] = useState(false);
  const error = errorState.mode === mode ? errorState.message : "";
  const setError = (message) => setErrorState({ mode, message });

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError("");
  };

  const handleGuestLogin = () => {
    window.location.hash = "#problems";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.email.trim() || !form.password.trim() || (isRegistering && (!form.name.trim() || !form.username.trim()))) {
      setError("Please complete all required fields.");
      return;
    }

    if (isRegistering && form.username.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }

    if (isRegistering && form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      if (isRegistering) {
        const username = form.username.trim();
        const res = await api.register(username, form.email.trim(), form.password, form.name.trim());
        const displayName = res?.user?.fullName || res?.user?.username || form.name.trim();
        onAuthenticated(displayName, res?.token);
      } else {
        const res = await api.login(form.email.trim(), form.password);
        const displayName =
          res?.user?.fullName || res?.user?.username || form.email.split("@")[0];
        onAuthenticated(displayName, res?.token);
      }
    } catch (err) {
      setError(err.message || "Authentication failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-container">
        {/* Brand Header */}
        <header className="auth-header">
          <a className="auth-brand" href="#problems" title="AlgoViz - Back to Problems">
            <span className="auth-brand-mark" aria-hidden="true">
              <Code2 size={22} strokeWidth={2.2} />
            </span>
            <span className="auth-brand-title">
              Algo<strong>Viz</strong>
            </span>
          </a>
        </header>

        {/* Main Auth Card */}
        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-card-title-group">
            <h1 id="auth-title" className="auth-card-title">
              {isRegistering ? "Create your account" : "Sign in to AlgoViz"}
            </h1>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegistering && (
              <>
                <div className="auth-field">
                  <label htmlFor="auth-username" className="auth-label">
                    Username
                  </label>
                  <input
                    id="auth-username"
                    name="username"
                    type="text"
                    className="auth-input"
                    placeholder="e.g. alex_dev"
                    value={form.username}
                    onChange={updateField}
                    autoComplete="username"
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="auth-name" className="auth-label">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    className="auth-input"
                    placeholder="e.g. Alex Johnson"
                    value={form.name}
                    onChange={updateField}
                    autoComplete="name"
                    required
                  />
                </div>
              </>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email" className="auth-label">
                {isRegistering ? "Email Address" : "Email or Username"}
              </label>
              <input
                id="auth-email"
                name="email"
                type={isRegistering ? "email" : "text"}
                className="auth-input"
                placeholder={isRegistering ? "name@example.com" : "name@example.com or username"}
                value={form.email}
                onChange={updateField}
                autoComplete={isRegistering ? "email" : "username"}
                required
              />
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="auth-password" className="auth-label">
                  Password
                </label>
              </div>
              <input
                id="auth-password"
                name="password"
                type="password"
                className="auth-input"
                placeholder="••••••••"
                value={form.password}
                onChange={updateField}
                autoComplete={isRegistering ? "new-password" : "current-password"}
                required
              />
            </div>

            {error && (
              <div className="auth-error-banner" role="alert">
                <AlertCircle size={16} strokeWidth={2} className="auth-error-icon" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="auth-btn auth-btn--primary" disabled={loading}>
              {loading ? (
                <ProgressView
                  variant="spinner"
                  size="sm"
                  label={isRegistering ? "Creating account..." : "Signing in..."}
                />
              ) : (
                <span>{isRegistering ? "Create Account" : "Sign In"}</span>
              )}
            </button>

            <div className="auth-divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="auth-btn auth-btn--guest"
              onClick={handleGuestLogin}
            >
              <User size={16} strokeWidth={2} aria-hidden="true" />
              <span>Browse as Guest</span>
            </button>
          </form>

          <footer className="auth-card-footer">
            <span className="auth-switch-text">
              {isRegistering ? "Already have an account?" : "New to AlgoViz?"}{" "}
              <a
                href={isRegistering ? "#login" : "#register"}
                className="auth-switch-link"
              >
                {isRegistering ? "Sign in" : "Create an account"}
              </a>
            </span>
          </footer>
        </section>

        {/* Outer Navigation Link */}
        <nav className="auth-outer-nav" aria-label="Alternative navigation">
          <a href="#problems" className="auth-outer-link">
            ← Explore Problems
          </a>
          <span className="auth-outer-sep" aria-hidden="true">
            •
          </span>
          <a href="#landing" className="auth-outer-link">
            Landing Overview
          </a>
        </nav>
      </div>
    </main>
  );
}

export default AuthPage;