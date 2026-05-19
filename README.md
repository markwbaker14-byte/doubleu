# DoubleU

DoubleU is body-doubling for ADHD brains: drop into an audio-only coworking room, sit with up to 5 strangers who are also focused, leave whenever. No video, no scheduling, no streaks, no shame. Free MVP, no accounts. Anchor time: weekdays at 10pm JST (13:00 UTC).

## Stack

- Frontend: Vite 8 + React 19 + TypeScript (SPA), deployed on Cloudflare Pages
- Backend: Cloudflare Workers + a single Durable Object (`QuietRoom`)
- Audio: WebRTC mesh (peer-to-peer), STUN-only (no TURN — accepts ~10-15% symmetric-NAT failures)
- AI: Claude Haiku 4.5 for task-refine + session-recap (~$1.20/mo)
- Storage: KV for spend cap. No DB.
- Observability: Sentry browser SDK (EU region, PII-scrubbed)

## Run locally

```
npm install
# Terminal 1: start the Worker (uses local KV/DO)
npx wrangler dev --local --port 8787
# Terminal 2: start the frontend
VITE_WS_BASE=ws://localhost:8787 npm run dev
# Open http://localhost:5173
```

## Test

```
npm run test:unit          # vitest, jsdom
npm run test:integration   # vitest-pool-workers, miniflare
npm run test:e2e           # playwright (requires wrangler+vite running, see above)
```

## Deploy

One-time setup:

```
# Create the KV namespace, copy its id into wrangler.toml
npx wrangler kv namespace create SPEND_CAP

# Set the Anthropic API key as a secret
npx wrangler secret put ANTHROPIC_API_KEY

# First Worker deploy
npx wrangler deploy

# Set up Cloudflare Pages via the dashboard:
#   build command: npm run build
#   output dir:    dist
#   env var:       VITE_WS_BASE=wss://doubleu.<your-cf-subdomain>.workers.dev
```

After the first deploy, CI handles subsequent deploys on push to `main` (see `.github/workflows/ci.yml`).

## Smoke checklist

Run before each launch. Real audio is the only honest test; takes ~5 min.

1. Open in Chrome → join → grant mic → speak → see own pulse
2. Open Firefox in another window → join → both see each other → speak in one, hear in other
3. Mute → other sees mute → unmute → other sees pulse return
4. Refresh page → reconnects within 5s
5. Disconnect wifi for 10s → see "Reconnecting…" → reconnect on restore
6. Click leave → recap modal with sensible text
7. Test on Safari + Mobile Safari (WebRTC quirks live there)
8. Open as only user → see empty-room copy

## Success thresholds

Picked in advance so the goalposts don't move.

| Day | Green | Yellow | Red |
|---|---|---|---|
| 30 | ≥3 sessions/weekday with ≥2 humans; ≥40% return-within-7-days | 1–2 daily sessions w/ ≥2 humans | Empty rooms most days, no organic posts |
| 60 | Median session ≥25 min; ≥1 unprompted Reddit/Twitter mention | Sessions held but no organic growth | Mark is the only consistent sitter |
| 90 | ≥10 distinct repeat sitters across a typical week | Some repeats but no compounding | No clear repeat-user pattern |

Return-within-7-days is the single most important metric. Stop-loss: if day 60 is solid Red, write a post-mortem and archive — don't quietly let it rot.

## Privacy posture

- Display name lives in your browser; we never see it.
- Anonymous client ID lives in your browser; we use it to count sessions and stop abuse.
- Room state held in memory by Cloudflare; wiped 60s after the last person leaves.
- Mic audio flows peer-to-peer; never touches our servers.
- No accounts, no email, no recording, no transcription, no GA4.
- Error reports go to Sentry with IPs stripped.

See `/privacy` in the app for the full text.

## Launch post

TBD (insert URL after the v1 launch announcement on personal blog / Hacker News).

## Status

v1 MVP, audience first. See the build plan at `wiki/projects/DoubleU - Implementation Plan 2026-05-18.md` and the design spec at `wiki/projects/DoubleU.md`.
