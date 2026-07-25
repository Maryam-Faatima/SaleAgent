"use client";

import { useState } from "react";
import { User, Lock, Mail, Check, Eye, EyeOff } from "lucide-react";
import { api } from "../../../services/api";

export default function ProfilePage() {
  const [passwords, setPasswords] = useState({ current: "", newPass: "", confirm: "" });
  const [showPass, setShowPass] = useState(false);
  const [status, setStatus] = useState(null);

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

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="page-top-bar">
        <div>
          <h1>Account Settings</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            Manage your account security and notification preferences.
          </p>
        </div>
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
