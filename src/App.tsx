import { useState } from "react";
import { Landing } from "./components/Landing";
import { EntryModal } from "./components/EntryModal";
import { Room } from "./components/Room";
import { RecapModal } from "./components/RecapModal";
import { Privacy } from "./components/Privacy";

export type Stage = "landing" | "entry" | "room" | "recap" | "privacy";

export default function App() {
  const [stage, setStage] = useState<Stage>("landing");
  const [recapText, setRecapText] = useState<string>("");
  const [joinPayload, setJoinPayload] = useState<{
    displayName: string; anonId: string; rawTask: string; refinedTask: string;
  } | null>(null);

  return (
    <>
      {stage === "landing" && <Landing onSit={() => setStage("entry")} onPrivacy={() => setStage("privacy")} />}
      {stage === "entry" && (
        <EntryModal
          onCancel={() => setStage("landing")}
          onJoined={(d) => { setJoinPayload(d); setStage("room"); }}
        />
      )}
      {stage === "room" && joinPayload && (
        <Room
          joinPayload={joinPayload}
          onLeft={(recap) => { setRecapText(recap); setStage("recap"); }}
        />
      )}
      {stage === "recap" && (
        <RecapModal text={recapText} onDone={() => setStage("landing")} />
      )}
      {stage === "privacy" && <Privacy onBack={() => setStage("landing")} />}
    </>
  );
}
