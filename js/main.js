import { Scene3D } from "./scene3d.js";

const scenes = [];

function initThemeToggle() {
  const root = document.documentElement;
  const saved = localStorage.getItem("portfolio-theme");
  if (saved === "light" || saved === "dark") {
    root.setAttribute("data-theme", saved);
  }

  const btn = document.getElementById("theme-toggle");
  if (!btn) return;

  const updateLabel = () => {
    const activeLight =
      root.getAttribute("data-theme") === "light" ||
      (!root.hasAttribute("data-theme") &&
        window.matchMedia("(prefers-color-scheme: light)").matches);
    btn.textContent = activeLight ? "Dark Lab" : "Light Lab";
    btn.setAttribute("aria-label", activeLight ? "Switch to dark theme" : "Switch to light theme");
  };

  updateLabel();

  btn.addEventListener("click", () => {
    const activeLight =
      root.getAttribute("data-theme") === "light" ||
      (!root.hasAttribute("data-theme") &&
        window.matchMedia("(prefers-color-scheme: light)").matches);
    const next = activeLight ? "dark" : "light";
    root.setAttribute("data-theme", next);
    localStorage.setItem("portfolio-theme", next);
    updateLabel();
    scenes.forEach((s) => s.renderFrame());
  });
}

function initMobileNav() {
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("primary-nav");
  if (!toggle || !nav) return;

  const mq = window.matchMedia("(max-width: 58rem)");

  const syncLayout = () => {
    if (!mq.matches) {
      nav.hidden = false;
      toggle.setAttribute("aria-expanded", "false");
    } else if (toggle.getAttribute("aria-expanded") !== "true") {
      nav.hidden = true;
    }
  };

  syncLayout();
  mq.addEventListener("change", syncLayout);

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    const next = !isOpen;
    toggle.setAttribute("aria-expanded", String(next));
    nav.hidden = !next;
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mq.matches && toggle.getAttribute("aria-expanded") === "true") {
      toggle.setAttribute("aria-expanded", "false");
      nav.hidden = true;
      toggle.focus();
    }
  });
}

function init3DCards() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cards = document.querySelectorAll(".card-3d");

  cards.forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (reducedMotion.matches || document.documentElement.getAttribute("data-motion") === "paused") {
        return;
      }
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / Math.max(1, rect.width);
      const y = (e.clientY - rect.top) / Math.max(1, rect.height);
      const ry = (x - 0.5) * 9;
      const rx = (0.5 - y) * 9;
      card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
}

function initScenesAndMotionControls() {
  const canvases = document.querySelectorAll("canvas.scene-3d");
  canvases.forEach((canvas) => {
    scenes.push(new Scene3D(canvas));
  });

  const motionButtons = document.querySelectorAll("[data-motion-toggle]");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paused = reduced || sessionStorage.getItem("portfolio-motion") === "paused";

  const applyMotionState = () => {
    document.documentElement.setAttribute("data-motion", paused ? "paused" : "running");
    scenes.forEach((s) => s.setPaused(paused));
    motionButtons.forEach((btn) => {
      // Per WCAG / Modern Web Guidance: toggle button text ("Pause"/"Play") without aria-pressed
      btn.textContent = paused ? "Play 3D Motion" : "Pause 3D Motion";
    });
  };

  applyMotionState();

  motionButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      paused = !paused;
      sessionStorage.setItem("portfolio-motion", paused ? "paused" : "running");
      applyMotionState();
    });
  });
}

function initRevealOnScroll() {
  const items = document.querySelectorAll("[data-reveal]");
  if (!items.length) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: "0px 0px 40px 0px" }
  );

  items.forEach((el) => {
    el.classList.add("reveal-ready");
    observer.observe(el);
  });
}

function initInteractiveCursor() {
  const finePointer = window.matchMedia("(pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!finePointer.matches || reducedMotion.matches) return;

  const root = document.createElement("div");
  root.className = "cursor-fx";
  root.setAttribute("aria-hidden", "true");

  const aura = document.createElement("div");
  aura.className = "cursor-fx__aura";
  const ring = document.createElement("div");
  ring.className = "cursor-fx__ring";
  const dot = document.createElement("div");
  dot.className = "cursor-fx__dot";

  root.append(aura, ring, dot);
  document.body.append(root);

  let mouseX = -100;
  let mouseY = -100;
  let ringX = -100;
  let ringY = -100;
  let visible = false;

  const interactiveSelector = "a, button, summary, input, textarea, select, [role='tab'], .filter-pill";
  const cardSelector = ".card-3d, canvas.scene-3d";

  document.addEventListener("pointermove", (e) => {
    if (document.documentElement.getAttribute("data-motion") === "paused") return;
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!visible) {
      ringX = mouseX;
      ringY = mouseY;
      visible = true;
      root.classList.add("is-active");
    }

    dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;

    const target = e.target instanceof Element ? e.target : null;
    root.classList.toggle("is-hovering", Boolean(target?.closest(interactiveSelector)));
    root.classList.toggle("is-3d", Boolean(!target?.closest(interactiveSelector) && target?.closest(cardSelector)));
  });

  document.addEventListener("pointerleave", () => {
    visible = false;
    root.classList.remove("is-active");
  });

  document.addEventListener("pointerdown", (e) => {
    if (document.documentElement.getAttribute("data-motion") === "paused") return;
    root.classList.add("is-pressed");
    const ripple = document.createElement("div");
    ripple.className = "cursor-ripple";
    ripple.style.left = `${e.clientX}px`;
    ripple.style.top = `${e.clientY}px`;
    document.body.append(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  });

  document.addEventListener("pointerup", () => {
    root.classList.remove("is-pressed");
  });

  function animateCursor() {
    if (visible && document.documentElement.getAttribute("data-motion") !== "paused") {
      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      ringX += dx * 0.18;
      ringY += dy * 0.18;
      const tiltX = Math.max(-18, Math.min(18, -dy * 0.45));
      const tiltY = Math.max(-18, Math.min(18, dx * 0.45));
      ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%) perspective(240px) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg)`;
      aura.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
    requestAnimationFrame(animateCursor);
  }
  requestAnimationFrame(animateCursor);
}

document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle();
  initMobileNav();
  init3DCards();
  initScenesAndMotionControls();
  initRevealOnScroll();
  initInteractiveCursor();
});
