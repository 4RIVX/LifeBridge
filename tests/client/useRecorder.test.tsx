import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRecorder } from '../../src/hooks/useRecorder';

const originalMediaDevices = Object.getOwnPropertyDescriptor(
  navigator,
  'mediaDevices',
);

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalMediaDevices) {
    Object.defineProperty(navigator, 'mediaDevices', originalMediaDevices);
  } else {
    Reflect.deleteProperty(navigator, 'mediaDevices');
  }
});

describe('useRecorder', () => {
  it('returns a recorded WebM file and stops its media stream', async () => {
    class MockMediaRecorder {
      static instance: MockMediaRecorder | undefined;
      static isTypeSupported = vi.fn(() => true);
      state: RecordingState = 'inactive';
      ondataavailable: ((event: BlobEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      onstop: (() => void) | null = null;

      constructor() {
        MockMediaRecorder.instance = this;
      }

      start() {
        this.state = 'recording';
      }

      stop() {
        this.state = 'inactive';
        this.onstop?.();
      }
    }
    vi.stubGlobal('MediaRecorder', MockMediaRecorder);
    const stopTrack = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrack }],
        }),
      },
    });
    const onRecording = vi.fn();
    const onError = vi.fn();
    const { result } = renderHook(() => useRecorder({ onRecording, onError }));

    await act(async () => result.current.toggleRecording());
    expect(result.current.isRecording).toBe(true);
    act(() => {
      MockMediaRecorder.instance?.ondataavailable?.({
        data: new Blob(['voice']),
      } as BlobEvent);
      void result.current.toggleRecording();
    });

    expect(result.current.isRecording).toBe(false);
    expect(onRecording).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'voice-note.webm', type: 'audio/webm' }),
    );
    expect(stopTrack).toHaveBeenCalledOnce();
  });

  it('explains denied microphone permission without leaking browser details', async () => {
    class MockMediaRecorder {
      static isTypeSupported = vi.fn(() => true);
    }
    vi.stubGlobal('MediaRecorder', MockMediaRecorder);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi
          .fn()
          .mockRejectedValue(new DOMException('denied', 'NotAllowedError')),
      },
    });
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError }),
    );

    await act(async () => result.current.toggleRecording());

    expect(onError).toHaveBeenLastCalledWith(
      'Microphone permission was denied. Allow microphone access in your browser settings, then try again.',
    );
  });
});
