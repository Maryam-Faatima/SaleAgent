import { useState, useEffect, useRef } from "react";
import { Trash2, RotateCcw, ShoppingBag, CheckCircle, ExternalLink, MoreVertical, Folder, FolderPlus, Check, X } from "lucide-react";
import { api } from "../services/api";

export default function ProductCard({ product, onDeleteSuccess, groups = [], onGroupChange, onGroupCreated }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [updatingGroup, setUpdatingGroup] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
        setCreatingGroup(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const handleGroupSelect = async (nextGroupId) => {
    setUpdatingGroup(true);
    try {
      const updated = await api.assignProductGroup(product.id, nextGroupId);
      if (onGroupChange) onGroupChange(updated);
      setMenuOpen(false);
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
      const updated = await api.assignProductGroup(product.id, created.id);
      if (onGroupChange) onGroupChange(updated);
      setNewGroupName("");
      setCreatingGroup(false);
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
    <div className={`product-card card-3d ${isTargetHit ? "target-hit" : ""}`}>
      {/* Top Bar: Group Name (only if assigned) + 3-dots menu */}
      <div className="product-card-top-bar" ref={menuRef}>
        <div className="product-card-top-badges">
          {product.group_name && (
            <span className="group-tag-badge" title={`Group: ${product.group_name}`}>
              <Folder size={11} /> {product.group_name}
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
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Product options"
          title="Add to a group"
        >
          <MoreVertical size={16} />
        </button>

        {menuOpen && (
          <div className="card-dots-menu" onClick={(e) => e.stopPropagation()}>
            <div className="card-dots-menu-header">Add to a group</div>
            <div className="card-dots-menu-list">
              {groups.map((g) => {
                const isMember = product.group_id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={updatingGroup}
                    className={`card-dots-menu-item ${isMember ? "active" : ""}`}
                    onClick={() => handleGroupSelect(isMember ? null : g.id)}
                  >
                    <span>{g.name}</span>
                    {isMember && <Check size={14} />}
                  </button>
                );
              })}
              {product.group_id && (
                <button
                  type="button"
                  disabled={updatingGroup}
                  className="card-dots-menu-item remove"
                  onClick={() => handleGroupSelect(null)}
                >
                  <span>Remove from group</span>
                  <X size={14} />
                </button>
              )}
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
      <div className="card-actions" style={{ justifyContent: "flex-end" }}>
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
  );
}
