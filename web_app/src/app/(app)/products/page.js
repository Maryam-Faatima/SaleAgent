"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Plus, Package, FolderPlus, X, TrendingDown, CheckCircle } from "lucide-react";
import ProductCard from "../../../components/ProductCard";
import { api } from "../../../services/api";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState("all"); // 'all' | number
  const [newGroupName, setNewGroupName] = useState("");
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // 'all', 'target_hit', 'active'
  const [sort, setSort] = useState("newest"); // 'newest', 'price_low', 'price_high'

  const loadData = async () => {
    try {
      const [prods, grps] = await Promise.all([
        api.fetchProducts(),
        api.fetchGroups(),
      ]);
      setProducts(prods || []);
      setGroups(grps || []);
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteProduct = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleProductGroupChange = (updatedProduct) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
    );
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name || creatingGroup) return;
    setCreatingGroup(true);
    try {
      const created = await api.createGroup(name);
      setGroups((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewGroupName("");
      setShowNewGroup(false);
      setSelectedGroupId(created.id);
    } catch (err) {
      console.error("Failed to create group:", err);
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleDeleteGroup = async (groupId) => {
    try {
      await api.deleteGroup(groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      setProducts((prev) =>
        prev.map((p) => (p.group_id === groupId ? { ...p, group_id: null, group_name: null } : p))
      );
      if (selectedGroupId === groupId) setSelectedGroupId("all");
    } catch (err) {
      console.error("Failed to delete group:", err);
    }
  };

  // Products in selected group (or all items)
  const groupProducts = selectedGroupId === "all"
    ? products
    : products.filter((p) => p.group_id === selectedGroupId);

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) || null;
  const groupDropCount = groupProducts.filter(
    (p) => p.initial_price && p.current_price !== null && p.current_price < p.initial_price
  ).length;
  const groupTargetHits = groupProducts.filter(
    (p) => p.target_price && p.current_price !== null && p.current_price <= p.target_price
  ).length;
  const groupTotalCurrent = groupProducts.reduce(
    (sum, p) => sum + (p.current_price ?? 0),
    0
  );
  const groupTotalSavings = groupProducts.reduce((sum, p) => {
    if (p.initial_price && p.current_price !== null && p.current_price < p.initial_price) {
      return sum + (p.initial_price - p.current_price);
    }
    return sum;
  }, 0);
  const groupCurrency = groupProducts[0]?.currency_symbol || "Rs";

  // Filter & Search Logic
  let filtered = groupProducts.filter((p) => {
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

      {/* Group Tabs + Create Group */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: "1rem",
        }}
      >
        <button
          type="button"
          className={selectedGroupId === "all" ? "btn-primary" : "btn-secondary"}
          style={{ padding: "0.45rem 0.9rem", fontSize: "0.85rem" }}
          onClick={() => setSelectedGroupId("all")}
        >
          All Items ({products.length})
        </button>

        {groups.map((g) => {
          const count = products.filter((p) => p.group_id === g.id).length;
          const active = selectedGroupId === g.id;
          return (
            <div
              key={g.id}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              <button
                type="button"
                className={active ? "btn-primary" : "btn-secondary"}
                style={{ padding: "0.45rem 0.85rem", fontSize: "0.85rem" }}
                onClick={() => setSelectedGroupId(g.id)}
              >
                {g.name} ({count})
              </button>
              <button
                type="button"
                onClick={() => handleDeleteGroup(g.id)}
                title={`Delete group ${g.name}`}
                aria-label={`Delete group ${g.name}`}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--text-secondary)",
                  padding: "0.2rem",
                  display: "inline-flex",
                }}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}

        {showNewGroup ? (
          <form onSubmit={handleCreateGroup} style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center" }}>
            <input
              type="text"
              placeholder="Group name (e.g. Eid Outfit)"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              maxLength={80}
              autoFocus
              style={{ width: 200, padding: "0.4rem 0.7rem", fontSize: "0.85rem" }}
            />
            <button type="submit" className="btn-primary" disabled={creatingGroup} style={{ padding: "0.4rem 0.75rem", fontSize: "0.82rem" }}>
              Add
            </button>
            <button type="button" className="btn-secondary" onClick={() => setShowNewGroup(false)} style={{ padding: "0.4rem 0.6rem", fontSize: "0.82rem" }}>
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: "0.45rem 0.85rem", fontSize: "0.85rem" }}
            onClick={() => setShowNewGroup(true)}
          >
            <FolderPlus size={15} /> New Group
          </button>
        )}
      </div>

      {/* Group Prices & Drops Summary Banner */}
      {selectedGroup && (
        <div
          className="card-panel"
          style={{
            marginBottom: "1.25rem",
            padding: "1rem 1.25rem",
            display: "flex",
            flexWrap: "wrap",
            gap: "1.5rem",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-secondary)", fontWeight: 700 }}>
              Group Overview
            </div>
            <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--purple-deep)" }}>
              {selectedGroup.name} · {groupProducts.length} {groupProducts.length === 1 ? "item" : "items"}
            </div>
          </div>
          <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Combined Current</div>
              <div style={{ fontSize: "1rem", fontWeight: 700, color: "var(--purple-deep)" }}>
                {groupCurrency}{groupTotalCurrent.toFixed(2)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Price Drops</div>
              <div style={{ fontSize: "1rem", fontWeight: 700, color: "var(--success-mint)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <TrendingDown size={15} /> {groupDropCount}
                {groupTotalSavings > 0 ? ` (-${groupCurrency}${groupTotalSavings.toFixed(2)})` : ""}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Targets Hit</div>
              <div style={{ fontSize: "1rem", fontWeight: 700, color: "var(--purple-deep)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <CheckCircle size={15} /> {groupTargetHits}
              </div>
            </div>
          </div>
        </div>
      )}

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
          <p>{search ? "No products match your search filter." : selectedGroup ? `No items in "${selectedGroup.name}" yet. Assign items from All Items or track a new one.` : "You are not tracking any products yet."}</p>
          {!search && (
            <Link href="/track" className="btn-primary" style={{ marginTop: "1rem", display: "inline-flex" }}>
              Add Your First Product
            </Link>
          )}
        </div>
      ) : (
        <div className="products-grid">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              groups={groups}
              onGroupChange={handleProductGroupChange}
              onDeleteSuccess={handleDeleteProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
}
