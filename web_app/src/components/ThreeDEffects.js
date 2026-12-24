"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Global 3D enhancement layer + custom interactive cursor for SalePop web app.
 * - Custom cursor dot + trailing 3D ring (auto-disabled on coarse/touch pointers)
 * - Ambient floating 3D geometric prisms/gems across every page
 * - Mouse-reactive 3D perspective tilt on .card-3d / .product-card / .stat-card / .step-card / .feature-card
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

      // Live 3D tilt for cards under pointer
      const card = e.target?.closest?.(".card-3d, .product-card, .stat-card, .step-card, .feature-card");
      if (card) {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
        const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
        const ry = (px - 0.5) * 9; // deg
        const rx = (0.5 - py) * 9; // deg
        card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
        card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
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
      {/* Subtle 3D Ambient Floating Shapes on Every Page */}
      <div className="ambient-3d-layer" aria-hidden="true">
        <div className="ambient-3d-cube cube-a">
          <span className="face front" />
          <span className="face back" />
          <span className="face right" />
          <span className="face left" />
          <span className="face top" />
          <span className="face bottom" />
        </div>
        <div className="ambient-3d-cube cube-b">
          <span className="face front" />
          <span className="face back" />
          <span className="face right" />
          <span className="face left" />
          <span className="face top" />
          <span className="face bottom" />
        </div>
        <div className="ambient-3d-ring ring-a" />
      </div>

      {/* Custom Interactive Cursor */}
      {enabled && (
        <>
          <div ref={ringRef} className="salepop-cursor-ring" aria-hidden="true" />
          <div ref={dotRef} className="salepop-cursor-dot" aria-hidden="true" />
        </>
      )}
    </>
  );
}
