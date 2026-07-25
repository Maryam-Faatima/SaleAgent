import { useState } from "react";
import { api } from "../services/api";

export default function ProductCard({ product, onDeleteSuccess }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [undoing, setUndoing] = useState(false);

  // Field flags noted for backend clarity:
  // - NEW FIELD NEEDED: image_url on product model
  // - NEW FIELD NEEDED: original_price and current_price on product model
  const imageUrl = product.image_url || null;
  const originalPrice = product.initial_price || product.original_price || null;
  const currentPrice = product.current_price ?? originalPrice ?? 0;
  const targetPrice = product.target_price || null;

  const isPriceDropped = originalPrice && currentPrice < originalPrice;
  const isTargetHit = targetPrice && currentPrice <= targetPrice;

  // Calculate target proximity progress percentage
  let progressPercent = 0;
  if (targetPrice && originalPrice && originalPrice > targetPrice) {
    const totalDiff = originalPrice - targetPrice;
    const currentDiff = originalPrice - currentPrice;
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

    // Save timer for cancellation
    product._undoTimer = timer;
  };

  const handleCancelUndo = () => {
    if (product._undoTimer) clearTimeout(product._undoTimer);
    setUndoing(false);
  };

  if (undoing) {
    return (
      <div className="product-card" style={{ background: "var(--bg-surface-alt)", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
        <p style={{ margin: "0 0 0.75rem 0", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
          Product scheduled for removal…
        </p>
        <button className="btn-secondary" onClick={handleCancelUndo} style={{ padding: "0.4rem 1rem", fontSize: "0.85rem" }}>
          ↩️ Undo Removal
        </button>
      </div>
    );
  }

  return (
    <div className={`product-card ${isTargetHit ? "target-hit" : ""}`}>
      {isTargetHit && <span className="target-badge">🎉 Target hit!</span>}

      <div className="product-card-top">
        {imageUrl ? (
          <img src={imageUrl} alt={product.title} className="product-thumb" />
        ) : (
          <div className="product-thumb">🛍️</div>
        )}
        <div className="product-info">
          <h3 className="product-title" title={product.title}>
            {product.title}
          </h3>

          <div className="price-row tabular-nums">
            {originalPrice && originalPrice !== currentPrice && (
              <span className="price-original">${Number(originalPrice).toFixed(2)}</span>
            )}
            <span className={`price-current ${isPriceDropped ? "dropped" : ""}`}>
              {isPriceDropped && "↓ "}
              ${Number(currentPrice).toFixed(2)}
            </span>
          </div>

          {targetPrice && (
            <div className="progress-container">
              <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                Target: <strong>${Number(targetPrice).toFixed(2)}</strong>
              </span>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card-actions">
        {product.url ? (
          <a
            href={product.url}
            target="_blank"
            rel="noreferrer"
            style={{ fontSize: "0.85rem", color: "var(--mauve)", fontWeight: "600", textDecoration: "none" }}
          >
            View Store →
          </a>
        ) : <div />}

        {confirmingDelete ? (
          <div className="inline-remove-confirm">
            <span>Remove?</span>
            <button className="btn-danger" onClick={handleConfirmDelete} style={{ padding: "0.25rem 0.6rem" }}>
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
            🗑️
          </button>
        )}
      </div>
    </div>
  );
}
