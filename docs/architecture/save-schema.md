# Save Schema Contract

Schema version 2 stores complete `WorldState` snapshots in IndexedDB database
`archipelago-ledger`, partitioned by owner and campaign.

## Tables

### saves (Dexie v2)

Each record contains:
- stable record ID in format `{ownerId}:{saveId}:{kind}:{revision}:{uuid}`;
- `ownerId` (`guest:<uuid>` or `user:<supabase-uuid>`) for owner isolation;
- `saveId` stable across claims and devices;
- `kind` (`autosave` or `suspend`);
- world revision and creation timestamp;
- completion marker;
- SHA-256 checksum of the snapshot JSON;
- the schema-, simulation-, and content-versioned snapshot.

Compound index `[ownerId+saveId+kind]` is the primary query path. All save queries
scope to a campaign's owner and saveId.

### campaigns (Dexie v2)

Each campaign has:
- stable `saveId` (UUID) independent of owner;
- `ownerId` that changes during claim;
- `slot` fixed to `primary`;
- `lastSyncedRevision` and `lastSyncedChecksum` for detecting unsynced changes.

Compound index `&[ownerId+slot]` enforces uniqueness.

### recoveries (Dexie v2)

Archived conflict branches and pre-replacement snapshots. Each record stores:
- `ownerId`, `saveId`, `source` (`local` or `cloud`), revision, checksum, creation
  time, and full snapshot.

### settings (Dexie v2)

Stores the stable `guestOwnerId` for unauthenticated play.

## Cloud Schema (Supabase)

`save_states` table columns:
- `user_id` (UUID, references `auth.users`, RLS-enforced);
- `save_id` (UUID, stable lineage identifier);
- `slot` (text, default `primary`);
- `revision`, `snapshot` (jsonb), `checksum`;
- `schema_version`, `simulation_version`, `content_version`;
- `created_at`, `updated_at` (auto-updated via trigger).

RLS policies enforce that authenticated users can only read, insert, update, or
delete their own rows (`auth.uid() = user_id`). Every write includes explicit
`user_id`. The publishable key is not relied upon for authorization.

## Reconciliation

1. No cloud row → keep and upload local.
2. No local campaign → validate, store, and load cloud.
3. Identical checksum → no-op.
4. Same `saveId`, higher revision wins.
5. Different `saveId` + untouched local starter → load cloud.
6. Different `saveId` + played local → conflict.
7. Same `saveId`, same revision, different checksum → conflict.
8. Invalid checksum/version/snapshot → never replace local or cloud.

An untouched starter has `revision === 0` and empty `commandJournal`.
Conflict resolution archives the losing branch as a recovery record.
Recovery archives persist until explicitly deleted.

## Backups

Backup files use JSON envelope format `archipelago-ledger-backup`, version `1`.
The envelope contains no owner, user, email, or cloud metadata.
`parseBackup` validates without writing; replacement is handled at the campaign
boundary with architectural archival.
