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
  return SCREEN_IDS.some((screenId) => screenId === value);
}

function isPortId(value: string | null): value is PortId {
  return value !== null && Object.hasOwn(PORTS_BY_ID, value);
}

export function parseScreenState(search: string): ScreenState {
  const params = new URLSearchParams(search);
  const screen = params.get('screen');
  const selectedPortId = params.get('port');

  return {
    screen: isScreenId(screen) ? screen : 'map',
    selectedPortId: isPortId(selectedPortId) ? selectedPortId : null,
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
  const search = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  return useMemo(() => parseScreenState(search), [search]);
}

function buildHref(
  updateParams: (params: URLSearchParams) => void,
  hash: string,
): string {
  const params = new URLSearchParams(window.location.search);
  updateParams(params);
  const search = params.toString();

  return `${window.location.pathname}${search ? `?${search}` : ''}${hash}`;
}

function notifyScreenChange(): void {
  window.dispatchEvent(new Event(SCREEN_CHANGE_EVENT));
}

export function navigateToScreen(
  next: { screen: ScreenId; selectedPortId?: PortId | null },
  mode: 'push' | 'replace' = 'push',
  hash = '',
): void {
  const href = buildHref((params) => {
    params.set('screen', next.screen);

    if (next.selectedPortId === null) {
      params.delete('port');
    } else if (next.selectedPortId !== undefined) {
      params.set('port', next.selectedPortId);
    }
  }, hash);

  window.history[`${mode}State`](window.history.state, '', href);
  notifyScreenChange();
}

export function selectPort(selectedPortId: PortId | null): void {
  const href = buildHref((params) => {
    if (selectedPortId === null) {
      params.delete('port');
    } else {
      params.set('port', selectedPortId);
    }
  }, window.location.hash);

  window.history.replaceState(window.history.state, '', href);
  notifyScreenChange();
}

export function buildScreenHref(screen: ScreenId, hash = ''): string {
  return buildHref((params) => params.set('screen', screen), hash);
}
