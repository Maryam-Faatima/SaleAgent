"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, Tag, Bell, TrendingDown, Plus, Sparkles } from "lucide-react";
import { api } from "../../../services/api";

export default function DashboardPage() {
  const [stats, setStats] = useState({ products: 0, codes: 0, notifications: 0 });
  const [recentProducts, setRecentProducts] = useState([]);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [prods, codes, notifs] = await Promise.all([
          api.fetchProducts().catch(() => []),
          api.fetchCodes().catch(() => []),
          api.fetchNotifications().catch(() => []),
        ]);

        setStats({
          products: prods.length,
          codes: codes.length,
          notifications: notifs.length,
        });
        setRecentProducts(prods.slice(0, 4));
        setRecentNotifications(notifs.slice(0, 5));
      } catch (err) {
        console.error("Dashboard error:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h1>Dashboard</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            Overview of your tracked items and price activity.
          </p>
        </div>
        <Link href="/track" className="btn-primary">
          <Plus size={18} /> Track New Product
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Package size={22} />
          </div>
          <div className="stat-info">
            <div className="stat-label">Tracked Items</div>
            <div className="stat-value tabular-nums">{loading ? "-" : stats.products}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Tag size={22} />
          </div>
          <div className="stat-info">
            <div className="stat-label">Promo Codes</div>
            <div className="stat-value tabular-nums">{loading ? "-" : stats.codes}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Bell size={22} />
          </div>
          <div className="stat-info">
            <div className="stat-label">Alerts Sent</div>
            <div className="stat-value tabular-nums">{loading ? "-" : stats.notifications}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <TrendingDown size={22} />
          </div>
          <div className="stat-info">
            <div className="stat-label">Price Drops</div>
            <div className="stat-value tabular-nums">{loading ? "-" : recentNotifications.length}</div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="dashboard-two-col">
        {/* Recent Products */}
        <div className="card-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "1.1rem", margin: 0 }}>Recent Products</h2>
            <Link href="/products" style={{ color: "var(--purple-deep)", fontSize: "0.85rem", fontWeight: 600, textDecoration: "none" }}>
              View All &rarr;
            </Link>
          </div>

          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div className="skeleton-box" style={{ height: 60 }} />
              <div className="skeleton-box" style={{ height: 60 }} />
            </div>
          ) : recentProducts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Package size={28} /></div>
              <h3>No products tracked yet</h3>
              <p>Start tracking prices by pasting a product URL.</p>
              <Link href="/track" className="btn-primary" style={{ marginTop: "1rem", display: "inline-flex" }}>
                Track First Product
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {recentProducts.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.75rem 0.85rem",
                    borderRadius: 12,
                    background: "var(--bg-base)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1, paddingRight: "0.5rem" }}>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {p.title || p.url}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      Target: {p.currency_symbol || "Rs"}{p.target_price}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <span className="price-current tabular-nums" style={{ fontSize: "1rem" }}>
                      {p.currency_symbol || "Rs"}{p.current_price || p.target_price}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity / Notifications */}
        <div className="card-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "1.1rem", margin: 0 }}>Recent Activity</h2>
            <Link href="/notifications" style={{ color: "var(--purple-deep)", fontSize: "0.85rem", fontWeight: 600, textDecoration: "none" }}>
              View Notifications &rarr;
            </Link>
          </div>

          {loading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div className="skeleton-box" style={{ height: 50 }} />
              <div className="skeleton-box" style={{ height: 50 }} />
            </div>
          ) : recentNotifications.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Bell size={28} /></div>
              <h3>No recent activity</h3>
              <p>When prices drop or notifications trigger, they will appear here.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {recentNotifications.map((n) => (
                <div key={n.id} className="notification-item">
                  <div className="notification-icon-circle">
                    <Sparkles size={18} />
                  </div>
                  <div className="notification-body">
                    <div className="notif-title">{n.title || "Price Alert"}</div>
                    <div className="notif-detail">{n.message || n.detail}</div>
                  </div>
                  <div className="notification-time">
                    {n.created_at ? new Date(n.created_at).toLocaleDateString() : "Recently"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
