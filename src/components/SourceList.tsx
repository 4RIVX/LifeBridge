/** Groups attachment text and cited web evidence for source review. */
export function SourceList({
  sourceText,
  groundedEvidence,
  sourceUrls,
}: {
  sourceText: string;
  groundedEvidence?: string;
  sourceUrls?: string[];
}) {
  const sources = (sourceUrls ?? [])
    .map(getHttpsSource)
    .filter((source): source is HttpsSource => source !== null);

  return (
    <>
      {sourceText.trim() && (
        <section
          aria-labelledby="attachment-source-title"
          className="result-section"
        >
          <h3 id="attachment-source-title">Text read from your attachment</h3>
          <blockquote className="attachment-source-text">
            {sourceText}
          </blockquote>
        </section>
      )}
      {groundedEvidence && sources.length ? (
        <section
          aria-labelledby="grounded-sources-title"
          className="result-section"
        >
          <h3 id="grounded-sources-title">Search-grounded context</h3>
          <blockquote>{groundedEvidence}</blockquote>
          <h4>Sources</h4>
          <ul>
            {sources.map((source) => (
              <li key={source.href}>
                <a href={source.href} rel="noopener noreferrer" target="_blank">
                  {source.host}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

interface HttpsSource {
  href: string;
  host: string;
}

function getHttpsSource(value: string): HttpsSource | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) {
      return null;
    }
    return { href: url.href, host: url.host };
  } catch {
    return null;
  }
}
