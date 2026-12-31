import { useState } from "react";
import { useApp } from "../lib/AppState";
import { randomEmoji } from "../lib/emojis";
import { pop } from "../lib/sound";

const MAX = 300;

/* While this is on, every click leaves an emoji on the page. Stamps stay put until cleared or you change page. */
export default function StampMode() {
  const { stamping, setStamping, asked, setAsked } = useApp();
  const [stamps, setStamps] = useState([]);
  const [cursor, setCursor] = useState(null);

  const stamp = (ev) => {
    pop(0.8 + Math.random() * 0.5);
    const mark = {
      key: ev.timeStamp + Math.random(),
      emoji: asked.emoji,
      x: ev.clientX + window.scrollX,
      y: ev.clientY + window.scrollY,
      turn: Math.random() * 50 - 25,
      size: 52 + Math.random() * 40,
    };
    setStamps((all) => [...all.slice(1 - MAX), mark]);
  };

  return (
    <>
      <div className="stamps" aria-hidden="true">
        {stamps.map((s) => (
          <span key={s.key} style={{ left: s.x, top: s.y, fontSize: s.size, "--turn": `${s.turn}deg` }}>
            {s.emoji}
          </span>
        ))}
      </div>
      {stamping && (
        <>
          <div
            className="stamp-sheet"
            onPointerMove={(ev) => ev.pointerType === "mouse" && setCursor({ x: ev.clientX, y: ev.clientY })}
            onPointerLeave={() => setCursor(null)}
            onClick={stamp}
          />
          {cursor && (
            <span className="stamp-cursor" aria-hidden="true" style={{ left: cursor.x, top: cursor.y }}>
              {asked.emoji}
            </span>
          )}
        </>
      )}
      {(stamping || stamps.length > 0) && (
        <div className="dock" role="toolbar" aria-label="Stamp mode">
          {stamping ? (
            <>
              <span className="dock-text">Click anywhere to stamp</span>
              <button type="button" className="btn btn-small" onClick={() => setAsked(randomEmoji())}>
                Change {asked.emoji}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-small" onClick={() => setStamping(true)}>
              Keep stamping
            </button>
          )}
          {stamps.length > 0 && (
            <button type="button" className="btn btn-small btn-quiet" onClick={() => setStamps([])}>
              Clear {stamps.length}
            </button>
          )}
          {stamping && (
            <button type="button" className="btn btn-small btn-quiet" onClick={() => setStamping(false)}>
              Done
            </button>
          )}
        </div>
      )}
    </>
  );
}
