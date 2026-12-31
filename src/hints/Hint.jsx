import { useEffect, useRef, useState } from "react";
import { useHints } from "./HintsContext";
import { HINTS } from "./hintList";
import { canHover } from "../lib/prefs";

/* A chat bubble that "types" for a moment before it speaks. Place it inside a positioned parent. */
export default function Hint({ id, side = "bottom", onShow }) {
  const { active, dismiss, report } = useHints();
  const anchor = useRef(null);
  const showing = active === id;
  const hint = HINTS.find((h) => h.id === id);

  useEffect(() => {
    const el = anchor.current.parentElement;
    const watcher = new IntersectionObserver(([entry]) => report(id, entry.isIntersecting), { threshold: 0.6 });
    watcher.observe(el);
    return () => {
      watcher.disconnect();
      report(id, false);
    };
  }, [id, report]);

  useEffect(() => {
    if (showing) onShow?.();
    // onShow is a one-off cue for when the bubble opens, so a new function identity must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showing]);

  return (
    <span ref={anchor} className={`hint hint-${side}`} role="status">
      {showing && <Bubble text={(!canHover() && hint.touch) || hint.text} onClose={() => dismiss(id)} />}
    </span>
  );
}

function Bubble({ text, onClose }) {
  const [typing, setTyping] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTyping(false), 850);
    return () => clearTimeout(timer);
  }, []);
  if (typing) {
    return (
      <span className="hint-bubble typing" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    );
  }
  return (
    <span className="hint-bubble">
      {text}
      <button type="button" className="hint-close" onClick={onClose} aria-label="Dismiss this hint">
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </span>
  );
}
