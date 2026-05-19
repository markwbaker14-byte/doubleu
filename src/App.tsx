import { useState } from "react";
import { Landing } from "./components/Landing";
import { EntryModal } from "./components/EntryModal";
import { Room } from "./components/Room";
import { RecapModal } from "./components/RecapModal";

export type Stage = "landing" | "entry" | "room" | "recap";

export default function App() {
  const [stage, setStage] = useState<Stage>("landing");
  const [recapText, setRecapText] = useState<string>("");

  return (
    <>
      {stage === "landing" && <Landing onSit={() => setStage("entry")} />}
      {stage === "entry" && (
        <EntryModal
          onCancel={() => setStage("landing")}
          onJoined={() => setStage("room")}
        />
      )}
      {stage === "room" && (
        <Room
          onLeft={(recap) => { setRecapText(recap); setStage("recap"); }}
        />
      )}
      {stage === "recap" && (
        <RecapModal text={recapText} onDone={() => setStage("landing")} />
      )}
    </>
  );
}
