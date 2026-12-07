/**
 * Interactive 3D Canvas Engine (Zero External Dependencies)
 * Supports drag-to-orbit, pointer parallax, depth sorting, and 6 domain-specific 3D scenes:
 *   - "neural"  : 16-channel EEG cortical sphere + geodesic icosahedron + synapse edges
 *   - "crystal" : Rotating academic octahedron/icosahedron lattice + orbital rings
 *   - "helix"   : 3D double-helix tensor cluster with depth-shaded nodes
 *   - "wave"    : Multi-channel 3D EEG signal surface mesh
 *   - "globe"   : 3D wireframe globe with Bhubaneswar beacon & orbital arcs
 *   - "layers"  : Floating 3D isometric glass planes in Z-space
 */

const PHI = (1 + Math.sqrt(5)) / 2;

function createIcosahedron() {
  const raw = [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
  ];
  const verts = raw.map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return { x: x / len, y: y / len, z: z / len };
  });
  const edges = [];
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const d = Math.hypot(verts[i].x - verts[j].x, verts[i].y - verts[j].y, verts[i].z - verts[j].z);
      if (d < 1.15) edges.push([i, j]);
    }
  }
  return { verts, edges };
}

function rotatePoint(p, rx, ry) {
  // Rotate around Y then X
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function project(p, width, height, fov = 420, dist = 3.2) {
  const z = p.z + dist;
  const scale = fov / Math.max(0.4, z);
  return {
    x: width * 0.5 + p.x * scale,
    y: height * 0.5 + p.y * scale,
    z,
    scale
  };
}

function getThemeColors() {
  const isLight =
    document.documentElement.getAttribute("data-theme") === "light" ||
    (!document.documentElement.hasAttribute("data-theme") &&
      window.matchMedia("(prefers-color-scheme: light)").matches);

  return isLight
    ? {
        cyan: "3, 105, 161",
        teal: "15, 118, 110",
        violet: "109, 40, 217",
        amber: "180, 83, 9",
        lineAlpha: 0.24,
        glowAlpha: 0.22
      }
    : {
        cyan: "56, 189, 248",
        teal: "45, 212, 191",
        violet: "167, 139, 250",
        amber: "251, 191, 36",
        lineAlpha: 0.34,
        glowAlpha: 0.32
      };
}

export class Scene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.mode = canvas.dataset.scene || "neural";
    this.rotX = 0.35;
    this.rotY = 0.45;
    this.velX = 0;
    this.velY = 0.004;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.time = 0;
    this.paused =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.getAttribute("data-motion") === "paused";
    this.rafId = null;

    this.geometry = this.buildGeometry();
    this.bindEvents();
    this.resize();
    this.renderFrame();
    if (!this.paused) this.start();
  }

  buildGeometry() {
    if (this.mode === "neural") {
      const ico = createIcosahedron();
      const channels = [
        "Fp1", "Fp2", "F3", "F4", "C3", "C4", "P3", "P4",
        "O1", "O2", "F7", "F8", "T3", "T4", "T5", "T6"
      ];
      const nodes = channels.map((label, i) => {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / channels.length);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = 0.92;
        return {
          x: r * Math.sin(phi) * Math.cos(theta),
          y: r * Math.cos(phi),
          z: r * Math.sin(phi) * Math.sin(theta),
          label,
          tone: i % 3 === 0 ? "cyan" : i % 3 === 1 ? "teal" : "violet"
        };
      });
      const links = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(
            nodes[i].x - nodes[j].x,
            nodes[i].y - nodes[j].y,
            nodes[i].z - nodes[j].z
          );
          if (d < 1.08) links.push([i, j]);
        }
      }
      return { ico, nodes, links };
    }

    if (this.mode === "crystal") {
      const ico = createIcosahedron();
      const ring = [];
      const count = 28;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        ring.push({ x: Math.cos(a) * 1.32, y: Math.sin(a) * 0.25, z: Math.sin(a) * 1.32 });
      }
      return { ico, ring };
    }

    if (this.mode === "helix") {
      const strands = [];
      const count = 26;
      for (let i = 0; i < count; i++) {
        const t = (i / (count - 1)) * Math.PI * 3 - Math.PI * 1.5;
        const y = ((i / (count - 1)) - 0.5) * 2.1;
        strands.push({
          a: { x: Math.cos(t) * 0.68, y, z: Math.sin(t) * 0.68 },
          b: { x: Math.cos(t + Math.PI) * 0.68, y, z: Math.sin(t + Math.PI) * 0.68 }
        });
      }
      return { strands };
    }

    if (this.mode === "wave") {
      const grid = [];
      const rows = 9;
      const cols = 12;
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          row.push({
            u: (c / (cols - 1)) * 2 - 1,
            v: (r / (rows - 1)) * 2 - 1
          });
        }
        grid.push(row);
      }
      return { grid, rows, cols };
    }

    if (this.mode === "globe") {
      const parallels = [];
      for (let lat = -60; lat <= 60; lat += 30) {
        const phi = (lat * Math.PI) / 180;
        const ring = [];
        for (let lon = 0; lon < 360; lon += 15) {
          const th = (lon * Math.PI) / 180;
          ring.push({
            x: Math.cos(phi) * Math.cos(th),
            y: Math.sin(phi),
            z: Math.cos(phi) * Math.sin(th)
          });
        }
        parallels.push(ring);
      }
      const meridians = [];
      for (let lon = 0; lon < 180; lon += 30) {
        const th = (lon * Math.PI) / 180;
        const ring = [];
        for (let a = 0; a < 360; a += 15) {
          const phi = (a * Math.PI) / 180;
          ring.push({
            x: Math.cos(phi) * Math.cos(th),
            y: Math.sin(phi),
            z: Math.cos(phi) * Math.sin(th)
          });
        }
        meridians.push(ring);
      }
      // Bhubaneswar ~20.3N, 85.8E
      const bLat = (-20.3 * Math.PI) / 180;
      const bLon = (85.8 * Math.PI) / 180;
      const beacon = {
        x: Math.cos(bLat) * Math.cos(bLon),
        y: Math.sin(bLat),
        z: Math.cos(bLat) * Math.sin(bLon)
      };
      return { parallels, meridians, beacon };
    }

    // "layers" — stacked 3D isometric resume planes
    return {
      planes: [-0.55, 0, 0.55].map((y, idx) => ({
        y,
        idx,
        corners: [
          { x: -0.82, y, z: -0.58 },
          { x: 0.82, y, z: -0.58 },
          { x: 0.82, y, z: 0.58 },
          { x: -0.82, y, z: 0.58 }
        ]
      }))
    };
  }

  bindEvents() {
    const onResize = () => this.resize();
    window.addEventListener("resize", onResize);
    this._cleanupResize = () => window.removeEventListener("resize", onResize);

    this.canvas.addEventListener("pointerdown", (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.canvas.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      this.targetParallaxX = ny * 0.18;
      this.targetParallaxY = nx * 0.22;

      if (this.dragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.rotY += dx * 0.009;
        this.rotX += dy * 0.009;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        if (this.paused) this.renderFrame();
      }
    });

    const stopDrag = () => {
      this.dragging = false;
    };
    this.canvas.addEventListener("pointerup", stopDrag);
    this.canvas.addEventListener("pointercancel", stopDrag);
    this.canvas.addEventListener("pointerleave", () => {
      this.dragging = false;
      this.targetParallaxX = 0;
      this.targetParallaxY = 0;
    });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(240, rect.width);
    this.height = Math.max(200, rect.height);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.paused) this.renderFrame();
  }

  setPaused(paused) {
    this.paused = paused;
    if (paused) {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = null;
      this.renderFrame();
    } else {
      this.start();
    }
  }

  start() {
    if (this.rafId) return;
    const tick = () => {
      if (this.paused) {
        this.rafId = null;
        return;
      }
      this.time += 0.022;
      if (!this.dragging) {
        this.rotY += this.velY;
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  renderFrame() {
    const { ctx, width, height } = this;
    if (!ctx || !width || !height) return;
    ctx.clearRect(0, 0, width, height);

    const colors = getThemeColors();
    const fov = Math.min(width, height) * 1.05;
    const rx = this.rotX + this.targetParallaxX * 0.4;
    const ry = this.rotY + this.targetParallaxY * 0.4;

    if (this.mode === "neural") {
      this.drawNeural(ctx, width, height, fov, rx, ry, colors);
    } else if (this.mode === "crystal") {
      this.drawCrystal(ctx, width, height, fov, rx, ry, colors);
    } else if (this.mode === "helix") {
      this.drawHelix(ctx, width, height, fov, rx, ry, colors);
    } else if (this.mode === "wave") {
      this.drawWave(ctx, width, height, fov, rx, ry, colors);
    } else if (this.mode === "globe") {
      this.drawGlobe(ctx, width, height, fov, rx, ry, colors);
    } else {
      this.drawLayers(ctx, width, height, fov, rx, ry, colors);
    }
  }

  drawNeural(ctx, w, h, fov, rx, ry, c) {
    const { ico, nodes, links } = this.geometry;
    const pVerts = ico.verts.map((v) =>
      project(rotatePoint({ x: v.x * 1.18, y: v.y * 1.18, z: v.z * 1.18 }, rx, ry), w, h, fov, 3.3)
    );

    ctx.lineWidth = 1;
    for (const [a, b] of ico.edges) {
      const pa = pVerts[a];
      const pb = pVerts[b];
      ctx.strokeStyle = `rgba(${c.violet}, 0.2)`;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }

    const projected = nodes.map((n, idx) => {
      const pulse = 1 + 0.06 * Math.sin(this.time * 1.8 + idx * 0.7);
      const r = rotatePoint({ x: n.x * pulse, y: n.y * pulse, z: n.z * pulse }, rx, ry);
      return { ...project(r, w, h, fov, 3.3), label: n.label, tone: n.tone, idx };
    });

    for (const [i, j] of links) {
      const a = projected[i];
      const b = projected[j];
      const alpha = Math.max(0.08, 0.42 - ((a.z + b.z) * 0.5 - 2.3) * 0.14);
      ctx.strokeStyle = `rgba(${c.cyan}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    projected.sort((a, b) => b.z - a.z);
    for (const p of projected) {
      const depthAlpha = Math.min(1, Math.max(0.35, 1.35 - (p.z - 2.2) * 0.4));
      const radius = Math.max(3.4, p.scale * 0.036);
      const rgb = c[p.tone];

      ctx.fillStyle = `rgba(${rgb}, ${(depthAlpha * 0.28).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${rgb}, ${depthAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();

      if (p.z < 3.45) {
        ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillStyle = `rgba(${rgb}, ${depthAlpha.toFixed(3)})`;
        ctx.fillText(p.label, p.x + radius + 4, p.y + 3);
      }
    }
  }

  drawCrystal(ctx, w, h, fov, rx, ry, c) {
    const { ico, ring } = this.geometry;
    const pVerts = ico.verts.map((v) =>
      project(rotatePoint({ x: v.x * 0.95, y: v.y * 0.95, z: v.z * 0.95 }, rx, ry), w, h, fov, 3.2)
    );

    ctx.lineWidth = 1.5;
    for (const [a, b] of ico.edges) {
      const pa = pVerts[a];
      const pb = pVerts[b];
      ctx.strokeStyle = `rgba(${c.cyan}, 0.45)`;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }

    const pRing = ring.map((pt) => project(rotatePoint(pt, rx + 0.3, -ry * 1.3), w, h, fov, 3.2));
    ctx.strokeStyle = `rgba(${c.teal}, 0.55)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    pRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();

    for (const p of pVerts) {
      ctx.fillStyle = `rgba(${c.violet}, 0.9)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(3, p.scale * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHelix(ctx, w, h, fov, rx, ry, c) {
    const pts = [];
    this.geometry.strands.forEach((pair, idx) => {
      const pa = project(rotatePoint(pair.a, rx, ry), w, h, fov, 3.3);
      const pb = project(rotatePoint(pair.b, rx, ry), w, h, fov, 3.3);
      ctx.strokeStyle = `rgba(${c.violet}, 0.35)`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      pts.push({ ...pa, tone: "cyan" }, { ...pb, tone: "teal" });
      if (idx > 0) {
        const prevA = project(rotatePoint(this.geometry.strands[idx - 1].a, rx, ry), w, h, fov, 3.3);
        const prevB = project(rotatePoint(this.geometry.strands[idx - 1].b, rx, ry), w, h, fov, 3.3);
        ctx.strokeStyle = `rgba(${c.cyan}, 0.55)`;
        ctx.beginPath();
        ctx.moveTo(prevA.x, prevA.y);
        ctx.lineTo(pa.x, pa.y);
        ctx.stroke();
        ctx.strokeStyle = `rgba(${c.teal}, 0.55)`;
        ctx.beginPath();
        ctx.moveTo(prevB.x, prevB.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
    });
    pts.sort((a, b) => b.z - a.z);
    for (const p of pts) {
      ctx.fillStyle = `rgba(${c[p.tone]}, 0.9)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(3.2, p.scale * 0.03), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWave(ctx, w, h, fov, rx, ry, c) {
    const { grid, rows, cols } = this.geometry;
    const projected = grid.map((row, r) =>
      row.map((pt) => {
        const y =
          0.22 * Math.sin(pt.u * 3.4 + this.time * 1.7 + r * 0.4) * Math.cos(pt.v * 2.2 - this.time);
        return project(rotatePoint({ x: pt.u * 1.25, y, z: pt.v * 1.05 }, rx + 0.35, ry), w, h, fov, 3.2);
      })
    );
    ctx.lineWidth = 1.3;
    for (let r = 0; r < rows; r++) {
      ctx.strokeStyle = r % 2 === 0 ? `rgba(${c.cyan}, 0.55)` : `rgba(${c.teal}, 0.45)`;
      ctx.beginPath();
      for (let col = 0; col < cols; col++) {
        const p = projected[r][col];
        if (col === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    for (let col = 0; col < cols; col++) {
      ctx.strokeStyle = `rgba(${c.violet}, 0.25)`;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        const p = projected[r][col];
        if (r === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }

  drawGlobe(ctx, w, h, fov, rx, ry, c) {
    const { parallels, meridians, beacon } = this.geometry;
    const drawRing = (ring, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ring.forEach((pt, idx) => {
        const p = project(rotatePoint(pt, rx, ry), w, h, fov, 3.1);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.stroke();
    };
    parallels.forEach((r) => drawRing(r, `rgba(${c.cyan}, 0.28)`));
    meridians.forEach((r) => drawRing(r, `rgba(${c.violet}, 0.24)`));

    const bRot = rotatePoint({ x: beacon.x * 1.03, y: beacon.y * 1.03, z: beacon.z * 1.03 }, rx, ry);
    const bp = project(bRot, w, h, fov, 3.1);
    const pulse = 7 + 4 * Math.sin(this.time * 2.2);
    ctx.fillStyle = `rgba(${c.teal}, 0.26)`;
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(${c.teal}, 1)`;
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("Bhubaneswar, IN", bp.x + 10, bp.y + 4);
  }

  drawLayers(ctx, w, h, fov, rx, ry, c) {
    const tones = [c.violet, c.cyan, c.teal];
    this.geometry.planes.forEach((plane, i) => {
      const floatY = plane.y + Math.sin(this.time * 1.4 + i) * 0.06;
      const pts = plane.corners.map((pt) =>
        project(rotatePoint({ x: pt.x, y: floatY, z: pt.z }, rx + 0.35, ry), w, h, fov, 3.2)
      );
      ctx.fillStyle = `rgba(${tones[i]}, 0.14)`;
      ctx.strokeStyle = `rgba(${tones[i]}, 0.65)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this._cleanupResize?.();
  }
}
