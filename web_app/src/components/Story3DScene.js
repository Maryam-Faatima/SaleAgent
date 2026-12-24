"use client";

import { useEffect, useRef } from "react";

/**
 * Interactive 3D Storytelling Canvas (no extra dependencies).
 * - variant="hero": Glowing 3D sculpted Price-Tag & Target Radar — a price-drop comet
 *   descends along a 3D orbital path and snaps into a glowing target ring, telling
 *   the "Watch -> Drop -> Catch" story visually without words.
 * - variant="auth": Moody 3D Signal Vault & Beacon conveying silent 24/7 protection.
 */
export default function Story3DScene({ variant = "hero" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 280);
      height = Math.max(rect.height, 240);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      targetMouseX = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      targetMouseY = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    };

    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("mousemove", onPointerMove, { passive: true });

    // 3D rotation + perspective projection helpers
    const rotate3D = (pt, rx, ry, rz) => {
      let { x, y, z } = pt;
      // Rotate Y
      const cy = Math.cos(ry), sy = Math.sin(ry);
      let nx = x * cy + z * sy;
      let nz = -x * sy + z * cy;
      x = nx; z = nz;
      // Rotate X
      const cx = Math.cos(rx), sx = Math.sin(rx);
      let ny = y * cx - z * sx;
      nz = y * sx + z * cx;
      y = ny; z = nz;
      // Rotate Z
      const cz = Math.cos(rz), sz = Math.sin(rz);
      nx = x * cz - y * sz;
      ny = x * sz + y * cz;
      return { x: nx, y: ny, z: nz };
    };

    const project = (pt, cx, cy, fov = 420) => {
      const scale = fov / (fov + pt.z + 180);
      return { x: cx + pt.x * scale, y: cy + pt.y * scale, scale, z: pt.z };
    };

    // Sculpted 3D Price-Tag / Gem geometry (extruded bevelled tag silhouette)
    const tagFront = [
      { x: -34, y: -56, z: 16 },
      { x: 16, y: -56, z: 16 },
      { x: 46, y: -22, z: 16 },
      { x: 46, y: 54, z: 16 },
      { x: -34, y: 54, z: 16 },
    ];
    const tagBack = tagFront.map((p) => ({ x: p.x, y: p.y, z: -16 }));

    // Ambient stars / dust particles in 3D space
    const particles = Array.from({ length: variant === "hero" ? 36 : 24 }, (_, i) => ({
      angle: (i / 36) * Math.PI * 2,
      radius: 75 + ((i * 29) % 95),
      y: ((i * 37) % 140) - 70,
      speed: 0.25 + (i % 5) * 0.08,
      size: 1.2 + (i % 3) * 0.7,
    }));

    const startTime = performance.now();

    const draw = (now) => {
      const t = (now - startTime) * 0.001;
      mouseX += (targetMouseX - mouseX) * 0.07;
      mouseY += (targetMouseY - mouseY) * 0.07;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;

      // 1. Deep volumetric radial glow (Format-3 style)
      const bgGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.min(width, height) * 0.55);
      bgGlow.addColorStop(0, "rgba(201, 140, 163, 0.28)");
      bgGlow.addColorStop(0.45, "rgba(142, 108, 136, 0.14)");
      bgGlow.addColorStop(1, "rgba(12, 9, 16, 0)");
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      const rx = 0.28 + Math.sin(t * 0.7) * 0.12 - mouseY * 0.35;
      const ry = t * 0.55 + mouseX * 0.5;
      const rz = -0.18 + Math.cos(t * 0.5) * 0.06;

      // 2. 3D Orbital Radar Rings (watching 24/7)
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const radius = rIdx === 0 ? 102 : 132;
        const tiltX = rIdx === 0 ? 1.15 + mouseY * 0.2 : 0.85 - mouseY * 0.15;
        const tiltY = rIdx === 0 ? t * 0.35 : -t * 0.22;
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const p = rotate3D(
            { x: Math.cos(a) * radius, y: Math.sin(a) * radius, z: 0 },
            tiltX,
            tiltY,
            0.25
          );
          const proj = project(p, cx, cy);
          if (i === 0) ctx.moveTo(proj.x, proj.y);
          else ctx.lineTo(proj.x, proj.y);
        }
        ctx.strokeStyle =
          rIdx === 0 ? "rgba(226, 149, 183, 0.32)" : "rgba(167, 139, 250, 0.18)";
        ctx.lineWidth = rIdx === 0 ? 1.4 : 1;
        ctx.stroke();
      }

      // 3. Descending Price-Drop Comet snapping into Target Ring (storytelling motion)
      if (variant === "hero") {
        const cycle = (t * 0.42) % 1; // 0 -> 1 drop cycle
        const cometPts = [];
        for (let k = 0; k < 14; k++) {
          const u = Math.max(0, cycle - k * 0.025);
          const angle = u * Math.PI * 1.45 - 0.6;
          const dropRadius = 115 - u * 72;
          const dropY = -68 + u * 112;
          const p3 = rotate3D(
            { x: Math.cos(angle) * dropRadius, y: dropY, z: Math.sin(angle) * dropRadius },
            0.2,
            mouseX * 0.3,
            0
          );
          cometPts.push(project(p3, cx, cy));
        }
        for (let k = 1; k < cometPts.length; k++) {
          ctx.beginPath();
          ctx.moveTo(cometPts[k - 1].x, cometPts[k - 1].y);
          ctx.lineTo(cometPts[k].x, cometPts[k].y);
          ctx.strokeStyle = `rgba(127, 174, 147, ${(1 - k / cometPts.length) * 0.85})`;
          ctx.lineWidth = Math.max(1, (1 - k / cometPts.length) * 3.5);
          ctx.stroke();
        }
        // Glowing target-hit pulse when comet reaches bottom
        const head = cometPts[0];
        const pulseGlow = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, 18);
        pulseGlow.addColorStop(0, "#a7f3d0");
        pulseGlow.addColorStop(0.4, "rgba(127, 174, 147, 0.7)");
        pulseGlow.addColorStop(1, "rgba(127, 174, 147, 0)");
        ctx.fillStyle = pulseGlow;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Floating 3D Dust Particles
      for (const pt of particles) {
        const a = pt.angle + t * pt.speed;
        const p3 = rotate3D(
          { x: Math.cos(a) * pt.radius, y: pt.y, z: Math.sin(a) * pt.radius },
          0.15 - mouseY * 0.15,
          mouseX * 0.25,
          0
        );
        const proj = project(p3, cx, cy);
        ctx.fillStyle = p3.z < 0 ? "rgba(255,255,255,0.45)" : "rgba(226,149,183,0.3)";
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, pt.size * proj.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Sculpted 3D Neon-Edge Price Tag Centerpiece
      const frontProj = tagFront.map((p) => project(rotate3D(p, rx, ry, rz), cx, cy));
      const backProj = tagBack.map((p) => project(rotate3D(p, rx, ry, rz), cx, cy));

      // Back face subtle fill
      ctx.beginPath();
      backProj.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = "rgba(46, 27, 51, 0.55)";
      ctx.fill();
      ctx.strokeStyle = "rgba(167, 139, 250, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Side bevel faces
      for (let i = 0; i < frontProj.length; i++) {
        const next = (i + 1) % frontProj.length;
        ctx.beginPath();
        ctx.moveTo(frontProj[i].x, frontProj[i].y);
        ctx.lineTo(frontProj[next].x, frontProj[next].y);
        ctx.lineTo(backProj[next].x, backProj[next].y);
        ctx.lineTo(backProj[i].x, backProj[i].y);
        ctx.closePath();
        ctx.fillStyle = "rgba(142, 108, 136, 0.25)";
        ctx.fill();
        ctx.strokeStyle = "rgba(226, 149, 183, 0.35)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Front glass face with luminous rim
      ctx.beginPath();
      frontProj.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      const faceGrad = ctx.createLinearGradient(
        frontProj[0].x,
        frontProj[0].y,
        frontProj[3].x,
        frontProj[3].y
      );
      faceGrad.addColorStop(0, "rgba(226, 149, 183, 0.45)");
      faceGrad.addColorStop(0.5, "rgba(75, 46, 82, 0.72)");
      faceGrad.addColorStop(1, "rgba(127, 174, 147, 0.35)");
      ctx.fillStyle = faceGrad;
      ctx.fill();

      ctx.shadowColor = "rgba(226, 149, 183, 0.85)";
      ctx.shadowBlur = 16;
      ctx.strokeStyle = "rgba(255, 232, 244, 0.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Glowing tag eyelet hole (3D)
      const eyelet = project(rotate3D({ x: -10, y: -32, z: 17 }, rx, ry, rz), cx, cy);
      ctx.beginPath();
      ctx.arc(eyelet.x, eyelet.y, 6 * eyelet.scale, 0, Math.PI * 2);
      ctx.fillStyle = "#0c0910";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 232, 244, 0.85)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glowing downward arrow etched inside the 3D tag
      const arrowPts = [
        { x: 6, y: -6, z: 17 },
        { x: 6, y: 26, z: 17 },
        { x: -6, y: 14, z: 17 },
        { x: 6, y: 26, z: 17 },
        { x: 18, y: 14, z: 17 },
      ].map((p) => project(rotate3D(p, rx, ry, rz), cx, cy));
      ctx.beginPath();
      ctx.moveTo(arrowPts[0].x, arrowPts[0].y);
      ctx.lineTo(arrowPts[1].x, arrowPts[1].y);
      ctx.moveTo(arrowPts[2].x, arrowPts[2].y);
      ctx.lineTo(arrowPts[3].x, arrowPts[3].y);
      ctx.lineTo(arrowPts[4].x, arrowPts[4].y);
      ctx.strokeStyle = "#a7f3d0";
      ctx.shadowColor = "#7FAE93";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.shadowBlur = 0;

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("mousemove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [variant]);

  return (
    <div className={`story-3d-wrap ${variant === "auth" ? "auth-variant" : "hero-variant"}`}>
      <canvas ref={canvasRef} className="story-3d-canvas" />
    </div>
  );
}
