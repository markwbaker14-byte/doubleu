const KEY = "doubleu.anonId";

export function getOrCreateAnonId(): string {
  const existing = localStorage.getItem(KEY);
  if (existing) return existing;
  const fresh = crypto.randomUUID();
  localStorage.setItem(KEY, fresh);
  return fresh;
}
