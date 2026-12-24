"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, CheckCircle2, Trash2, KeyRound, Star, RefreshCw } from "lucide-react";
import { api } from "../../../services/api";

export default function AdminFeedbackPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [needsKey, setNeedsKey] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const [error, setError] = useState("");

  const loadFeedback = async (key = adminKey) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.fetchAdminFeedback(key);
      setItems(data || []);
      setNeedsKey(false);
    } catch (err) {
      setNeedsKey(true);
      if (key) setError(err.message || "Invalid admin key or unauthorized account.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback("");
  }, []);

  const handleUnlock = (e) => {
    e.preventDefault();
    loadFeedback(adminKey);
  };

  const handleResolve = async (id) => {
    try {
      const updated = await api.resolveAdminFeedback(id, adminKey);
      setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteAdminFeedback(id, adminKey);
      setItems((prev) => prev.filter((it) => it.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ maxWidth: 880 }}>
      <div className="page-top-bar">
        <div>
          <h1 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <ShieldCheck size={24} color="var(--rose-dusty)" /> Admin Feedback Portal
          </h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            View, resolve, and manage feedback submitted by SalePop users.
          </p>
        </div>
        {!needsKey && (
          <button type="button" className="btn-secondary" onClick={() => loadFeedback(adminKey)}>
            <RefreshCw size={15} /> Refresh
          </button>
        )}
      </div>

      {error && (
        <div style={{ padding: "0.85rem 1rem", borderRadius: 12, marginBottom: "1rem", background: "#FDF2F4", color: "var(--danger-muted)", fontSize: "0.85rem", fontWeight: 600 }}>
          {error}
        </div>
      )}

      {needsKey ? (
        <div className="card-panel card-3d" style={{ maxWidth: 460 }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <KeyRound size={18} color="var(--rose-dusty)" /> Admin Verification
          </h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", lineHeight: 1.5 }}>
            Sign in with your admin email (<code>maryam.faatim4@gmail.com</code>) or enter your <code>ADMIN_KEY</code> configured on Render.
          </p>
          <form onSubmit={handleUnlock} style={{ display: "flex", gap: "0.5rem", marginTop: "1rem" }}>
            <input
              type="password"
              placeholder="Enter ADMIN_KEY..."
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary">Unlock</button>
          </form>
        </div>
      ) : loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <div className="skeleton-box" style={{ height: 110, borderRadius: 16 }} />
          <div className="skeleton-box" style={{ height: 110, borderRadius: 16 }} />
        </div>
      ) : items.length === 0 ? (
        <div className="card-panel empty-state">
          <h3>No feedback yet</h3>
          <p>User feedback submitted from the web or mobile app will appear here.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {items.map((item) => (
            <div key={item.id} className="card-panel card-3d" style={{ opacity: item.is_resolved ? 0.72 : 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <div>
                  <span style={{ fontSize: "0.72rem", fontWeight: 800, textTransform: "uppercase", padding: "0.2rem 0.55rem", borderRadius: 999, background: "var(--bg-surface-alt)", color: "var(--purple-deep)", marginRight: "0.5rem" }}>
                    {item.category}
                  </span>
                  {item.is_resolved && (
                    <span style={{ fontSize: "0.72rem", fontWeight: 800, padding: "0.2rem 0.55rem", borderRadius: 999, background: "#EDF7F0", color: "var(--success-mint)" }}>
                      Resolved
                    </span>
                  )}
                  <div style={{ fontWeight: 700, marginTop: "0.4rem", color: "var(--purple-deep)" }}>
                    {item.username} <span style={{ fontWeight: 400, color: "var(--text-secondary)", fontSize: "0.85rem" }}>({item.email})</span>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  {item.rating && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.2rem", fontWeight: 700, fontSize: "0.85rem", color: "#e5a93b" }}>
                      <Star size={14} fill="#e5a93b" /> {item.rating}/5
                    </span>
                  )}
                  {!item.is_resolved && (
                    <button type="button" className="btn-secondary" style={{ padding: "0.3rem 0.65rem", fontSize: "0.78rem" }} onClick={() => handleResolve(item.id)}>
                      <CheckCircle2 size={14} /> Resolve
                    </button>
                  )}
                  <button type="button" className="delete-btn-icon" onClick={() => handleDelete(item.id)} title="Delete feedback">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <p style={{ margin: "0.5rem 0", color: "var(--text-primary)", fontSize: "0.92rem", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
                {item.message}
              </p>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                {item.created_at ? new Date(item.created_at).toLocaleString() : ""}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
