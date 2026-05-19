type JoinPayload = { displayName: string; anonId: string; rawTask: string; refinedTask: string };

export function Room({ joinPayload, onLeft }: { joinPayload: JoinPayload; onLeft: (recap: string) => void }) {
  return (
    <main>
      <h2>The Quiet Room</h2>
      <p>Sitting as {joinPayload.displayName}. Working on: {joinPayload.refinedTask}</p>
      <button onClick={() => onLeft("Stub recap")}>Leave</button>
    </main>
  );
}
