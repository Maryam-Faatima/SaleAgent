"use client";

import { useEffect, useState } from "react";
import { api } from "../../../services/api";

export default function DashboardOverview() {
  const [stats, setStats] = useState({ products: 0, codes: 0 });

  useEffect(() => {
    async function loadStats() {
      const p = await api.fetchProducts();
      const c = await api.fetchCodes();
      setStats({ products: p.length, codes: c.length });
    }
    loadStats();
  }, []);

  return (
    <div>
      <h1 className="page-title">Dashboard Overview</h1>
      <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
        <div className="panel" style={{ flex: 1, minWidth: "220px" }}>
          <h2 style={{ color: "var(--text-secondary)", fontSize: "0.95rem", fontWeight: 600 }}>Total Products Tracked</h2>
          <p className="stat-value" style={{ fontSize: "3rem", fontWeight: "700", color: "var(--purple-deep)", margin: 0 }}>
            {stats.products}
          </p>
        </div>
        <div className="panel" style={{ flex: 1, minWidth: "220px" }}>
          <h2 style={{ color: "var(--text-secondary)", fontSize: "0.95rem", fontWeight: 600 }}>Saved Discount Codes</h2>
          <p className="stat-value" style={{ fontSize: "3rem", fontWeight: "700", color: "var(--rose-dusty-dark)", margin: 0 }}>
            {stats.codes}
          </p>
        </div>
      </div>
    </div>
  );
}
