import { createClient } from '@supabase/supabase-js';
import type { WorldState } from '@archipelago/simulation';

export interface RemoteSaveRecord {
  id: string;
  user_id: string;
  slot: string;
  revision: number;
  snapshot: WorldState;
  checksum: string;
  created_at: string;
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  typeof supabaseUrl === 'string' && typeof supabaseKey === 'string'
    ? createClient(supabaseUrl, supabaseKey)
    : null;

export function isSupabaseConfigured(): boolean {
  return supabase !== null;
}

export async function fetchRemoteSave(
  slot = 'autosave',
): Promise<RemoteSaveRecord | null> {
  if (!supabase) return null;
  const response = (await supabase
    .from('save_states')
    .select('*')
    .eq('slot', slot)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()) as {
    data: RemoteSaveRecord | null;
    error: { code?: string; message: string } | null;
  };
  if (response.error?.code === 'PGRST116') return null;
  if (response.error) throw new Error(response.error.message);
  return response.data;
}

export async function upsertRemoteSave(
  snapshot: WorldState,
  checksum: string,
  slot = 'autosave',
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('save_states').upsert(
    {
      slot,
      revision: snapshot.revision,
      snapshot,
      checksum,
    },
    { onConflict: 'user_id,slot' },
  );
  if (error) throw error;
}

export async function deleteRemoteSave(slot = 'autosave'): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('save_states')
    .delete()
    .eq('slot', slot);
  if (error) throw error;
}
