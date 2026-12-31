import { useApp } from "../lib/AppState";

export default function SoundToggle() {
  const { sound, toggleSound } = useApp();
  return (
    <button
      type="button"
      className="chip chip-icon"
      aria-pressed={sound}
      aria-label="Sound"
      data-tip={sound ? "Sound is on" : "Sound is off"}
      onClick={toggleSound}
    >
      <span aria-hidden="true">{sound ? "🔊" : "🔇"}</span>
    </button>
  );
}
