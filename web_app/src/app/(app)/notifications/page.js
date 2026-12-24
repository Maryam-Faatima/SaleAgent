"use client";

import { useEffect, useState } from "react";
import { Bell, Sparkles, TrendingDown, Clock, Check } from "lucide-react";
import { api } from "../../../services/api";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadNotifications() {
      try {
        const data = await api.fetchNotifications();
        setNotifications(data || []);
      } catch (err) {
        console.error("Failed to load notifications:", err);
      } finally {
        setLoading(false);
      }
    }
    loadNotifications();
  }, []);

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h1>Notifications</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            Alerts and price updates for your tracked items.
          </p>
        </div>
      </div>

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <div className="skeleton-box" style={{ height: 70, borderRadius: 12 }} />
          <div className="skeleton-box" style={{ height: 70, borderRadius: 12 }} />
          <div className="skeleton-box" style={{ height: 70, borderRadius: 12 }} />
        </div>
      ) : notifications.length === 0 ? (
        <div className="card-panel empty-state">
          <div className="empty-state-icon"><Bell size={28} /></div>
          <h3>No notifications yet</h3>
          <p>We will alert you here and via email whenever a product price drops to your target.</p>
        </div>
      ) : (
        <div>
          <div className="notification-group">
            <div className="notification-group-title">Recent Alerts</div>
            {notifications.map((item) => (
              <div key={item.id} className="notification-item">
                <div className="notification-icon-circle">
                  <TrendingDown size={18} color="var(--success-mint)" />
                </div>

                <div className="notification-body">
                  <div className="notif-title">
                    {item.title || "Price Drop Alert"}
                  </div>
                  <div className="notif-detail">
                    {item.body || item.message || item.detail || "Price dropped to your target."}
                  </div>

                  {item.price_change && (
                    <div style={{ marginTop: "0.4rem" }}>
                      <span className="price-chip drop">
                        <TrendingDown size={12} /> {item.price_change}
                      </span>
                    </div>
                  )}
                </div>

                <div className="notification-time">
                  {item.created_at ? new Date(item.created_at).toLocaleDateString() : "Just now"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
