import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  copyCard,
  createCardText,
  downloadCard,
} from '../../src/lib/exportCard';
import { actionCardFixture } from './actionCardFixture';

const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  'clipboard',
);
const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'createObjectURL',
);
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'revokeObjectURL',
);

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  restoreProperty(navigator, 'clipboard', originalClipboard);
  restoreProperty(URL, 'createObjectURL', originalCreateObjectURL);
  restoreProperty(URL, 'revokeObjectURL', originalRevokeObjectURL);
});

function restoreProperty(
  target: object,
  name: PropertyKey,
  descriptor: PropertyDescriptor | undefined,
) {
  if (descriptor) {
    Object.defineProperty(target, name, descriptor);
  } else {
    Reflect.deleteProperty(target, name);
  }
}

describe('action-card export helpers', () => {
  it('formats all populated card sections and omits empty ones', () => {
    const text = createCardText(actionCardFixture);

    expect(text).toContain('Urgent: Chest pain was reported this morning.');
    expect(text).toContain('ATTACHMENT SOURCE TEXT');
    expect(text).toContain('RED FLAGS');
    expect(text).toContain('DETAILS');
    expect(text).toContain('NEXT STEPS');
    expect(text).toContain('IMPORTANT');

    const minimalText = createCardText({
      ...actionCardFixture,
      sourceText: '',
      redFlags: [],
      fields: [],
      actions: [],
      disclaimers: [],
    });
    expect(minimalText).not.toContain('RED FLAGS');
    expect(minimalText).not.toContain('NEXT STEPS');
  });

  it('omits phone formatting when an action has no phone number', () => {
    const text = createCardText({
      ...actionCardFixture,
      actions: actionCardFixture.actions.map((action) => ({
        ...action,
        phone: undefined,
      })),
    });

    expect(text).toContain('NEXT STEPS');
    expect(text).not.toContain('Phone:');
  });

  it('copies the formatted action card', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    await copyCard(actionCardFixture);

    expect(writeText).toHaveBeenCalledWith(createCardText(actionCardFixture));
  });

  it('downloads a text file and releases its temporary URL', () => {
    const createUrl = vi.fn(() => 'blob:action-card');
    const revokeUrl = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createUrl,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeUrl,
    });
    vi.useFakeTimers();

    downloadCard(actionCardFixture);

    expect(createUrl).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalledOnce();
    vi.runAllTimers();
    expect(revokeUrl).toHaveBeenCalledWith('blob:action-card');
  });
});
