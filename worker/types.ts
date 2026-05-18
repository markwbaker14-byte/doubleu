// Worker doesn't have DOM lib — these types are opaque to the relay logic.
export type RTCSessionDescriptionInit = { type?: "offer" | "answer" | "pranswer" | "rollback"; sdp?: string };
export type RTCIceCandidateInit = { candidate?: string; sdpMid?: string | null; sdpMLineIndex?: number | null; usernameFragment?: string | null };

export type Occupant = {
  connectionId: string;
  anonId: string;
  displayName: string;
  rawTask: string;
  refinedTask: string;
  joinedAt: number;
  micOpen: boolean;
  lastSeenAt: number;
};

export type ClientMessage =
  | { type: "ready" }
  | { type: "leaving" }
  | { type: "mic"; open: boolean }
  | { type: "signal"; toConnectionId: string; payload: RTCSessionDescriptionInit | RTCIceCandidateInit };

export type ServerMessage =
  | { type: "occupants"; list: Occupant[] }
  | { type: "signal"; fromConnectionId: string; payload: RTCSessionDescriptionInit | RTCIceCandidateInit }
  | { type: "heartbeat" }
  | { type: "spend-capped"; reason: "daily" | "abuse" };

export const ROOM_CAPACITY = 6;
export const STALE_MS = 90_000;
export const CLEANUP_INTERVAL_MS = 60_000;
export const MIC_RMS_THRESHOLD = 0.02;
export const MIC_DEBOUNCE_MS = 1_500;
export const HEARTBEAT_MS = 30_000;
