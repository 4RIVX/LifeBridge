import { useState } from 'react';
import type { RefObject } from 'react';
import type { AnalysisResult } from '../hooks/useAnalyze';
import { ActionList } from './ActionList';
import { CardNotice } from './CardNotice';
import { FieldList } from './FieldList';
import { RedFlagList } from './RedFlagList';
import { ResultActions } from './ResultActions';
import { SourceList } from './SourceList';
import { UrgencyBanner } from './UrgencyBanner';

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
        <ResultActions
          card={card}
          onCopyMessage={setCopyMessage}
          onError={onError}
        />
      </div>
      {copyMessage && (
        <p aria-live="polite" className="copy-message" role="status">
          {copyMessage}
        </p>
      )}

      <UrgencyBanner urgency={card.urgency} />
      <RedFlagList flags={card.redFlags} />

      <p className="result-summary">{card.summary}</p>
      <SourceList
        groundedEvidence={result.groundedEvidence}
        sourceText={card.sourceText}
        sourceUrls={result.sourceUrls}
      />
      <FieldList fields={card.fields} onFieldChange={onFieldChange} />
      <ActionList actions={card.actions} />
      <CardNotice disclaimers={card.disclaimers} source={result.source} />
    </section>
  );
}
