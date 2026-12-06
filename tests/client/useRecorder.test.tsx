import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRecorder } from '../../src/hooks/useRecorder';

const originalMediaDevices = Object.getOwnPropertyDescriptor(
  navigator,
  'mediaDevices',
);

function createMockRecorder({
  supported = true,
  startError,
}: { supported?: boolean; startError?: Error } = {}) {
  class MockMediaRecorder {
    static instance: MockMediaRecorder | undefined;
    static isTypeSupported = vi.fn(() => supported);
    state: RecordingState = 'inactive';
    ondataavailable: ((event: BlobEvent) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;
    onstop: (() => void) | null = null;

    constructor() {
      MockMediaRecorder.instance = this;
    }

    start() {
      if (startError) {
        throw startError;
      }
      this.state = 'recording';
    }

    stop() {
      this.state = 'inactive';
      this.onstop?.();
    }
  }
  vi.stubGlobal('MediaRecorder', MockMediaRecorder);
  return MockMediaRecorder;
}

function installMediaDevices() {
  const stopTrack = vi.fn();
  const getUserMedia = vi.fn().mockResolvedValue({
    getTracks: () => [{ stop: stopTrack }],
  });
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  });
  return { getUserMedia, stopTrack };
}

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
    const MockMediaRecorder = createMockRecorder();
    const { stopTrack } = installMediaDevices();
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
    createMockRecorder();
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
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

  it('reports when MediaRecorder is unavailable', async () => {
    vi.stubGlobal('MediaRecorder', undefined);
    const { getUserMedia } = installMediaDevices();
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError }),
    );

    await act(async () => result.current.toggleRecording());

    expect(getUserMedia).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(
      'Audio recording is not available in this browser.',
    );
  });

  it('reports when getUserMedia is unavailable', async () => {
    createMockRecorder();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError }),
    );

    await act(async () => result.current.toggleRecording());

    expect(onError).toHaveBeenCalledWith(
      'Audio recording is not available in this browser.',
    );
  });

  it('stops the stream when no supported recording format is available', async () => {
    const MockMediaRecorder = createMockRecorder({ supported: false });
    const { stopTrack } = installMediaDevices();
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError }),
    );

    await act(async () => result.current.toggleRecording());

    expect(MockMediaRecorder.isTypeSupported).toHaveBeenCalledTimes(2);
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenLastCalledWith(
      'This browser cannot record audio in a supported format.',
    );
  });

  it('cleans up the stream and reports recorder startup failures safely', async () => {
    createMockRecorder({ startError: new Error('device detail') });
    const { stopTrack } = installMediaDevices();
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError }),
    );

    await act(async () => result.current.toggleRecording());

    expect(stopTrack).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenLastCalledWith(
      'The microphone could not be started. Check your device and try again.',
    );
  });

  it('uses a generic message for malformed microphone errors', async () => {
    createMockRecorder();
    const getUserMedia = vi.fn().mockRejectedValue({ name: 7 });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError }),
    );

    await act(async () => result.current.toggleRecording());

    expect(onError).toHaveBeenLastCalledWith(
      'The microphone could not be started. Check your device and try again.',
    );
  });

  it('stops an errored recording and reports a safe message', async () => {
    const MockMediaRecorder = createMockRecorder();
    const { stopTrack } = installMediaDevices();
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError }),
    );
    await act(async () => result.current.toggleRecording());

    act(() => MockMediaRecorder.instance?.onerror?.(new Event('error')));

    expect(result.current.isRecording).toBe(false);
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenLastCalledWith(
      'The recording stopped unexpectedly. Please try again.',
    );
  });

  it('reports when a recording stops without captured audio', async () => {
    const MockMediaRecorder = createMockRecorder();
    const { stopTrack } = installMediaDevices();
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError }),
    );
    await act(async () => result.current.toggleRecording());

    act(() => MockMediaRecorder.instance?.onstop?.());

    expect(result.current.isRecording).toBe(false);
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenLastCalledWith(
      'No audio was captured. Please try recording again.',
    );
  });

  it('stops an active recorder and stream when the hook unmounts', async () => {
    const MockMediaRecorder = createMockRecorder();
    const { stopTrack } = installMediaDevices();
    const { result, unmount } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError: vi.fn() }),
    );
    await act(async () => result.current.toggleRecording());

    unmount();

    expect(MockMediaRecorder.instance?.state).toBe('inactive');
    expect(stopTrack).toHaveBeenCalledOnce();
  });

  it('unmounts cleanly when no recorder was started', () => {
    const { unmount } = renderHook(() =>
      useRecorder({ onRecording: vi.fn(), onError: vi.fn() }),
    );

    expect(() => unmount()).not.toThrow();
  });
});
