import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MicRecorder } from '../../src/components/MicRecorder';

describe('MicRecorder', () => {
  it('offers start and stop labels and reports toggle requests', () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <MicRecorder disabled={false} isRecording={false} onToggle={onToggle} />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Record a voice note' }),
    );
    expect(onToggle).toHaveBeenCalledOnce();

    rerender(<MicRecorder disabled={false} isRecording onToggle={onToggle} />);
    expect(
      screen.getByRole('button', { name: 'Stop recording' }),
    ).toBeInTheDocument();
  });

  it('disables the recording control while another action is busy', () => {
    render(<MicRecorder disabled isRecording={false} onToggle={vi.fn()} />);

    expect(
      screen.getByRole('button', { name: 'Record a voice note' }),
    ).toBeDisabled();
  });
});
