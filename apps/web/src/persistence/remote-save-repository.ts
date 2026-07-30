import type { SupabaseClient } from '@supabase/supabase-js';
import type { WorldState } from '@archipelago/simulation';
import type { CampaignRef } from './save-identity';
import type { UserIdentity } from '../auth/auth-types';
import { sha256 } from './save-repository';
import { validateRemoteRow, type RemoteSave } from './remote-save-schema';

export class RemoteSaveRepository {
  private readonly client: SupabaseClient | null;

  constructor(client: SupabaseClient | null) {
    this.client = client;
  }

  async fetchPrimary(
    identity: UserIdentity,
  ): Promise<RemoteSave | null> {
    if (!this.client) return null;
    const { data, error } = await this.client
      .from('save_states')
      .select('*')
      .eq('user_id', identity.userId)
      .eq('slot', 'primary')
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return validateRemoteRow(data, sha256);
  }

  async upsertPrimary(
    identity: UserIdentity,
    campaign: CampaignRef,
    snapshot: WorldState,
  ): Promise<RemoteSave> {
    if (!this.client) {
      throw new Error('Cloud synchronization is not configured');
    }

    const checksum = await sha256(snapshot);

    const { data, error } = await this.client
      .from('save_states')
      .upsert(
        {
          user_id: identity.userId,
          save_id: campaign.saveId,
          slot: 'primary',
          revision: snapshot.revision,
          snapshot,
          checksum,
          schema_version: snapshot.schemaVersion,
          simulation_version: snapshot.simulationVersion,
          content_version: snapshot.contentVersion,
        },
        { onConflict: 'user_id,slot' },
      )
      .select('*')
      .single();

    if (error) throw error;

    return validateRemoteRow(data, sha256);
  }

  async deletePrimary(identity: UserIdentity): Promise<void> {
    if (!this.client) return;
    const { error } = await this.client
      .from('save_states')
      .delete()
      .eq('user_id', identity.userId)
      .eq('slot', 'primary');

    if (error) throw error;
  }
}
