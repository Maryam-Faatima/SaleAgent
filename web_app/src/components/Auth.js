import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail } from "lucide-react";
import { api } from "../services/api";

export default function Auth({ initialView = "login", onLogin, onBack }) {
  const router = useRouter();
  const [view, setView] = useState(initialView); // 'login' | 'signup' | 'forgot' | 'reset' | 'forgot_success'
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("reset_token");
      if (token) {
        setResetToken(token);
        setView("reset");
        // Remove sensitive reset token from address bar & browser history
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, []);

  const handleSuccess = () => {
    if (typeof onLogin === "function") {
      onLogin();
    } else {
      router.push("/dashboard");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setLoading(true);

    try {
      if (view === "login") {
        await api.login(username, password);
        handleSuccess();
      } else if (view === "signup") {
        await api.signup(username, email, password);
        handleSuccess();
      } else if (view === "forgot") {
        await api.forgotPassword(email);
        setView("forgot_success");
      } else if (view === "reset") {
        await api.resetPassword(resetToken, password);
        setInfoMessage("Password updated successfully! You can now log in.");
        setTimeout(() => {
          setView("login");
          setPassword("");
        }, 2000);
      }
    } catch (err) {
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-container">
      {/* Left Gradient Hero Pane */}
      <div className="auth-hero-pane">
        <div className="hero-brand" onClick={onBack} style={{ cursor: onBack ? "pointer" : "default", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--rose-dusty)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
          SalePop
        </div>
        <div className="hero-body">
          <h2>Smart deal tracking &amp; price monitoring.</h2>
          <p>
            Track your favorite items, save promo codes, and get instant notifications when prices hit your target.
          </p>

          {/* 3D Floating Preview Showcase on Login / Signup */}
          <div className="auth-3d-showcase" aria-hidden="true">
            <div className="auth-3d-cube">
              <span className="face front" />
              <span className="face back" />
              <span className="face right" />
              <span className="face left" />
              <span className="face top" />
              <span className="face bottom" />
            </div>
            <div className="auth-3d-card">
              <span className="auth-3d-badge">Live Alert</span>
              <div className="auth-3d-title">Price dropped below target</div>
              <div className="auth-3d-sub">Instant email &amp; mobile push</div>
            </div>
          </div>
        </div>
        <div className="hero-footer-text">
          © {new Date().getFullYear()} SalePop by Maryam Fatima. Premium design system.
        </div>
      </div>

      {/* Right Form Pane */}
      <div className="auth-form-pane">
        <div className="auth-card-wrapper card-3d">
          {onBack && (
            <button
              onClick={onBack}
              style={{
                background: "none",
                border: "none",
                color: "var(--text-secondary)",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                padding: 0,
                marginBottom: "1rem",
              }}
            >
              ← Back to Home
            </button>
          )}

          <div className="auth-header">
            <h1>
              {view === "login" && "Welcome Back"}
              {view === "signup" && "Create Account"}
              {view === "forgot" && "Reset Password"}
              {view === "forgot_success" && "Check Your Inbox"}
              {view === "reset" && "Set New Password"}
            </h1>
            <p>
              {view === "login" && "Log in to view your tracked deals & alerts."}
              {view === "signup" && "Sign up in seconds to start tracking."}
              {view === "forgot" && "Enter your email address to receive a secure reset link."}
              {view === "forgot_success" && "We've dispatched a password reset link to your email."}
              {view === "reset" && "Choose a new strong password for your account."}
            </p>
          </div>

          {error && <p style={{ color: "var(--danger-muted)", fontSize: "0.9rem", marginBottom: "1rem" }}>{error}</p>}
          {infoMessage && <p style={{ color: "var(--success-mint)", fontSize: "0.9rem", marginBottom: "1rem" }}>{infoMessage}</p>}

          {view === "forgot_success" ? (
            <div style={{ textAlign: "center", padding: "1rem 0" }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
                <Mail size={48} color="var(--rose-dusty)" />
              </div>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", lineHeight: "1.5" }}>
                If an account with <strong>{email}</strong> exists, you will receive an email shortly with instructions to reset your password.
              </p>
              <button
                className="btn-secondary"
                onClick={() => setView("login")}
                style={{ marginTop: "1.5rem", width: "100%" }}
              >
                Back to Log In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {(view === "login" || view === "signup") && (
                <div className="input-group">
                  <label>Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                  />
                </div>
              )}

              {(view === "signup" || view === "forgot") && (
                <div className="input-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              )}

              {(view === "login" || view === "signup" || view === "reset") && (
                <div className="input-group">
                  <label>{view === "reset" ? "New Password" : "Password"}</label>
                  <div className="password-input-wrapper">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="toggle-password-btn"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              )}

              <button type="submit" className="btn-primary" disabled={loading} style={{ width: "100%", marginTop: "1rem" }}>
                {loading ? "Processing…" : (
                  view === "login" ? "Sign In" :
                  view === "signup" ? "Create Account" :
                  view === "forgot" ? "Send Reset Link" :
                  "Update Password"
                )}
              </button>
            </form>
          )}

          <div style={{ marginTop: "1.5rem", display: "flex", flexDirection: "column", gap: "0.75rem", alignItems: "center" }}>
            {view === "login" && (
              <>
                <button className="btn-secondary" onClick={() => setView("signup")} style={{ width: "100%" }}>
                  Need an account? Sign Up
                </button>
                <span
                  style={{ color: "var(--mauve)", cursor: "pointer", fontSize: "0.85rem", fontWeight: "600" }}
                  onClick={() => setView("forgot")}
                >
                  Forgot your password?
                </span>
              </>
            )}

            {view === "signup" && (
              <button className="btn-secondary" onClick={() => setView("login")} style={{ width: "100%" }}>
                Already have an account? Sign In
              </button>
            )}

            {(view === "forgot" || view === "reset") && view !== "forgot_success" && (
              <button className="btn-secondary" onClick={() => setView("login")} style={{ width: "100%" }}>
                Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
