"use client";

import { useState, useEffect } from "react";
import { api } from "../../../services/api";
import { useRouter } from "next/navigation";

export default function TrackNewPage() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!url || !title) return;
    setLoading(true);
    setMessage(null);
    try {
      await api.trackProduct({
        url,
        title,
        target_price: targetPrice ? parseFloat(targetPrice) : null
      });
      setUrl("");
      setTitle("");
      setTargetPrice("");
      setMessage({ type: "success", text: "Product successfully tracked!" });
      setTimeout(() => {
        router.push("/products");
      }, 1500);
    } catch (e) {
      console.error(e);
      setMessage({ type: "error", text: "Failed to track product. Please check the URL and try again." });
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto" }}>
      <h1 className="page-title">Track New Product</h1>
      
      <div className="panel">
        <h2>Product Details</h2>
        {message && (
          <div className={`message ${message.type}`} style={{
            padding: "1rem",
            borderRadius: "8px",
            marginBottom: "1.5rem",
            fontSize: "0.95rem",
            backgroundColor: message.type === "success" ? "rgba(127, 174, 147, 0.15)" : "rgba(184, 92, 107, 0.14)",
            color: message.type === "success" ? "var(--success-mint)" : "var(--danger-muted)",
            border: `1px solid ${message.type === "success" ? "var(--success-mint)" : "var(--danger-muted)"}`
          }}>
            {message.text}
          </div>
        )}
        <form onSubmit={handleAddProduct}>
          <div className="input-group">
            <label>Product URL</label>
            <input 
              type="url" 
              placeholder="https://example.com/product/..." 
              value={url} 
              onChange={(e) => setUrl(e.target.value)} 
              required 
            />
          </div>
          <div className="input-group">
            <label>Custom Title</label>
            <input 
              type="text" 
              placeholder="e.g. AirPods Pro" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              required 
            />
          </div>
          <div className="input-group">
            <label>Target Price ($)</label>
            <input 
              type="number" 
              placeholder="We will alert you at or below this price" 
              value={targetPrice} 
              onChange={(e) => setTargetPrice(e.target.value)} 
            />
          </div>
          <button type="submit" disabled={loading} style={{ marginTop: "1rem" }}>
            {loading ? "Tracking & Scraping..." : "Start Tracking Product"}
          </button>
        </form>
      </div>
    </div>
  );
}
