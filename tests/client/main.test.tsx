import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { createRoot, render } = vi.hoisted(() => {
  const render = vi.fn();
  const createRoot = vi.fn(() => ({ render }));
  return { createRoot, render };
});

vi.mock('react-dom/client', () => ({ default: { createRoot } }));
vi.mock('../../src/App', () => ({ default: () => null }));

beforeEach(() => {
  document.body.innerHTML = '<div id="root"></div>';
  vi.resetModules();
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.clearAllMocks();
});

describe('application entry point', () => {
  it('mounts the React application into the root element', async () => {
    await import('../../src/main');

    expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'));
    expect(render).toHaveBeenCalledOnce();
  });
});
