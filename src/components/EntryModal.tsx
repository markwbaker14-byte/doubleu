export function EntryModal({ onCancel, onJoined }: { onCancel: () => void; onJoined: () => void }) {
  return (
    <div role="dialog">
      <h2>Step in</h2>
      <button onClick={onJoined}>Step in</button>
      <button onClick={onCancel}>Cancel</button>
    </div>
  );
}
