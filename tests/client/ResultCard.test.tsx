import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { ResultCard } from '../../src/components/ResultCard';
import type { AnalysisResult } from '../../src/hooks/useAnalyze';
import { actionCardFixture } from './actionCardFixture';

const result: AnalysisResult = { card: actionCardFixture, source: 'fallback' };

describe('ResultCard', () => {
  it('shows urgency, warnings, attachment evidence, actions, and editable fields', () => {
    const onFieldChange = vi.fn();
    render(
      <ResultCard
        headingRef={createRef<HTMLHeadingElement>()}
        language="en"
        onError={vi.fn()}
        onFieldChange={onFieldChange}
        result={result}
      />,
    );

    expect(screen.getByLabelText('Urgency: Urgent')).toBeInTheDocument();
    expect(screen.getByText('Important warning signs')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Text read from your attachment' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call 112' })).toHaveAttribute(
      'href',
      'tel:112',
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Edit Symptom' }), {
      target: { value: 'pain' },
    });
    expect(onFieldChange).toHaveBeenCalledWith(0, 'pain');
  });

  it.each(['ta', 'hi'] as const)(
    'sets the selected language %s on the result region and passes axe',
    async (language) => {
      const { container } = render(
        <ResultCard
          headingRef={createRef<HTMLHeadingElement>()}
          language={language}
          onError={vi.fn()}
          onFieldChange={vi.fn()}
          result={result}
        />,
      );

      expect(
        screen.getByRole('region', { name: 'A clear next step' }),
      ).toHaveAttribute('lang', language);
      expect((await axe(container)).violations).toEqual([]);
    },
  );

  it('shows grounded evidence with its source URL and passes axe', async () => {
    const groundedResult: AnalysisResult = {
      ...result,
      groundedEvidence:
        'The regional authority advises residents to use the nearest shelter.',
      sourceUrls: ['https://weather.gov.example/cyclone-alert'],
    };
    const { container } = render(
      <ResultCard
        headingRef={createRef<HTMLHeadingElement>()}
        language="en"
        onError={vi.fn()}
        onFieldChange={vi.fn()}
        result={groundedResult}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Search-grounded context' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: 'https://weather.gov.example/cyclone-alert',
      }),
    ).toHaveAttribute('href', 'https://weather.gov.example/cyclone-alert');
    expect((await axe(container)).violations).toEqual([]);
  });
});
