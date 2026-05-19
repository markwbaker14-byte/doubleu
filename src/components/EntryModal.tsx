import { useState } from "react";
import { sanitizeDisplayName } from "../lib/sanitize";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { getOrCreateAnonId } from "../lib/anonId";
import { refineTask } from "../lib/api";

type Props = {
  onCancel: () => void;
  onJoined: (data: { displayName: string; anonId: string; rawTask: string; refinedTask: string }) => void;
};

export function EntryModal({ onCancel, onJoined }: Props) {
  const [displayName, setDisplayName] = useLocalStorage("doubleu.displayName", "");
  const [rawTask, setRawTask] = useState("");
  const [busy, setBusy] = useState(false);

  async function step_in() {
    const cleanName = sanitizeDisplayName(displayName);
    if (!cleanName) return;
    setBusy(true);
    const anonId = getOrCreateAnonId();
    const refined = await refineTask(rawTask.trim() || "this thing", anonId);
    onJoined({ displayName: cleanName, anonId, rawTask: rawTask.trim(), refinedTask: refined });
  }

  return (
    <div role="dialog" aria-label="Step in">
      <div>
        <h2>Step in</h2>
        <label>
          Your name
          <input
            type="text"
            maxLength={24}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="What should people call you?"
          />
        </label>
        <label>
          What are you working on?
          <textarea
            rows={3}
            value={rawTask}
            onChange={(e) => setRawTask(e.target.value)}
            placeholder="A line or two — we'll keep it on screen."
          />
        </label>
        <p style={{ fontSize: 13, opacity: 0.7 }}>
          Mic stays muted until you press talk. We only use audio for ambient presence — no recording.
        </p>
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={step_in} disabled={busy || !displayName.trim()}>
            {busy ? "Stepping in…" : "Step in"}
          </button>
          <button onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
