import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../lib/AppState";
import { translate } from "../lib/emojis";
import { canHover } from "../lib/prefs";

const EXAMPLES = [
  "Took the dog to the beach, now I'm tired",
  "My brain exploded playing guitar with a robot",
  "Angry goose, no, angry swan at the castle",
  "Hot dog for breakfast on a rocket",
];

/* Your sentence on the right, the emoji reply on the left, the way a chat would show it. */
export default function Translator() {
  const { copy } = useApp();
  const [text, setText] = useState(EXAMPLES[0]);
  const reply = useMemo(() => translate(text), [text]);
  const joined = reply.map((r) => r.entry.emoji).join("");

  return (
    <section className="band chat" aria-labelledby="chat-title">
      <div className="wrap chat-wrap">
        <div className="chat-intro">
          <h2 id="chat-title">Say it without the words</h2>
          <p>
            Type a sentence and every word we have an emoji for gets swapped.
            {canHover() && " Hover the reply to see which word became what."}
          </p>
          <div className="chat-examples">
            {EXAMPLES.slice(1).map((ex) => (
              <button type="button" key={ex} onClick={() => setText(ex)}>
                {ex}
              </button>
            ))}
          </div>
        </div>
        <div className="thread">
          <p className="msg msg-out" aria-hidden="true">{text || "…"}</p>
          <div className="msg msg-in" aria-live="polite">
            {reply.length ? (
              reply.map((r, i) => (
                <Link key={`${r.word}-${i}`} to={`/search?e=${r.entry.slug}`} data-tip={r.word} aria-label={`${r.word}: ${r.entry.name}`}>
                  {r.entry.emoji}
                </Link>
              ))
            ) : (
              <span className="msg-none">
                {text.trim() ? "I don't have an emoji for any of that. Try an animal, a food or a feeling." : "Go on, type something."}
              </span>
            )}
          </div>
          <div className="composer" onClick={(ev) => ev.target === ev.currentTarget && ev.currentTarget.querySelector("input").focus()}>
            <label className="sr-only" htmlFor="sentence">Your sentence</label>
            <input id="sentence" value={text} maxLength={120} autoComplete="off" onChange={(ev) => setText(ev.target.value)} />
            <button type="button" className="btn" disabled={!joined} onClick={() => copy({ emoji: joined })}>
              Copy
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
