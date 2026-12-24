import { useState, useEffect } from "react";
import { api } from "../services/api";

export default function ProductManager() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await api.fetchProducts();
      setProducts(data);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div>
      <div className="panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <h2>Your Tracked Products</h2>
        </div>
        
        {products.length === 0 ? (
          <p className="empty-state">No products tracked yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {products.map((p) => {
              const priceDropped = p.current_price < p.initial_price;
              const priceUp = p.current_price > p.initial_price;
              let priceColor = "var(--purple-deep)"; // fallback
              if (priceUp) priceColor = "var(--warning-amber)";
              if (priceDropped) priceColor = "var(--success-mint)";

              // Progress toward target: how far current price has fallen from
              // the starting price toward the target price (0–100%).
              const targetHit =
                p.target_price != null &&
                p.current_price != null &&
                p.current_price <= p.target_price;

              let progress = null;
              if (p.target_price != null && p.initial_price != null && p.current_price != null) {
                const span = p.initial_price - p.target_price;
                const covered = p.initial_price - p.current_price;
                progress = span > 0 ? Math.max(0, Math.min(100, (covered / span) * 100)) : targetHit ? 100 : 0;
              }

              return (
                <div className={`item-card${targetHit ? " price-drop" : ""}`} key={p.id}>
                  <div className="item-details" style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                      <h3 style={{ margin: 0 }}>{p.title}</h3>
                      {targetHit && <span className="target-badge">Target hit</span>}
                    </div>
                    <div style={{ display: "flex", gap: "1.5rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                      <p style={{ margin: 0 }}>Starting: <strong>{p.currency_symbol || "Rs"}{p.initial_price || "..."}</strong></p>
                      {p.target_price && <p style={{ margin: 0 }}>Target: <strong>{p.currency_symbol || "Rs"}{p.target_price}</strong></p>}
                    </div>
                    {progress != null && (
                      <div className="progress-track" aria-hidden="true">
                        <div className="progress-fill" style={{ width: `${progress}%` }} />
                      </div>
                    )}
                    {(() => {
                      try {
                        const parsed = new URL(p.url);
                        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
                          return (
                            <a href={parsed.href} target="_blank" rel="noopener noreferrer" className="text-link" style={{ display: "inline-block", marginTop: "0.75rem" }}>
                              Open Product Link →
                            </a>
                          );
                        }
                      } catch {}
                      return null;
                    })()}
                  </div>
                  <div className="price-tag" style={{ color: priceColor }}>
                    {p.currency_symbol || "Rs"}{p.current_price || "..."}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
