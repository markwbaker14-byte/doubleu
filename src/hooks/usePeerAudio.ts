import { useCallback, useEffect, useRef, useState } from "react";
import { createPeerConnection } from "../lib/webrtc";
import { computeRms } from "../lib/rms";
import { MIC_RMS_THRESHOLD } from "../types";
import type { ServerMessage } from "../types";

export type RemoteAudio = { connectionId: string; stream: MediaStream };

export function usePeerAudio(opts: {
  myConnectionId: string | null;
  sendSignal: (toConnectionId: string, payload: any) => void;
  occupants: { connectionId: string }[];
  onMic?: (open: boolean) => void;
}) {
  const { myConnectionId, sendSignal, occupants } = opts;
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const [remotes, setRemotes] = useState<RemoteAudio[]>([]);
  const [micState, setMicState] = useState<"idle" | "open" | "denied">("idle");

  const openMic = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      setMicState("open");
      for (const pc of peersRef.current.values()) {
        for (const track of stream.getAudioTracks()) pc.addTrack(track, stream);
      }

      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);

      let lastReported = false;
      let lastChange = 0;
      const tick = () => {
        if (!localStreamRef.current) return;
        analyser.getFloatTimeDomainData(buf);
        const rms = computeRms(buf);
        const speaking = rms > MIC_RMS_THRESHOLD;
        const now = Date.now();
        if (speaking !== lastReported && now - lastChange > 200) {
          lastReported = speaking; lastChange = now;
          opts.onMic?.(speaking);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch {
      setMicState("denied");
    }
  }, []);

  const closeMic = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setMicState("idle");
  }, []);

  // Manage peer connections lifecycle as occupants change.
  useEffect(() => {
    if (!myConnectionId) return;
    const desired = new Set(
      occupants.map((o) => o.connectionId).filter((id) => id !== myConnectionId)
    );
    // Remove stale
    for (const [id, pc] of peersRef.current) {
      if (!desired.has(id)) { pc.close(); peersRef.current.delete(id); }
    }
    // Add new
    for (const id of desired) {
      if (peersRef.current.has(id)) continue;
      const pc = createPeerConnection();
      peersRef.current.set(id, pc);

      pc.onnegotiationneeded = async () => {
        if (pc.signalingState !== "stable") return;
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          if (pc.localDescription) sendSignal(id, pc.localDescription.toJSON());
        } catch (err) { console.warn("renegotiation failed for", id, err); }
      };

      pc.ontrack = (e) => {
        setRemotes((rs) => {
          if (rs.some((r) => r.connectionId === id)) return rs;
          return [...rs, { connectionId: id, stream: e.streams[0] }];
        });
      };
      pc.onicecandidate = (e) => {
        if (e.candidate) sendSignal(id, e.candidate.toJSON());
      };
      // Polite-peer pattern: lower connectionId initiates the offer.
      if (myConnectionId < id && pc.signalingState === "stable") {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => pc.localDescription && sendSignal(id, pc.localDescription.toJSON()))
          .catch((err) => console.warn("offer failed for", id, err));
      }
      // Attach local mic if open
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getAudioTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }
    }
    // Prune remote audios for departed peers
    setRemotes((rs) => {
      const next = rs.filter((r) => desired.has(r.connectionId));
      return next.length === rs.length ? rs : next;
    });
  }, [myConnectionId, occupants, sendSignal]);

  // Public: handle a signal arriving from the server.
  const handleIncomingSignal = useCallback(async (msg: ServerMessage) => {
    if (msg.type !== "signal" || !myConnectionId) return;
    const pc = peersRef.current.get(msg.fromConnectionId);
    if (!pc) return;
    const p: any = msg.payload;
    try {
      if (p && p.type === "offer") {
        await pc.setRemoteDescription(p);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if (pc.localDescription) sendSignal(msg.fromConnectionId, pc.localDescription.toJSON());
      } else if (p && p.type === "answer") {
        await pc.setRemoteDescription(p);
      } else if (p && (p.candidate !== undefined)) {
        try { await pc.addIceCandidate(p); } catch { /* ignore late ICE */ }
      }
    } catch (err) {
      console.warn("signal handler failed", { from: msg.fromConnectionId, type: p?.type }, err);
    }
  }, [myConnectionId, sendSignal]);

  return { remotes, micState, openMic, closeMic, handleIncomingSignal };
}
