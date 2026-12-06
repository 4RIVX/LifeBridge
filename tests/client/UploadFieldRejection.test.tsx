import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { prepareUploadMock } = vi.hoisted(() => ({
  prepareUploadMock: vi.fn(),
}));

vi.mock('../../src/lib/prepareUpload', () => ({
  prepareUpload: prepareUploadMock,
}));

import { UploadField } from '../../src/components/UploadField';

afterEach(() => prepareUploadMock.mockReset());

describe('UploadField preparation failures', () => {
  it('uses a safe message when preparation rejects a non-Error value', async () => {
    prepareUploadMock.mockRejectedValue('private browser detail');
    const onError = vi.fn();
    const onPreparationChange = vi.fn();
    render(
      <UploadField
        error=""
        isPreparing={false}
        isRecording={false}
        onError={onError}
        onPreparationChange={onPreparationChange}
        onUploadChange={vi.fn()}
        upload={null}
      >
        <button type="button">Record audio</button>
      </UploadField>,
    );
    const file = new File(['image'], 'scene.png', { type: 'image/png' });

    fireEvent.change(
      screen.getByLabelText('Add a photo, recording, or PDF (optional)'),
      { target: { files: [file] } },
    );

    await waitFor(() =>
      expect(onError).toHaveBeenLastCalledWith(
        'This file could not be prepared for upload.',
      ),
    );
    expect(onPreparationChange).toHaveBeenNthCalledWith(1, true);
    expect(onPreparationChange).toHaveBeenLastCalledWith(false);
  });
});
