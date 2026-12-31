import "./Landing.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../lib/AppState";
import { CATEGORIES, EMOJIS, TOTAL, findByEmoji, findBySlug, randomEmoji, searchEmojis } from "../lib/emojis";
import { emit } from "../lib/bus";
import { pop } from "../lib/sound";
import { useHints } from "../hints/HintsContext";
import { HINTS } from "../hints/hintList";
import Hint from "../hints/Hint";
import TryList from "../hints/TryList";
import PileCanvas from "../Components/PileCanvas";
import SkyToggle from "../Components/SkyToggle";
import SoundToggle from "../Components/SoundToggle";
import HoldFace from "../Components/HoldFace";
import Quiz from "../Components/Quiz";
import Translator from "../Components/Translator";

const GRAVITY = [
  { mode: "earth", icon: "🌍", label: "Normal", tip: "Normal gravity" },
  { mode: "moon", icon: "🧑‍🚀", label: "Moon", tip: "Everything floats" },
  { mode: "flipped", icon: "🙃", label: "Flip", tip: "Fall up" },
];

export default function Landing() {
  const { asked, setAsked, startStamping, disco, toggleDisco } = useApp();
  const { complete, done } = useHints();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [gravity, setGravity] = useState("earth");
  const shelf = useRef(null);
  const slot = useRef(null);

  const found = useMemo(() => (query.trim() ? searchEmojis(query).results : null), [query]);
  const dropEntry = useMemo(() => state?.drop && findBySlug(state.drop), [state]);

  useEffect(() => {
    document.title = "EmojiMeans: what does that emoji mean?";
  }, []);

  useEffect(() => {
    if (done.size !== HINTS.length) return;
    const timer = setTimeout(() => emit("pile:rain", findByEmoji("🏆")), 600);
    return () => clearTimeout(timer);
  }, [done.size]);

  const pick = useCallback(
    (entry) => {
      setAsked(entry);
      complete("ask");
    },
    [setAsked, complete]
  );
  const thrown = useCallback(() => complete("throw"), [complete]);

  const changeGravity = (mode) => {
    setGravity(mode);
    emit("pile:gravity", mode);
    if (mode !== "earth") complete("gravity");
  };

  return (
    <main>
      <section className="hero">
        <PileCanvas matches={found} shelfRef={shelf} slotRef={slot} onPick={pick} onThrow={thrown} dropEntry={dropEntry} />

        <header className="bar">
          <Link to="/" className="wordmark">EmojiMeans</Link>
          <nav aria-label="Main">
            <Link className="chip" to="/search">All {TOTAL}</Link>
            <TryList />
            <SoundToggle />
          </nav>
        </header>

        <div className="hero-body">
          <h1>
            <span className="keep">
            What does{" "}
            <button
              type="button"
              className="asked"
              data-tip="Ask about another"
              aria-label={`${asked.name}. Show a different emoji`}
              onClick={() => {
                pop();
                setAsked(randomEmoji(EMOJIS.filter((e) => e.id !== asked.id)));
              }}
            >
              <span key={asked.id} className="dance">{asked.emoji}</span>
            </button>
            </span>{" "}
            mean?
          </h1>
          <div className="answer-slot" aria-live="polite">
            <p className="answer" key={asked.id}>
              <Link to={`/search?e=${asked.slug}`}>{asked.name}</Link>
              {asked.meaning}
            </p>
          </div>

          <form
            className="ask-form"
            role="search"
            data-try="type"
            onSubmit={(ev) => {
              ev.preventDefault();
              navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search");
            }}
          >
            <div className="field" ref={shelf} onClick={(ev) => ev.target === ev.currentTarget && ev.currentTarget.querySelector("input").focus()}>
              <label className="sr-only" htmlFor="hero-search">Search by feeling, name or emoji</label>
              <input
                id="hero-search"
                type="search"
                autoComplete="off"
                placeholder="tired, penguin, sarcastic"
                value={query}
                onChange={(ev) => {
                  setQuery(ev.target.value);
                  if (ev.target.value.trim().length > 2) complete("type");
                }}
              />
              <button type="submit" className="btn">{found?.length ? `See all ${found.length}` : "Search"}</button>
            </div>
            <Hint id="type" side="right" />
          </form>
          <div className="slot" ref={slot}>
            {found && !found.length && <p>Nothing for that one. Try a feeling, an animal or a food.</p>}
          </div>
          <p className="sr-only" role="status">{found ? `${found.length} matches` : ""}</p>
        </div>

        <div className="hero-sky" data-try="sky">
          <SkyToggle />
          <Hint id="sky" side="left" />
        </div>

        <div className="pile-hint" data-try="ask">
          <Hint id="ask" side="top" onShow={() => emit("pile:hop", window.innerWidth / 2)} />
        </div>
        <div className="pile-hint pile-hint-throw" data-try="throw">
          <Hint id="throw" side="top" onShow={() => emit("pile:hop", window.innerWidth / 3)} />
        </div>

        <div className="gravity" data-try="gravity">
          <div role="group" aria-label="Gravity">
            {GRAVITY.map((g) => (
              <button type="button" key={g.mode} aria-pressed={gravity === g.mode} data-tip={g.tip} onClick={() => changeGravity(g.mode)}>
                <span aria-hidden="true">{g.icon}</span>
                {g.label}
              </button>
            ))}
            <button type="button" data-tip="Give it a good shake" onClick={() => { pop(0.6); emit("pile:kick", 1.4); }}>
              <span aria-hidden="true">🫨</span>
              Shake
            </button>
          </div>
          <Hint id="gravity" side="top-left" />
        </div>
      </section>

      <section className="band browse" aria-labelledby="browse-title">
        <div className="wrap">
          <h2 id="browse-title">{TOTAL} emojis, each with its meaning written out</h2>
          <ul>
            {CATEGORIES.map((c) => (
              <li key={c.name}>
                <Link to={`/search?category=${encodeURIComponent(c.name)}`}>
                  <span className="browse-name">{c.name}</span>
                  <span className="browse-strip" aria-hidden="true">
                    {c.items.filter((_, i) => i % Math.floor(c.count / 14) === 0).slice(0, 14).map((e, i) => (
                      <span key={e.id} style={{ "--i": i }}>{e.emoji}</span>
                    ))}
                  </span>
                  <span className="browse-count">{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Quiz />
      <Translator />

      <section className="band toys" aria-labelledby="toys-title">
        <div className="wrap toys-wrap">
          <HoldFace />
          <div className="toys-side">
            <h2 id="toys-title">Completely useless things</h2>
            <p>None of this will help you find an emoji.</p>
            <div className="toy" data-try="stamp">
              <span className="toy-act">
                <button type="button" className="btn" onClick={startStamping}>Stamp the page</button>
                <Hint id="stamp" side="right" />
              </span>
              <p>Put {asked.emoji} anywhere you like, as many times as you like. <span className="shortcut">Shortcut: <kbd>S</kbd></span></p>
            </div>
            <div className="toy" data-try="disco">
              <span className="toy-act">
                <button type="button" className="btn" onClick={toggleDisco}>
                  {disco ? "Stop the disco" : "Start the disco"}
                </button>
                <Hint id="disco" side="right" />
              </span>
              <p>Lights, and a pile that can&apos;t stand still. Turn sound on for the beat. <span className="shortcut">Shortcut: <kbd>D</kbd></span></p>
            </div>
          </div>
        </div>
      </section>

      <footer className="band foot">
        <div className="wrap">
          <p>
            Made by <a href="https://www.linkedin.com/in/avadhut-noola/" target="_blank" rel="noreferrer">Avadhut Noola</a>.
            The code is on <a href="https://github.com/avadhut-noola/emoji-means" target="_blank" rel="noreferrer">GitHub</a>, and it&apos;s yours to use.
          </p>
          <Link className="btn" to="/search">Search all {TOTAL}</Link>
        </div>
      </footer>
    </main>
  );
}
