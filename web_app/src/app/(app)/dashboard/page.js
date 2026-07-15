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
      <div style={{ display: "flex", gap: "2rem" }}>
        <div className="panel" style={{ flex: 1 }}>
          <h2 style={{ color: "var(--text-muted)", fontSize: "1rem" }}>Total Products Tracked</h2>
          <p style={{ fontSize: "3rem", fontWeight: "800", color: "var(--accent)", margin: 0 }}>
            {stats.products}
          </p>
        </div>
        <div className="panel" style={{ flex: 1 }}>
          <h2 style={{ color: "var(--text-muted)", fontSize: "1rem" }}>Saved Discount Codes</h2>
          <p style={{ fontSize: "3rem", fontWeight: "800", color: "var(--accent)", margin: 0 }}>
            {stats.codes}
          </p>
        </div>
      </div>
    </div>
  );
}
