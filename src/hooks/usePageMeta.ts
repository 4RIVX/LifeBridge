import { useLayoutEffect } from 'react';

export function usePageMeta(title: string) {
  useLayoutEffect(() => {
    document.title = `${title} | LifeBridge`;
    document.querySelector<HTMLElement>('#main h1')?.focus();
  }, [title]);
}
