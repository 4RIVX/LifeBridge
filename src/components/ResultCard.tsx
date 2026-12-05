import { useState } from 'react';
import type { RefObject } from 'react';
import type { Urgency } from '../../server/domain/schemas.js';
import type { AnalysisResult } from '../hooks/useAnalyze';
import { copyCard, downloadCard } from '../lib/exportCard';
import { FieldList } from './FieldList';

const urgencyDetails: Record<
  Urgency,
  { label: string; icon: string; className: string }
> = {
  CRITICAL: {
    label: 'Critical urgency',
    icon: '‼',
    className: 'urgency-critical',
  },
  URGENT: { label: 'Urgent', icon: '⚠', className: 'urgency-urgent' },
  ROUTINE: { label: 'Routine', icon: '●', className: 'urgency-routine' },
  INFO: { label: 'Information', icon: 'ℹ', className: 'urgency-info' },
};

interface ResultCardProps {
  result: AnalysisResult;
  language: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onFieldChange: (index: number, value: string) => void;
  onError: (message: string) => void;
}

export function ResultCard({
  result,
  language,
  headingRef,
  onFieldChange,
  onError,
}: ResultCardProps) {
  const [copyMessage, setCopyMessage] = useState('');
  const { card } = result;

  async function handleCopy() {
    try {
      await copyCard(card);
      setCopyMessage('Action card copied.');
    } catch {
      onError(
        'Copy is unavailable in this browser. You can print or download the card instead.',
      );
    }
  }

  return (
    <section
      aria-labelledby="result-title"
      className="result-card"
      lang={language}
    >
      <div className="result-heading-row">
        <div>
          <p className="eyebrow">Your action card</p>
          <h2 id="result-title" ref={headingRef} tabIndex={-1}>
            A clear next step
          </h2>
        </div>
        <div className="result-actions">
          <button
            className="button button-secondary"
            onClick={() => void handleCopy()}
            type="button"
          >
            Copy
          </button>
          <button
            className="button button-secondary"
            onClick={() => window.print()}
            type="button"
          >
            Print
          </button>
          <button
            className="button button-secondary"
            onClick={() => downloadCard(card)}
            type="button"
          >
            Download .txt
          </button>
        </div>
      </div>
      {copyMessage && (
        <p aria-live="polite" className="copy-message">
          {copyMessage}
        </p>
      )}

      <div
        aria-label={`Urgency: ${urgencyDetails[card.urgency].label}`}
        className={`urgency-banner ${urgencyDetails[card.urgency].className}`}
      >
        <span aria-hidden="true" className="urgency-icon">
          {urgencyDetails[card.urgency].icon}
        </span>
        <strong>{urgencyDetails[card.urgency].label}</strong>
      </div>

      {card.redFlags.length > 0 && (
        <section aria-labelledby="red-flags-title" className="red-flags">
          <h3 id="red-flags-title">Important warning signs</h3>
          <ul>
            {card.redFlags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="result-summary">{card.summary}</p>

      {card.sourceText.trim() && (
        <section
          aria-labelledby="attachment-source-title"
          className="result-section"
        >
          <h3 id="attachment-source-title">Text read from your attachment</h3>
          <blockquote className="attachment-source-text">
            {card.sourceText}
          </blockquote>
        </section>
      )}

      {result.groundedEvidence && result.sourceUrls?.length ? (
        <section
          aria-labelledby="grounded-sources-title"
          className="result-section"
        >
          <h3 id="grounded-sources-title">Search-grounded context</h3>
          <blockquote>{result.groundedEvidence}</blockquote>
          <h4>Sources</h4>
          <ul>
            {result.sourceUrls.map((url) => (
              <li key={url}>
                <a href={url}>{url}</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <FieldList fields={card.fields} onFieldChange={onFieldChange} />

      {card.actions.length > 0 && (
        <section aria-labelledby="next-steps-title" className="result-section">
          <h3 id="next-steps-title">Prioritized next steps</h3>
          <ol className="action-list">
            {card.actions.map((action, index) => (
              <li key={`${action.title}-${index}`}>
                <div className="action-title-row">
                  <h4>{action.title}</h4>
                  <span className="action-priority">{action.priority}</span>
                </div>
                <p>{action.why}</p>
                {action.phone && (
                  <a href={`tel:${action.phone.replace(/[^\d+]/g, '')}`}>
                    Call {action.phone}
                  </a>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {card.disclaimers.length > 0 && (
        <section aria-labelledby="important-title" className="disclaimers">
          <h3 id="important-title">Important</h3>
          <ul>
            {card.disclaimers.map((disclaimer) => (
              <li key={disclaimer}>{disclaimer}</li>
            ))}
          </ul>
        </section>
      )}
      <p className="result-source">
        Prepared with{' '}
        {result.source === 'gemini'
          ? 'AI assistance'
          : 'the safety-first backup'}
        . Review details and use your judgment.
      </p>
    </section>
  );
}
