import { useState } from "react";
import { api } from "../services/api";

export default function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      if (isLogin) {
        await api.login(username, password);
      } else {
        await api.signup(username, email, password);
      }
      onLogin(); // Trigger parent re-render or redirect
    } catch (err) {
      setError("Invalid credentials or username already taken.");
    }
    
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 style={{ color: "var(--accent)", marginBottom: "0.5rem" }}>SaleAgent</h1>
        <p style={{ color: "var(--text-muted)", marginBottom: "2rem" }}>
          {isLogin ? "Welcome back. Log in to track your prices." : "Create an account to start tracking."}
        </p>

        {error && <p style={{ color: "var(--danger)", fontSize: "0.9rem", marginBottom: "1rem" }}>{error}</p>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Username</label>
            <input 
              type="text" 
              required 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
            />
          </div>
          {!isLogin && (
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
          <div className="input-group">
            <label>Password</label>
            <input 
              type="password" 
              required 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
            />
          </div>
          <button type="submit" disabled={loading} style={{ marginTop: "1rem" }}>
            {loading ? "Processing..." : (isLogin ? "Sign In" : "Sign Up")}
          </button>
        </form>

        <button 
          className="secondary" 
          onClick={() => setIsLogin(!isLogin)}
        >
          {isLogin ? "Need an account? Sign Up" : "Already have an account? Sign In"}
        </button>
      </div>
    </div>
  );
}
