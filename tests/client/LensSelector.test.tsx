import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LensSelector } from '../../src/components/LensSelector';

describe('LensSelector', () => {
  it('changes the selected lens with arrow keys and focuses the next option', () => {
    const onLensChange = vi.fn();
    render(
      <LensSelector
        error=""
        language="en"
        onLanguageChange={vi.fn()}
        onLensChange={onLensChange}
        lens="medical"
      />,
    );

    const medicalRadio = screen.getByRole('radio', { name: 'Medical' });
    fireEvent.keyDown(medicalRadio, { key: 'ArrowRight' });

    expect(onLensChange).toHaveBeenCalledWith('emergency');
    expect(document.activeElement).toBe(
      screen.getByRole('radio', { name: 'Emergency' }),
    );
  });

  it('reports the selected response language', () => {
    const onLanguageChange = vi.fn();
    render(
      <LensSelector
        error=""
        language="en"
        onLanguageChange={onLanguageChange}
        onLensChange={vi.fn()}
        lens="medical"
      />,
    );

    fireEvent.change(screen.getByLabelText('Response language'), {
      target: { value: 'ta' },
    });

    expect(onLanguageChange).toHaveBeenCalledWith('ta');
  });
});
