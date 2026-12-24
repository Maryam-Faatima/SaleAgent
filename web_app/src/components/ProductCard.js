import { useState } from "react";
import { Trash2, RotateCcw, ShoppingBag, CheckCircle, ExternalLink } from "lucide-react";
import { api } from "../services/api";

export default function ProductCard({ product, onDeleteSuccess, groups = [], onGroupChange }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [updatingGroup, setUpdatingGroup] = useState(false);

  const handleGroupSelect = async (e) => {
    const val = e.target.value;
    const nextGroupId = val === "" ? null : Number(val);
    setUpdatingGroup(true);
    try {
      const updated = await api.assignProductGroup(product.id, nextGroupId);
      if (onGroupChange) onGroupChange(updated);
    } catch (err) {
      console.error("Failed to update group:", err);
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
    <div className={`product-card ${isTargetHit ? "target-hit" : ""}`}>
      {/* Target Hit Badge */}
      {isTargetHit && (
        <span
          className="target-badge"
          style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
        >
          <CheckCircle size={13} /> Target Hit!
        </span>
      )}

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
      <div className="card-actions" style={{ justifyContent: "space-between", gap: "0.5rem" }}>
        {groups.length > 0 ? (
          <select
            value={product.group_id ?? ""}
            onChange={handleGroupSelect}
            disabled={updatingGroup}
            aria-label="Product group"
            style={{
              width: "auto",
              maxWidth: "150px",
              fontSize: "0.78rem",
              padding: "0.25rem 0.5rem",
              borderRadius: 8,
            }}
          >
            <option value="">No Group</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        ) : <span />}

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
