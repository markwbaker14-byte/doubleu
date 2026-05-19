import {
  ROOM_CAPACITY, CLEANUP_INTERVAL_MS, STALE_MS,
  type Occupant, type ServerMessage,
  type RTCSessionDescriptionInit, type RTCIceCandidateInit,
} from "./types";
import type { Env } from "./index";

const safeStr = (v: unknown, max: number): string =>
  (typeof v === "string" ? v : "").slice(0, max);

type ConnectionEntry = { ws: WebSocket; occupant: Occupant };

export class QuietRoom {
  private connections = new Map<string, ConnectionEntry>();

  constructor(private state: DurableObjectState, private env: Env) {
    // env is stored for upcoming Tasks 13 (Claude calls) and 16 (KV spend cap).
    void this.env;
  }

  async fetch(req: Request): Promise<Response> {
    if (req.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }
    if (this.connections.size >= ROOM_CAPACITY) {
      const pair = new WebSocketPair();
      pair[1].accept();
      pair[1].close(1013, "room full");
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    const hbInterval = setInterval(() => {
      try { server.send(JSON.stringify({ type: "heartbeat" })); } catch { /* */ }
    }, 30_000);
    server.addEventListener("close", () => clearInterval(hbInterval));

    const connectionId = crypto.randomUUID();
    const now = Date.now();
    const occupant: Occupant = {
      connectionId, anonId: "", displayName: "", rawTask: "", refinedTask: "",
      joinedAt: now, micOpen: false, lastSeenAt: now,
    };
    this.connections.set(connectionId, { ws: server, occupant });
    this.broadcastOccupants();
    this.scheduleCleanup();

    server.addEventListener("message", (event: MessageEvent) => {
      let msg: any;
      try { msg = JSON.parse(event.data as string); } catch { return; }
      const entry = this.connections.get(connectionId);
      if (!entry) return;
      entry.occupant.lastSeenAt = Date.now();

      switch (msg.type) {
        case "ready":
          entry.occupant.anonId = safeStr(msg.anonId, 64);
          entry.occupant.displayName = safeStr(msg.displayName, 24);
          entry.occupant.rawTask = safeStr(msg.rawTask, 200);
          entry.occupant.refinedTask = safeStr(msg.refinedTask, 80);
          this.broadcastOccupants();
          break;
        case "mic":
          entry.occupant.micOpen = !!msg.open;
          this.broadcastOccupants();
          break;
        case "leaving":
          try { server.close(1000, "left"); } catch { /* */ }
          break;
        case "signal":
          this.relaySignal(connectionId, msg);
          break;
      }
    });

    server.addEventListener("close", () => {
      this.connections.delete(connectionId);
      this.broadcastOccupants();
    });
    server.addEventListener("error", () => {
      this.connections.delete(connectionId);
      this.broadcastOccupants();
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  private broadcastOccupants() {
    const list = Array.from(this.connections.values()).map((c) => c.occupant);
    const msg: ServerMessage = { type: "occupants", list };
    const json = JSON.stringify(msg);
    for (const { ws } of this.connections.values()) {
      try { ws.send(json); } catch { /* ignore */ }
    }
  }

  private relaySignal(fromId: string, msg: { toConnectionId?: unknown; payload?: unknown }) {
    if (typeof msg.toConnectionId !== "string" || !msg.toConnectionId) return;
    const to = this.connections.get(msg.toConnectionId);
    if (!to) return;
    const out: ServerMessage = {
      type: "signal", fromConnectionId: fromId,
      payload: msg.payload as RTCSessionDescriptionInit | RTCIceCandidateInit,
    };
    try { to.ws.send(JSON.stringify(out)); } catch { /* */ }
  }

  private async scheduleCleanup() {
    const current = await this.state.storage.getAlarm();
    if (current === null) {
      await this.state.storage.setAlarm(Date.now() + CLEANUP_INTERVAL_MS);
    }
  }

  async alarm() {
    const now = Date.now();
    for (const [id, { occupant, ws }] of this.connections) {
      if (now - occupant.lastSeenAt > STALE_MS) {
        // Delete BEFORE close so the close listener's broadcast reflects post-state.
        // Each evicted socket's close listener broadcasts once; no final broadcast here.
        this.connections.delete(id);
        try { ws.close(1000, "stale"); } catch { /* ignore */ }
      }
    }
    if (this.connections.size > 0) {
      await this.state.storage.setAlarm(Date.now() + CLEANUP_INTERVAL_MS);
    }
  }
}
