import { useState, useEffect } from "react";
import { api } from "../services/api";

export default function ProductManager() {
  const [products, setProducts] = useState([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [loading, setLoading] = useState(false);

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

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!url || !title) return;
    setLoading(true);
    try {
      await api.trackProduct({
        url,
        title,
        target_price: targetPrice ? parseFloat(targetPrice) : null
      });
      setUrl("");
      setTitle("");
      setTargetPrice("");
      loadProducts();
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="glass-panel" style={{ marginBottom: "2rem" }}>
        <h2>Track New Product</h2>
        <form onSubmit={handleAddProduct}>
          <div className="input-group">
            <input 
              type="url" 
              placeholder="Paste URL here..." 
              value={url} 
              onChange={(e) => setUrl(e.target.value)} 
              required 
            />
          </div>
          <div className="input-group">
            <input 
              type="text" 
              placeholder="Product Title (e.g. AirPods Pro)" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              required 
            />
          </div>
          <div className="input-group">
            <input 
              type="number" 
              placeholder="Target Price (Optional)" 
              value={targetPrice} 
              onChange={(e) => setTargetPrice(e.target.value)} 
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? "Tracking & Scraping..." : "Track Product"}
          </button>
        </form>
      </div>

      <div className="glass-panel">
        <h2>Your Tracked Products</h2>
        {products.length === 0 ? (
          <p className="empty-state">No products tracked yet.</p>
        ) : (
          products.map((p) => {
            const priceDropped = p.current_price < p.initial_price;
            const priceUp = p.current_price > p.initial_price;
            let priceColor = "#10b981"; // green
            if (priceUp) priceColor = "#ef4444"; // red
            if (p.current_price === p.initial_price || !p.initial_price) priceColor = "#f8fafc"; // white

            return (
              <div className="item-card" key={p.id}>
                <div className="item-details">
                  <h3>{p.title}</h3>
                  <p>Starting Price: ${p.initial_price || "..."}</p>
                  {p.target_price && <p>Target Price: ${p.target_price}</p>}
                  <a href={p.url} target="_blank" rel="noreferrer" style={{color: "var(--accent)", fontSize: "0.85rem"}}>View Link</a>
                </div>
                <div className="price-tag" style={{ color: priceColor }}>
                  ${p.current_price || "..."}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
