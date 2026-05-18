import {
  ROOM_CAPACITY, CLEANUP_INTERVAL_MS, STALE_MS,
  type Occupant, type ServerMessage,
} from "./types";

type ConnectionEntry = { ws: WebSocket; occupant: Occupant };

export class QuietRoom {
  private state: DurableObjectState;
  private connections = new Map<string, ConnectionEntry>();

  constructor(state: DurableObjectState) {
    this.state = state;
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

    const connectionId = crypto.randomUUID();
    const now = Date.now();
    const occupant: Occupant = {
      connectionId, anonId: "", displayName: "", rawTask: "", refinedTask: "",
      joinedAt: now, micOpen: false, lastSeenAt: now,
    };
    this.connections.set(connectionId, { ws: server, occupant });
    this.broadcastOccupants();
    this.scheduleCleanup();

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
        try { ws.close(1000, "stale"); } catch { /* ignore */ }
        this.connections.delete(id);
      }
    }
    this.broadcastOccupants();
    if (this.connections.size > 0) {
      await this.state.storage.setAlarm(Date.now() + CLEANUP_INTERVAL_MS);
    }
  }
}
