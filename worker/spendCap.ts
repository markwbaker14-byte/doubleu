import type { Env } from "./index";

export const DAILY_LIMIT = 5000;
export const PER_ANON_LIMIT = 20;

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function effectiveAnonId(raw: string): string {
  return raw && raw.length > 0 ? raw : "_noid";
}

export async function isCapped(env: Env, anonId: string): Promise<boolean> {
  const d = today();
  const id = effectiveAnonId(anonId);
  const [dayRaw, anonRaw] = await Promise.all([
    env.SPEND_CAP.get(`day:${d}`),
    env.SPEND_CAP.get(`anon:${d}:${id}`),
  ]);
  const dayCount = Number(dayRaw) || 0;
  const anonCount = Number(anonRaw) || 0;
  return dayCount >= DAILY_LIMIT || anonCount >= PER_ANON_LIMIT;
}

export async function incrementUsage(env: Env, anonId: string): Promise<void> {
  const d = today();
  const id = effectiveAnonId(anonId);
  const dayKey = `day:${d}`;
  const anonKey = `anon:${d}:${id}`;
  const [dayRaw, anonRaw] = await Promise.all([
    env.SPEND_CAP.get(dayKey),
    env.SPEND_CAP.get(anonKey),
  ]);
  const expirationTtl = 60 * 60 * 36; // 36h, lets the day roll over cleanly
  await Promise.all([
    env.SPEND_CAP.put(dayKey, String((Number(dayRaw) || 0) + 1), { expirationTtl }),
    env.SPEND_CAP.put(anonKey, String((Number(anonRaw) || 0) + 1), { expirationTtl }),
  ]);
}
