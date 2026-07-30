import { describe, expect, it, vi } from 'vitest';
import { SupabaseAuthGateway } from './supabase-auth-gateway';

function createMockClient() {
  return {
    auth: {
      getSession: vi.fn(),
      signInWithOtp: vi.fn(),
      verifyOtp: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn(),
    },
  };
}

describe('SupabaseAuthGateway', () => {
  it('isConfigured returns true when client exists', () => {
    const client = createMockClient();
    const gateway = new SupabaseAuthGateway(client as never);
    expect(gateway.isConfigured()).toBe(true);
  });

  it('isConfigured returns false when client is null', () => {
    const gateway = new SupabaseAuthGateway(null);
    expect(gateway.isConfigured()).toBe(false);
  });

  it('getIdentity returns null when not configured', async () => {
    const gateway = new SupabaseAuthGateway(null);
    expect(await gateway.getIdentity()).toBeNull();
  });

  it('getIdentity returns null when no session', async () => {
    const client = createMockClient();
    client.auth.getSession.mockResolvedValue({
      data: { session: null },
    });
    const gateway = new SupabaseAuthGateway(client as never);
    expect(await gateway.getIdentity()).toBeNull();
  });

  it('getIdentity returns mapped user from session', async () => {
    const client = createMockClient();
    client.auth.getSession.mockResolvedValue({
      data: {
        session: {
          user: { id: 'user-1', email: 'captain@example.com' },
        },
      },
    });
    const gateway = new SupabaseAuthGateway(client as never);
    expect(await gateway.getIdentity()).toEqual({
      userId: 'user-1',
      email: 'captain@example.com',
    });
  });

  it('requestCode normalizes email and calls signInWithOtp', async () => {
    const client = createMockClient();
    client.auth.signInWithOtp.mockResolvedValue({});
    const gateway = new SupabaseAuthGateway(client as never);
    await gateway.requestCode(' Captain@Example.com ');
    expect(client.auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'captain@example.com',
      options: { shouldCreateUser: true },
    });
  });

  it('requestCode throws when not configured', async () => {
    const gateway = new SupabaseAuthGateway(null);
    await expect(gateway.requestCode('test@example.com')).rejects.toThrow(
      'Cloud synchronization is not configured',
    );
  });

  it('verifyCode normalizes and calls verifyOtp', async () => {
    const client = createMockClient();
    client.auth.verifyOtp.mockResolvedValue({
      data: { user: { id: 'user-1', email: 'captain@example.com' } },
      error: null,
    });
    const gateway = new SupabaseAuthGateway(client as never);
    const result = await gateway.verifyCode(
      ' Captain@Example.com ',
      '123456',
    );
    expect(client.auth.verifyOtp).toHaveBeenCalledWith({
      email: 'captain@example.com',
      token: '123456',
      type: 'email',
    });
    expect(result).toEqual({ userId: 'user-1', email: 'captain@example.com' });
  });

  it('verifyCode throws on Supabase error', async () => {
    const client = createMockClient();
    client.auth.verifyOtp.mockResolvedValue({
      data: { user: null },
      error: new Error('Invalid code'),
    });
    const gateway = new SupabaseAuthGateway(client as never);
    await expect(
      gateway.verifyCode('test@example.com', '000000'),
    ).rejects.toThrow('Invalid code');
  });

  it('verifyCode throws when not configured', async () => {
    const gateway = new SupabaseAuthGateway(null);
    await expect(
      gateway.verifyCode('test@example.com', '123456'),
    ).rejects.toThrow('Cloud synchronization is not configured');
  });

  it('signOut calls supabase signOut', async () => {
    const client = createMockClient();
    client.auth.signOut.mockResolvedValue({});
    const gateway = new SupabaseAuthGateway(client as never);
    await gateway.signOut();
    expect(client.auth.signOut).toHaveBeenCalled();
  });

  it('signOut is a no-op when not configured', async () => {
    const gateway = new SupabaseAuthGateway(null);
    await expect(gateway.signOut()).resolves.toBeUndefined();
  });

  it('subscribe emits initial identity and returns cleanup', () => {
    const client = createMockClient();
    const unsubscribe = vi.fn();
    client.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe } },
    });
    const gateway = new SupabaseAuthGateway(client as never);
    const listener = vi.fn();
    const cleanup = gateway.subscribe(listener);
    expect(client.auth.onAuthStateChange).toHaveBeenCalled();
    expect(typeof cleanup).toBe('function');
    cleanup();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('subscribe returns no-op cleanup when not configured', () => {
    const gateway = new SupabaseAuthGateway(null);
    const listener = vi.fn();
    const cleanup = gateway.subscribe(listener);
    expect(listener).toHaveBeenCalledWith(null);
    cleanup();
  });
});
