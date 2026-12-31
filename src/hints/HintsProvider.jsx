import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HintsContext } from "./HintsContext";
import { HINTS } from "./hintList";
import { load, save } from "../lib/prefs";

const QUIET = 2600; // wait for a pause before speaking
const MAX_SHOWS = 2; // ignored twice means not interested

/* Shows one hint at a time, only when its target is on screen, only after the visitor has paused,
   and never for something they already worked out. */
export default function HintsProvider({ children }) {
  const [done, setDone] = useState(() => new Set(load("hints.done", [])));
  const [enabled, setEnabled] = useState(() => load("hints.on", true));
  const [active, setActive] = useState(null);
  const onScreen = useRef(new Set());
  const shows = useRef(load("hints.shows", {}));
  const forced = useRef(null);
  const lastMove = useRef(0);

  const complete = useCallback((id) => {
    setDone((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev).add(id);
      save("hints.done", [...next]);
      return next;
    });
    if (forced.current === id) forced.current = null;
    setActive((a) => (a === id ? null : a));
  }, []);

  const dismiss = useCallback((id) => {
    shows.current = { ...shows.current, [id]: MAX_SHOWS };
    save("hints.shows", shows.current);
    if (forced.current === id) forced.current = null;
    setActive(null);
  }, []);

  /** "Show me" from the list: this hint jumps the queue, even if it was dismissed before. */
  const request = useCallback((id) => {
    forced.current = id;
    setActive(onScreen.current.has(id) ? id : null);
  }, []);

  const report = useCallback((id, visible) => {
    if (visible) onScreen.current.add(id);
    else onScreen.current.delete(id);
    if (!visible) setActive((a) => (a === id ? null : a));
    else if (forced.current === id) setActive(id);
  }, []);

  const toggle = useCallback(() => {
    setEnabled((on) => {
      save("hints.on", !on);
      return !on;
    });
    setActive(null);
  }, []);

  const reset = useCallback(() => {
    shows.current = {};
    save("hints.shows", {});
    save("hints.done", []);
    setDone(new Set());
  }, []);

  useEffect(() => {
    lastMove.current = performance.now();
    const stir = () => {
      lastMove.current = performance.now();
    };
    const events = ["pointerdown", "keydown", "wheel", "touchmove", "scroll"];
    events.forEach((n) => window.addEventListener(n, stir, { passive: true }));
    return () => events.forEach((n) => window.removeEventListener(n, stir));
  }, []);

  useEffect(() => {
    if (!enabled || active) return;
    const timer = setInterval(() => {
      if (document.hidden || document.querySelector("dialog[open]")) return;
      if (performance.now() - lastMove.current < QUIET) return;
      const next = HINTS.find(
        (h) => onScreen.current.has(h.id) && !done.has(h.id) && (shows.current[h.id] ?? 0) < MAX_SHOWS
      );
      if (!next) return;
      shows.current = { ...shows.current, [next.id]: (shows.current[next.id] ?? 0) + 1 };
      save("hints.shows", shows.current);
      setActive(next.id);
    }, 400);
    return () => clearInterval(timer);
  }, [enabled, active, done]);

  const value = useMemo(
    () => ({ done, active, enabled, complete, dismiss, request, report, toggle, reset }),
    [done, active, enabled, complete, dismiss, request, report, toggle, reset]
  );
  return <HintsContext.Provider value={value}>{children}</HintsContext.Provider>;
}
