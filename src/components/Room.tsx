import { useEffect, useRef, useState } from "react";
import { useRoom } from "../hooks/useRoom";
import { usePeerAudio } from "../hooks/usePeerAudio";
import { recap as fetchRecap } from "../lib/api";
import type { ServerMessage } from "../types";
import { AmbientWaveform } from "./AmbientWaveform";

type Props = {
  joinPayload: {
    displayName: string; anonId: string; rawTask: string; refinedTask: string;
  };
  onLeft: (recap: string) => void;
};

export function Room({ joinPayload, onLeft }: Props) {
  const signalHandlerRef = useRef<((m: ServerMessage) => void) | null>(null);
  const room = useRoom(joinPayload, (msg) => signalHandlerRef.current?.(msg));
  const peer = usePeerAudio({
    myConnectionId: room.myConnectionId,
    occupants: room.occupants,
    sendSignal: (toConnectionId, payload) => room.send({ type: "signal", toConnectionId, payload }),
    onMic: (open) => room.send({ type: "mic", open }),
  });

  useEffect(() => { signalHandlerRef.current = peer.handleIncomingSignal; }, [peer.handleIncomingSignal]);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [startedAt] = useState(Date.now());
  const [muted, setMuted] = useState<Set<string>>(new Set());
  const [wfTick, setWfTick] = useState(0);
  void wfTick;
  const anyMicOpen = room.occupants.some((o) => o.micOpen);

  useEffect(() => {
    const id = setInterval(() => setElapsedSec(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  useEffect(() => {
    if (!anyMicOpen) return;
    const id = setInterval(() => setWfTick((n) => n + 1), 400);
    return () => clearInterval(id);
  }, [anyMicOpen]);

  async function handleLeave() {
    const duration = Math.floor((Date.now() - startedAt) / 1000);
    room.leave();
    const text = await fetchRecap(joinPayload.refinedTask, duration, joinPayload.anonId);
    onLeft(text);
  }

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const ss = String(elapsedSec % 60).padStart(2, "0");

  if (room.fullRoom) {
    return <main><p>Quiet Room is full right now. Trying again in 15s…</p></main>;
  }

  return (
    <main>
      <header style={{ display: "flex", justifyContent: "space-between" }}>
        <h2>The Quiet Room {room.reconnecting && <small>(reconnecting…)</small>}</h2>
        <button onClick={handleLeave}>Leave</button>
      </header>
      <p>{room.occupants.length} sitting · session {mm}:{ss}</p>
      <AmbientWaveform active={anyMicOpen} />
      {room.occupants.length <= 1 && (
        <p style={{ opacity: 0.7 }}>It's quiet right now. Sit anyway — it still counts.</p>
      )}
      <ul style={{ listStyle: "none", padding: 0 }}>
        {room.occupants.map((o) => (
          <li key={o.connectionId} style={{ padding: "12px 0", borderTop: "1px solid var(--rule)" }}>
            <strong>{o.displayName || "—"}</strong>
            <span style={{
              marginLeft: 12,
              width: 8, height: 8, borderRadius: 4,
              background: o.micOpen ? "var(--accent)" : "transparent",
              display: "inline-block",
            }} />
            <div style={{ opacity: 0.7, fontSize: 14 }}>now: {o.refinedTask}</div>
            {o.connectionId !== room.myConnectionId && (
              <button onClick={() => setMuted((prev) => {
                const next = new Set(prev);
                next.has(o.connectionId) ? next.delete(o.connectionId) : next.add(o.connectionId);
                return next;
              })}>
                {muted.has(o.connectionId) ? "Unmute them (just for me)" : "Mute them (just for me)"}
              </button>
            )}
          </li>
        ))}
      </ul>
      {peer.remotes.map((r) => (
        <audio key={r.connectionId} autoPlay
          muted={muted.has(r.connectionId)}
          ref={(el) => { if (el && el.srcObject !== r.stream) el.srcObject = r.stream; }}
        />
      ))}
      <button onClick={peer.micState === "open" ? peer.closeMic : peer.openMic}>
        {peer.micState === "open" ? "Mute" : peer.micState === "denied" ? "Mic denied — listen only" : "Open mic"}
      </button>
      {!room.connected && <p>Connecting…</p>}
    </main>
  );
}
