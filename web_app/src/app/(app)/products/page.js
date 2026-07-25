"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Filter, Plus, Package } from "lucide-react";
import ProductCard from "../../../components/ProductCard";
import { api } from "../../../services/api";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // 'all', 'target_hit', 'active'
  const [sort, setSort] = useState("newest"); // 'newest', 'price_low', 'price_high'

  const loadProducts = async () => {
    try {
      const data = await api.fetchProducts();
      setProducts(data || []);
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleDeleteProduct = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  // Filter & Search Logic
  let filtered = products.filter((p) => {
    const titleMatch = (p.title || p.url || "").toLowerCase().includes(search.toLowerCase());
    if (!titleMatch) return false;

    if (filter === "target_hit") {
      return (p.current_price || p.target_price) <= p.target_price;
    }
    return true;
  });

  // Sorting
  filtered.sort((a, b) => {
    if (sort === "price_low") return (a.current_price || a.target_price) - (b.current_price || b.target_price);
    if (sort === "price_high") return (b.current_price || b.target_price) - (a.current_price || a.target_price);
    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h1>Tracked Products</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            All items you are currently monitoring across store pages.
          </p>
        </div>
        <Link href="/track" className="btn-primary">
          <Plus size={18} /> Track New Product
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div
        style={{
          display: "flex",
          gap: "0.75rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <Search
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
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: "2.5rem" }}
          />
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ width: "auto" }}>
            <option value="all">All Products</option>
            <option value="target_hit">Target Met</option>
          </select>

          <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: "auto" }}>
            <option value="newest">Sort: Newest</option>
            <option value="price_low">Price: Low to High</option>
            <option value="price_high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Product List Grid */}
      {loading ? (
        <div className="products-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-box" style={{ height: 220, borderRadius: 16 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-panel empty-state">
          <div className="empty-state-icon"><Package size={28} /></div>
          <h3>No products found</h3>
          <p>{search ? "No products match your search filter." : "You are not tracking any products yet."}</p>
          {!search && (
            <Link href="/track" className="btn-primary" style={{ marginTop: "1rem", display: "inline-flex" }}>
              Add Your First Product
            </Link>
          )}
        </div>
      ) : (
        <div className="products-grid">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} onDeleteSuccess={handleDeleteProduct} />
          ))}
        </div>
      )}
    </div>
  );
}
