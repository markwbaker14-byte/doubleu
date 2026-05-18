import { callClaude } from "./claude";
import { recapPrompt } from "./prompts";
import { formatRecapFallback } from "./validation";
import { isCapped, incrementUsage } from "./spendCap";
import type { Env } from "./index";

export type RecapDeps = {
  claude?: (env: Env, prompt: string) => Promise<string>;
};

export async function handleRecap(req: Request, env: Env, deps: RecapDeps = {}): Promise<Response> {
  const claude = deps.claude ?? callClaude;
  const anonId = req.headers.get("x-anon-id") ?? "";

  let body: { refinedTask?: string; durationSeconds?: number };
  try { body = await req.json(); } catch { return Response.json({ recap: formatRecapFallback(0) }); }
  const task = String(body.refinedTask ?? "").trim().slice(0, 80);
  const minutes = Math.max(0, Math.min(1440, Math.round((Number(body.durationSeconds) || 0) / 60)));
  const fallback = formatRecapFallback(minutes);

  if (await isCapped(env, anonId)) {
    return Response.json({ recap: fallback });
  }

  try {
    const text = await claude(env, recapPrompt(task, minutes));
    try { await incrementUsage(env, anonId); } catch { /* don't lose Claude result over a meter miss */ }
    if (!text || text.length > 200 || /[\n\r{}]/.test(text)) {
      return Response.json({ recap: fallback });
    }
    return Response.json({ recap: text });
  } catch {
    return Response.json({ recap: fallback });
  }
}
