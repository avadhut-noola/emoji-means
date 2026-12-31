import { useEffect, useRef, useState } from "react";
import Hint from "../hints/Hint";
import { useHints } from "../hints/HintsContext";
import { burst } from "../lib/burst";
import { emit } from "../lib/bus";
import { prefersReducedMotion } from "../lib/prefs";
import { strain, thud } from "../lib/sound";

const FACES = ["😐", "😟", "😣", "😖", "😫", "🥵", "🤬"];
const HOLD_MS = 3200;

/* It says not to hold it. Hold it long enough and its head explodes. */
export default function HoldFace() {
  const { complete } = useHints();
  const face = useRef(null);
  const raf = useRef(0);
  const start = useRef(0);
  const [stage, setStage] = useState(0);
  const [mood, setMood] = useState("calm"); // calm, held, relieved, popped
  const [pops, setPops] = useState(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const explode = () => {
    cancelAnimationFrame(raf.current);
    start.current = 0;
    const box = face.current.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top + box.height / 2, ["💥", "🧠", "🤯", "⭐", "💨"], 18, 220);
    thud();
    emit("pile:kick", 1.2);
    face.current.style.transform = "";
    setMood("popped");
    setPops((n) => n + 1);
    complete("hold");
  };

  const squeeze = (now) => {
    const p = (now - start.current) / HOLD_MS;
    if (p >= 1) return explode();
    const next = Math.min(FACES.length - 1, Math.floor(p * FACES.length));
    setStage((s) => {
      if (s !== next) strain(p);
      return next;
    });
    const shake = prefersReducedMotion() ? 0 : p * p * 9;
    const x = (Math.random() - 0.5) * shake;
    const y = (Math.random() - 0.5) * shake;
    face.current.style.transform = `translate(${x}px, ${y}px) scale(${1 + p * 0.55})`;
    raf.current = requestAnimationFrame(squeeze);
  };

  const press = () => {
    if (start.current) return;
    start.current = performance.now();
    setStage(0);
    setMood("held");
    raf.current = requestAnimationFrame(squeeze);
  };
  const release = () => {
    if (!start.current) return;
    start.current = 0;
    cancelAnimationFrame(raf.current);
    face.current.style.transform = "";
    setMood("relieved");
  };

  const line = {
    calm: "Please don't hold this.",
    held: ["Hey.", "I said don't.", "Seriously.", "It's getting tight in here.", "Let go!", "LET GO", "$#@%!"][stage],
    relieved: "Thank you. Never do that again.",
    popped: pops > 1 ? `That's ${pops} heads you owe me.` : "I asked nicely.",
  }[mood];
  const glyph = { calm: "😐", held: FACES[stage], relieved: "😮‍💨", popped: "🤯" }[mood];

  return (
    <div className="hold" data-try="hold">
      <p className="hold-line" aria-live="polite">{line}</p>
      <button
        type="button"
        className="hold-face"
        aria-label="A face that asks not to be held"
        onPointerDown={(ev) => {
          if (ev.button) return;
          ev.currentTarget.setPointerCapture(ev.pointerId);
          press();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(ev) => ev.preventDefault()}
        onKeyDown={(ev) => {
          if (ev.key !== " " && ev.key !== "Enter") return;
          ev.preventDefault();
          if (!ev.repeat) press();
        }}
        onKeyUp={release}
        onBlur={release}
      >
        <span ref={face} aria-hidden="true">{glyph}</span>
      </button>
      <Hint id="hold" side="right" />
    </div>
  );
}
