import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FieldList } from '../../src/components/FieldList';
import { actionCardFixture } from './actionCardFixture';

describe('FieldList', () => {
  it('renders grounded values and forwards edits by field index', () => {
    const onFieldChange = vi.fn();
    render(
      <FieldList
        fields={actionCardFixture.fields}
        onFieldChange={onFieldChange}
      />,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Edit Symptom' }), {
      target: { value: 'chest discomfort' },
    });

    expect(screen.getByText('“My chest hurts”')).toBeInTheDocument();
    expect(screen.getByText('Confidence: 90%')).toBeInTheDocument();
    expect(onFieldChange).toHaveBeenCalledWith(0, 'chest discomfort');
  });

  it('renders nothing when there are no verified fields', () => {
    const { container } = render(
      <FieldList fields={[]} onFieldChange={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
