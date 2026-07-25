"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Link2, DollarSign, Tag } from "lucide-react";
import { api } from "../../../services/api";

export default function TrackPage() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url || !targetPrice) return;

    setLoading(true);
    setError(null);

    try {
      await api.createProduct(url, parseFloat(targetPrice));
      router.push("/products");
    } catch (err) {
      console.error("Failed to track product:", err);
      setError(err.message || "Failed to add product for tracking. Please check the URL.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="track-section">
      <div className="page-top-bar">
        <div>
          <h1>Track New Product</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            Paste a product link from any supported store to monitor its price.
          </p>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: "0.85rem 1rem",
            borderRadius: 12,
            marginBottom: "1.25rem",
            fontSize: "0.85rem",
            fontWeight: 600,
            background: "#FDF2F4",
            color: "var(--danger-muted)",
            border: "1px solid #F5C6CB",
          }}
        >
          {error}
        </div>
      )}

      <div className="card-panel">
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Product Page URL</label>
            <div style={{ position: "relative" }}>
              <Link2
                size={18}
                style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-secondary)",
                }}
              />
              <input
                type="url"
                placeholder="https://example.com/product/123"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                style={{ paddingLeft: "2.5rem" }}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label>Target Price ($)</label>
            <div style={{ position: "relative" }}>
              <DollarSign
                size={18}
                style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-secondary)",
                }}
              />
              <input
                type="number"
                step="0.01"
                placeholder="99.99"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                style={{ paddingLeft: "2.5rem" }}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: "100%", marginTop: "1rem" }}
          >
            {loading ? "Adding Product..." : "Start Tracking"}
          </button>
        </form>
      </div>
    </div>
  );
}
