"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Plus, Package, FolderPlus, Folder, ArrowLeft, Trash2, TrendingDown, CheckCircle, RefreshCw } from "lucide-react";
import ProductCard from "../../../components/ProductCard";
import { api } from "../../../services/api";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeTab, setActiveTab] = useState("all"); // 'all' | 'groups'
  const [selectedGroupId, setSelectedGroupId] = useState(null); // null | number
  const [newGroupName, setNewGroupName] = useState("");
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [refreshingPrices, setRefreshingPrices] = useState(false);
  const [refreshNote, setRefreshNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // 'all', 'target_hit'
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

  const handleRefreshPrices = async () => {
    if (refreshingPrices) return;
    setRefreshingPrices(true);
    setRefreshNote("");
    try {
      const res = await api.refreshPrices();
      if (Array.isArray(res?.products)) {
        setProducts(res.products);
      }
      const s = res?.summary;
      if (s) {
        setRefreshNote(`Checked ${s.checked} items · ${s.updated} updated · ${s.drops} drops`);
      }
    } catch (err) {
      setRefreshNote(err.message || "Could not refresh prices right now.");
    } finally {
      setRefreshingPrices(false);
    }
  };

  const handleProductGroupChange = (updatedProduct) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
    );
  };

  const handleGroupCreated = (created) => {
    setGroups((prev) =>
      prev.some((g) => g.id === created.id)
        ? prev
        : [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
    );
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name || creatingGroup) return;
    setCreatingGroup(true);
    try {
      const created = await api.createGroup(name);
      handleGroupCreated(created);
      setNewGroupName("");
      setShowNewGroup(false);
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
        prev.map((p) => {
          const remainingIds = (p.group_ids || (p.group_id ? [p.group_id] : [])).filter((id) => id !== groupId);
          const remainingNames = groups
            .filter((g) => remainingIds.includes(g.id))
            .map((g) => g.name);
          return {
            ...p,
            group_ids: remainingIds,
            group_names: remainingNames,
            group_id: remainingIds[0] ?? null,
            group_name: remainingNames[0] ?? null,
          };
        })
      );
      if (selectedGroupId === groupId) setSelectedGroupId(null);
    } catch (err) {
      console.error("Failed to delete group:", err);
    }
  };

  const getGroupMetrics = (items) => {
    const drops = items.filter(
      (p) => p.initial_price && p.current_price !== null && p.current_price < p.initial_price
    ).length;
    const hits = items.filter(
      (p) => p.target_price && p.current_price !== null && p.current_price <= p.target_price
    ).length;
    const totalCurrent = items.reduce((sum, p) => sum + (p.current_price ?? 0), 0);
    const totalSavings = items.reduce((sum, p) => {
      if (p.initial_price && p.current_price !== null && p.current_price < p.initial_price) {
        return sum + (p.initial_price - p.current_price);
      }
      return sum;
    }, 0);
    const currency = items[0]?.currency_symbol || "Rs";
    return { drops, hits, totalCurrent, totalSavings, currency };
  };

  const selectedGroup =
    activeTab === "groups" && selectedGroupId !== null
      ? groups.find((g) => g.id === selectedGroupId) || null
      : null;

  const productInGroup = (p, gid) =>
    Array.isArray(p.group_ids) ? p.group_ids.includes(gid) : p.group_id === gid;

  const displayedSource =
    activeTab === "groups" && selectedGroup
      ? products.filter((p) => productInGroup(p, selectedGroup.id))
      : products;

  const selectedMetrics = getGroupMetrics(displayedSource);

  // Filter & Search Logic
  let filtered = displayedSource.filter((p) => {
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

  const showProductGrid = activeTab === "all" || selectedGroup !== null;

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h1>Tracked Products</h1>
          <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: "0.9rem" }}>
            {refreshNote || "All items you are currently monitoring across store pages."}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleRefreshPrices}
            disabled={refreshingPrices}
          >
            <RefreshCw size={16} /> {refreshingPrices ? "Checking Prices..." : "Refresh Prices"}
          </button>
          <Link href="/track" className="btn-primary">
            <Plus size={18} /> Track New Product
          </Link>
        </div>
      </div>

      {/* Main 2-Tab Switcher: All Products | Groups */}
      <div className="products-tab-switcher">
        <button
          type="button"
          className={activeTab === "all" ? "btn-primary" : "btn-secondary"}
          style={{ padding: "0.5rem 1.1rem", fontSize: "0.9rem" }}
          onClick={() => {
            setActiveTab("all");
            setSelectedGroupId(null);
          }}
        >
          All Products ({products.length})
        </button>
        <button
          type="button"
          className={activeTab === "groups" ? "btn-primary" : "btn-secondary"}
          style={{ padding: "0.5rem 1.1rem", fontSize: "0.9rem" }}
          onClick={() => setActiveTab("groups")}
        >
          <Folder size={15} /> Groups ({groups.length})
        </button>
      </div>

      {/* GROUPS LIST VIEW (when Groups tab is active and no specific group is opened) */}
      {activeTab === "groups" && !selectedGroup && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Select a group to inspect its prices and drops, or make a new group.
            </p>
            {!showNewGroup && (
              <button type="button" className="btn-primary" onClick={() => setShowNewGroup(true)}>
                <FolderPlus size={16} /> Make a new group
              </button>
            )}
          </div>

          {showNewGroup && (
            <form
              onSubmit={handleCreateGroup}
              className="card-panel"
              style={{ marginBottom: "1.25rem", display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}
            >
              <input
                type="text"
                placeholder="Group name (e.g. Eid Outfit, Desk Setup)"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                maxLength={80}
                autoFocus
                style={{ flex: 1, minWidth: 220 }}
              />
              <button type="submit" className="btn-primary" disabled={creatingGroup}>
                {creatingGroup ? "Creating..." : "Create Group"}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setShowNewGroup(false)}>
                Cancel
              </button>
            </form>
          )}

          {loading ? (
            <div className="products-grid">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-box" style={{ height: 150, borderRadius: 16 }} />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <div className="card-panel empty-state">
              <div className="empty-state-icon"><Folder size={28} /></div>
              <h3>No groups yet</h3>
              <p>Create a group to organize products together and track their combined prices and drops.</p>
              <button type="button" className="btn-primary" onClick={() => setShowNewGroup(true)} style={{ marginTop: "1rem" }}>
                <FolderPlus size={16} /> Make a new group
              </button>
            </div>
          ) : (
            <div className="products-grid">
              {groups.map((g) => {
                const gItems = products.filter((p) => productInGroup(p, g.id));
                const m = getGroupMetrics(gItems);
                return (
                  <div
                    key={g.id}
                    className="card-panel card-3d group-folder-card"
                    onClick={() => setSelectedGroupId(g.id)}
                    style={{ cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1rem" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                          <Folder size={18} color="var(--rose-dusty-dark)" />
                          <h3 style={{ margin: 0, fontSize: "1.1rem" }}>{g.name}</h3>
                        </div>
                        <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                          {gItems.length} {gItems.length === 1 ? "item" : "items"}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="delete-btn-icon"
                        title={`Delete group ${g.name}`}
                        aria-label={`Delete group ${g.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteGroup(g.id);
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--bg-surface-alt)", paddingTop: "0.75rem", fontSize: "0.82rem" }}>
                      <div>
                        <div style={{ color: "var(--text-secondary)" }}>Combined</div>
                        <strong style={{ color: "var(--purple-deep)" }}>{m.currency}{m.totalCurrent.toFixed(2)}</strong>
                      </div>
                      <div>
                        <div style={{ color: "var(--text-secondary)" }}>Drops</div>
                        <strong style={{ color: "var(--success-mint)" }}>{m.drops}</strong>
                      </div>
                      <div>
                        <div style={{ color: "var(--text-secondary)" }}>Targets Hit</div>
                        <strong style={{ color: "var(--purple-deep)" }}>{m.hits}</strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SELECTED GROUP HEADER & SUMMARY */}
      {selectedGroup && (
        <div className="card-panel card-3d" style={{ marginBottom: "1.25rem", padding: "1rem 1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.85rem" }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: "0.35rem 0.75rem", fontSize: "0.82rem" }}
              onClick={() => setSelectedGroupId(null)}
            >
              <ArrowLeft size={14} /> Back to Groups
            </button>
            <button
              type="button"
              className="btn-danger"
              style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
              onClick={() => handleDeleteGroup(selectedGroup.id)}
            >
              Delete Group
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-secondary)", fontWeight: 700 }}>
                Group Overview
              </div>
              <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--purple-deep)" }}>
                {selectedGroup.name} · {displayedSource.length} {displayedSource.length === 1 ? "item" : "items"}
              </div>
            </div>
            <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Combined Current</div>
                <div style={{ fontSize: "1rem", fontWeight: 700, color: "var(--purple-deep)" }}>
                  {selectedMetrics.currency}{selectedMetrics.totalCurrent.toFixed(2)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Price Drops</div>
                <div style={{ fontSize: "1rem", fontWeight: 700, color: "var(--success-mint)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <TrendingDown size={15} /> {selectedMetrics.drops}
                  {selectedMetrics.totalSavings > 0 ? ` (-${selectedMetrics.currency}${selectedMetrics.totalSavings.toFixed(2)})` : ""}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Targets Hit</div>
                <div style={{ fontSize: "1rem", fontWeight: 700, color: "var(--purple-deep)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <CheckCircle size={15} /> {selectedMetrics.hits}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT LIST (All Products OR Selected Group) */}
      {showProductGrid && (
        <>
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
              <p>
                {search
                  ? "No products match your search filter."
                  : selectedGroup
                  ? `No items in "${selectedGroup.name}" yet. Click the three dots (⋮) on any item in All Products to add it here.`
                  : "You are not tracking any products yet."}
              </p>
              {!search && !selectedGroup && (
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
                  onGroupCreated={handleGroupCreated}
                  onDeleteSuccess={handleDeleteProduct}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
