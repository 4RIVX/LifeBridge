import { useEffect } from 'react';

export function usePageMeta(title: string) {
  useEffect(() => {
    document.title = `${title} | LifeBridge`;
    document.querySelector<HTMLElement>('#main h1')?.focus();
  }, [title]);
}
