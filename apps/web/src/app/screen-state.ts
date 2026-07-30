import { PORTS_BY_ID, type PortId } from '@archipelago/content';
import { useMemo, useSyncExternalStore } from 'react';

export const PRIMARY_SCREEN_IDS = [
  'map',
  'port',
  'fleet',
  'contracts',
  'ledger',
] as const;

export const SCREEN_IDS = [...PRIMARY_SCREEN_IDS, 'shipyard'] as const;

export type PrimaryScreenId = (typeof PRIMARY_SCREEN_IDS)[number];
export type ScreenId = (typeof SCREEN_IDS)[number];

export interface ScreenState {
  screen: ScreenId;
  selectedPortId: PortId | null;
}

const SCREEN_CHANGE_EVENT = 'archipelago:screenchange';

function isScreenId(value: string | null): value is ScreenId {
  return SCREEN_IDS.some((screen) => screen === value);
}

function isPortId(value: string | null): value is PortId {
  return value !== null && value in PORTS_BY_ID;
}

export function parseScreenState(search: string): ScreenState {
  const params = new URLSearchParams(search);
  const requestedScreen = params.get('screen');
  const requestedPort = params.get('port');
  return {
    screen: isScreenId(requestedScreen) ? requestedScreen : 'map',
    selectedPortId: isPortId(requestedPort) ? requestedPort : null,
  };
}

function getSnapshot(): string {
  return window.location.search;
}

function getServerSnapshot(): string {
  return '';
}

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener('popstate', onStoreChange);
  window.addEventListener(SCREEN_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('popstate', onStoreChange);
    window.removeEventListener(SCREEN_CHANGE_EVENT, onStoreChange);
  };
}

export function useScreenState(): ScreenState {
  const search = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => parseScreenState(search), [search]);
}

function updateUrl(next: Partial<ScreenState>): URL {
  const url = new URL(window.location.href);
  if (next.screen) url.searchParams.set('screen', next.screen);
  if ('selectedPortId' in next) {
    if (next.selectedPortId) url.searchParams.set('port', next.selectedPortId);
    else url.searchParams.delete('port');
  }
  return url;
}

export function navigateToScreen(
  next: Partial<ScreenState> & Pick<ScreenState, 'screen'>,
  mode: 'push' | 'replace' = 'push',
  hash = '',
): void {
  const url = updateUrl(next);
  url.hash = hash;
  window.history[mode === 'push' ? 'pushState' : 'replaceState'](
    null,
    '',
    url,
  );
  window.dispatchEvent(new Event(SCREEN_CHANGE_EVENT));
}

export function selectPort(selectedPortId: PortId | null): void {
  const url = updateUrl({ selectedPortId });
  window.history.replaceState(null, '', url);
  window.dispatchEvent(new Event(SCREEN_CHANGE_EVENT));
}

export function buildScreenHref(screen: ScreenId, hash = ''): string {
  const url = updateUrl({ screen });
  url.hash = hash;
  return `${url.pathname}${url.search}${url.hash}`;
}
