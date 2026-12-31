import { useRef, useState } from "react";
import { CATEGORIES, relatedTo } from "../lib/emojis";
import { burst } from "../lib/burst";
import { load, save } from "../lib/prefs";
import { chime, thud } from "../lib/sound";

const FACES = CATEGORIES.find((c) => c.name === "Smileys").items;

/* Wrong answers come from the emojis that read most like the right one, which is what makes it hard. */
function deal(previous) {
  let answer;
  do answer = FACES[Math.floor(Math.random() * FACES.length)];
  while (answer.id === previous);
  const near = relatedTo(answer, 14).filter((e) => e.category === "Smileys");
  const wrong = near.sort(() => Math.random() - 0.5).slice(0, 3);
  return { answer, options: [answer, ...wrong].sort(() => Math.random() - 0.5) };
}

export default function Quiz() {
  const [round, setRound] = useState(() => deal());
  const [guess, setGuess] = useState(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(() => load("quiz.best", 0));
  const next = useRef(null);
  const right = guess && guess.id === round.answer.id;

  const choose = (entry, ev) => {
    if (guess) return;
    setGuess(entry);
    if (entry.id === round.answer.id) {
      const now = streak + 1;
      setStreak(now);
      if (now > best) {
        setBest(now);
        save("quiz.best", now);
      }
      const box = ev.currentTarget.getBoundingClientRect();
      burst(box.left + box.width / 2, box.top + box.height / 2, [entry.emoji], 10, 130);
      chime();
    } else {
      setStreak(0);
      thud();
    }
    requestAnimationFrame(() => next.current?.focus({ preventScroll: true }));
  };

  return (
    <section className="band quiz" aria-labelledby="quiz-title">
      <div className="wrap">
        <div className="quiz-head">
          <h2 id="quiz-title">Which face is this?</h2>
          <p className="quiz-score">
            Streak <b key={streak}>{streak}</b> Best <b>{best}</b>
          </p>
        </div>
        <blockquote className="quiz-clue">{round.answer.meaning}</blockquote>
        <div className="quiz-options">
          {round.options.map((e) => (
            <button
              type="button"
              key={e.id}
              className="quiz-option"
              data-state={guess && (e.id === round.answer.id ? "right" : e.id === guess.id ? "wrong" : "rest")}
              aria-disabled={Boolean(guess)}
              onClick={(ev) => choose(e, ev)}
            >
              <span aria-hidden="true">{e.emoji}</span>
              <span className={guess ? "quiz-name" : "sr-only"}>{e.name}</span>
            </button>
          ))}
        </div>
        <div className="quiz-foot" aria-live="polite">
          {guess ? (
            <>
              <p>{right ? "Got it." : `Easy to mix up. It was ${round.answer.emoji} ${round.answer.name}.`}</p>
              <button
                ref={next}
                type="button"
                className="btn"
                onClick={() => {
                  setGuess(null);
                  setRound(deal(round.answer.id));
                }}
              >
                Next face
              </button>
            </>
          ) : (
            <p>Pick the one that matches the description.</p>
          )}
        </div>
      </div>
    </section>
  );
}
