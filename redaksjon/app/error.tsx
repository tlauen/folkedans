"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="omslag public-content">
      <h1>Sida kunne ikkje lastast</h1>
      <p>Prøv igjen. Endringar som er lagra, blir tekne vare på.</p>
      <button onClick={reset}>Prøv igjen</button>
    </main>
  );
}
