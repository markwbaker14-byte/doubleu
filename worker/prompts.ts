export function refineTaskPrompt(rawTask: string): string {
  return [
    "Refine the user's typed task into one specific 60-second physical first action.",
    "Output ONE line, 4-8 words. No preamble. No quotation marks. No emoji.",
    "Tone: a calm friend, not a coach.",
    "",
    `Input: ${rawTask}`,
  ].join("\n");
}

export function recapPrompt(refinedTask: string, durationMinutes: number): string {
  return [
    "Write ONE warm honest line (max 20 words) acknowledging the user",
    `sat with their task for ${durationMinutes} minutes.`,
    "No exclamation marks. No 'great job'. No emoji.",
    "Tone: a calm friend, not a coach.",
    "",
    `Their task was: ${refinedTask}`,
  ].join("\n");
}
