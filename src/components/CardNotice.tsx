/** Shows the card's safety disclaimers and generation provenance. */
export function CardNotice({
  disclaimers,
  source,
}: {
  disclaimers: string[];
  source: 'gemini' | 'fallback';
}) {
  return (
    <>
      {disclaimers.length > 0 && (
        <section aria-labelledby="important-title" className="disclaimers">
          <h3 id="important-title">Important</h3>
          <ul>
            {disclaimers.map((disclaimer) => (
              <li key={disclaimer}>{disclaimer}</li>
            ))}
          </ul>
        </section>
      )}
      <p className="result-source">
        Prepared with{' '}
        {source === 'gemini' ? 'AI assistance' : 'the safety-first backup'}.
        Review details and use your judgment.
      </p>
    </>
  );
}
