import { useState, useEffect, useRef } from "react";
import { Trash2, RotateCcw, ShoppingBag, CheckCircle, ExternalLink, MoreVertical, Folder, FolderPlus, FolderMinus, Check, X, ChevronRight, ChevronDown } from "lucide-react";
import { api } from "../services/api";

export default function ProductCard({ product, onDeleteSuccess, groups = [], onGroupChange, onGroupCreated }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [updatingGroup, setUpdatingGroup] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedSection, setExpandedSection] = useState(null); // null | 'add' | 'remove'
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const menuRef = useRef(null);

  const memberIds = Array.isArray(product.group_ids)
    ? product.group_ids
    : product.group_id
    ? [product.group_id]
    : [];
  const memberNames = Array.isArray(product.group_names)
    ? product.group_names
    : product.group_name
    ? [product.group_name]
    : [];
  const memberGroups = groups.filter((g) => memberIds.includes(g.id));

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
        setExpandedSection(null);
        setCreatingGroup(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const handleGroupAction = async (nextGroupId, action = "add") => {
    setUpdatingGroup(true);
    try {
      const updated = await api.assignProductGroup(product.id, nextGroupId, action);
      if (onGroupChange) onGroupChange(updated);
      setMenuOpen(false);
      setExpandedSection(null);
      setCreatingGroup(false);
    } catch (err) {
      console.error("Failed to update group:", err);
    } finally {
      setUpdatingGroup(false);
    }
  };

  const handleCreateAndAssign = async (e) => {
    e.preventDefault();
    const trimmed = newGroupName.trim();
    if (!trimmed || updatingGroup) return;
    setUpdatingGroup(true);
    try {
      const created = await api.createGroup(trimmed);
      if (onGroupCreated) onGroupCreated(created);
      const updated = await api.assignProductGroup(product.id, created.id, "add");
      if (onGroupChange) onGroupChange(updated);
      setNewGroupName("");
      setCreatingGroup(false);
      setExpandedSection(null);
      setMenuOpen(false);
    } catch (err) {
      console.error("Failed to create group:", err);
    } finally {
      setUpdatingGroup(false);
    }
  };

  const imageUrl = !imgError ? (product.image_url || null) : null;
  const originalPrice = product.initial_price || product.original_price || null;
  const currentPrice = product.current_price ?? originalPrice ?? null;
  const targetPrice = product.target_price || null;

  const isPriceDropped = originalPrice && currentPrice !== null && currentPrice < originalPrice;
  const isTargetHit = targetPrice && currentPrice !== null && currentPrice <= targetPrice;

  // Calculate target proximity progress percentage (0–100)
  let progressPercent = 0;
  if (targetPrice && originalPrice && originalPrice > targetPrice) {
    const totalDiff = originalPrice - targetPrice;
    const currentDiff = originalPrice - (currentPrice ?? originalPrice);
    progressPercent = Math.min(100, Math.max(0, Math.round((currentDiff / totalDiff) * 100)));
  } else if (isTargetHit) {
    progressPercent = 100;
  }

  const handleConfirmDelete = () => {
    setConfirmingDelete(false);
    setUndoing(true);

    const timer = setTimeout(async () => {
      try {
        await api.deleteProduct(product.id);
        if (onDeleteSuccess) onDeleteSuccess(product.id);
      } catch (err) {
        console.error("Failed to delete product:", err);
      }
    }, 4000);

    // Save timer ID for undo cancellation
    product._undoTimer = timer;
  };

  const handleCancelUndo = () => {
    if (product._undoTimer) clearTimeout(product._undoTimer);
    setUndoing(false);
  };

  if (undoing) {
    return (
      <div
        className="product-card"
        style={{
          background: "var(--bg-surface-alt)",
          justifyContent: "center",
          alignItems: "center",
          textAlign: "center",
          minHeight: 160,
        }}
      >
        <p style={{ margin: "0 0 0.75rem 0", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
          Product scheduled for removal…
        </p>
        <button
          className="btn-secondary"
          onClick={handleCancelUndo}
          style={{ padding: "0.4rem 1rem", fontSize: "0.85rem", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
        >
          <RotateCcw size={14} /> Undo Removal
        </button>
      </div>
    );
  }

  const symbol = product.currency_symbol || "Rs";
  const safeHref = (() => {
    try {
      const parsed = new URL(product.url);
      return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
    } catch {
      return null;
    }
  })();

  return (
    <>
    <div
      className={`product-card card-3d ${isTargetHit ? "target-hit" : ""}`}
      onClick={() => setDetailOpen(true)}
      style={{ cursor: "pointer" }}
    >
      {/* Top Bar: Group Name (only if assigned) + 3-dots menu */}
      <div
        className="product-card-top-bar"
        ref={menuRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="product-card-top-badges">
          {memberNames.length > 0 && (
            <span className="group-tag-badge" title={`Groups: ${memberNames.join(", ")}`}>
              <Folder size={11} />
              <span>{memberNames[0]}{memberNames.length > 1 ? " ..." : ""}</span>
            </span>
          )}
          {isTargetHit && (
            <span
              className="target-badge"
              style={{ position: "static", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
            >
              <CheckCircle size={13} /> Target Hit!
            </span>
          )}
        </div>

        <button
          type="button"
          className="card-dots-btn"
          onClick={() => {
            setMenuOpen((prev) => !prev);
            setExpandedSection(null);
            setCreatingGroup(false);
          }}
          aria-label="Product options"
          title="Group options"
        >
          <MoreVertical size={16} />
        </button>

        {menuOpen && (
          <div className="card-dots-menu" onClick={(e) => e.stopPropagation()}>
            {/* Expandable Option 1: Add to a group */}
            <button
              type="button"
              className="card-dots-menu-item"
              onClick={() => setExpandedSection((prev) => (prev === "add" ? null : "add"))}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                <FolderPlus size={14} /> Add to a group
              </span>
              {expandedSection === "add" ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>

            {expandedSection === "add" && (
              <div className="card-dots-submenu">
                <div className="card-dots-menu-list">
                  {groups.map((g) => {
                    const isMember = memberIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        disabled={updatingGroup || isMember}
                        className={`card-dots-menu-item ${isMember ? "active" : ""}`}
                        onClick={() => handleGroupAction(g.id, "add")}
                      >
                        <span>{g.name}</span>
                        {isMember && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>

                {creatingGroup ? (
                  <form onSubmit={handleCreateAndAssign} className="card-dots-new-form">
                    <input
                      type="text"
                      placeholder="New group name..."
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      maxLength={80}
                      autoFocus
                    />
                    <button type="submit" className="btn-primary" disabled={updatingGroup} style={{ padding: "0.35rem 0.65rem", fontSize: "0.78rem" }}>
                      Add
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="card-dots-menu-item make-new"
                    onClick={() => setCreatingGroup(true)}
                  >
                    <FolderPlus size={14} />
                    <span>Make a new group</span>
                  </button>
                )}
              </div>
            )}

            {/* Expandable Option 2 (only if already in a group): Remove from group */}
            {memberIds.length > 0 && (
              <>
                <button
                  type="button"
                  className="card-dots-menu-item remove"
                  onClick={() => setExpandedSection((prev) => (prev === "remove" ? null : "remove"))}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                    <FolderMinus size={14} /> Remove from group
                  </span>
                  {expandedSection === "remove" ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>

                {expandedSection === "remove" && (
                  <div className="card-dots-submenu">
                    <div className="card-dots-menu-list">
                      {memberGroups.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          disabled={updatingGroup}
                          className="card-dots-menu-item remove"
                          onClick={() => handleGroupAction(g.id, "remove")}
                        >
                          <span>{g.name}</span>
                          <X size={14} />
                        </button>
                      ))}
                      {memberGroups.length > 1 && (
                        <button
                          type="button"
                          disabled={updatingGroup}
                          className="card-dots-menu-item remove"
                          onClick={() => handleGroupAction(null, "remove")}
                        >
                          <span>Remove from all</span>
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Product Image */}
      <div className="product-image-wrap">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.title || "Product image"}
            className="product-img"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="product-img-placeholder">
            <ShoppingBag size={32} />
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="product-info">
        {/* Title */}
        <h3 className="product-title" title={product.title}>
          {product.title || "Untitled Product"}
        </h3>

        {/* URL link */}
        {safeHref && (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="product-store-link"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink size={12} />
            <span>{(() => {
              try { return new URL(product.url).hostname.replace("www.", ""); }
              catch { return "View Store"; }
            })()}</span>
          </a>
        )}

        {/* Prices */}
        <div className="price-row tabular-nums" style={{ marginTop: "0.6rem" }}>
          {originalPrice && originalPrice !== currentPrice && (
            <span className="price-original">{symbol}{Number(originalPrice).toFixed(2)}</span>
          )}
          {currentPrice !== null ? (
            <span className={`price-current ${isPriceDropped ? "dropped" : ""}`}>
              {isPriceDropped && <span style={{ fontSize: "0.9rem" }}>↓ </span>}
              {symbol}{Number(currentPrice).toFixed(2)}
            </span>
          ) : (
            <span className="price-current" style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
              Price pending…
            </span>
          )}
        </div>

        {/* Target Price + Progress Bar */}
        {targetPrice && (
          <div className="progress-container">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                Target: <strong>{symbol}{Number(targetPrice).toFixed(2)}</strong>
              </span>
              {progressPercent > 0 && (
                <span style={{ fontSize: "0.72rem", fontWeight: 700, color: isTargetHit ? "var(--success-mint)" : "var(--rose-dusty)" }}>
                  {progressPercent}%
                </span>
              )}
            </div>
            <div className="progress-bar-bg">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${progressPercent}%`,
                  background: isTargetHit
                    ? "var(--success-mint)"
                    : "var(--rose-dusty)",
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="card-actions" style={{ justifyContent: "flex-end" }} onClick={(e) => e.stopPropagation()}>
        {confirmingDelete ? (
          <div className="inline-remove-confirm">
            <span>Remove?</span>
            <button
              className="btn-danger"
              onClick={handleConfirmDelete}
              style={{ padding: "0.25rem 0.6rem" }}
            >
              Yes
            </button>
            <button
              className="btn-secondary"
              onClick={() => setConfirmingDelete(false)}
              style={{ padding: "0.25rem 0.6rem", fontSize: "0.8rem" }}
            >
              No
            </button>
          </div>
        ) : (
          <button
            className="delete-btn-icon"
            onClick={() => setConfirmingDelete(true)}
            title="Remove product"
            aria-label="Remove product"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>

    {/* Full Product Detail Modal */}
    {detailOpen && (
      <div className="modal-backdrop" onClick={() => setDetailOpen(false)}>
        <div
          className="modal-card"
          style={{ maxWidth: 520, width: "92%", padding: 0, overflow: "hidden" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ position: "relative", height: 260, background: "var(--bg-surface-alt)" }}>
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.title || "Product"}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--mauve)" }}>
                <ShoppingBag size={48} />
              </div>
            )}
            <button
              type="button"
              onClick={() => setDetailOpen(false)}
              aria-label="Close product details"
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                width: 34,
                height: 34,
                borderRadius: "50%",
                border: "none",
                background: "rgba(20, 12, 26, 0.72)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <X size={18} />
            </button>
          </div>

          <div style={{ padding: "1.35rem 1.5rem" }}>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.6rem" }}>
              {memberNames.map((gName) => (
                <span key={gName} className="group-tag-badge">
                  <Folder size={12} /> {gName}
                </span>
              ))}
              {isTargetHit && (
                <span className="target-badge" style={{ position: "static", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <CheckCircle size={13} /> Target Hit!
                </span>
              )}
            </div>

            <h2 style={{ margin: "0 0 0.4rem 0", fontSize: "1.25rem", lineHeight: 1.35 }}>
              {product.title || "Untitled Product"}
            </h2>

            {safeHref && (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="product-store-link"
                style={{ marginBottom: "1rem", display: "inline-flex" }}
              >
                <ExternalLink size={13} />
                <span>{(() => { try { return new URL(safeHref).hostname.replace("www.", ""); } catch { return "View Store"; } })()}</span>
              </a>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem", background: "var(--bg-surface-alt)", padding: "0.85rem", borderRadius: 12, margin: "0.75rem 0 1rem 0" }}>
              <div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>Starting</div>
                <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>
                  {originalPrice !== null ? `${symbol}${Number(originalPrice).toFixed(2)}` : "—"}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>Current</div>
                <div style={{ fontWeight: 800, color: isPriceDropped ? "var(--success-mint)" : "var(--purple-deep)" }}>
                  {currentPrice !== null ? `${symbol}${Number(currentPrice).toFixed(2)}` : "Pending"}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>Target</div>
                <div style={{ fontWeight: 700, color: "var(--purple-deep)" }}>
                  {targetPrice ? `${symbol}${Number(targetPrice).toFixed(2)}` : "None"}
                </div>
              </div>
            </div>

            {targetPrice && (
              <div className="progress-container" style={{ marginBottom: "1.25rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: "0.25rem" }}>
                  <span style={{ color: "var(--text-secondary)" }}>Target progress</span>
                  <strong style={{ color: isTargetHit ? "var(--success-mint)" : "var(--rose-dusty)" }}>{progressPercent}%</strong>
                </div>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${progressPercent}%`, background: isTargetHit ? "var(--success-mint)" : "var(--rose-dusty)" }} />
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", flexWrap: "wrap" }}>
              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                  style={{ textDecoration: "none", flex: 1, justifyContent: "center" }}
                >
                  <ExternalLink size={15} /> Open Store Page
                </a>
              )}
              <button type="button" className="btn-secondary" onClick={() => setDetailOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
