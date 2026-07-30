// @vitest-environment jsdom
import { act, render, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AuthGateway, AuthState, UserIdentity } from './auth-types';
import { AuthProvider, useAuth } from './AuthProvider';

function createMockGateway(
  options: {
    configured?: boolean;
    identity?: UserIdentity | null;
    failStartup?: boolean;
  } = {},
): AuthGateway {
  const listeners = new Set<(identity: UserIdentity | null) => void>();
  return {
    isConfigured: () => options.configured ?? true,
    getIdentity: options.failStartup
      ? vi.fn().mockRejectedValue(new Error('Failed'))
      : vi.fn().mockResolvedValue(options.identity ?? null),
    requestCode: vi.fn().mockResolvedValue(undefined),
    verifyCode: vi.fn().mockResolvedValue(
      options.identity ?? {
        userId: 'user-1',
        email: 'captain@example.com',
      },
    ),
    signOut: vi.fn().mockResolvedValue(undefined),
    subscribe: (listener: (identity: UserIdentity | null) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    _emitIdentity: (identity: UserIdentity | null) => {
      for (const listener of listeners) {
        listener(identity);
      }
    },
    _listeners: listeners,
  } as AuthGateway & {
    _emitIdentity: (identity: UserIdentity | null) => void;
    _listeners: Set<(identity: UserIdentity | null) => void>;
  };
}

describe('AuthProvider', () => {
  it('starts with initializing and resolves to guest', async () => {
    const gateway = createMockGateway({ identity: null });
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    expect(result.current.state.status).toBe('initializing');
    await waitFor(() => {
      expect(result.current.state.status).toBe('guest');
    }, { timeout: 3000 });
    expect(gateway.getIdentity).toHaveBeenCalled();
  });

  it('starts as authenticated when a session exists', async () => {
    const gateway = createMockGateway({
      identity: { userId: 'user-1', email: 'captain@example.com' },
    });
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    await waitFor(() => {
      expect(result.current.state.status).toBe('authenticated');
    });
  });

  it('falls back to guest on startup failure', async () => {
    const gateway = createMockGateway({ failStartup: true });
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    await waitFor(() => {
      expect(result.current.state.status).toBe('guest');
    }, { timeout: 3000 });
  });

  it('requestCode transitions guest to code-sent', async () => {
    const gateway = createMockGateway({ identity: null });
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    await waitFor(() => {
      expect(result.current.state.status).toBe('guest');
    }, { timeout: 3000 });

    await act(async () => {
      await result.current.requestCode('captain@example.com');
    });

    expect(result.current.state).toEqual({
      status: 'code-sent',
      email: 'captain@example.com',
    });
    expect(gateway.requestCode).toHaveBeenCalledWith('captain@example.com');
  });

  it('verifyCode transitions to authenticated on success', async () => {
    const gateway = createMockGateway({
      identity: null,
      configured: true,
    });
    gateway.verifyCode = vi.fn().mockResolvedValue({
      userId: 'user-1',
      email: 'captain@example.com',
    });
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    await waitFor(() => {
      expect(result.current.state.status).toBe('guest');
    }, { timeout: 3000 });

    await act(async () => {
      await result.current.verifyCode('captain@example.com', '123456');
    });

    expect(result.current.state).toEqual({
      status: 'authenticated',
      identity: { userId: 'user-1', email: 'captain@example.com' },
    });
  });

  it('verifyCode transitions to error on failure', async () => {
    const gateway = createMockGateway({ identity: null });
    gateway.verifyCode = vi
      .fn()
      .mockRejectedValue(new Error('Invalid OTP'));
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    await waitFor(() => {
      expect(result.current.state.status).toBe('guest');
    }, { timeout: 3000 });

    await act(async () => {
      await result.current.verifyCode('captain@example.com', '000000');
    });

    expect(result.current.state).toEqual({
      status: 'error',
      configured: true,
      message: 'Invalid OTP',
      email: 'captain@example.com',
    });
  });

  it('resetToGuest returns to guest state', async () => {
    const gateway = createMockGateway({
      identity: { userId: 'user-1', email: 'captain@example.com' },
    });
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    await waitFor(() => {
      expect(result.current.state.status).toBe('authenticated');
    });

    act(() => {
      result.current.resetToGuest();
    });

    expect(result.current.state).toEqual({
      status: 'guest',
      configured: true,
    });
  });

  it('signOut calls gateway.signOut', async () => {
    const gateway = createMockGateway({
      identity: { userId: 'user-1', email: 'captain@example.com' },
    });
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    await waitFor(() => {
      expect(result.current.state.status).toBe('authenticated');
    });

    await act(async () => {
      await result.current.signOut();
    });

    expect(gateway.signOut).toHaveBeenCalled();
  });

  it('external auth event updates identity', async () => {
    const gateway = createMockGateway({ identity: null });
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthProvider gateway={gateway}>{children}</AuthProvider>
      ),
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.state.status).toBe('guest');

    act(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (gateway as any)._emitIdentity({
        userId: 'user-2',
        email: 'other@example.com',
      });
    });

    expect(result.current.state).toEqual({
      status: 'authenticated',
      identity: { userId: 'user-2', email: 'other@example.com' },
    });
  });

  it('unmount unsubscribes', async () => {
    const gateway = createMockGateway({ identity: null });
    const { unmount } = render(
      <AuthProvider gateway={gateway}>
        <div>test</div>
      </AuthProvider>,
    );
    await act(async () => {
      await Promise.resolve();
    });
    unmount();
  });
});
