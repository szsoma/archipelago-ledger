// @vitest-environment jsdom
import '../test/setup';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScreenLink } from './ScreenLink';
import {
  buildScreenHref,
  navigateToScreen,
  parseScreenState,
  selectPort,
  useScreenState,
} from './screen-state';

describe('screen state', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    vi.restoreAllMocks();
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

  it('selects and clears a port with replacement semantics', () => {
    window.history.replaceState(null, '', '/?seed=42#manifest');
    const pushState = vi.spyOn(window.history, 'pushState');
    const replaceState = vi.spyOn(window.history, 'replaceState');

    act(() => selectPort('bellwater'));

    expect(pushState).not.toHaveBeenCalled();
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(
      `${window.location.pathname}${window.location.search}${window.location.hash}`,
    ).toBe('/?seed=42&port=bellwater#manifest');

    act(() => selectPort(null));

    expect(replaceState).toHaveBeenCalledTimes(2);
    expect(
      `${window.location.pathname}${window.location.search}${window.location.hash}`,
    ).toBe('/?seed=42#manifest');
  });

  it('replaces the current workspace URL with preserved params and a hash', () => {
    window.history.replaceState(null, '', '/?seed=42');
    const pushState = vi.spyOn(window.history, 'pushState');
    const replaceState = vi.spyOn(window.history, 'replaceState');

    act(() => navigateToScreen({ screen: 'fleet' }, 'replace', '#manifest'));

    expect(pushState).not.toHaveBeenCalled();
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(
      `${window.location.pathname}${window.location.search}${window.location.hash}`,
    ).toBe('/?seed=42&screen=fleet#manifest');
  });

  it('removes browser and custom event subscriptions when unmounted', () => {
    const addEventListener = vi.spyOn(window, 'addEventListener');
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useScreenState());
    const popstateListener = addEventListener.mock.calls.find(
      ([type]) => String(type) === 'popstate',
    )?.[1];
    const screenChangeListener = addEventListener.mock.calls.find(
      ([type]) => String(type) === 'archipelago:screenchange',
    )?.[1];

    expect(popstateListener).toBeTypeOf('function');
    expect(screenChangeListener).toBeTypeOf('function');

    unmount();

    expect(removeEventListener).toHaveBeenCalledWith(
      'popstate',
      popstateListener,
    );
    expect(removeEventListener).toHaveBeenCalledWith(
      'archipelago:screenchange',
      screenChangeListener,
    );
  });
});

describe('ScreenLink', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/?seed=42');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders link semantics and intercepts an unmodified primary click', () => {
    const onNavigate = vi.fn();
    render(
      createElement(ScreenLink, {
        screen: 'fleet',
        current: true,
        onNavigate,
        children: 'Fleet',
      }),
    );
    const link = screen.getByRole('link', { name: 'Fleet' });

    expect(link).toHaveAttribute('href', '/?seed=42&screen=fleet');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(fireEvent.click(link, { button: 0 })).toBe(false);
    expect(window.location.search).toBe('?seed=42&screen=fleet');
    expect(onNavigate).toHaveBeenCalledOnce();
  });

  it('does not intercept modified or non-primary clicks', () => {
    const onNavigate = vi.fn();
    const defaultPreventedAtDocument: boolean[] = [];
    const preventDocumentNavigation = (event: Event) => {
      defaultPreventedAtDocument.push(event.defaultPrevented);
      event.preventDefault();
    };
    render(
      createElement(ScreenLink, {
        screen: 'fleet',
        onNavigate,
        children: 'Fleet',
      }),
    );
    const link = screen.getByRole('link', { name: 'Fleet' });
    document.addEventListener('click', preventDocumentNavigation);

    fireEvent.click(link, { button: 0, ctrlKey: true });
    fireEvent.click(link, { button: 1 });

    document.removeEventListener('click', preventDocumentNavigation);
    expect(defaultPreventedAtDocument).toEqual([false, false]);
    expect(window.location.search).toBe('?seed=42');
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('schedules scrolling to the hash target after navigation', () => {
    let scheduledCallback: FrameRequestCallback | undefined;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      scheduledCallback = callback;
      return 1;
    });
    const scrollIntoView = vi.fn();
    render(
      createElement(
        'div',
        null,
        createElement(ScreenLink, {
          screen: 'port',
          hash: '#manifest',
          children: 'Manifest',
        }),
        createElement('div', {
          id: 'manifest',
          ref: (element) => {
            if (element) {
              element.scrollIntoView = scrollIntoView;
            }
          },
        }),
      ),
    );

    fireEvent.click(screen.getByRole('link', { name: 'Manifest' }), {
      button: 0,
    });

    expect(window.location.hash).toBe('#manifest');
    expect(scheduledCallback).toBeTypeOf('function');
    act(() => scheduledCallback?.(0));
    expect(scrollIntoView).toHaveBeenCalledOnce();
  });
});
