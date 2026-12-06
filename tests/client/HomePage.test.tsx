import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import type { ActionCard } from '../../server/domain/schemas.js';
import App from '../../src/App';

const actionCard: ActionCard = {
  lens: 'medical',
  summary: 'Chest pain was reported this morning.',
  sourceText: '',
  urgency: 'URGENT',
  language: 'English',
  fields: [
    {
      label: 'Symptom',
      value: 'chest pain',
      sourceQuote: 'My chest hurts',
      confidence: 0.9,
    },
  ],
  redFlags: ['Chest pain can require urgent assessment.'],
  actions: [
    {
      title: 'Call emergency services',
      why: 'Prompt assessment may be important for chest pain.',
      priority: 'URGENT',
      kind: 'call',
      phone: '112',
    },
  ],
  disclaimers: ['This is not a diagnosis.'],
};

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'createObjectURL',
);
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'revokeObjectURL',
);
const originalMediaDevices = Object.getOwnPropertyDescriptor(
  navigator,
  'mediaDevices',
);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  restoreUrlMethod('createObjectURL', originalCreateObjectURL);
  restoreUrlMethod('revokeObjectURL', originalRevokeObjectURL);
  if (originalMediaDevices) {
    Object.defineProperty(navigator, 'mediaDevices', originalMediaDevices);
  } else {
    Reflect.deleteProperty(navigator, 'mediaDevices');
  }
});

function restoreUrlMethod(
  name: 'createObjectURL' | 'revokeObjectURL',
  descriptor: PropertyDescriptor | undefined,
) {
  if (descriptor) {
    Object.defineProperty(URL, name, descriptor);
  } else {
    Reflect.deleteProperty(URL, name);
  }
}

function response(body: unknown, ok = true): Response {
  return {
    ok,
    json: async () => body,
  } as Response;
}

function enterDescription() {
  fireEvent.change(
    screen.getByRole('textbox', { name: 'Describe the situation' }),
    { target: { value: 'My chest hurts and I feel unwell.' } },
  );
}

describe('home intake and action card flow', () => {
  it('renders the idle state without accessibility violations', async () => {
    const { container } = render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1 }, { timeout: 5_000 }),
    ).toHaveTextContent('Turn the loose ends into a clear next step.');
    expect(
      screen.getByRole('group', { name: 'What kind of help do you need?' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Response language')).toHaveValue('en');
    expect(screen.getByLabelText('Response language')).toHaveAttribute(
      'aria-describedby',
      'language-hint',
    );
    expect(screen.getByRole('radio', { name: 'Medical' })).toHaveAttribute(
      'aria-describedby',
      'lens-hint',
    );
    expect(
      screen.getByRole('textbox', { name: 'Describe the situation' }),
    ).toHaveAttribute('aria-describedby', 'situation-hint');
    expect(
      screen.getByLabelText('Add a photo, recording, or PDF (optional)'),
    ).toHaveAttribute('aria-describedby', 'upload-hint');

    expect((await axe(container)).violations).toEqual([]);
  });

  it.each([
    ['Messy medical history', 'medical', 'allergic to penicillin'],
    ['Panicked emergency transcript', 'emergency', 'hallway is filling up'],
    ['Cyclone alert', 'crisis', 'Cyclone Varuna'],
  ] as const)(
    'fills the matching lens and text for the %s example accessibly',
    async (label, lens, expectedText) => {
      const { container } = render(<App />);
      await screen.findByRole('heading', { level: 1 }, { timeout: 5_000 });

      const exampleButton = screen.getByRole('button', { name: label });
      expect(exampleButton).toHaveAttribute('type', 'button');
      exampleButton.focus();
      expect(document.activeElement).toBe(exampleButton);
      fireEvent.click(exampleButton);

      expect(
        screen.getByRole('radio', { name: new RegExp(lens, 'i') }),
      ).toBeChecked();
      const situation = screen.getByRole<HTMLTextAreaElement>('textbox', {
        name: 'Describe the situation',
      });
      expect(situation.value).toContain(expectedText);
      expect((await axe(container)).violations).toEqual([]);
    },
  );

  it('moves through the lens radio group with the keyboard', async () => {
    render(<App />);
    const medicalRadio = await screen.findByRole('radio', { name: 'Medical' });

    medicalRadio.focus();
    fireEvent.keyDown(medicalRadio, { key: 'ArrowRight' });

    expect(screen.getByRole('radio', { name: 'Emergency' })).toBeChecked();
    expect(document.activeElement).toBe(
      screen.getByRole('radio', { name: 'Emergency' }),
    );
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Emergency' }), {
      key: 'ArrowDown',
    });
    expect(screen.getByRole('radio', { name: 'Crisis' })).toBeChecked();
  });

  it('adds a completed voice recording to the upload preview', async () => {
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
    const stopTrack = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopTrack }],
        }),
      },
    });
    vi.stubGlobal('MediaRecorder', MockMediaRecorder);
    render(<App />);

    await screen.findByRole('heading', { level: 1 });
    fireEvent.click(
      screen.getByRole('button', { name: 'Record a voice note' }),
    );
    await screen.findByRole('button', { name: 'Stop recording' });
    act(() => {
      MockMediaRecorder.instance?.ondataavailable?.({
        data: new Blob(['voice']),
      } as BlobEvent);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Stop recording' }));

    expect(await screen.findByText('voice-note.webm')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Remove file: voice-note.webm' }),
    ).toBeVisible();
    expect(stopTrack).toHaveBeenCalledOnce();
  });

  it('announces loading politely while the analysis request is pending', async () => {
    let resolveRequest!: (value: Response) => void;
    const fetchMock = vi.fn<typeof fetch>(
      () =>
        new Promise<Response>((resolve) => {
          resolveRequest = resolve;
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<App />);
    await screen.findByRole('heading', { level: 1 });
    enterDescription();
    fireEvent.click(
      screen.getByRole('button', { name: 'Create my action card' }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Reviewing your information and preparing next steps…',
    );
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(
      screen.getByRole('button', { name: 'Creating your action card…' }),
    ).toBeDisabled();
    expect((await axe(container)).violations).toEqual([]);

    resolveRequest(response({ card: actionCard, source: 'fallback' }));
    expect(
      await screen.findByRole('heading', { name: 'A clear next step' }),
    ).toBeInTheDocument();
  });

  it('cancels a pending analysis and restores focus to the submit button', async () => {
    let requestSignal: AbortSignal | undefined;
    const fetchMock = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          requestSignal = init?.signal ?? undefined;
          init?.signal?.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true },
          );
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<App />);
    await screen.findByRole('heading', { level: 1 });
    enterDescription();
    fireEvent.click(
      screen.getByRole('button', { name: 'Create my action card' }),
    );

    expect(await screen.findByRole('button', { name: 'Cancel' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Analysis cancelled.',
    );
    expect(requestSignal?.aborted).toBe(true);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Create my action card' }),
      ),
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  it('shows and focuses a verified result, allows edits, and passes axe', async () => {
    const resultCard: ActionCard = {
      ...actionCard,
      sourceText: 'Handwritten note: chest pain reported at 9 AM.',
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(response({ card: resultCard, source: 'fallback' }));
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<App />);
    await screen.findByRole('heading', { level: 1 });
    enterDescription();
    fireEvent.click(screen.getByRole('radio', { name: 'Emergency' }));
    fireEvent.change(screen.getByLabelText('Response language'), {
      target: { value: 'ta' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Create my action card' }),
    );

    const resultHeading = await screen.findByRole('heading', {
      name: 'A clear next step',
    });
    await waitFor(() => expect(document.activeElement).toBe(resultHeading));
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 2, name: 'A clear next step' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Prioritized next steps' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'A clear next step' }),
    ).toHaveAttribute('lang', 'ta');
    expect(screen.getByText('Important warning signs')).toBeInTheDocument();
    expect(
      screen.getByText('Chest pain can require urgent assessment.'),
    ).toBeInTheDocument();
    expect(screen.getByText('“My chest hurts”')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Text read from your attachment' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Handwritten note: chest pain reported at 9 AM.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Confidence: 90%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call 112' })).toHaveAttribute(
      'href',
      'tel:112',
    );

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    const formData = request.body as FormData;
    expect(request.method).toBe('POST');
    expect(formData.get('text')).toBe('My chest hurts and I feel unwell.');
    expect(formData.get('lens')).toBe('emergency');
    expect(formData.get('language')).toBe('ta');

    fireEvent.change(screen.getByRole('textbox', { name: 'Symptom' }), {
      target: { value: 'chest discomfort' },
    });
    expect(screen.getByRole('textbox', { name: 'Symptom' })).toHaveValue(
      'chest discomfort',
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  it('associates request errors with the form and passes axe', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          response(
            { error: 'Too many analysis requests. Please try again later.' },
            false,
          ),
        ),
    );
    const { container } = render(<App />);
    await screen.findByRole('heading', { level: 1 });
    enterDescription();
    fireEvent.click(
      screen.getByRole('button', { name: 'Create my action card' }),
    );

    const error = await screen.findByRole('alert');
    expect(error).toHaveTextContent('Too many analysis requests');
    expect(document.activeElement).toBe(error);
    expect(
      screen.getByRole('textbox', { name: 'Describe the situation' }),
    ).toHaveAttribute('aria-describedby', 'form-error situation-hint');
    expect(screen.getByRole('radio', { name: 'Medical' })).toHaveAttribute(
      'aria-describedby',
      'lens-hint form-error',
    );
    expect(screen.getByLabelText('Response language')).toHaveAttribute(
      'aria-describedby',
      'language-hint form-error',
    );
    expect(
      screen.getByLabelText('Add a photo, recording, or PDF (optional)'),
    ).toHaveAttribute('aria-describedby', 'upload-hint form-error');
    expect((await axe(container)).violations).toEqual([]);
  });

  it('explains denied microphone permission without exposing browser details', async () => {
    vi.stubGlobal('MediaRecorder', class MockMediaRecorder {});
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi
          .fn()
          .mockRejectedValue(new DOMException('denied', 'NotAllowedError')),
      },
    });
    render(<App />);
    await screen.findByRole('heading', { level: 1 });

    fireEvent.click(
      screen.getByRole('button', { name: 'Record a voice note' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Microphone permission was denied. Allow microphone access in your browser settings, then try again.',
    );
  });

  it('previews an image and includes it with the multipart analysis request', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 800, height: 600, close: vi.fn() }),
    );
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn().mockReturnValue('blob:scene-preview'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    });
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(response({ card: actionCard, source: 'fallback' }));
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<App />);
    await screen.findByRole('heading', { level: 1 });
    const image = new File(['image'], 'scene.png', { type: 'image/png' });
    fireEvent.change(
      screen.getByLabelText('Add a photo, recording, or PDF (optional)'),
      {
        target: { files: [image] },
      },
    );

    expect(await screen.findByAltText('Preview of scene.png')).toHaveAttribute(
      'src',
      'blob:scene-preview',
    );
    enterDescription();
    fireEvent.click(
      screen.getByRole('button', { name: 'Create my action card' }),
    );
    await screen.findByRole('heading', { name: 'A clear next step' });

    const requestOptions = fetchMock.mock.calls[0][1];
    expect(requestOptions).toBeDefined();
    const formData = requestOptions?.body as FormData;
    expect(formData.get('file')).toBeInstanceOf(File);
    expect((formData.get('file') as File).name).toBe('scene.png');
    expect((await axe(container)).violations).toEqual([]);
  });

  it('submits a file without typed text', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(response({ card: actionCard, source: 'fallback' }));
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await screen.findByRole('heading', { level: 1 });
    const file = new File(['%PDF-1.7'], 'report.pdf', {
      type: 'application/pdf',
    });

    fireEvent.change(
      screen.getByLabelText('Add a photo, recording, or PDF (optional)'),
      { target: { files: [file] } },
    );
    expect(await screen.findByText('report.pdf')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Create my action card' }),
    );

    await screen.findByRole('heading', { name: 'A clear next step' });
    const requestOptions = fetchMock.mock.calls[0][1];
    const formData = requestOptions?.body as FormData;
    expect(formData.get('text')).toBe('');
    expect(formData.get('file')).toBeInstanceOf(File);
  });
});
