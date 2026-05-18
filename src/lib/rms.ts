export function computeRms(buffer: Float32Array): number {
  const len = buffer.length;
  if (len === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < len; i++) sumSq += buffer[i] * buffer[i];
  return Math.sqrt(sumSq / len);
}
