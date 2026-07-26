"use client";

import { useEffect, useState } from "react";
import { Copy, Check, Plus, Tag, Trash2, ExternalLink } from "lucide-react";
import { api } from "../../../services/api";

export default function CodesPage() {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCode, setNewCode] = useState({ brand: "", code: "", discount: "", expiry: "" });

  useEffect(() => {
    loadCodes();
  }, []);

  const loadCodes = async () => {
    try {
      const data = await api.fetchCodes();
      setCodes(data || []);
    } catch (err) {
      console.error("Failed to load codes:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id, codeStr) => {
    navigator.clipboard.writeText(codeStr);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddCode = async (e) => {
    e.preventDefault();
    if (!newCode.brand || !newCode.code) return;

    try {
      const created = await api.saveCode(newCode);
      setCodes((prev) => [created || { ...newCode, id: Date.now() }, ...prev]);
      setShowAddModal(false);
      setNewCode({ brand: "", code: "", discount: "", expiry: "" });
    } catch (err) {
      console.error("Failed to add code:", err);
    }
  };

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h1>Discount Codes</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            Your saved promotional and coupon codes ready to use at checkout.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} /> Add Code
        </button>
      </div>

      {loading ? (
        <div className="codes-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-box" style={{ height: 140, borderRadius: 16 }} />
          ))}
        </div>
      ) : codes.length === 0 ? (
        <div className="card-panel empty-state">
          <div className="empty-state-icon"><Tag size={28} /></div>
          <h3>No discount codes saved</h3>
          <p>Add promo codes to quickly copy them during online checkout.</p>
          <button className="btn-primary" onClick={() => setShowAddModal(true)} style={{ marginTop: "1rem" }}>
            Add Your First Code
          </button>
        </div>
      ) : (
        <div className="codes-grid">
          {codes.map((item) => (
            <div key={item.id} className="card-panel" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <h3 style={{ fontSize: "1.05rem", margin: 0, color: "var(--purple-deep)" }}>
                    {item.brand || item.store_name || "Promo Code"}
                  </h3>
                  {item.discount && (
                    <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--success-mint)", background: "#EDF7F0", padding: "0.2rem 0.5rem", borderRadius: 6 }}>
                      {item.discount}
                    </span>
                  )}
                </div>

                {item.expiry && (
                  <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", margin: "0 0 1rem 0" }}>
                    Expires: {item.expiry}
                  </p>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid var(--border-subtle)" }}>
                <button className="code-pill" onClick={() => handleCopy(item.id, item.code)}>
                  <span>{item.code}</span>
                  {copiedId === item.id ? <Check size={14} color="#7FAE93" /> : <Copy size={14} />}
                </button>

                <span style={{ fontSize: "0.75rem", color: copiedId === item.id ? "var(--success-mint)" : "transparent", fontWeight: 600 }}>
                  Copied!
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for adding code */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: "1rem" }}>Add Discount Code</h2>
            <form onSubmit={handleAddCode}>
              <div className="input-group">
                <label>Brand / Store Name</label>
                <input
                  type="text"
                  placeholder="e.g. Nike, Amazon"
                  value={newCode.brand}
                  onChange={(e) => setNewCode({ ...newCode, brand: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label>Promo Code</label>
                <input
                  type="text"
                  placeholder="e.g. SAVE20"
                  value={newCode.code}
                  onChange={(e) => setNewCode({ ...newCode, code: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label>Discount Amount (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 20% OFF or Rs500"
                  value={newCode.discount}
                  onChange={(e) => setNewCode({ ...newCode, discount: e.target.value })}
                />
              </div>

              <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "1.5rem" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
