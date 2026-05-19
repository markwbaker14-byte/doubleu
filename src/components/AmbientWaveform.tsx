export function AmbientWaveform({ active }: { active: boolean }) {
  return (
    <div aria-hidden style={{ display: "flex", gap: 4, height: 32, alignItems: "center" }}>
      {Array.from({ length: 24 }).map((_, i) => (
        <span key={i} style={{
          display: "inline-block",
          width: 3,
          height: active ? `${8 + Math.sin(i + Date.now() / 400) * 12 + Math.random() * 6}px` : "4px",
          background: active ? "var(--accent)" : "var(--rule)",
          transition: "height .35s ease",
        }} />
      ))}
    </div>
  );
}
