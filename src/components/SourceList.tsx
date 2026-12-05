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
      {groundedEvidence && sourceUrls?.length ? (
        <section
          aria-labelledby="grounded-sources-title"
          className="result-section"
        >
          <h3 id="grounded-sources-title">Search-grounded context</h3>
          <blockquote>{groundedEvidence}</blockquote>
          <h4>Sources</h4>
          <ul>
            {sourceUrls.map((url) => (
              <li key={url}>
                <a href={url}>{url}</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
