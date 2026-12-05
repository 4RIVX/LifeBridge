import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UploadField } from '../../src/components/UploadField';

function renderUploadField() {
  const props = {
    error: '',
    isPreparing: false,
    isRecording: false,
    onError: vi.fn(),
    onPreparationChange: vi.fn(),
    onUploadChange: vi.fn(),
    upload: null,
  };
  render(
    <UploadField {...props}>
      <button type="button">Record a voice note</button>
    </UploadField>,
  );
  return props;
}

describe('UploadField', () => {
  it('rejects files that exceed the upload limit', () => {
    const props = renderUploadField();
    const oversized = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      'large.pdf',
      {
        type: 'application/pdf',
      },
    );

    fireEvent.change(
      screen.getByLabelText('Add a photo, recording, or PDF (optional)'),
      { target: { files: [oversized] } },
    );

    expect(props.onError).toHaveBeenCalledWith(
      'Choose a file that is no larger than 5 MB.',
    );
    expect(props.onPreparationChange).not.toHaveBeenCalled();
  });

  it('prepares supported files and notifies the parent of the selected file', async () => {
    const props = renderUploadField();
    const pdf = new File(['%PDF-1.7'], 'report.pdf', {
      type: 'application/pdf',
    });

    fireEvent.change(
      screen.getByLabelText('Add a photo, recording, or PDF (optional)'),
      { target: { files: [pdf] } },
    );

    await waitFor(() =>
      expect(props.onUploadChange).toHaveBeenLastCalledWith(pdf),
    );
    expect(props.onPreparationChange).toHaveBeenNthCalledWith(1, true);
    expect(props.onPreparationChange).toHaveBeenLastCalledWith(false);
  });

  it('displays and removes an existing upload', () => {
    const pdf = new File(['%PDF-1.7'], 'report.pdf', {
      type: 'application/pdf',
    });
    const onUploadChange = vi.fn();
    render(
      <UploadField
        error=""
        isPreparing={false}
        isRecording={false}
        onError={vi.fn()}
        onPreparationChange={vi.fn()}
        onUploadChange={onUploadChange}
        upload={pdf}
      >
        <button type="button">Record a voice note</button>
      </UploadField>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove report.pdf' }));

    expect(onUploadChange).toHaveBeenCalledWith(null);
  });

  it('announces an active recording outside the upload controls', () => {
    const { container } = render(
      <UploadField
        error=""
        isPreparing={false}
        isRecording
        onError={vi.fn()}
        onPreparationChange={vi.fn()}
        onUploadChange={vi.fn()}
        upload={null}
      >
        <button type="button">Stop recording</button>
      </UploadField>,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Recording is in progress.');
    expect(container.querySelector('.upload-controls')).not.toContainElement(
      status,
    );
  });
});
