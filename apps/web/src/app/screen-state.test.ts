// @vitest-environment jsdom
import '../test/setup';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildScreenHref,
  navigateToScreen,
  parseScreenState,
  useScreenState,
} from './screen-state';

describe('screen state', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('defaults invalid or missing workspace values to map', () => {
    expect(parseScreenState('')).toEqual({
      screen: 'map',
      selectedPortId: null,
    });
    expect(parseScreenState('?screen=unknown')).toEqual({
      screen: 'map',
      selectedPortId: null,
    });
  });

  it('parses a contextual workspace and selected port', () => {
    expect(parseScreenState('?screen=shipyard&port=bellwater')).toEqual({
      screen: 'shipyard',
      selectedPortId: 'bellwater',
    });
  });

  it('preserves unrelated query parameters in generated links', () => {
    window.history.replaceState(null, '', '/?seed=42');
    expect(buildScreenHref('fleet')).toBe('/?seed=42&screen=fleet');
  });

  it('updates subscribers and responds to browser history', () => {
    const { result } = renderHook(() => useScreenState());

    act(() => navigateToScreen({ screen: 'port' }));
    expect(result.current.screen).toBe('port');
    expect(window.location.search).toContain('screen=port');

    act(() => {
      window.history.pushState(null, '', '/?screen=fleet');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.screen).toBe('fleet');
  });
});
