import { prefersReducedMotion } from "./prefs";

/** Throws a handful of emojis out of a point on screen, then cleans up after itself. */
export function burst(x, y, emojis, count = 12, reach = 150) {
  if (prefersReducedMotion()) return;
  const layer = document.createElement("div");
  layer.className = "burst";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const runs = Array.from({ length: count }, (_, i) => {
    const bit = document.createElement("span");
    bit.textContent = emojis[i % emojis.length];
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    layer.append(bit);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const far = reach * (0.6 + Math.random() * 0.6);
    const dx = Math.cos(angle) * far;
    const dy = Math.sin(angle) * far;
    const spin = Math.random() * 360 - 180;
    return bit.animate(
      [
        { transform: "translate(-50%, -50%) scale(0.4)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin}deg) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy + 120}px)) rotate(${spin * 1.5}deg) scale(0.8)`, opacity: 0 },
      ],
      { duration: 900, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "forwards" }
    ).finished;
  });
  Promise.allSettled(runs).then(() => layer.remove());
}
