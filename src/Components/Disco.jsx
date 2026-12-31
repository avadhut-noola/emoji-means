import { useEffect } from "react";
import { useApp } from "../lib/AppState";
import { emit } from "../lib/bus";
import { prefersReducedMotion } from "../lib/prefs";
import { beat } from "../lib/sound";

/* Colours change about once a second, well under the three flashes a second that can trigger seizures. */
export default function Disco() {
  const { disco, setDisco } = useApp();

  useEffect(() => {
    document.documentElement.toggleAttribute("data-disco", disco);
    if (!disco) return;
    let n = 0;
    const timer = setInterval(() => {
      beat(n++);
      if (n % 2 && !prefersReducedMotion()) emit("pile:kick", 0.55);
    }, 520);
    return () => clearInterval(timer);
  }, [disco]);

  if (!disco) return null;
  return (
    <>
      <div className="disco-lights" aria-hidden="true" />
      <button type="button" className="disco-ball" onClick={() => setDisco(false)} data-tip="Click to stop (Esc)">
        <span className="sr-only">Stop the disco</span>
        <span aria-hidden="true">🪩</span>
      </button>
    </>
  );
}
