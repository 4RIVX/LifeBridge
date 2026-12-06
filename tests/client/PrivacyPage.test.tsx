import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import PrivacyPage from '../../src/pages/PrivacyPage';

describe('PrivacyPage', () => {
  it('renders the privacy guidance with an accessible heading', async () => {
    const { container } = render(<PrivacyPage />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Your information deserves careful handling.',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /review the deployment’s data handling and retention practices/,
      ),
    ).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });
});
