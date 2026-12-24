"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Link2, DollarSign, FileText } from "lucide-react";
import { api } from "../../../services/api";

export default function TrackPage() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [groupId, setGroupId] = useState("");
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.fetchGroups().then((g) => setGroups(g || [])).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url) return;

    setLoading(true);
    setError(null);

    try {
      const payload = { url };
      if (title.trim()) payload.title = title.trim();
      if (targetPrice) payload.target_price = parseFloat(targetPrice);
      if (groupId) payload.group_id = Number(groupId);

      await api.trackProduct(payload);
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
          {/* Product URL — required */}
          <div className="input-group">
            <label>Product Page URL <span style={{ color: "var(--rose-dusty)" }}>*</span></label>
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

          {/* Title — optional */}
          <div className="input-group">
            <label>
              Product Title <span style={{ color: "var(--text-secondary)", fontWeight: 400 }}>(optional)</span>
            </label>
            <div style={{ position: "relative" }}>
              <FileText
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
                type="text"
                placeholder="e.g. Nike Air Max 90"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ paddingLeft: "2.5rem" }}
              />
            </div>
          </div>

          {/* Target Price — optional */}
          <div className="input-group">
            <label>
              Target Price <span style={{ color: "var(--text-secondary)", fontWeight: 400 }}>(optional — get alerted when price drops below this)</span>
            </label>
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
                min="0"
                placeholder="99.99"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                style={{ paddingLeft: "2.5rem" }}
              />
            </div>
          </div>

          {/* Group — optional */}
          {groups.length > 0 && (
            <div className="input-group">
              <label>
                Group <span style={{ color: "var(--text-secondary)", fontWeight: 400 }}>(optional — item still stays in All Items)</span>
              </label>
              <select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">No Group (All Items only)</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: "100%", marginTop: "1rem" }}
          >
            {loading ? "Adding Product…" : (
              <>
                <Plus size={18} /> Start Tracking
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
