import { createRef } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { ResultCard } from '../../src/components/ResultCard';
import type { AnalysisResult } from '../../src/hooks/useAnalyze';
import { actionCardFixture } from './actionCardFixture';

const result: AnalysisResult = { card: actionCardFixture, source: 'fallback' };
const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  'clipboard',
);

afterEach(() => {
  if (originalClipboard) {
    Object.defineProperty(navigator, 'clipboard', originalClipboard);
  } else {
    Reflect.deleteProperty(navigator, 'clipboard');
  }
});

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

    expect(
      screen.getByRole('group', { name: 'Urgency level: Urgent' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Important warning signs')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Text read from your attachment' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call 112' })).toHaveAttribute(
      'href',
      'tel:112',
    );

    const symptomInput = screen.getByRole('textbox', { name: 'Symptom' });
    fireEvent.change(symptomInput, { target: { value: 'pain' } });
    expect(onFieldChange).toHaveBeenCalledWith(0, 'pain');
    expect(symptomInput).toHaveAttribute(
      'aria-describedby',
      'field-source-0 field-confidence-0',
    );
    expect(screen.getByText('Source quote:')).toHaveClass('visually-hidden');
  });

  it.each(['en', 'ta', 'hi'] as const)(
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
      expect(
        screen.getByRole('heading', { name: 'A clear next step', level: 2 }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('heading', {
          name: 'Prioritized next steps',
          level: 3,
        }),
      ).toBeInTheDocument();
      expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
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
    const sourceLink = screen.getByRole('link', {
      name: 'weather.gov.example (opens in a new tab)',
    });
    expect(sourceLink).toHaveAttribute(
      'href',
      'https://weather.gov.example/cyclone-alert',
    );
    expect(sourceLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect((await axe(container)).violations).toEqual([]);
  });

  it('announces successful copies as a polite status message', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(
      <ResultCard
        headingRef={createRef<HTMLHeadingElement>()}
        language="en"
        onError={vi.fn()}
        onFieldChange={vi.fn()}
        result={result}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Action card copied.',
    );
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });

  it('explains when clipboard copying is unavailable', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('clipboard denied'));
    const onError = vi.fn();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(
      <ResultCard
        headingRef={createRef<HTMLHeadingElement>()}
        language="en"
        onError={onError}
        onFieldChange={vi.fn()}
        result={result}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        'Copy is unavailable in this browser. You can print or download the card instead.',
      ),
    );
  });
});
