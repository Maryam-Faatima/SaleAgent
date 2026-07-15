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
              let priceColor = "var(--accent)"; // fallback
              if (priceUp) priceColor = "var(--danger)";
              if (priceDropped) priceColor = "#10b981"; // green

              return (
                <div className="item-card" key={p.id}>
                  <div className="item-details">
                    <h3>{p.title}</h3>
                    <div style={{ display: "flex", gap: "1.5rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                      <p style={{ margin: 0 }}>Starting: <strong>${p.initial_price || "..."}</strong></p>
                      {p.target_price && <p style={{ margin: 0 }}>Target: <strong>${p.target_price}</strong></p>}
                    </div>
                    <a href={p.url} target="_blank" rel="noreferrer" className="text-link" style={{ display: "inline-block", marginTop: "0.75rem" }}>
                      Open Product Link →
                    </a>
                  </div>
                  <div className="price-tag" style={{ color: priceColor }}>
                    ${p.current_price || "..."}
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
