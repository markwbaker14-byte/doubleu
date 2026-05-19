export function Privacy({ onBack }: { onBack: () => void }) {
  return (
    <main>
      <h1>Privacy</h1>
      <p>DoubleU stores almost nothing.</p>
      <ul>
        <li>Your display name lives in your browser only. We never see it.</li>
        <li>Your anonymous ID lives in your browser only. We use it to count daily sessions and stop abuse — never to identify you.</li>
        <li>Room state (who's in the room, what they typed they're working on) is held in memory by Cloudflare for as long as someone's sitting + 60 seconds. Then it's gone.</li>
        <li>Microphone audio flows peer-to-peer between browsers. It never touches our servers.</li>
        <li>No accounts, no email, no recording, no transcription, no third-party analytics, no GA4.</li>
        <li>Error reports go to Sentry with IPs stripped. We use them to fix crashes, nothing else.</li>
      </ul>
      <p>Questions: <a href="mailto:hi@mark-baker-studio.com">hi@mark-baker-studio.com</a></p>
      <button onClick={onBack}>Back</button>
    </main>
  );
}
