import { API_BASE } from "../constants";

export async function refineTask(rawTask: string, anonId: string): Promise<string> {
  try {
    const res = await fetch(`${API_BASE}/api/refine-task`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-anon-id": anonId },
      body: JSON.stringify({ rawTask }),
    });
    const body = await res.json() as { refinedTask: string };
    return body.refinedTask || rawTask;
  } catch {
    return rawTask;
  }
}

export async function recap(refinedTask: string, durationSeconds: number, anonId: string): Promise<string> {
  try {
    const res = await fetch(`${API_BASE}/api/recap`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-anon-id": anonId },
      body: JSON.stringify({ refinedTask, durationSeconds }),
    });
    const body = await res.json() as { recap: string };
    return body.recap;
  } catch {
    // Mirror worker/validation.ts:formatRecapFallback — pluralize correctly
    // and floor at 0 so a negative durationSeconds doesn't surface as
    // "-3 minutes". (Worker also caps at 1440 when reachable; when this
    // fallback runs the Worker is unreachable, and an oversized number is
    // harmless prose.)
    const minutes = Math.max(0, Math.round(durationSeconds / 60));
    const unit = minutes === 1 ? "minute" : "minutes";
    return `You sat with it for ${minutes} ${unit}. That counted.`;
  }
}
