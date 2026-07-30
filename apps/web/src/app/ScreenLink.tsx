import type { MouseEvent, ReactNode } from 'react';
import {
  buildScreenHref,
  navigateToScreen,
  type ScreenId,
} from './screen-state';

export function ScreenLink({
  screen,
  children,
  className,
  current,
  onNavigate,
  hash,
}: {
  screen: ScreenId;
  children: ReactNode;
  className?: string;
  current?: boolean;
  onNavigate?: () => void;
  hash?: string;
}) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>): void {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onNavigate?.();
    navigateToScreen({ screen }, 'push', hash);
    if (hash) {
      window.setTimeout(
        () => document.querySelector<HTMLElement>(hash)?.scrollIntoView?.(),
        0,
      );
    }
  }

  return (
    <a
      href={buildScreenHref(screen, hash)}
      onClick={handleClick}
      aria-current={current ? 'page' : undefined}
      className={className}
    >
      {children}
    </a>
  );
}
