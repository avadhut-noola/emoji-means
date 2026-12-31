import "./App.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppState } from "./lib/AppState";
import { findByEmoji } from "./lib/emojis";
import { load, save } from "./lib/prefs";
import { chime, setSound } from "./lib/sound";
import HintsProvider from "./hints/HintsProvider";
import { useHints } from "./hints/HintsContext";
import Landing from "./Pages/Landing";
import Dictionary from "./Pages/Dictionary";
import StampMode from "./Components/StampMode";
import Disco from "./Components/Disco";

// The theme used to be saved as a bare word, so read that format too.
const savedTheme = () => {
  try {
    return localStorage.getItem("theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
};

function Shell() {
  const { complete } = useHints();
  const { pathname } = useLocation();
  const [theme, setTheme] = useState(savedTheme);
  const [asked, setAsked] = useState(() => findByEmoji("🙃"));
  const [stamping, setStamping] = useState(false);
  const [disco, setDisco] = useState(false);
  const [sound, setSoundOn] = useState(() => load("sound", true));
  const [recents, setRecents] = useState(() => load("recents", []));
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(0);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* the theme lasts for this visit only */
    }
  }, [theme]);

  const say = useCallback((text) => {
    clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const copy = useCallback(
    async (entry) => {
      try {
        await navigator.clipboard.writeText(entry.emoji);
      } catch {
        say("Your browser blocked copying. Select the emoji and copy it by hand.");
        return false;
      }
      if (entry.slug) setRecents((prev) => {
        const next = [entry.slug, ...prev.filter((s) => s !== entry.slug)].slice(0, 12);
        save("recents", next);
        return next;
      });
      say(`Copied ${entry.emoji}`);
      complete("copy");
      return true;
    },
    [complete, say]
  );

  useEffect(() => {
    setSound(sound);
    save("sound", sound);
  }, [sound]);

  const toggleSound = useCallback(() => {
    setSound(!sound);
    if (!sound) chime();
    setSoundOn(!sound);
  }, [sound]);

  const startStamping = useCallback(() => {
    setStamping(true);
    complete("stamp");
  }, [complete]);

  const toggleDisco = useCallback(() => {
    setDisco((d) => !d);
    complete("disco");
  }, [complete]);

  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key === "Escape") {
        setStamping(false);
        setDisco(false);
        return;
      }
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest?.("input, textarea, select, dialog")) return;
      if (ev.key.toLowerCase() === "s") startStamping();
      if (ev.key.toLowerCase() === "d") toggleDisco();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [startStamping, toggleDisco]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setStamping(false);
  }, [pathname]);

  const value = useMemo(
    () => ({
      theme, setTheme, asked, setAsked, stamping, setStamping, startStamping,
      disco, setDisco, toggleDisco, sound, toggleSound, recents, copy, say,
    }),
    [theme, asked, stamping, startStamping, disco, toggleDisco, sound, toggleSound, recents, copy, say]
  );

  return (
    <AppState.Provider value={value}>
      <div className="page">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/search" element={<Dictionary />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <StampMode key={pathname} />
      </div>
      <Disco />
      <div className="toast" role="status" data-show={Boolean(toast)}>
        {toast}
      </div>
    </AppState.Provider>
  );
}

export default function App() {
  return (
    <HintsProvider>
      <Shell />
    </HintsProvider>
  );
}
