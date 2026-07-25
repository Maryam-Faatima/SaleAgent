import { useState, useEffect } from "react";
import { api } from "../services/api";

export default function Auth({ onLogin }) {
  const [view, setView] = useState("login"); // 'login' | 'signup' | 'forgot' | 'reset'
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  useEffect(() => {
    // Check if we have a reset token in the URL params
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("reset_token");
      if (token) {
        setResetToken(token);
        setView("reset");
      }
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setLoading(true);
    
    try {
      if (view === "login") {
        await api.login(username, password);
        onLogin();
      } else if (view === "signup") {
        await api.signup(username, email, password);
        onLogin();
      } else if (view === "forgot") {
        await api.forgotPassword(email);
        setInfoMessage("Reset link has been sent to your email!");
      } else if (view === "reset") {
        await api.resetPassword(resetToken, password);
        setInfoMessage("Password successfully updated. You can now login!");
        setTimeout(() => {
          setView("login");
          setPassword("");
        }, 2000);
      }
    } catch (err) {
      setError(err.message || "An error occurred. Please try again.");
    }
    
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <aside className="auth-hero">
        <span className="auth-hero-kicker">SaleAgent</span>
        <div>
          <h2 className="auth-hero-title">Did my price drop yet?</h2>
          <p className="auth-hero-copy">
            Your quiet, premium deal concierge. Track prices, save codes, and get pinged the
            moment your target hits.
          </p>
        </div>
        <p className="auth-hero-foot">Track deals. Save money. Stay effortless.</p>
      </aside>

      <div className="auth-form-side">
        <div className="auth-card">
          <h1 style={{ color: "var(--purple-deep)", marginBottom: "0.5rem" }}>SaleAgent</h1>
          <p style={{ color: "var(--text-secondary)", marginBottom: "2rem" }}>
            {view === "login" && "Welcome back. Log in to track your prices."}
            {view === "signup" && "Create an account to start tracking."}
            {view === "forgot" && "Enter your email to request a reset link."}
            {view === "reset" && "Create a new strong password."}
          </p>

          {error && <p style={{ color: "var(--danger-muted)", fontSize: "0.9rem", marginBottom: "1rem" }}>{error}</p>}
          {infoMessage && <p style={{ color: "var(--success-mint)", fontSize: "0.9rem", marginBottom: "1rem" }}>{infoMessage}</p>}

        <form onSubmit={handleSubmit}>
          {(view === "login" || view === "signup") && (
            <div className="input-group">
              <label>Username</label>
              <input 
                type="text" 
                required 
                value={username} 
                onChange={(e) => setUsername(e.target.value)} 
              />
            </div>
          )}

          {(view === "signup" || view === "forgot") && (
            <div className="input-group">
              <label>Email</label>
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
              <input 
                type="password" 
                required 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
              />
            </div>
          )}

          <button type="submit" disabled={loading} style={{ marginTop: "1rem" }}>
            {loading ? "Processing..." : (
              view === "login" ? "Sign In" : 
              view === "signup" ? "Sign Up" : 
              view === "forgot" ? "Send Reset Link" : 
              "Update Password"
            )}
          </button>
        </form>

        <div style={{ marginTop: "1.5rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {view === "login" && (
            <>
              <button className="secondary" onClick={() => setView("signup")}>
                Need an account? Sign Up
              </button>
              <span 
                className="text-link" 
                style={{ cursor: "pointer", fontSize: "0.85rem" }} 
                onClick={() => setView("forgot")}
              >
                Forgot your password?
              </span>
            </>
          )}

          {view === "signup" && (
            <button className="secondary" onClick={() => setView("login")}>
              Already have an account? Sign In
            </button>
          )}

            {(view === "forgot" || view === "reset") && (
              <button className="secondary" onClick={() => { setView("login"); setError(""); setInfoMessage(""); }}>
                Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
