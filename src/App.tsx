import { useState } from "react";
import { Landing } from "./components/Landing";
import { EntryModal } from "./components/EntryModal";
import { Room } from "./components/Room";
import { RecapModal } from "./components/RecapModal";

export type Stage = "landing" | "entry" | "room" | "recap";

export default function App() {
  const [stage, setStage] = useState<Stage>("landing");
  const [recapText, setRecapText] = useState<string>("");
  const [joinPayload, setJoinPayload] = useState<{
    displayName: string; anonId: string; rawTask: string; refinedTask: string;
  } | null>(null);

  return (
    <>
      {stage === "landing" && <Landing onSit={() => setStage("entry")} />}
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
    </>
  );
}
