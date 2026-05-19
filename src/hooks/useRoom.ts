import { useEffect, useRef, useState } from "react";
import { WS_BASE } from "../constants";
import type { ClientMessage, Occupant, ServerMessage } from "../types";

type JoinPayload = {
  displayName: string; anonId: string;
  rawTask: string; refinedTask: string;
};

type UseRoomReturn = {
  occupants: Occupant[];
  myConnectionId: string | null;
  connected: boolean;
  reconnecting: boolean;
  fullRoom: boolean;
  send: (msg: ClientMessage) => void;
  leave: () => void;
};

export function useRoom(join: JoinPayload, onSignal?: (msg: ServerMessage) => void): UseRoomReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const [occupants, setOccupants] = useState<Occupant[]>([]);
  const [myConnectionId, setMyConnectionId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [fullRoom, setFullRoom] = useState(false);
  const backoffRef = useRef(1_000);

  useEffect(() => {
    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    function open() {
      if (cancelled) return;
      const ws = new WebSocket(`${WS_BASE}/ws?room=quiet`);
      wsRef.current = ws;
      let keepalive: ReturnType<typeof setInterval> | null = null;

      ws.onopen = () => {
        setConnected(true); setReconnecting(false); backoffRef.current = 1_000;
        const ready: ClientMessage & Record<string, unknown> = {
          type: "ready",
          ...join,
        };
        ws.send(JSON.stringify(ready));
        keepalive = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            try { ws.send(JSON.stringify({ type: "mic", open: false })); } catch { /* */ }
          }
        }, 25_000);
      };

      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data as string) as ServerMessage;
        if (msg.type === "occupants") {
          setOccupants(msg.list);
          // Heuristic: my entry is the most recent join with my anonId
          const mine = msg.list.find((o) => o.anonId === join.anonId);
          if (mine) setMyConnectionId(mine.connectionId);
        } else if (msg.type === "signal") {
          onSignal?.(msg);
        }
      };

      ws.onclose = (e) => {
        if (keepalive !== null) { clearInterval(keepalive); keepalive = null; }
        setConnected(false);
        if (cancelled) return;
        if (e.code === 1013) {
          setFullRoom(true);
          reconnectTimer = setTimeout(() => { setFullRoom(false); open(); }, 15_000);
          return;
        }
        setReconnecting(true);
        reconnectTimer = setTimeout(open, backoffRef.current);
        backoffRef.current = Math.min(backoffRef.current * 2, 8_000);
      };
    }

    open();
    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      try { wsRef.current?.close(1000, "unmount"); } catch { /* */ }
    };
  }, [join.anonId, join.displayName, join.refinedTask]);

  return {
    occupants, myConnectionId, connected, reconnecting, fullRoom,
    send: (msg) => wsRef.current?.send(JSON.stringify(msg)),
    leave: () => {
      try { wsRef.current?.send(JSON.stringify({ type: "leaving" } satisfies ClientMessage)); } catch { /* */ }
      try { wsRef.current?.close(1000, "left"); } catch { /* */ }
    },
  };
}
