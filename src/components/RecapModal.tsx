export function RecapModal({ text, onDone }: { text: string; onDone: () => void }) {
  return (
    <div role="dialog">
      <p>{text}</p>
      <button onClick={onDone}>Done</button>
    </div>
  );
}
