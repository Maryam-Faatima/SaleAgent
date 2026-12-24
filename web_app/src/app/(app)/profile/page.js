"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Eye, EyeOff, MessageSquareHeart, ShieldCheck, Star, Send } from "lucide-react";
import { api } from "../../../services/api";

export default function ProfilePage() {
  const [passwords, setPasswords] = useState({ current: "", newPass: "", confirm: "" });
  const [showPass, setShowPass] = useState(false);
  const [status, setStatus] = useState(null);

  // Feedback state
  const [category, setCategory] = useState("feature");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [sendingFb, setSendingFb] = useState(false);
  const [fbStatus, setFbStatus] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    api.checkAdmin().then((r) => setIsAdmin(Boolean(r?.is_admin))).catch(() => {});
  }, []);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPass !== passwords.confirm) {
      setStatus({ type: "error", msg: "New passwords do not match." });
      return;
    }
    try {
      await api.changePassword(passwords.current, passwords.newPass);
      setStatus({ type: "success", msg: "Password updated successfully!" });
      setPasswords({ current: "", newPass: "", confirm: "" });
    } catch (err) {
      setStatus({ type: "error", msg: err.message || "Failed to update password." });
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || sendingFb) return;
    setSendingFb(true);
    setFbStatus(null);
    try {
      await api.submitFeedback({ category, rating, message: message.trim() });
      setFbStatus({ type: "success", msg: "Thank you! Your feedback has been sent to the creator." });
      setMessage("");
    } catch (err) {
      setFbStatus({ type: "error", msg: err.message || "Failed to send feedback." });
    } finally {
      setSendingFb(false);
    }
  };

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="page-top-bar">
        <div>
          <h1>Account &amp; Feedback</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            Manage your security, share feedback, or access the admin portal.
          </p>
        </div>
        <Link href="/admin" className="btn-secondary" style={{ fontSize: "0.85rem", padding: "0.45rem 0.9rem" }}>
          <ShieldCheck size={16} /> {isAdmin ? "Admin Feedback Portal" : "Admin Portal"}
        </Link>
      </div>

      {/* Send Feedback Section */}
      <div className="profile-section card-3d" style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <MessageSquareHeart size={20} color="var(--rose-dusty)" /> Send Feedback
        </h2>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", marginBottom: "1rem" }}>
          Spot a store that isn&apos;t scraping right or have an idea? Send it directly to Maryam&apos;s admin inbox.
        </p>

        {fbStatus && (
          <div
            style={{
              padding: "0.75rem 1rem",
              borderRadius: 12,
              marginBottom: "1rem",
              fontSize: "0.85rem",
              fontWeight: 600,
              background: fbStatus.type === "success" ? "#EDF7F0" : "#FDF2F4",
              color: fbStatus.type === "success" ? "var(--success-mint)" : "var(--danger-muted)",
            }}
          >
            {fbStatus.msg}
          </div>
        )}

        <form onSubmit={handleFeedbackSubmit}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem", marginBottom: "0.85rem" }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="feature">Feature Idea</option>
                <option value="bug">Bug Report</option>
                <option value="scraper">Store Scraping Issue</option>
                <option value="general">General Feedback</option>
              </select>
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Rating</label>
              <div style={{ display: "flex", gap: "0.35rem", paddingTop: "0.45rem" }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`Rate ${n} stars`}
                    style={{
                      background: "transparent",
                      border: "none",
                      padding: 2,
                      cursor: "pointer",
                      color: n <= rating ? "#e5a93b" : "var(--border-subtle)",
                    }}
                  >
                    <Star size={22} fill={n <= rating ? "#e5a93b" : "none"} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="input-group">
            <label>Message</label>
            <textarea
              rows={4}
              placeholder="Tell us what you think or paste a store URL that needs attention..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={sendingFb}>
            <Send size={15} /> {sendingFb ? "Sending..." : "Send Feedback"}
          </button>
        </form>
      </div>

      {status && (
        <div
          style={{
            padding: "0.85rem 1rem",
            borderRadius: 12,
            marginBottom: "1.25rem",
            fontSize: "0.85rem",
            fontWeight: 600,
            background: status.type === "success" ? "#EDF7F0" : "#FDF2F4",
            color: status.type === "success" ? "var(--success-mint)" : "var(--danger-muted)",
            border: `1px solid ${status.type === "success" ? "#C6E6D1" : "#F5C6CB"}`,
          }}
        >
          {status.msg}
        </div>
      )}

      <div className="profile-section">
        <h2>Security Settings</h2>
        <form onSubmit={handlePasswordChange}>
          <div className="input-group">
            <label>Current Password</label>
            <div className="password-input-wrapper">
              <input
                type={showPass ? "text" : "password"}
                value={passwords.current}
                onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                required
              />
              <button
                type="button"
                className="toggle-password-btn"
                onClick={() => setShowPass(!showPass)}
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="input-group">
            <label>New Password</label>
            <div className="password-input-wrapper">
              <input
                type={showPass ? "text" : "password"}
                value={passwords.newPass}
                onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label>Confirm New Password</label>
            <div className="password-input-wrapper">
              <input
                type={showPass ? "text" : "password"}
                value={passwords.confirm}
                onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: "0.5rem" }}>
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
