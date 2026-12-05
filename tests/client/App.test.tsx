import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import App from '../../src/App';

describe('client app shell', () => {
  it('provides an accessible home page', async () => {
    const { container } = render(<App />);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Turn the loose ends into a clear next step.',
      }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('main#main')).toHaveLength(1);
    const accessibilityResults = await axe(container);
    expect(accessibilityResults.violations).toEqual([]);
  });

  it('updates the title and focuses the heading after navigation', async () => {
    render(<App />);
    await screen.findByRole('heading', { level: 1 });

    fireEvent.click(screen.getByRole('link', { name: 'About' }));

    const heading = await screen.findByRole('heading', {
      level: 1,
      name: 'From scattered information to an organized plan.',
    });
    await waitFor(() => {
      expect(document.title).toBe('About | LifeBridge');
      expect(document.activeElement).toBe(heading);
    });
  });
});
