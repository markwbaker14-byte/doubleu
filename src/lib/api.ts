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
    const minutes = Math.round(durationSeconds / 60);
    return `You sat with it for ${minutes} minutes. That counted.`;
  }
}
