export function Landing({ onSit }: { onSit: () => void }) {
  return (
    <main>
      <h1>DoubleU</h1>
      <p>Body-doubling for ADHD brains, without the social cost of cancelling.</p>
      <button onClick={onSit}>Sit with us</button>
    </main>
  );
}
