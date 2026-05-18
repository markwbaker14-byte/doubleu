import Anthropic from "@anthropic-ai/sdk";
import type { Env } from "./index";

export async function callClaude(env: Env, prompt: string): Promise<string> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const res = await client.messages.create({
    model: env.ANTHROPIC_MODEL,
    max_tokens: 80,
    messages: [{ role: "user", content: prompt }],
  });
  const text = res.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { text: string }).text)
    .join("")
    .trim();
  return text;
}
