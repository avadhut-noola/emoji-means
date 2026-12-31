import "./Dictionary.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../lib/AppState";
import { CATEGORIES, TOTAL, codePoints, findByEmoji, findBySlug, relatedTo, searchEmojis } from "../lib/emojis";
import { burst } from "../lib/burst";
import { canHover, prefersReducedMotion } from "../lib/prefs";
import { pop } from "../lib/sound";
import { useHints } from "../hints/HintsContext";
import Hint from "../hints/Hint";
import TryList from "../hints/TryList";
import SkyToggle from "../Components/SkyToggle";
import SoundToggle from "../Components/SoundToggle";

const SUGGESTIONS = ["tired", "sarcastic", "party", "penguin", "space"];

export default function Dictionary() {
  const { asked, setAsked, copy, recents } = useApp();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const category = CATEGORIES.find((c) => c.name === params.get("category"))?.name ?? "All";
  const chosen = findBySlug(params.get("e") ?? "");
  const search = useRef(null);
  const list = useRef(null);
  const [wide, setWide] = useState(() => matchMedia("(min-width: 900px)").matches);

  useEffect(() => {
    document.title = "Search emojis by meaning | EmojiMeans";
    const mq = matchMedia("(min-width: 900px)");
    const sync = () => setWide(mq.matches);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const update = useCallback(
    (changes) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(changes)) {
            if (v) next.set(k, v);
            else next.delete(k);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const { results, corrected } = useMemo(() => searchEmojis(query), [query]);
  const searching = Boolean(query.trim());
  const inCategory = useCallback((e) => category === "All" || e.category === category, [category]);
  const shown = useMemo(() => results.filter(inCategory), [results, inCategory]);

  // On wide screens something is always open. On phones the sheet waits for a tap.
  const open = chosen ?? (wide ? (searching ? shown[0] : null) ?? asked ?? findByEmoji("🙃") : null);

  const select = useCallback(
    (entry) => {
      pop();
      setAsked(entry);
      update({ e: entry.slug });
    },
    [setAsked, update]
  );

  const copyFrom = useCallback(
    async (entry, el) => {
      const box = el.getBoundingClientRect();
      if (await copy(entry)) burst(box.left + box.width / 2, box.top + box.height / 2, [entry.emoji], 9, 110);
    },
    [copy]
  );

  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key !== "/" || ev.target.closest("input, dialog")) return;
      ev.preventDefault();
      search.current.focus();
      search.current.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* Arrow keys walk the keys by position on screen, so they work across category breaks. */
  const onArrow = (ev) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    const vertical = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (!step && !vertical) return;
    const keys = [...list.current.querySelectorAll("[data-key]")];
    const at = keys.indexOf(document.activeElement);
    if (at < 0) return;
    ev.preventDefault();
    if (step) return keys[at + step]?.focus();
    const from = keys[at].getBoundingClientRect();
    let best = null;
    let bestScore = Infinity;
    for (const k of keys) {
      const box = k.getBoundingClientRect();
      const dy = (box.top - from.top) * vertical;
      if (dy < 8) continue;
      const score = dy * 4 + Math.abs(box.left - from.left);
      if (score < bestScore) [best, bestScore] = [k, score];
    }
    best?.focus();
  };

  const groups = category === "All" ? CATEGORIES : CATEGORIES.filter((c) => c.name === category);
  const recent = recents.map(findBySlug).filter(Boolean);
  const countFor = (name) =>
    searching ? results.filter((e) => name === "All" || e.category === name).length
      : name === "All" ? TOTAL : CATEGORIES.find((c) => c.name === name).count;

  return (
    <main className="dict">
      <header className="bar">
        <Link to="/" className="wordmark" data-tip="Back to the pile">EmojiMeans</Link>
        <nav aria-label="Main">
          <TryList />
          <SoundToggle />
          <SkyToggle size="small" />
        </nav>
      </header>

      <div className="dict-top">
        <h1 className="sr-only">Search emojis by meaning</h1>
        <form
          role="search"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (searching && shown[0]) copyFrom(shown[0], search.current);
          }}
        >
          <label htmlFor="dict-search">Find an emoji</label>
          <input
            ref={search}
            id="dict-search"
            type="search"
            autoComplete="off"
            autoFocus={canHover()}
            placeholder="a feeling, a thing, or an emoji"
            value={query}
            onChange={(ev) => update({ q: ev.target.value, e: null })}
          />
          <p className="dict-tip">
            {searching && shown[0] ? (
              <><kbd>Enter</kbd> copies {shown[0].emoji}</>
            ) : (
              <><kbd>/</kbd> jumps back here from anywhere</>
            )}
          </p>
        </form>
        <div className="filters" role="group" aria-label="Category">
          {["All", ...CATEGORIES.map((c) => c.name)].map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={category === name}
              onClick={() => update({ category: name === "All" ? null : name })}
            >
              {name} <span>{countFor(name)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="dict-body">
        <div className="dict-list" ref={list} onKeyDown={onArrow}>
          <p className="sr-only" role="status">{searching ? `${shown.length} results` : ""}</p>

          {!searching && recent.length > 0 && (
            <section aria-label="Copied recently">
              <h2>Copied recently</h2>
              <div className="keys">
                {recent.map((e) => <Key key={e.id} entry={e} open={open} onSelect={select} onCopy={copyFrom} />)}
              </div>
            </section>
          )}

          {!searching && (
            <Keyboard groups={groups} open={open} onSelect={select} onCopy={copyFrom} />
          )}

          {searching && corrected && shown.length > 0 && (
            <p className="dict-note">Nothing says &ldquo;{query.trim()}&rdquo;, so these are for &ldquo;{corrected}&rdquo;.</p>
          )}
          {searching && shown.length > 0 && (
            <ul className="rows">
              {shown.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    data-key
                    className="row"
                    aria-pressed={open?.id === e.id}
                    onClick={() => select(e)}
                    onDoubleClick={(ev) => copyFrom(e, ev.currentTarget.firstElementChild)}
                  >
                    <span className="row-emoji" aria-hidden="true">{e.emoji}</span>
                    <span>
                      <b><Marked text={e.name} query={corrected ?? query} /></b>
                      <Marked text={e.meaning} query={corrected ?? query} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {searching && shown.length === 0 && (
            <div className="dict-empty">
              <p className="dict-empty-face" aria-hidden="true">🫥</p>
              {results.length > 0 ? (
                <>
                  <p>Nothing in {category} for &ldquo;{query.trim()}&rdquo;, but there {results.length === 1 ? "is 1" : `are ${results.length}`} elsewhere.</p>
                  <button type="button" className="btn" onClick={() => update({ category: null })}>Show all categories</button>
                </>
              ) : (
                <>
                  <p>Nothing for &ldquo;{query.trim()}&rdquo; yet. One of these might be closer:</p>
                  <div className="dict-suggest">
                    {SUGGESTIONS.map((s) => (
                      <button type="button" key={s} className="chip" onClick={() => update({ q: s, category: null })}>{s}</button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {open && (
          <Detail key={open.id} entry={open} onSelect={select} onCopy={copyFrom} onClose={wide ? null : () => update({ e: null })} />
        )}
      </div>
    </main>
  );
}

function Key({ entry, open, onSelect, onCopy }) {
  return (
    <button
      type="button"
      data-key
      className="key"
      aria-pressed={open?.id === entry.id}
      aria-label={entry.name}
      onClick={() => onSelect(entry)}
      onDoubleClick={(ev) => onCopy(entry, ev.currentTarget)}
    >
      <span aria-hidden="true">{entry.emoji}</span>
    </button>
  );
}

/* The full set, laid out like an emoji keyboard. Keys swell as the cursor gets close to them. */
function Keyboard({ groups, open, onSelect, onCopy }) {
  const root = useRef(null);
  const tag = useRef(null);

  useEffect(() => {
    if (!canHover()) return;
    const el = root.current;
    const label = tag.current;
    const still = prefersReducedMotion();
    let raf = 0;
    let point = null;
    let swollen = new Set();

    const paint = () => {
      raf = 0;
      const next = new Set();
      if (point && !still) {
        for (const key of el.querySelectorAll(".key")) {
          const box = key.getBoundingClientRect();
          const d = Math.hypot(box.left + box.width / 2 - point.x, box.top + box.height / 2 - point.y);
          if (d > 120) continue;
          key.firstElementChild.style.transform = `scale(${1 + 0.55 * (1 - d / 120) ** 1.5})`;
          next.add(key);
        }
      }
      for (const key of swollen) if (!next.has(key)) key.firstElementChild.style.transform = "";
      swollen = next;
    };
    const queue = () => {
      raf ||= requestAnimationFrame(paint);
    };
    const move = (ev) => {
      point = { x: ev.clientX, y: ev.clientY };
      const key = ev.target.closest(".key");
      label.dataset.show = Boolean(key);
      if (key) {
        const box = key.getBoundingClientRect();
        label.textContent = key.getAttribute("aria-label");
        label.style.transform = `translate(calc(${box.left + box.width / 2}px - 50%), calc(${box.top - 12}px - 100%))`;
      }
      queue();
    };
    const leave = () => {
      point = null;
      label.dataset.show = false;
      queue();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", leave, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", leave);
    };
  }, [groups]);

  return (
    <div ref={root} className="keyboard">
      {groups.map((g, i) => (
        <section key={g.name} aria-label={g.name}>
          <h2>{g.name}</h2>
          <div className="keys-holder">
            <div className="keys">
              {g.items.map((e) => <Key key={e.id} entry={e} open={open} onSelect={onSelect} onCopy={onCopy} />)}
            </div>
            {i === 0 && <span className="keys-hint" data-try="copy"><Hint id="copy" side="bottom" /></span>}
          </div>
        </section>
      ))}
      <div ref={tag} className="float-label key-label" data-show="false" aria-hidden="true" />
    </div>
  );
}

/* Highlights the words that matched. */
function Marked({ text, query }) {
  const tokens = query.toLowerCase().match(/[a-z0-9]+/g);
  if (!tokens) return text;
  const parts = text.split(new RegExp(`(${tokens.join("|")})`, "gi"));
  return parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
}

function Detail({ entry, onSelect, onCopy, onClose }) {
  const { say } = useApp();
  const { complete } = useHints();
  const navigate = useNavigate();
  const big = useRef(null);
  const similar = useMemo(() => relatedTo(entry), [entry]);
  const canSpeak = "speechSynthesis" in window;

  // The face leans toward the cursor.
  const lean = (ev) => {
    if (ev.pointerType !== "mouse" || prefersReducedMotion()) return;
    const box = ev.currentTarget.getBoundingClientRect();
    const x = (ev.clientX - box.left) / box.width - 0.5;
    const y = (ev.clientY - box.top) / box.height - 0.5;
    big.current.style.transform = `perspective(500px) rotateY(${x * 38}deg) rotateX(${-y * 38}deg)`;
  };

  return (
    <aside className="detail" aria-label={entry.name}>
      {onClose && (
        <button type="button" className="detail-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 12 12" width="16" height="16" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      )}
      <button
        type="button"
        className="detail-face"
        aria-label={`Poke ${entry.name}`}
        onPointerMove={lean}
        onPointerLeave={() => (big.current.style.transform = "")}
        onClick={(ev) => {
          pop(0.8 + Math.random() * 0.6);
          const box = ev.currentTarget.getBoundingClientRect();
          burst(box.left + box.width / 2, box.top + box.height / 2, [entry.emoji], 6, 120);
        }}
      >
        <span ref={big} aria-hidden="true"><span className="detail-pop">{entry.emoji}</span></span>
      </button>
      <h2>{entry.name}</h2>
      <p className="detail-meaning">{entry.meaning}</p>
      <div className="detail-actions">
        <button type="button" className="btn" onClick={(ev) => onCopy(entry, ev.currentTarget)}>Copy {entry.emoji}</button>
        <button
          type="button"
          className="btn btn-quiet"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(`${location.origin}/search?e=${entry.slug}`);
              say("Link copied");
            } catch {
              say("Your browser blocked copying. The link is in the address bar.");
            }
          }}
        >
          Copy link
        </button>
        {canSpeak && (
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              speechSynthesis.cancel();
              speechSynthesis.speak(new SpeechSynthesisUtterance(`${entry.name}. ${entry.meaning}`));
            }}
          >
            Read aloud
          </button>
        )}
        <span className="detail-drop" data-try="drop">
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              complete("drop");
              navigate("/", { state: { drop: entry.slug } });
            }}
          >
            Drop in the pile
          </button>
          <Hint id="drop" side="top-left" />
        </span>
      </div>
      <h3>Close to this one</h3>
      <div className="detail-similar">
        {similar.map((e) => (
          <button type="button" key={e.id} aria-label={e.name} data-tip={e.name} onClick={() => onSelect(e)}>
            <span aria-hidden="true">{e.emoji}</span>
          </button>
        ))}
      </div>
      <p className="detail-code">{entry.category}, <code>{codePoints(entry.emoji)}</code></p>
    </aside>
  );
}
