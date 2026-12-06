import { afterEach, describe, expect, it, vi } from 'vitest';

const { createApp, getServerConfig, listen } = vi.hoisted(() => {
  const listen = vi.fn();
  return {
    createApp: vi.fn(() => ({ listen })),
    getServerConfig: vi.fn(() => ({ port: 4321 })),
    listen,
  };
});

vi.mock('../../server/app.js', () => ({ createApp }));
vi.mock('../../server/config.js', () => ({ getServerConfig }));

afterEach(() => {
  vi.resetModules();
  vi.restoreAllMocks();
});

describe('server entry point', () => {
  it('listens on the configured port and announces startup', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    await import('../../server/index.js');

    expect(createApp).toHaveBeenCalledOnce();
    expect(listen).toHaveBeenCalledWith(4321, '0.0.0.0', expect.any(Function));
    const onListening = listen.mock.calls[0]?.[2] as (() => void) | undefined;
    expect(onListening).toBeTypeOf('function');
    onListening?.();
    expect(log).toHaveBeenCalledWith(
      'LifeBridge server listening on 0.0.0.0:4321',
    );
  });
});
