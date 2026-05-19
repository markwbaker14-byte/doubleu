export function Room({ onLeft }: { onLeft: (recap: string) => void }) {
  return (
    <main>
      <h2>The Quiet Room</h2>
      <button onClick={() => onLeft("Stub recap")}>Leave</button>
    </main>
  );
}
