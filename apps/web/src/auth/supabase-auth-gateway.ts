import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import type { AuthGateway, UserIdentity } from './auth-types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null =
  typeof supabaseUrl === 'string' && typeof supabaseKey === 'string'
    ? createClient(supabaseUrl, supabaseKey)
    : null;

function mapUser(
  user: { id: string; email?: string | null } | null,
): UserIdentity | null {
  if (!user?.id || !user.email) return null;
  return { userId: user.id, email: user.email };
}

export class SupabaseAuthGateway implements AuthGateway {
  private readonly client: SupabaseClient | null;

  constructor(client: SupabaseClient | null) {
    this.client = client;
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  async getIdentity(): Promise<UserIdentity | null> {
    if (!this.client) return null;
    const { data } = await this.client.auth.getSession();
    return mapUser(data.session?.user ?? null);
  }

  async requestCode(email: string): Promise<void> {
    if (!this.client) {
      throw new Error('Cloud synchronization is not configured');
    }
    const normalized = email.trim().toLowerCase();
    await this.client.auth.signInWithOtp({
      email: normalized,
      options: { shouldCreateUser: true },
    });
  }

  async verifyCode(email: string, code: string): Promise<UserIdentity> {
    if (!this.client) {
      throw new Error('Cloud synchronization is not configured');
    }
    const normalized = email.trim().toLowerCase();
    const { data, error } = await this.client.auth.verifyOtp({
      email: normalized,
      token: code,
      type: 'email',
    });
    if (error) throw error;
    const identity = mapUser(data.user);
    if (!identity) throw new Error('Verification did not return a valid user');
    return identity;
  }

  async signOut(): Promise<void> {
    if (!this.client) return;
    await this.client.auth.signOut();
  }

  subscribe(
    listener: (identity: UserIdentity | null) => void,
  ): () => void {
    if (!this.client) {
      listener(null);
      return () => {};
    }
    const { data } = this.client.auth.onAuthStateChange((_event, session) => {
      listener(mapUser(session?.user ?? null));
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }
}
