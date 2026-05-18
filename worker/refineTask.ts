import { callClaude } from "./claude";
import { refineTaskPrompt } from "./prompts";
import { validateRefinedTask } from "./validation";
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

  let body: { rawTask?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ refinedTask: "" });
  }
  const raw = String(body.rawTask ?? "").trim().slice(0, 200);
  if (!raw) return Response.json({ refinedTask: "" });

  const fallback = raw.slice(0, 80);
  try {
    const rawText = await claude(env, refineTaskPrompt(raw));
    const valid = validateRefinedTask(rawText);
    return Response.json({ refinedTask: valid ?? fallback });
  } catch {
    return Response.json({ refinedTask: fallback });
  }
}
