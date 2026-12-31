import { useRef } from "react";
import { useApp } from "../lib/AppState";
import { useHints } from "../hints/HintsContext";
import { canHover } from "../lib/prefs";
import { pop } from "../lib/sound";

/* Drag the sun down for night, drag the moon up for day. One CSS variable (--n, 0% day to 100% night)
   drives both faces and every colour on the page, so the whole sky tracks the hand. A click works too. */
export default function SkyToggle({ size = "large" }) {
  const { theme, setTheme } = useApp();
  const { complete, done } = useHints();
  const drag = useRef(null);
  const swallowClick = useRef(false);
  const night = theme === "dark";
  const root = document.documentElement;

  const settle = (toNight) => {
    root.classList.remove("sky-dragging");
    // Drop the inline value on the next frame so the change is a transition from where the hand let go.
    requestAnimationFrame(() => root.style.removeProperty("--n"));
    if (toNight !== night) {
      setTheme(toNight ? "dark" : "light");
      complete("sky");
      pop(toNight ? 0.7 : 1.3);
    }
  };

  const onDown = (ev) => {
    if (ev.button) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    drag.current = {
      y: ev.clientY, moved: false, from: night ? 100 : 0, now: night ? 100 : 0,
      travel: ev.currentTarget.offsetHeight * 1.5, lastY: ev.clientY, lastT: ev.timeStamp, speed: 0,
    };
  };
  const onMove = (ev) => {
    const d = drag.current;
    if (!d) return;
    const dy = ev.clientY - d.y;
    if (!d.moved && Math.abs(dy) < 5) return;
    d.moved = true;
    root.classList.add("sky-dragging");
    d.now = Math.min(100, Math.max(0, d.from + (dy / d.travel) * 100));
    d.speed = (ev.clientY - d.lastY) / Math.max(ev.timeStamp - d.lastT, 8);
    d.lastY = ev.clientY;
    d.lastT = ev.timeStamp;
    root.style.setProperty("--n", `${d.now}%`);
  };
  const onUp = (ev) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    swallowClick.current = ev.type === "pointerup";
    if (ev.type === "pointercancel") return settle(night);
    const flick = ev.timeStamp - d.lastT < 50 ? d.speed : 0;
    settle(Math.abs(flick) > 0.5 ? flick > 0 : d.now > 50);
  };
  const onClick = () => {
    if (swallowClick.current) {
      swallowClick.current = false;
      return;
    }
    settle(!night);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={night}
      aria-label="Night mode"
      className={`sky-toggle sky-${size}${done.has("sky") ? "" : " sky-nudge"}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onClick={onClick}
    >
      <span className="sun" aria-hidden="true">🌞</span>
      <span className="moon" aria-hidden="true">🌝</span>
      <span className="sky-label" aria-hidden="true">
        <span className="sky-verb">{canHover() ? "Click" : "Tap"} for </span>
        {night ? "day" : "night"}
      </span>
    </button>
  );
}
