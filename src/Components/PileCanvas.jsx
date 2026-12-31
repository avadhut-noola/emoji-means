import { useEffect, useRef } from "react";
import { Pile } from "../lib/pile";
import { EMOJIS } from "../lib/emojis";
import { on } from "../lib/bus";
import { prefersReducedMotion } from "../lib/prefs";
import { pop, thud } from "../lib/sound";

/* Mounts the physics pile. `shelfRef` is what emojis can land on, `slotRef` is where search matches line up. */
export default function PileCanvas({ matches, shelfRef, slotRef, onPick, onThrow, dropEntry }) {
  const canvas = useRef(null);
  const label = useRef(null);
  const pile = useRef(null);
  const latest = useRef({});

  useEffect(() => {
    latest.current = { onPick, onThrow, matches };
  });

  useEffect(() => {
    const el = canvas.current;
    const tag = label.current;
    const p = new Pile(el, {
      pool: EMOJIS,
      reduced: prefersReducedMotion(),
      onHover: (body) => {
        tag.dataset.show = Boolean(body);
        if (!body) return;
        tag.textContent = body.entry.name;
        const half = tag.offsetWidth / 2 + 8;
        const x = Math.min(Math.max(body.x, half), el.clientWidth - half);
        tag.style.transform = `translate(calc(${x}px - 50%), calc(${body.y - body.r * 1.25}px - 100%))`;
      },
      onPick: (entry, x, y) => {
        pop();
        latest.current.onPick(entry, x, y);
      },
      onThrow: (entry) => {
        thud();
        latest.current.onThrow(entry);
      },
    });
    pile.current = p;

    const measure = () => {
      const box = el.getBoundingClientRect();
      const shelf = shelfRef.current?.getBoundingClientRect();
      const slot = slotRef.current?.getBoundingClientRect();
      if (shelf) {
        p.shelf = {
          left: shelf.left - box.left, right: shelf.right - box.left,
          y: shelf.top - box.top + shelf.height / 2, radius: shelf.height / 2,
        };
      }
      p.slot = slot && { left: slot.left - box.left, top: slot.top - box.top, width: slot.width, height: slot.height };
    };
    const resized = new ResizeObserver(() => {
      p.resize();
      measure();
      if (latest.current.matches) p.summon(latest.current.matches, p.slot);
    });
    resized.observe(el);
    if (shelfRef.current) resized.observe(shelfRef.current.parentElement);
    measure();
    document.fonts.ready.then(measure); // the headline changes height when its font arrives

    const seen = new IntersectionObserver(([entry]) => p.setVisible(entry.isIntersecting));
    seen.observe(el);

    const off = [
      on("pile:gravity", (mode) => p.setGravity(mode)),
      on("pile:kick", (power) => p.kick(power)),
      on("pile:hop", (x) => p.hopNear(x - el.getBoundingClientRect().left)),
      on("pile:rain", (entry) => p.rain(entry)),
    ];
    return () => {
      off.forEach((f) => f());
      resized.disconnect();
      seen.disconnect();
      p.destroy();
    };
  }, [shelfRef, slotRef]);

  useEffect(() => {
    pile.current?.summon(matches, pile.current.slot);
  }, [matches]);

  useEffect(() => {
    if (!dropEntry) return;
    const timer = setTimeout(() => pile.current?.drop(dropEntry), 1500);
    return () => clearTimeout(timer);
  }, [dropEntry]);

  return (
    <>
      <canvas ref={canvas} className="pile" aria-hidden="true" />
      <div ref={label} className="float-label pile-label" data-show="false" aria-hidden="true" />
    </>
  );
}
