import { useEffect, useState } from "react";
import { formatAnchorInLocal } from "../lib/tz";
import { isWebRtcSupported } from "../lib/webrtc";

export function Landing({ onSit, onPrivacy }: { onSit: () => void; onPrivacy: () => void }) {
  if (!isWebRtcSupported()) {
    return (
      <main>
        <h1>DoubleU</h1>
        <p>Your browser can't do audio rooms yet. Try Firefox, Chrome, or Safari 14+.</p>
      </main>
    );
  }
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [occ, setOcc] = useState<number | null>(null);

  useEffect(() => {
    // Optional: lightweight presence ping. For v1 we skip and just show a generic line.
    setOcc(null);
  }, []);

  return (
    <main>
      <h1>DoubleU</h1>
      <p>Body-doubling for ADHD brains, without the social cost of cancelling on a stranger.</p>
      <p style={{ opacity: 0.7 }}>
        {occ === null ? "Audio-only. Up to 6 people. Leave whenever." : `${occ} sitting now.`}
      </p>
      <button onClick={onSit}>Sit with us</button>
      <hr style={{ borderColor: "var(--rule)", margin: "48px 0" }} />
      <h2>How it works</h2>
      <ol>
        <li>Pick a name and type what you're working on.</li>
        <li>Join the audio room. Mic stays off until you press talk.</li>
        <li>Leave whenever. No streaks, no shame.</li>
      </ol>
      <p style={{ marginTop: 48, opacity: 0.6 }}>
        We sit together {formatAnchorInLocal(tz)} ({tz}). It might be quiet outside that — sit anyway.
      </p>
      <p style={{ marginTop: 24, opacity: 0.5, fontSize: 13 }}>
        <button onClick={onPrivacy} style={{ background: "transparent", border: "none", color: "inherit", textDecoration: "underline", padding: 0, cursor: "pointer", font: "inherit" }}>
          Privacy
        </button>
      </p>
    </main>
  );
}
