import { useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useHints } from "./HintsContext";
import { HINTS } from "./hintList";

/* The "Things to try" button in the header, and the checklist behind it. */
export default function TryList() {
  const { done, enabled, request, toggle, reset } = useHints();
  const dialog = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const show = (hint) => {
    dialog.current.close();
    if (pathname !== hint.where) navigate(hint.where);
    request(hint.id);
    // The target may belong to a page that is still mounting.
    setTimeout(() => {
      document.querySelector(`[data-try="${hint.id}"]`)?.scrollIntoView({ block: "center" });
    }, 120);
  };

  return (
    <>
      <button type="button" className="chip" onClick={() => dialog.current.showModal()}>
        <span><span className="wide-only">Things to </span>try</span>
        <span className="chip-count" aria-label={`${done.size} of ${HINTS.length} found`}>
          {done.size}/{HINTS.length}
        </span>
      </button>
      <dialog
        ref={dialog}
        className="tries"
        aria-labelledby="tries-title"
        onClick={(ev) => ev.target === dialog.current && dialog.current.close()}
      >
        <div className="tries-body">
          <h2 id="tries-title">Things to try</h2>
          <p>
            {done.size === HINTS.length
              ? "You found all of them. The pile has something for you."
              : "Pick one and we'll take you to it."}
          </p>
          <ul>
            {HINTS.map((h) => (
              <li key={h.id}>
                <button type="button" onClick={() => show(h)}>
                  <span aria-hidden="true">{done.has(h.id) ? "✅" : "⬜"}</span>
                  {h.label}
                  {done.has(h.id) && <span className="sr-only"> (done)</span>}
                </button>
              </li>
            ))}
          </ul>
          <div className="tries-foot">
            <label>
              <input type="checkbox" checked={enabled} onChange={toggle} /> Show hints as I go
            </label>
            {done.size > 0 && (
              <button type="button" className="link" onClick={reset}>
                Start over
              </button>
            )}
            <button type="button" className="btn btn-small" onClick={() => dialog.current.close()}>
              Close
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
