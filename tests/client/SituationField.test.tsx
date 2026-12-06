import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MAX_ANALYZE_TEXT_CHARACTERS } from '../../shared/constants.js';
import { SituationField } from '../../src/components/SituationField';

describe('SituationField', () => {
  it('uses the shared limit for typed situation text', () => {
    render(<SituationField error="" onTextChange={vi.fn()} text="" />);

    expect(
      screen.getByRole('textbox', { name: 'Describe the situation' }),
    ).toHaveAttribute('maxLength', String(MAX_ANALYZE_TEXT_CHARACTERS));
  });
});
