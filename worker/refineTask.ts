import { callClaude } from "./claude";
import { refineTaskPrompt } from "./prompts";
import { validateRefinedTask } from "./validation";
import { isCapped, incrementUsage } from "./spendCap";
import type { Env } from "./index";

export interface RefineTaskDeps {
  // Injectable for tests; defaults to the real Claude caller.
  claude?: (env: Env, prompt: string) => Promise<string>;
}

export async function handleRefineTask(
  req: Request,
  env: Env,
  deps: RefineTaskDeps = {},
): Promise<Response> {
  const claude = deps.claude ?? callClaude;
  const anonId = req.headers.get("x-anon-id") ?? "";

  let body: { rawTask?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ refinedTask: "" });
  }
  const raw = String(body.rawTask ?? "").trim().slice(0, 200);
  if (!raw) return Response.json({ refinedTask: "" });

  const fallback = raw.slice(0, 80);

  if (await isCapped(env, anonId)) {
    return Response.json({ refinedTask: fallback });
  }

  try {
    const rawText = await claude(env, refineTaskPrompt(raw));
    const valid = validateRefinedTask(rawText);
    try { await incrementUsage(env, anonId); } catch { /* don't lose Claude result over a meter miss */ }
    return Response.json({ refinedTask: valid ?? fallback });
  } catch {
    return Response.json({ refinedTask: fallback });
  }
}
