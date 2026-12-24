"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Global interaction & depth layer:
 * - Sleek custom interactive cursor (dot + trailing ring)
 * - Live mouse-reactive 3D perspective tilt on cards
 * - Subtle ambient radial depth glow (no cheesy spinning boxes)
 */
export default function ThreeDEffects() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarse) return;
    setEnabled(true);

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId = null;

    const interactiveSelector =
      "a, button, select, input, textarea, [role='button'], .card-3d, .product-card, .group-folder-card";

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
        dotRef.current.style.opacity = "1";
      }
      if (ringRef.current) {
        ringRef.current.style.opacity = "1";
      }

      const target = e.target?.closest?.(interactiveSelector);
      if (ringRef.current) {
        ringRef.current.classList.toggle("hovering", Boolean(target));
      }
      if (dotRef.current) {
        dotRef.current.classList.toggle("hovering", Boolean(target));
      }

      const card = e.target?.closest?.(".card-3d, .product-card, .stat-card, .step-card, .feature-card");
      if (card) {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
        const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
        const ry = (px - 0.5) * 8;
        const rx = (0.5 - py) * 8;
        card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
        card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      }
    };

    const onOut = (e) => {
      const card = e.target?.closest?.(".card-3d, .product-card, .stat-card, .step-card, .feature-card");
      if (card && !card.contains(e.relatedTarget)) {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      }
    };

    const onDown = () => {
      ringRef.current?.classList.add("clicking");
      dotRef.current?.classList.add("clicking");
    };

    const onUp = () => {
      ringRef.current?.classList.remove("clicking");
      dotRef.current?.classList.remove("clicking");
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseout", onOut, { passive: true });
    window.addEventListener("mousedown", onDown, { passive: true });
    window.addEventListener("mouseup", onUp, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseout", onOut);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <div className="ambient-3d-glow" aria-hidden="true" />
      {enabled && (
        <>
          <div ref={ringRef} className="salepop-cursor-ring" aria-hidden="true" />
          <div ref={dotRef} className="salepop-cursor-dot" aria-hidden="true" />
        </>
      )}
    </>
  );
}
