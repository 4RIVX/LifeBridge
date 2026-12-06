import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ActionList } from '../../src/components/ActionList';
import { CardNotice } from '../../src/components/CardNotice';
import { RedFlagList } from '../../src/components/RedFlagList';
import { SourceList } from '../../src/components/SourceList';
import { UrgencyBanner } from '../../src/components/UrgencyBanner';
import { actionCardFixture } from './actionCardFixture';

describe('ActionList', () => {
  it('renders prioritized actions and trusted phone links', () => {
    render(<ActionList actions={actionCardFixture.actions} />);

    expect(screen.getByText('Prioritized next steps')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveTextContent('Priority: URGENT');
    expect(screen.getByRole('link', { name: 'Call 112' })).toHaveAttribute(
      'href',
      'tel:112',
    );
  });

  it('omits the section when no actions are available', () => {
    const { container } = render(<ActionList actions={[]} />);

    expect(container.firstChild).toBeNull();
  });
});

describe('CardNotice', () => {
  it('identifies safety disclaimers and the selected generation source', () => {
    render(
      <CardNotice
        disclaimers={actionCardFixture.disclaimers}
        source="fallback"
      />,
    );

    expect(screen.getByText('This is not a diagnosis.')).toBeInTheDocument();
    expect(screen.getByText(/safety-first backup/)).toBeInTheDocument();

    render(<CardNotice disclaimers={[]} source="gemini" />);
    expect(screen.getByText(/AI assistance/)).toBeInTheDocument();
  });
});

describe('RedFlagList', () => {
  it('renders warning signs and omits the section when none are present', () => {
    const { rerender } = render(
      <RedFlagList flags={actionCardFixture.redFlags} />,
    );

    expect(screen.getByText('Important warning signs')).toBeInTheDocument();
    expect(screen.getByText(actionCardFixture.redFlags[0])).toBeInTheDocument();

    rerender(<RedFlagList flags={[]} />);
    expect(
      screen.queryByText('Important warning signs'),
    ).not.toBeInTheDocument();
  });
});

describe('SourceList', () => {
  it('shows extracted attachment text and cited evidence', () => {
    render(
      <SourceList
        groundedEvidence="Official alert directs residents to a shelter."
        sourceText="Handwritten note: chest pain reported at 9 AM."
        sourceUrls={[
          'https://alerts.example.org/current',
          'http://insecure.example/current',
          'javascript:alert(1)',
          'https://user:pass@trusted.example/current',
          'https://[',
        ]}
      />,
    );

    expect(screen.getByText(/Handwritten note:/)).toBeInTheDocument();
    expect(screen.getByText('Search-grounded context')).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: 'alerts.example.org (opens in a new tab)',
      }),
    ).toHaveAttribute('href', 'https://alerts.example.org/current');
    const sourceLink = screen.getByRole('link', {
      name: 'alerts.example.org (opens in a new tab)',
    });
    expect(sourceLink).toHaveAttribute('target', '_blank');
    expect(sourceLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});

describe('UrgencyBanner', () => {
  it('communicates urgency through its label and icon', () => {
    render(<UrgencyBanner urgency="CRITICAL" />);

    expect(
      screen.getByRole('group', { name: 'Urgency level: Critical urgency' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Urgency level:')).toHaveClass('visually-hidden');
    expect(screen.getByText('Critical urgency')).toBeInTheDocument();
    expect(screen.getByRole('group')).toHaveTextContent('‼');
  });
});
