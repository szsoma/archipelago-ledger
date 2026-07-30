import type { MouseEvent, ReactNode } from 'react';
import {
  buildScreenHref,
  navigateToScreen,
  type ScreenId,
} from './screen-state';

interface ScreenLinkProps {
  screen: ScreenId;
  children: ReactNode;
  className?: string;
  current?: boolean;
  onBeforeNavigate?: () => void;
  onNavigate?: () => void;
  hash?: string;
}

export function ScreenLink({
  screen,
  children,
  className,
  current = false,
  onBeforeNavigate,
  onNavigate,
  hash = '',
}: ScreenLinkProps) {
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
    onBeforeNavigate?.();
    navigateToScreen({ screen }, 'push', hash);
    onNavigate?.();

    if (hash) {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(hash)?.scrollIntoView?.();
      });
    }
  }

  return (
    <a
      href={buildScreenHref(screen, hash)}
      className={className}
      aria-current={current ? 'page' : undefined}
      onClick={handleClick}
    >
      {children}
    </a>
  );
}
