# Player Accounts and Cloud Continuation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add optional email-code accounts that claim a guest campaign, keep gameplay local-first, synchronize owner-isolated saves across devices, expose every sync state, preserve both sides of conflicts, and return safely to a separate guest campaign on sign-out.

**Architecture:** Replace the inert hybrid repository with four explicit boundaries: `AuthGateway` owns Supabase Auth, owner-partitioned `SaveRepository` owns Dexie, `RemoteSaveRepository` owns validated Supabase rows, and `SaveSyncCoordinator` owns reconciliation, retries, conflicts, and sync status. `GameController` still persists locally before scheduling cloud work and remains the only bridge to the simulation worker. React providers expose authentication and synchronization without making an account a gameplay prerequisite.

**Tech Stack:** React 19.2, TypeScript 6, Dexie 4.4.4, Supabase JavaScript 2.110.8, Supabase CLI 2.110.0, PostgreSQL Row Level Security, Zod 4, Vitest 4, Testing Library, Playwright 1.62, pgTAP.

---

## Scope

This is Milestone 2 from
`docs/superpowers/specs/2026-07-30-game-expansion-roadmap-design.md`.

Deliver:

- immediate guest play with a stable device guest identity;
- email-based six-digit OTP request and verification;
- automatic account creation through Supabase passwordless auth;
- claim of the current guest campaign after sign-in;
- stable campaign `saveId` independent of owner and device;
- owner-partitioned IndexedDB records;
- user-owned Supabase rows with explicit `user_id` and per-operation RLS;
- local-first, non-blocking upload and persistent retry after reconnect/reload;
- visible Saved locally, Syncing, Synced, Offline, Conflict, and Sync failed states;
- startup and sign-in reconciliation;
- explicit divergent-save conflict choice with both branches preserved;
- account-bound sign-out protection and return to a separate guest slot;
- backup import/export for guest and authenticated campaigns;
- local Supabase Auth/RLS tests and deterministic two-device integration tests.

Preserve:

- every simulation command, model, schema version, and worker protocol;
- the Milestone 1 command-deck navigation and accessibility contract;
- the current backup envelope and exact `WorldState` round trip;
- local gameplay when Supabase is absent, unreachable, misconfigured, or signed out;
- the current ten-autosave retention policy per campaign;
- corrupt-save fallback and PWA behavior.

Explicitly defer:

- passwords, password reset, OAuth providers, MFA, usernames, avatars, and social features;
- multiple named save slots in the UI; `primary` is the only active campaign slot;
- server-side simulation validation, leaderboards, or command-journal replay;
- settings synchronization;
- Three.js, model assets, map changes, piracy, or combat;
- production Supabase migration/config pushes without a separate explicit deployment authorization.

## Hard Prerequisite

Milestone 1 must be implemented and verified before executing this plan. Check:

```bash
rtk test -f apps/web/src/app/CommandDeckShell.tsx
rtk test -f apps/web/src/app/ResourceBar.tsx
rtk test -f apps/web/src/app/MoreDrawer.tsx
rtk pnpm verify
```

Expected: all files exist and the full gate passes. If any check fails, execute
`docs/superpowers/plans/2026-07-30-maritime-command-deck.md` first and stop.

## Fixed Domain Decisions

### Identities

```ts
export type GuestOwnerId = `guest:${string}`;
export type UserOwnerId = `user:${string}`;
export type OwnerId = GuestOwnerId | UserOwnerId;
export type CampaignSlot = 'primary';

export interface CampaignRef {
  ownerId: OwnerId;
  saveId: string;
  slot: CampaignSlot;
}
```

- A device creates one stable `guest:<uuid>` owner and stores it in IndexedDB.
- An authenticated owner is `user:<supabase-user-uuid>`.
- Claiming changes the campaign owner but never changes `saveId`.
- Signing out leaves account records under the user owner and activates the
  device guest owner.
- If that guest owner has no campaign after a claim, sign-out creates a new
  primary guest campaign.

### Reconciliation

Apply these rules in order:

1. No cloud row: keep and upload local.
2. No local campaign: validate, store, and load cloud.
3. Identical checksum: no-op and record the synced revision.
4. Same `saveId`: higher revision wins.
5. Different `saveId` plus untouched local starter: load cloud.
6. Different `saveId` plus played local campaign: conflict.
7. Same `saveId`, same revision, different checksum: conflict.
8. Invalid checksum/version/snapshot: never replace local and never overwrite
   cloud automatically.

An untouched starter is exactly:

```ts
snapshot.revision === 0 && snapshot.commandJournal.length === 0
```

### Conflict retention

- Keep this device: archive the cloud branch locally, then upload local.
- Use cloud save: archive the local branch locally, then adopt cloud.
- A recovery archive remains until the player explicitly deletes it.
- Restore archives the current branch first, then activates the chosen archive.
- No field-level or command-level merge is attempted.

## Repository Rules

- Prefix every repository command with `rtk`.
- Use `fake-indexeddb/auto` for Dexie tests.
- Use dependency injection for Auth and remote-save unit tests; never require
  production credentials in Vitest.
- Use the local Supabase stack for migration/RLS tests.
- Never place a service-role or secret key in Vite environment variables.
- Preserve `.env.local`; update only `.env.example` and typed environment names.
- Stage only files named by the current task.
- Completion gate:

```bash
rtk pnpm verify
rtk pnpm test:db
rtk git diff --check
```

---

## Target File Structure

### Create

- `apps/web/src/auth/auth-types.ts` — authentication state and gateway contracts.
- `apps/web/src/auth/supabase-auth-gateway.ts` — Supabase OTP/session adapter.
- `apps/web/src/auth/supabase-auth-gateway.test.ts` — OTP arguments and auth subscription cleanup.
- `apps/web/src/auth/AuthProvider.tsx` — guest-first React authentication state.
- `apps/web/src/auth/AuthProvider.test.tsx` — request, verify, error, refresh, and sign-out states.
- `apps/web/src/auth/AccountDialog.tsx` — email and six-digit-code UI.
- `apps/web/src/auth/AccountDialog.test.tsx` — accessible form and validation coverage.
- `apps/web/src/persistence/save-identity.ts` — owner, campaign, recovery, and summary types.
- `apps/web/src/persistence/remote-save-schema.ts` — Zod validation for cloud rows.
- `apps/web/src/persistence/remote-save-repository.ts` — user-scoped Supabase CRUD.
- `apps/web/src/persistence/remote-save-repository.test.ts` — explicit ownership and corrupt-row tests.
- `apps/web/src/persistence/reconciliation.ts` — pure deterministic reconciliation policy.
- `apps/web/src/persistence/reconciliation.test.ts` — complete rule matrix.
- `apps/web/src/persistence/connectivity.ts` — online/offline subscription adapter.
- `apps/web/src/persistence/save-sync-coordinator.ts` — queue, reconciliation, retries, conflicts, and status.
- `apps/web/src/persistence/save-sync-coordinator.test.ts` — offline, retry, conflict, and status tests.
- `apps/web/src/app/ConflictResolver.tsx` — non-dismissible two-branch choice.
- `apps/web/src/app/ConflictResolver.test.tsx` — summaries and resolution actions.
- `apps/web/src/app/RecoveryPanel.tsx` — export, restore, and explicit deletion.
- `apps/web/src/app/RecoveryPanel.test.tsx` — archive lifecycle.
- `apps/web/src/app/SignOutGuard.tsx` — unsynchronized sign-out choices.
- `apps/web/src/app/SignOutGuard.test.tsx` — Retry, Export, and Cancel behavior.
- `apps/web/src/test/cross-device-sync.test.ts` — two-Dexie-database continuation and divergence integration.
- `scripts/test-local-accounts.mjs` — build and run Auth E2E with local Supabase values without printing keys.
- `supabase/config.toml` — reproducible local Supabase/Auth configuration.
- `supabase/templates/magic_link.html` — six-digit email-code template.
- `supabase/migrations/20260730000000_account_cloud_saves.sql` — cloud identity metadata, timestamps, and RLS.
- `supabase/tests/save_states_rls.test.sql` — cross-user database denial coverage.
- `docs/cloud-save-setup.md` — local, hosted, SMTP, template, and deployment runbook.

### Modify

- `package.json` — pinned Supabase CLI and local database scripts.
- `pnpm-lock.yaml` — CLI dependency resolution.
- `.env.example` — publishable-key naming.
- `apps/web/src/vite-env.d.ts` — typed publishable-key variable.
- `apps/web/src/persistence/database.ts` — Dexie version 2 tables and migration.
- `apps/web/src/persistence/save-repository.ts` — campaign-scoped local operations.
- `apps/web/src/persistence/save-repository.test.ts` — migration and owner isolation.
- `apps/web/src/persistence/backup.ts` — export a chosen active/recovery snapshot.
- `apps/web/src/persistence/backup.test.ts` — active-owner and recovery exports.
- `apps/web/src/game/game-controller.ts` — identity activation and non-blocking sync scheduling.
- `apps/web/src/game/game-controller.test.ts` — local-first ordering and campaign switching.
- `apps/web/src/game/game-context.tsx` — account/sync actions and snapshots.
- `apps/web/src/main.tsx` — construct gateways/coordinator and mount `AuthProvider`.
- `apps/web/src/app/ResourceBar.tsx` — dynamic profile and sync status.
- `apps/web/src/app/ResourceBar.test.tsx` — all six status labels.
- `apps/web/src/app/MoreDrawer.tsx` — account and recovery entry points.
- `apps/web/src/app/MoreDrawer.test.tsx` — guest/account commands.
- `apps/web/src/app/CommandDeckShell.tsx` — account, conflict, recovery, and sign-out overlays.
- `apps/web/src/app/App.tsx` — pass account/sync state into the shell.
- `apps/web/src/app/App.test.tsx` — guest-first and authenticated shell behavior.
- `tests/e2e/persistence.spec.ts` — owner-partitioned database assertions.
- `tests/e2e/accounts.spec.ts` — guest claim, reload, sign-out, and offline status acceptance.
- `playwright.config.ts` — opt-in local Supabase Auth project.
- `docs/architecture/save-schema.md` — local/cloud ownership and recovery contract.

### Delete after replacement

- `apps/web/src/persistence/supabase.ts`
- `apps/web/src/persistence/cloud-save-repository.ts`
- `apps/web/src/persistence/cloud-save-repository.test.ts`

---

### Task 1: Add reproducible Supabase Auth and RLS infrastructure

**Files:**

- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Create: `supabase/config.toml`
- Create: `supabase/templates/magic_link.html`
- Create: `supabase/migrations/20260730000000_account_cloud_saves.sql`
- Create: `supabase/tests/save_states_rls.test.sql`

- [ ] **Step 1: Pin the Supabase CLI**

Run:

```bash
rtk pnpm add --save-dev --workspace-root supabase@2.110.0
```

Expected: root `devDependencies.supabase` is exactly `2.110.0`.

Add scripts:

```json
{
  "scripts": {
    "supabase:start": "supabase start",
    "supabase:stop": "supabase stop",
    "supabase:reset": "supabase db reset",
    "test:db": "supabase test db"
  }
}
```

- [ ] **Step 2: Initialize local Supabase configuration**

Run:

```bash
rtk pnpm exec supabase init
```

Expected: `supabase/config.toml` exists without changing the existing migration.

Set these generated configuration values:

```toml
project_id = "archipelago-ledger"

[auth]
enabled = true
site_url = "http://127.0.0.1:4173"
additional_redirect_urls = ["http://localhost:4173"]
enable_signup = true

[auth.email]
enable_signup = true
double_confirm_changes = true
enable_confirmations = false
otp_length = 6
otp_expiry = 600

[auth.email.template.magic_link]
subject = "Your Archipelago Ledger sign-in code"
content_path = "./supabase/templates/magic_link.html"

[inbucket]
enabled = true
port = 54324
smtp_port = 54325
pop3_port = 54326
admin_email = "captain@archipelago-ledger.local"
sender_name = "Archipelago Ledger"
```

Keep all other generated port and service settings unchanged.

- [ ] **Step 3: Create the numeric-code email template**

Create `supabase/templates/magic_link.html`:

```html
<!doctype html>
<html lang="en">
  <body>
    <h1>Archipelago Ledger</h1>
    <p>Your six-digit sign-in code is:</p>
    <p
      style="font-family: monospace; font-size: 2rem; letter-spacing: 0.3em"
    >
      {{ .Token }}
    </p>
    <p>This code expires in 10 minutes. Ignore this email if you did not request it.</p>
  </body>
</html>
```

- [ ] **Step 4: Write the cloud-schema migration**

Create `supabase/migrations/20260730000000_account_cloud_saves.sql`:

```sql
alter table public.save_states
  add column if not exists save_id uuid not null default gen_random_uuid(),
  add column if not exists schema_version integer not null default 1,
  add column if not exists simulation_version text not null default '0.1.0',
  add column if not exists content_version text not null default 'vertical-slice-1',
  add column if not exists updated_at timestamptz not null default now();

update public.save_states
set slot = 'primary'
where slot = 'autosave';

alter table public.save_states
  alter column slot set default 'primary';

create or replace function public.set_save_state_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_save_state_updated_at on public.save_states;
create trigger set_save_state_updated_at
before update on public.save_states
for each row execute function public.set_save_state_updated_at();

drop policy if exists "Users can manage own save states"
  on public.save_states;
drop policy if exists "Users can read own save states"
  on public.save_states;
drop policy if exists "Users can insert own save states"
  on public.save_states;
drop policy if exists "Users can update own save states"
  on public.save_states;
drop policy if exists "Users can delete own save states"
  on public.save_states;

grant select, insert, update, delete on public.save_states to authenticated;

create policy "Users can read own save states"
on public.save_states for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can insert own save states"
on public.save_states for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update own save states"
on public.save_states for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete own save states"
on public.save_states for delete to authenticated
using ((select auth.uid()) = user_id);

create unique index if not exists save_states_user_slot_unique
  on public.save_states(user_id, slot);
create index if not exists save_states_user_updated_at
  on public.save_states(user_id, updated_at desc);
```

The existing `(user_id, slot)` uniqueness is retained. `save_id` identifies
lineage but does not create multiple active cloud slots.

- [ ] **Step 5: Write the failing pgTAP RLS test**

Create `supabase/tests/save_states_rls.test.sql`:

```sql
begin;
select plan(8);

insert into auth.users (id, email)
values
  ('11111111-1111-1111-1111-111111111111', 'one@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'two@example.test')
on conflict (id) do nothing;

insert into public.save_states (
  user_id, slot, revision, snapshot, checksum
) values (
  '22222222-2222-2222-2222-222222222222',
  'primary',
  7,
  '{}'::jsonb,
  repeat('c', 64)
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select lives_ok(
  $$insert into public.save_states (
      user_id, slot, revision, snapshot, checksum
    ) values (
      '11111111-1111-1111-1111-111111111111',
      'primary',
      0,
      '{}'::jsonb,
      repeat('a', 64)
    )$$,
  'owner can insert own save'
);

select throws_ok(
  $$insert into public.save_states (
      user_id, slot, revision, snapshot, checksum
    ) values (
      '22222222-2222-2222-2222-222222222222',
      'other',
      0,
      '{}'::jsonb,
      repeat('b', 64)
    )$$,
  '42501',
  null,
  'owner cannot insert another user save'
);

select is(
  (select count(*)::integer from public.save_states),
  1,
  'owner sees only own save'
);

select lives_ok(
  $$update public.save_states set revision = 1
    where user_id = '11111111-1111-1111-1111-111111111111'$$,
  'owner can update own save'
);

select is(
  (
    with changed as (
      update public.save_states
      set revision = 99
      where user_id = '22222222-2222-2222-2222-222222222222'
      returning 1
    )
    select count(*)::integer from changed
  ),
  0,
  'owner cannot update another user save'
);

select is(
  (
    with removed as (
      delete from public.save_states
      where user_id = '22222222-2222-2222-2222-222222222222'
      returning 1
    )
    select count(*)::integer from removed
  ),
  0,
  'owner cannot delete another user save'
);

select lives_ok(
  $$delete from public.save_states
    where user_id = '11111111-1111-1111-1111-111111111111'$$,
  'owner can delete own save'
);

reset role;
select is(
  (
    select revision
    from public.save_states
    where user_id = '22222222-2222-2222-2222-222222222222'
      and slot = 'primary'
  ),
  7,
  'other user save remains unchanged'
);

select * from finish();
rollback;
```

- [ ] **Step 6: Run local migration and RLS tests**

Run:

```bash
rtk pnpm supabase:start
rtk pnpm supabase:reset
rtk pnpm test:db
```

Expected: migrations apply and `save_states_rls.test.sql` reports 8 passing
tests. Docker is required.

- [ ] **Step 7: Commit**

```bash
rtk git add package.json pnpm-lock.yaml supabase/config.toml supabase/templates/magic_link.html supabase/migrations/20260730000000_account_cloud_saves.sql supabase/tests/save_states_rls.test.sql
rtk git commit -m "feat: secure account cloud save schema"
```

---

### Task 2: Migrate IndexedDB to owner-partitioned campaigns

**Files:**

- Create: `apps/web/src/persistence/save-identity.ts`
- Modify: `apps/web/src/persistence/database.ts`
- Modify: `apps/web/src/persistence/save-repository.test.ts`

- [ ] **Step 1: Define stable identity and archive types**

Create `save-identity.ts`:

```ts
import type { WorldState } from '@archipelago/simulation';

export type GuestOwnerId = `guest:${string}`;
export type UserOwnerId = `user:${string}`;
export type OwnerId = GuestOwnerId | UserOwnerId;
export type CampaignSlot = 'primary';

export interface CampaignRef {
  ownerId: OwnerId;
  saveId: string;
  slot: CampaignSlot;
}

export interface CampaignRecord extends CampaignRef {
  id: string;
  createdAt: number;
  updatedAt: number;
  lastSyncedRevision: number | null;
  lastSyncedChecksum: string | null;
}

export interface RecoveryRecord {
  id: string;
  ownerId: OwnerId;
  saveId: string;
  source: 'local' | 'cloud';
  revision: number;
  createdAt: number;
  checksum: string;
  snapshot: WorldState;
}

export interface AppSetting {
  key: 'guestOwnerId';
  value: GuestOwnerId;
}

export const toUserOwnerId = (userId: string): UserOwnerId =>
  `user:${userId}`;
```

- [ ] **Step 2: Write the failing v1-to-v2 migration test**

Add to `save-repository.test.ts`:

```ts
it('migrates version 1 saves into one stable guest campaign', async () => {
  const name = `migration-test-${crypto.randomUUID()}`;
  const legacy = new Dexie(name);
  legacy.version(1).stores({
    saves: 'id, kind, revision, createdAt, complete',
  });
  const snapshot = createWorld(42);
  await legacy.table('saves').bulkAdd([
    {
      id: 'autosave-0-legacy',
      kind: 'autosave',
      revision: 0,
      createdAt: 10,
      complete: 1,
      checksum: await sha256(snapshot),
      snapshot,
    },
    {
      id: 'suspend',
      kind: 'suspend',
      revision: 0,
      createdAt: 10,
      complete: 1,
      checksum: await sha256(snapshot),
      snapshot,
    },
  ]);
  legacy.close();

  database = createGameDatabase(name);
  await database.open();
  const guest = await database.settings.get('guestOwnerId');
  const campaigns = await database.campaigns.toArray();
  const saves = await database.saves.toArray();

  expect(guest?.value).toMatch(/^guest:/);
  expect(campaigns).toHaveLength(1);
  expect(campaigns[0]?.ownerId).toBe(guest?.value);
  expect(new Set(saves.map((record) => record.saveId))).toEqual(
    new Set([campaigns[0]?.saveId]),
  );
  expect(saves.every((record) => record.ownerId === guest?.value)).toBe(true);
});
```

- [ ] **Step 3: Run the migration test and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/persistence/save-repository.test.ts
```

Expected: FAIL because version 2 tables do not exist.

- [ ] **Step 4: Implement Dexie version 2**

Replace database types with:

```ts
export interface SaveRecord {
  id: string;
  ownerId: OwnerId;
  saveId: string;
  kind: 'autosave' | 'suspend';
  revision: number;
  createdAt: number;
  complete: 1;
  checksum: string;
  snapshot: WorldState;
}

export class GameDatabase extends Dexie {
  saves!: EntityTable<SaveRecord, 'id'>;
  campaigns!: EntityTable<CampaignRecord, 'id'>;
  recoveries!: EntityTable<RecoveryRecord, 'id'>;
  settings!: EntityTable<AppSetting, 'key'>;
```

Keep version 1, then add:

```ts
this.version(2)
  .stores({
    saves:
      'id,[ownerId+saveId],[ownerId+saveId+kind],ownerId,saveId,kind,revision,createdAt,complete',
    campaigns: 'id,&[ownerId+slot],ownerId,saveId,updatedAt',
    recoveries: 'id,ownerId,saveId,revision,createdAt',
    settings: 'key',
  })
  .upgrade(async (transaction) => {
    const saves = await transaction.table<SaveRecord>('saves').toArray();
    if (saves.length === 0) return;

    const guestOwnerId = `guest:${crypto.randomUUID()}` as GuestOwnerId;
    const saveId = crypto.randomUUID();
    const now = Math.max(...saves.map((save) => save.createdAt), Date.now());
    const migrated = saves.map((save) => ({
      ...save,
      id:
        save.kind === 'suspend'
          ? `${guestOwnerId}:${saveId}:suspend`
          : `${guestOwnerId}:${saveId}:${save.id}`,
      ownerId: guestOwnerId,
      saveId,
    }));

    await transaction.table('saves').clear();
    await transaction.table('saves').bulkAdd(migrated);
    await transaction.table('settings').add({
      key: 'guestOwnerId',
      value: guestOwnerId,
    });
    await transaction.table('campaigns').add({
      id: saveId,
      ownerId: guestOwnerId,
      saveId,
      slot: 'primary',
      createdAt: now,
      updatedAt: now,
      lastSyncedRevision: null,
      lastSyncedChecksum: null,
    });
  });
```

Import the identity types from `save-identity.ts`. For a fresh database, the
repository creates the guest setting and campaign in Task 3.

- [ ] **Step 5: Run migration tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/persistence/save-repository.test.ts
```

Expected: the migration test passes; old repository tests may remain RED until
Task 3 because their calls are not yet campaign-scoped.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/persistence/save-identity.ts apps/web/src/persistence/database.ts apps/web/src/persistence/save-repository.test.ts
rtk git commit -m "feat: partition local saves by campaign owner"
```

---

### Task 3: Make local save and recovery operations campaign-scoped

**Files:**

- Modify: `apps/web/src/persistence/save-repository.ts`
- Modify: `apps/web/src/persistence/save-repository.test.ts`
- Modify: `apps/web/src/persistence/backup.ts`
- Create: `apps/web/src/persistence/backup.test.ts`

- [ ] **Step 1: Write failing owner-isolation and recovery tests**

Add tests proving:

```ts
it('never loads one owner campaign through another owner reference', async () => {
  const guest = await repository.getOrCreateGuestCampaign();
  const user = await repository.createCampaign(
    'user:11111111-1111-1111-1111-111111111111',
  );
  const guestState = createWorld(1);
  const userState = createWorld(2);
  userState.revision = 8;

  await repository.persist(guest, guestState);
  await repository.persist(user, userState);

  expect((await repository.loadLatest(guest))?.seed).toBe(1);
  expect((await repository.loadLatest(user))?.seed).toBe(2);
});

it('claims a guest campaign without changing its save id', async () => {
  const guest = await repository.getOrCreateGuestCampaign();
  await repository.persist(guest, createWorld(3));
  const claimed = await repository.claimCampaign(
    guest,
    'user:11111111-1111-1111-1111-111111111111',
  );

  expect(claimed.saveId).toBe(guest.saveId);
  expect(await repository.getPrimaryCampaign(guest.ownerId)).toBeNull();
  expect((await repository.loadLatest(claimed))?.seed).toBe(3);
});

it('archives and explicitly removes an unselected conflict branch', async () => {
  const guest = await repository.getOrCreateGuestCampaign();
  const snapshot = createWorld(9);
  const recovery = await repository.archiveRecovery(
    guest.ownerId,
    'cloud',
    guest.saveId,
    snapshot,
  );

  expect(await repository.listRecoveries(guest.ownerId)).toHaveLength(1);
  await repository.deleteRecovery(recovery.id);
  expect(await repository.listRecoveries(guest.ownerId)).toEqual([]);
});
```

- [ ] **Step 2: Run tests and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/persistence/save-repository.test.ts apps/web/src/persistence/backup.test.ts
```

Expected: FAIL on missing campaign-scoped methods.

- [ ] **Step 3: Implement the repository contract**

`SaveRepository` must expose:

```ts
getOrCreateGuestCampaign(): Promise<CampaignRecord>;
getPrimaryCampaign(ownerId: OwnerId): Promise<CampaignRecord | null>;
createCampaign(ownerId: OwnerId, saveId?: string): Promise<CampaignRecord>;
claimCampaign(
  campaign: CampaignRef,
  userOwnerId: UserOwnerId,
): Promise<CampaignRecord>;
persist(campaign: CampaignRef, snapshot: WorldState): Promise<void>;
listAutosaves(campaign: CampaignRef): Promise<SaveRecord[]>;
loadLatest(campaign: CampaignRef): Promise<WorldState | null>;
replaceCampaign(
  campaign: CampaignRef,
  nextSaveId: string,
  snapshot: WorldState,
  sync: { revision: number; checksum: string } | null,
): Promise<CampaignRecord>;
markSynced(
  campaign: CampaignRef,
  revision: number,
  checksum: string,
): Promise<void>;
archiveRecovery(
  ownerId: OwnerId,
  source: RecoveryRecord['source'],
  saveId: string,
  snapshot: WorldState,
): Promise<RecoveryRecord>;
listRecoveries(ownerId: OwnerId): Promise<RecoveryRecord[]>;
getRecovery(id: string): Promise<RecoveryRecord | null>;
deleteRecovery(id: string): Promise<void>;
clearCampaign(campaign: CampaignRef): Promise<void>;
```

Every save query uses `[ownerId+saveId+kind]`. Suspend IDs use:

```ts
`${campaign.ownerId}:${campaign.saveId}:suspend`
```

Autosave IDs use:

```ts
`${campaign.ownerId}:${campaign.saveId}:autosave:${snapshot.revision}:${crypto.randomUUID()}`
```

`claimCampaign` updates the campaign and all matching save records in one Dexie
transaction. `replaceCampaign` archives outside the method, then atomically
deletes active save records, changes `saveId`, writes the replacement
autosave/suspend pair, and records its synced checksum.

Remove public `saveAutosave`, `saveSuspend`, and `clearAll`. Update the
retention and corrupt-fallback tests to create one guest campaign and call
`persist(campaign, snapshot)` for every revision; query
`listAutosaves(campaign)` and `loadLatest(campaign)`.

- [ ] **Step 4: Keep backups campaign-neutral**

Change backup exports to:

```ts
export async function exportLatestBackup(
  repository: SaveRepository,
  campaign: CampaignRef,
): Promise<Blob>;

export async function exportSnapshotBackup(
  snapshot: WorldState,
): Promise<Blob>;

export async function parseBackup(blob: Blob): Promise<WorldState>;
```

The backup JSON remains version 1 and contains no owner ID, user ID, email, or
cloud metadata. `parseBackup` validates without writing; `GameController`
hands the result to `SaveSyncCoordinator.replaceWithImported` so replacement
and recovery archival are atomic at the campaign boundary.

Rewrite the existing round-trip test as:

```ts
const campaign = await repository.getOrCreateGuestCampaign();
await repository.persist(campaign, expected);
const backup = await exportLatestBackup(repository, campaign);
expect(await parseBackup(backup)).toEqual(expected);
expect(await repository.loadLatest(campaign)).toEqual(expected);
```

The corrupt-envelope test calls `parseBackup(blob)` and confirms the active
campaign remains unchanged.

- [ ] **Step 5: Run local persistence tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/persistence/save-repository.test.ts apps/web/src/persistence/backup.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/persistence/save-repository.ts apps/web/src/persistence/save-repository.test.ts apps/web/src/persistence/backup.ts apps/web/src/persistence/backup.test.ts
rtk git commit -m "feat: add owner-scoped save and recovery operations"
```

---

### Task 4: Add the email-code authentication gateway and provider

**Files:**

- Create: `apps/web/src/auth/auth-types.ts`
- Create: `apps/web/src/auth/supabase-auth-gateway.ts`
- Create: `apps/web/src/auth/supabase-auth-gateway.test.ts`
- Create: `apps/web/src/auth/AuthProvider.tsx`
- Create: `apps/web/src/auth/AuthProvider.test.tsx`
- Modify: `.env.example`
- Modify: `apps/web/src/vite-env.d.ts`

- [ ] **Step 1: Define auth state and gateway contracts**

Create `auth-types.ts`:

```ts
export interface UserIdentity {
  userId: string;
  email: string;
}

export type AuthState =
  | { status: 'initializing' }
  | { status: 'guest'; configured: boolean }
  | { status: 'code-sent'; email: string }
  | { status: 'verifying'; email: string }
  | { status: 'authenticated'; identity: UserIdentity }
  | { status: 'error'; configured: boolean; message: string; email?: string };

export interface AuthGateway {
  isConfigured(): boolean;
  getIdentity(): Promise<UserIdentity | null>;
  requestCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<UserIdentity>;
  signOut(): Promise<void>;
  subscribe(listener: (identity: UserIdentity | null) => void): () => void;
}
```

- [ ] **Step 2: Write failing Supabase adapter tests**

Test that:

```ts
await gateway.requestCode('captain@example.com');
expect(client.auth.signInWithOtp).toHaveBeenCalledWith({
  email: 'captain@example.com',
  options: { shouldCreateUser: true },
});

await gateway.verifyCode('captain@example.com', '123456');
expect(client.auth.verifyOtp).toHaveBeenCalledWith({
  email: 'captain@example.com',
  token: '123456',
  type: 'email',
});
```

Also assert that `getSession()` maps `session.user.id/email`,
`onAuthStateChange` emits mapped identities without awaiting Supabase calls
inside the callback, and the returned cleanup calls
`subscription.unsubscribe()`.

- [ ] **Step 3: Implement the Supabase gateway**

Create the browser client with:

```ts
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  typeof supabaseUrl === 'string' && typeof supabaseKey === 'string'
    ? createClient(supabaseUrl, supabaseKey)
    : null;
```

`SupabaseAuthGateway` accepts `SupabaseClient | null`, normalizes emails with
`trim().toLowerCase()`, rejects codes not matching `/^\d{6}$/`, and implements
the exact `AuthGateway` contract. If no client exists, auth methods throw
`Cloud synchronization is not configured`, while `getIdentity()` returns
`null`.

- [ ] **Step 4: Write failing provider tests**

Use an injected fake gateway to prove:

- startup failure resolves to guest instead of blocking children;
- configured startup with no session is Guest;
- request moves Guest → code-sent;
- verification moves code-sent → verifying → authenticated;
- invalid/expired code produces an error while retaining the email for retry;
- an external auth event updates identity;
- unmount unsubscribes.

- [ ] **Step 5: Implement `AuthProvider`**

Expose:

```ts
interface AuthContextValue {
  state: AuthState;
  requestCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<void>;
  resetToGuest(): void;
  signOut(): Promise<void>;
}
```

On mount, call `getIdentity()`, subscribe, and always clean up. A startup error
sets `{ status: 'guest', configured: gateway.isConfigured() }`; it does not
render an application error.

- [ ] **Step 6: Rename the browser key without breaking current local setup**

Set `.env.example`:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

Type both `VITE_SUPABASE_PUBLISHABLE_KEY` and the temporary
`VITE_SUPABASE_ANON_KEY` fallback in `vite-env.d.ts`. Document removal of the
fallback after deployed environments migrate. Do not edit `.env.local`.

- [ ] **Step 7: Run focused auth tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/auth
rtk pnpm typecheck
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
rtk git add apps/web/src/auth/auth-types.ts apps/web/src/auth/supabase-auth-gateway.ts apps/web/src/auth/supabase-auth-gateway.test.ts apps/web/src/auth/AuthProvider.tsx apps/web/src/auth/AuthProvider.test.tsx .env.example apps/web/src/vite-env.d.ts
rtk git commit -m "feat: add guest-first email code authentication"
```

---

### Task 5: Add accessible account forms

**Files:**

- Create: `apps/web/src/auth/AccountDialog.tsx`
- Create: `apps/web/src/auth/AccountDialog.test.tsx`

- [ ] **Step 1: Write failing account-dialog tests**

Cover:

```ts
const requestCode = vi.fn().mockResolvedValue(undefined);
const verifyCode = vi.fn().mockResolvedValue(undefined);
const resetToGuest = vi.fn();

function renderAccountDialog(state: AuthState) {
  return render(
    <AccountDialog
      state={state}
      requestCode={requestCode}
      verifyCode={verifyCode}
      resetToGuest={resetToGuest}
      onClose={vi.fn()}
    />,
  );
}

it('requests a code from a normalized valid email', async () => {
  const user = userEvent.setup();
  renderAccountDialog({ status: 'guest', configured: true });
  await user.type(
    screen.getByRole('textbox', { name: 'Email address' }),
    ' Captain@Example.com ',
  );
  await user.click(screen.getByRole('button', { name: 'Email my code' }));
  expect(requestCode).toHaveBeenCalledWith('captain@example.com');
});

it('uses a six-digit numeric code input', () => {
  renderAccountDialog({
    status: 'code-sent',
    email: 'captain@example.com',
  });
  expect(screen.getByLabelText('Six-digit code')).toHaveAttribute(
    'inputmode',
    'numeric',
  );
  expect(screen.getByLabelText('Six-digit code')).toHaveAttribute(
    'pattern',
    '[0-9]{6}',
  );
});
```

Also test configured=false explanatory copy, submitting state, retry after
error, Change email, Escape close, and authenticated email display.

- [ ] **Step 2: Run and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/auth/AccountDialog.test.tsx
```

Expected: FAIL because the dialog does not exist.

- [ ] **Step 3: Implement the form state**

Use this component contract:

```ts
{
  state: AuthState;
  requestCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  resetToGuest: () => void;
  onClose: () => void;
}
```

Use `Modal` with heading:

- Guest: `Sync this game`;
- code-sent/verifying: `Enter your sign-in code`;
- authenticated: `Captain account`;
- error: keep the heading for the step being retried.

The email field is `type="email"`, `autocomplete="email"`, and required. The
code field is:

```tsx
<input
  aria-label="Six-digit code"
  inputMode="numeric"
  autoComplete="one-time-code"
  pattern="[0-9]{6}"
  minLength={6}
  maxLength={6}
  required
/>
```

Use `aria-live="polite"` for “Code sent” and `role="alert"` for errors. Keep
all controls at least 48 CSS pixels through existing button/input styles.

- [ ] **Step 4: Run tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/auth/AccountDialog.test.tsx apps/web/src/components/Modal.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
rtk git add apps/web/src/auth/AccountDialog.tsx apps/web/src/auth/AccountDialog.test.tsx
rtk git commit -m "feat: add email code account dialog"
```

---

### Task 6: Validate and isolate remote save access

**Files:**

- Create: `apps/web/src/persistence/remote-save-schema.ts`
- Create: `apps/web/src/persistence/remote-save-repository.ts`
- Create: `apps/web/src/persistence/remote-save-repository.test.ts`
- Delete: `apps/web/src/persistence/supabase.ts`
- Delete: `apps/web/src/persistence/cloud-save-repository.ts`
- Delete: `apps/web/src/persistence/cloud-save-repository.test.ts`

- [ ] **Step 1: Define the cloud envelope**

Create:

```ts
export interface RemoteSave {
  userId: string;
  saveId: string;
  slot: 'primary';
  revision: number;
  snapshot: WorldState;
  checksum: string;
  schemaVersion: number;
  simulationVersion: string;
  contentVersion: string;
  createdAt: string;
  updatedAt: string;
}

export class RemoteSaveValidationError extends Error {}
```

The Zod row schema validates snake-case database fields. After
`parseSnapshot(row.snapshot)`, require:

```ts
row.revision === snapshot.revision;
row.schema_version === snapshot.schemaVersion;
row.simulation_version === snapshot.simulationVersion;
row.content_version === snapshot.contentVersion;
await sha256(snapshot) === row.checksum;
```

Any mismatch throws `RemoteSaveValidationError`.

- [ ] **Step 2: Write failing remote repository tests**

Use a mocked Supabase query chain and assert:

```ts
await repository.upsertPrimary(identity, campaign, snapshot);
expect(upsert).toHaveBeenCalledWith(
  expect.objectContaining({
    user_id: identity.userId,
    save_id: campaign.saveId,
    slot: 'primary',
    revision: snapshot.revision,
    schema_version: snapshot.schemaVersion,
    simulation_version: snapshot.simulationVersion,
    content_version: snapshot.contentVersion,
  }),
  { onConflict: 'user_id,slot' },
);
```

Also prove:

- fetch uses `.eq('user_id', identity.userId).eq('slot', 'primary').maybeSingle()`;
- a no-row response returns null;
- checksum, metadata, and nested snapshot mismatch each reject;
- delete filters both `user_id` and `slot`;
- no method runs when the identity user ID differs from the requested owner.

- [ ] **Step 3: Implement `RemoteSaveRepository`**

Expose:

```ts
fetchPrimary(identity: UserIdentity): Promise<RemoteSave | null>;
upsertPrimary(
  identity: UserIdentity,
  campaign: CampaignRef,
  snapshot: WorldState,
): Promise<RemoteSave>;
deletePrimary(identity: UserIdentity): Promise<void>;
```

Every write explicitly includes `user_id`. Upsert ends in `.select('*').single()`
so the server `updated_at` value is returned and validated. Do not rely on the
publishable key for authorization.

- [ ] **Step 4: Remove the inert hybrid layer**

Delete the three superseded files only after all imports point to the new
repository. Verify:

```bash
rtk rg -n "createHybridSaveRepository|syncToCloud|loadFromCloud|clearCloud|from './supabase'" apps/web/src
```

Expected: no matches.

- [ ] **Step 5: Run tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/persistence/remote-save-repository.test.ts
rtk pnpm typecheck
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/persistence/remote-save-schema.ts apps/web/src/persistence/remote-save-repository.ts apps/web/src/persistence/remote-save-repository.test.ts apps/web/src/persistence/supabase.ts apps/web/src/persistence/cloud-save-repository.ts apps/web/src/persistence/cloud-save-repository.test.ts
rtk git commit -m "feat: add validated user-owned remote saves"
```

---

### Task 7: Encode reconciliation as a pure policy

**Files:**

- Create: `apps/web/src/persistence/reconciliation.ts`
- Create: `apps/web/src/persistence/reconciliation.test.ts`

- [ ] **Step 1: Define reconciliation types**

```ts
export interface SaveCandidate {
  saveId: string;
  revision: number;
  checksum: string;
  snapshot: WorldState;
  modifiedAt: number;
}

export type ReconciliationDecision =
  | { kind: 'upload-local'; local: SaveCandidate }
  | { kind: 'download-remote'; remote: SaveCandidate }
  | { kind: 'already-synced'; candidate: SaveCandidate }
  | {
      kind: 'conflict';
      reason: 'different-campaigns' | 'divergent-revision';
      local: SaveCandidate;
      remote: SaveCandidate;
    };
```

- [ ] **Step 2: Write the complete failing decision table**

Use `it.each` for:

| Local | Remote | Expected |
| --- | --- | --- |
| played | none | upload-local |
| none | valid | download-remote |
| same checksum | same checksum | already-synced |
| same saveId revision 4 | same saveId revision 3 | upload-local |
| same saveId revision 3 | same saveId revision 4 | download-remote |
| starter different saveId | played remote | download-remote |
| played different saveId | played remote | conflict/different-campaigns |
| same saveId/revision different checksum | same | conflict/divergent-revision |

The function signature is:

```ts
reconcileSaves(
  local: SaveCandidate | null,
  remote: SaveCandidate | null,
): ReconciliationDecision | null;
```

Both null returns null.

- [ ] **Step 3: Run and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/persistence/reconciliation.test.ts
```

Expected: FAIL because the policy does not exist.

- [ ] **Step 4: Implement the ordered rules**

Implement `isUntouchedStarter` exactly as specified at the top of this plan.
Use checksum equality before revision comparisons. Never use modification time
to decide a winner; it is display metadata only.

- [ ] **Step 5: Run tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/persistence/reconciliation.test.ts
```

Expected: PASS for the full table.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/persistence/reconciliation.ts apps/web/src/persistence/reconciliation.test.ts
rtk git commit -m "feat: define cloud save reconciliation policy"
```

---

### Task 8: Add the persistent local-first sync coordinator

**Files:**

- Create: `apps/web/src/persistence/connectivity.ts`
- Create: `apps/web/src/persistence/save-sync-coordinator.ts`
- Create: `apps/web/src/persistence/save-sync-coordinator.test.ts`

- [ ] **Step 1: Define observable sync states**

```ts
export type SyncState =
  | { status: 'saved-local' }
  | { status: 'syncing' }
  | { status: 'synced'; syncedAt: number }
  | { status: 'offline' }
  | { status: 'sync-failed'; message: string }
  | { status: 'conflict'; conflict: SaveConflict };

export interface SaveConflict {
  reason: 'different-campaigns' | 'divergent-revision';
  local: SaveCandidate;
  remote: SaveCandidate;
}
```

`BrowserConnectivity` exposes `isOnline()` and `subscribe(listener)`, using the
window `online` and `offline` events with cleanup.

- [ ] **Step 2: Write failing coordinator tests**

Use fake local/remote/connectivity adapters to prove:

1. guest persistence reports Saved locally and never calls remote;
2. authenticated enqueue changes Syncing → Synced;
3. enqueue returns before a deferred upload finishes;
4. offline enqueue reports Offline and retains the newest local revision;
5. an online event retries the persisted newest revision;
6. reload detects unsynced work from
   `campaign.lastSyncedChecksum !== latest.checksum`;
7. network failure reports Sync failed without deleting local;
8. invalid remote data blocks automatic overwrite;
9. a divergent startup reports Conflict;
10. dispose removes connectivity listeners.

- [ ] **Step 3: Implement coordinator public methods**

```ts
getState = (): SyncState;
subscribe = (listener: () => void): (() => void);
getActiveCampaign(): CampaignRef;
activate(
  identity: UserIdentity | null,
): Promise<{ campaign: CampaignRef; snapshot: WorldState | null }>;
enqueue(snapshot: WorldState): void;
retry(): Promise<void>;
hasUnsyncedChanges(): Promise<boolean>;
resolveConflict(choice: 'local' | 'cloud'): Promise<WorldState>;
listRecoveries(): Promise<RecoveryRecord[]>;
getRecovery(id: string): Promise<RecoveryRecord | null>;
restoreRecovery(id: string): Promise<WorldState>;
startNewCampaign(snapshot: WorldState): Promise<void>;
replaceWithImported(snapshot: WorldState): Promise<void>;
deleteRecovery(id: string): Promise<void>;
dispose(): void;
```

Implementation rules:

- `enqueue` never returns a cloud promise;
- replace the queued snapshot only with an equal/newer revision;
- serialize uploads through one internal promise chain;
- persist no queue blob: derive pending work from latest local checksum versus
  campaign sync metadata on activation;
- `activate(null)` selects/creates the stable guest campaign;
- first authenticated activation claims guest unless the untouched-starter
  rule chooses an existing cloud save;
- offline activation uses/creates owner-local data and defers reconciliation;
- remote validation errors set Sync failed and set `cloudWriteBlocked`;
- `retry` may clear `cloudWriteBlocked` only after a valid fetch;
- conflict resolution archives the losing branch before replacement/upsert;
- recovery restore archives the current branch before replacement;
- new game and backup import archive the current branch, assign a new `saveId`,
  and deliberately replace the cloud primary instead of creating a conflict;
- successful upsert calls `markSynced`.

- [ ] **Step 4: Run coordinator tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/persistence/save-sync-coordinator.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
rtk git add apps/web/src/persistence/connectivity.ts apps/web/src/persistence/save-sync-coordinator.ts apps/web/src/persistence/save-sync-coordinator.test.ts
rtk git commit -m "feat: add offline-first save sync coordinator"
```

---

### Task 9: Integrate identity and non-blocking sync with the game controller

**Files:**

- Modify: `apps/web/src/game/game-controller.ts`
- Modify: `apps/web/src/game/game-controller.test.ts`
- Modify: `apps/web/src/game/game-context.tsx`
- Modify: `apps/web/src/main.tsx`

- [ ] **Step 1: Write failing controller ordering tests**

Assert:

```ts
it('finishes local persistence before scheduling cloud sync', async () => {
  const order: string[] = [];
  local.persist.mockImplementation(async () => {
    order.push('local');
  });
  sync.enqueue.mockImplementation(() => {
    order.push('cloud-scheduled');
  });

  await controller.command({ type: 'ADVANCE_TO_EVENT' });

  expect(order).toEqual(['local', 'cloud-scheduled']);
});

it('does not await the remote upload from a game command', async () => {
  sync.enqueue.mockReturnValue(undefined);
  await expect(
    controller.command({ type: 'ADVANCE_TO_EVENT' }),
  ).resolves.toBeUndefined();
  expect(sync.enqueue).toHaveBeenCalledTimes(1);
});
```

Also cover authenticated startup, guest startup, account switch reinitializing
the worker, cloud conflict preserving the current local worker snapshot,
choosing cloud reinitializing the worker, recovery restore, and sign-out
readiness. Verify that Start new game and backup import each create a new
`saveId` and archive the prior active snapshot.

- [ ] **Step 2: Run and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/game/game-controller.test.ts
```

Expected: FAIL against the hybrid repository controller.

- [ ] **Step 3: Replace controller persistence wiring**

Construct `GameController` with `SaveSyncCoordinator`. Use:

```ts
async initialize(identity: UserIdentity | null, seed = 1): Promise<void> {
  this.initialization ??= this.initializeOnce(identity, seed);
  return this.initialization;
}

private async initializeOnce(
  identity: UserIdentity | null,
  seed: number,
): Promise<void> {
  const active = await this.sync.activate(identity);
  await this.client.initialize(seed, active.snapshot);
  if (active.snapshot === null) {
    const stable = await this.client.snapshot();
    await this.local.persist(active.campaign, stable);
    this.sync.enqueue(stable);
  }
}
```

`command` is:

```ts
await this.client.command(command);
const snapshot = await this.client.snapshot();
await this.local.persist(this.sync.getActiveCampaign(), snapshot);
this.sync.enqueue(snapshot);
```

Add:

```ts
switchIdentity(identity: UserIdentity | null): Promise<void>;
retrySync(): Promise<void>;
resolveSaveConflict(choice: 'local' | 'cloud'): Promise<void>;
prepareSignOut(): Promise<'ready' | 'unsynced'>;
listRecoveries(): Promise<RecoveryRecord[]>;
exportRecovery(id: string): Promise<Blob>;
restoreRecovery(id: string): Promise<void>;
deleteRecovery(id: string): Promise<void>;
getSyncState: () => SyncState;
subscribeSync: (listener: () => void) => () => void;
```

`switchIdentity` activates the owner and reinitializes the worker only when the
selected snapshot/campaign changes.
`exportRecovery` loads the archive through `sync.getRecovery(id)`, throws
`Recovery save not found` for a missing ID, and returns
`exportSnapshotBackup(recovery.snapshot)`.
`startNewGame` initializes a fresh worker snapshot and passes it to
`sync.startNewCampaign`. `importBackup` validates the existing version 1
envelope, reinitializes the worker, and passes the snapshot to
`sync.replaceWithImported`. Those explicit player actions archive the prior
branch before replacing the active/cloud primary.

- [ ] **Step 4: Expand the React game context**

Keep the existing `GameActions` interface unchanged so screen contracts and
their test doubles do not expand. Add `syncState` through
`useSyncExternalStore` and expose a separate interface:

```ts
export interface SaveActions {
  retrySync(): Promise<void>;
  resolveSaveConflict(choice: 'local' | 'cloud'): Promise<void>;
  prepareSignOut(): Promise<'ready' | 'unsynced'>;
  listRecoveries(): Promise<RecoveryRecord[]>;
  restoreRecovery(id: string): Promise<void>;
  deleteRecovery(id: string): Promise<void>;
  exportRecovery(id: string): Promise<Blob>;
}
```

GameProvider reads `AuthProvider` state. After initial auth resolution it calls
`controller.initialize(identity)`. Later identity changes call
`controller.switchIdentity(identity)` and temporarily set game status to
loading. Auth failure supplies `null` and starts guest play. `GameContextValue`
adds `syncState` and `saveActions`; existing screens continue receiving only
`GameActions`.

- [ ] **Step 5: Wire composition in `main.tsx`**

Construct:

```ts
const database = createGameDatabase();
const localSaves = new SaveRepository(database);
const authGateway = new SupabaseAuthGateway(supabase);
const remoteSaves = new RemoteSaveRepository(supabase);
const sync = new SaveSyncCoordinator(
  localSaves,
  remoteSaves,
  new BrowserConnectivity(),
);
const controller = new GameController(
  createBrowserSimulationClient(),
  localSaves,
  sync,
);
```

Render:

```tsx
<StrictMode>
  <AuthProvider gateway={authGateway}>
    <GameProvider controller={controller}>
      <GameRoot />
    </GameProvider>
  </AuthProvider>
</StrictMode>
```

Destroy the sync coordinator with the controller on pagehide/HMR.

- [ ] **Step 6: Run controller/provider tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/game apps/web/src/auth
rtk pnpm typecheck
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/game/game-controller.ts apps/web/src/game/game-controller.test.ts apps/web/src/game/game-context.tsx apps/web/src/main.tsx
rtk git commit -m "feat: connect game sessions to account sync"
```

---

### Task 10: Add conflict, recovery, and sign-out safety UI

**Files:**

- Create: `apps/web/src/app/ConflictResolver.tsx`
- Create: `apps/web/src/app/ConflictResolver.test.tsx`
- Create: `apps/web/src/app/RecoveryPanel.tsx`
- Create: `apps/web/src/app/RecoveryPanel.test.tsx`
- Create: `apps/web/src/app/SignOutGuard.tsx`
- Create: `apps/web/src/app/SignOutGuard.test.tsx`

- [ ] **Step 1: Create save summaries**

Add to `save-identity.ts`:

```ts
export interface SaveSummary {
  saveId: string;
  location: string;
  ship: string;
  day: number;
  money: number;
  revision: number;
  modifiedAt: number;
}
```

`summarizeSave(candidate)` uses `PORTS_BY_ID`,
`SHIP_CLASSES_BY_ID`, `Math.floor(nowHour / 24) + 1`, and labels an at-sea
location `Sailing to <destination>`.

- [ ] **Step 2: Write failing conflict UI tests**

Assert the non-dismissible dialog shows two cards named `This device` and
`Cloud save`, each with location, ship, day, Réal, revision, and formatted
modification time. It has exactly:

- `Keep this device`;
- `Use cloud save`;
- `Export this device`;
- `Export cloud save`.

Escape must not close this dialog because reconciliation requires a choice.

- [ ] **Step 3: Implement `ConflictResolver`**

Use a native `<dialog open>` rather than the dismissible `Modal`. Set
`aria-modal="true"` and an `onCancel` handler that calls
`event.preventDefault()`. Disable both choice buttons while resolution is in
progress and announce progress through a polite live region.

- [ ] **Step 4: Implement recovery management**

`RecoveryPanel` lists archives newest first with the same save summaries.
Each row has Export, Restore, and Delete. Delete opens a confirmation dialog
that names the archive revision. Restore explains that the current branch is
archived first.

- [ ] **Step 5: Implement guarded sign-out**

`SignOutGuard` is shown only after `prepareSignOut()` returns `unsynced`. It
offers exactly:

- Retry Sync;
- Export Backup;
- Cancel Sign-out.

Retry calls `retrySync`, then reruns `prepareSignOut`; only a `ready` result
calls `auth.signOut()`. There is no force-sign-out button.

- [ ] **Step 6: Run focused tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/ConflictResolver.test.tsx apps/web/src/app/RecoveryPanel.test.tsx apps/web/src/app/SignOutGuard.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/persistence/save-identity.ts apps/web/src/app/ConflictResolver.tsx apps/web/src/app/ConflictResolver.test.tsx apps/web/src/app/RecoveryPanel.tsx apps/web/src/app/RecoveryPanel.test.tsx apps/web/src/app/SignOutGuard.tsx apps/web/src/app/SignOutGuard.test.tsx
rtk git commit -m "feat: preserve and resolve save conflicts"
```

---

### Task 11: Connect account and sync state to the command deck

**Files:**

- Modify: `apps/web/src/app/ResourceBar.tsx`
- Modify: `apps/web/src/app/ResourceBar.test.tsx`
- Modify: `apps/web/src/app/MoreDrawer.tsx`
- Modify: `apps/web/src/app/MoreDrawer.test.tsx`
- Modify: `apps/web/src/app/CommandDeckShell.tsx`
- Modify: `apps/web/src/app/App.tsx`
- Modify: `apps/web/src/app/App.test.tsx`

- [ ] **Step 1: Write failing resource/account shell tests**

Use `it.each` to verify:

```ts
[
  ['saved-local', 'Saved locally'],
  ['syncing', 'Syncing'],
  ['synced', 'Synced'],
  ['offline', 'Offline'],
  ['conflict', 'Conflict'],
  ['sync-failed', 'Sync failed'],
] as const
```

Also assert:

- Guest profile button says `Captain profile: Guest`;
- authenticated profile uses the email;
- Guest More drawer offers `Sync this game`;
- authenticated drawer offers `Account`, `Recovery saves`, and `Sign out`;
- sync changes are inside one `aria-live="polite"` region;
- Account dialog is available on desktop and mobile.

- [ ] **Step 2: Run and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/ResourceBar.test.tsx apps/web/src/app/MoreDrawer.test.tsx apps/web/src/app/App.test.tsx
```

Expected: FAIL against Milestone 1 static Guest/Saved locally props.

- [ ] **Step 3: Make ResourceBar state-driven**

Change its contract to:

```ts
{
  view: GameView;
  authState: AuthState;
  syncState: SyncState;
  onOpenProfile: () => void;
}
```

Map sync labels exactly as the test table. The profile visible text is Guest or
the authenticated email. Do not display a full user UUID.

- [ ] **Step 4: Add account/recovery drawer entries**

MoreDrawer receives auth/sync state and callbacks. Guest configured=false
shows `Cloud sync unavailable` with setup guidance. Guest configured=true
shows `Sync this game`. Authenticated users see email, current sync state,
Recovery saves, and Sign out.

- [ ] **Step 5: Host overlays in `CommandDeckShell`**

Extend overlay state with:

```ts
'account' | 'recoveries' | 'sign-out'
```

Render `ConflictResolver` whenever `syncState.status === 'conflict'`, ahead of
other overlays. Sign out flow:

```ts
const result = await actions.prepareSignOut();
if (result === 'unsynced') {
  setOverlay('sign-out');
  return;
}
await auth.signOut();
setOverlay(null);
```

Account verification changes AuthProvider identity; GameProvider then claims
or reconciles the campaign. Keep the workspace/HUD mounted during Syncing and
ordinary Sync failed states.

- [ ] **Step 6: Run shell tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/app/ResourceBar.tsx apps/web/src/app/ResourceBar.test.tsx apps/web/src/app/MoreDrawer.tsx apps/web/src/app/MoreDrawer.test.tsx apps/web/src/app/CommandDeckShell.tsx apps/web/src/app/App.tsx apps/web/src/app/App.test.tsx
rtk git commit -m "feat: surface captain account and sync status"
```

---

### Task 12: Verify two-device, offline, persistence, and deployment flows

**Files:**

- Create: `apps/web/src/test/cross-device-sync.test.ts`
- Create: `scripts/test-local-accounts.mjs`
- Create: `tests/e2e/accounts.spec.ts`
- Modify: `tests/e2e/persistence.spec.ts`
- Modify: `playwright.config.ts`
- Modify: `package.json`
- Modify: `docs/architecture/save-schema.md`
- Create: `docs/cloud-save-setup.md`

- [ ] **Step 1: Write the two-device integration suite**

Use two named fake IndexedDB databases, two `SaveRepository` instances, one
in-memory `RemoteSaveRepository`, and one shared authenticated identity.
Prove:

1. device A claims a played guest campaign and uploads it;
2. device B has an untouched starter and adopts device A's campaign;
3. device B plays offline and stores a newer local revision;
4. reconnect uploads device B's newest revision;
5. device A reconnects and adopts the higher same-lineage revision;
6. two played different `saveId` values produce Conflict;
7. choosing local archives remote;
8. choosing cloud archives local;
9. corrupt remote checksum never replaces either local database.

- [ ] **Step 2: Update browser persistence assertions**

Change direct IndexedDB inspection to assert every save record has `ownerId`
and `saveId`, all active records share the current campaign IDs, and corrupt
newest fallback still works within that campaign.

- [ ] **Step 3: Add browser account-state acceptance**

In `accounts.spec.ts`, run without Supabase variables and assert:

- game starts as Guest;
- local trade and reload still work;
- profile says Cloud sync unavailable;
- toggling browser offline changes no guest gameplay behavior.

Run the same file with a configured local Supabase build in a separate
`accounts-local` project only when `E2E_SUPABASE=1`. Add this project:

```ts
{
  name: 'accounts-local',
  testMatch: /accounts\.spec\.ts/,
  use: { ...devices['Desktop Chrome'] },
}
```

The unconfigured test starts with:

```ts
test.skip(testInfo.project.name === 'accounts-local');
```

The configured test starts with:

```ts
test.skip(
  testInfo.project.name !== 'accounts-local' ||
    process.env.E2E_SUPABASE !== '1',
);
```

It asserts the email form, six-digit code form, persisted authenticated
session, Synced label, and sign-out return to Guest. Retrieve the local code
from Mailpit by polling `http://127.0.0.1:54324/api/v1/message/latest`. Parse:

```ts
interface MailpitMessage {
  To: { Address?: string; Email?: string }[];
  Text: string;
  HTML: string;
}

const recipientMatches = message.To.some(
  (recipient) => (recipient.Address ?? recipient.Email) === email,
);
const code = recipientMatches
  ? `${message.Text}\n${message.HTML}`.match(/\b\d{6}\b/)?.[0]
  : undefined;
```

Use `expect.poll` for up to 10 seconds; never log the OTP.

- [ ] **Step 4: Document exact local and hosted setup**

`docs/cloud-save-setup.md` must include:

```bash
rtk pnpm supabase:start
rtk pnpm supabase:reset
rtk pnpm test:db
rtk pnpm exec supabase status
```

It must document:

- obtain the local API URL and publishable/anon key from `supabase status`;
- set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`;
- view local email at `http://127.0.0.1:54324`;
- hosted Magic Link template must contain `{{ .Token }}`, not
  `{{ .ConfirmationURL }}`;
- configure a production SMTP provider before launch;
- run `rtk pnpm exec supabase db push` and
  `rtk pnpm exec supabase config push` only after linking and receiving
  explicit deployment authorization;
- verify RLS with two real test accounts after deployment;
- never expose `service_role` or secret keys to Vite.

Update `save-schema.md` with Dexie v2 tables, owner isolation, `saveId`,
last-synced metadata, cloud columns, reconciliation rules, and recovery
retention.

- [ ] **Step 5: Run focused account and persistence verification**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/test/cross-device-sync.test.ts apps/web/src/persistence apps/web/src/auth apps/web/src/game
rtk pnpm exec playwright test tests/e2e/persistence.spec.ts tests/e2e/accounts.spec.ts
rtk pnpm test:db
```

Expected: unit/integration, unconfigured guest browser, persistence, and eight
pgTAP checks pass.

- [ ] **Step 6: Add the credential-safe local Auth runner**

Add the root script:

```json
{
  "scripts": {
    "test:accounts:local": "node scripts/test-local-accounts.mjs"
  }
}
```

Create `scripts/test-local-accounts.mjs`:

```js
import { execFileSync } from 'node:child_process';

const output = execFileSync(
  'pnpm',
  ['exec', 'supabase', 'status', '-o', 'env'],
  { encoding: 'utf8' },
);

const values = Object.fromEntries(
  output
    .split('\n')
    .map((line) => line.match(/^([A-Z_]+)="?([^"]*)"?$/))
    .filter(Boolean)
    .map((match) => [match[1], match[2]]),
);

const url = values.API_URL ?? values.SUPABASE_URL;
const key =
  values.PUBLISHABLE_KEY ?? values.ANON_KEY ?? values.SUPABASE_ANON_KEY;
if (!url || !key) {
  throw new Error('Local Supabase URL or publishable key is unavailable');
}

const env = {
  ...process.env,
  E2E_SUPABASE: '1',
  VITE_SUPABASE_URL: url,
  VITE_SUPABASE_PUBLISHABLE_KEY: key,
};

execFileSync('pnpm', ['--filter', '@archipelago/web', 'build'], {
  env,
  stdio: 'inherit',
});
execFileSync(
  'pnpm',
  [
    'exec',
    'playwright',
    'test',
    '--project=accounts-local',
    'tests/e2e/accounts.spec.ts',
  ],
  { env, stdio: 'inherit' },
);
```

The script passes the local publishable key only through child-process
environment variables and never prints it.

- [ ] **Step 7: Run the configured local Auth browser test**

With the local Supabase stack already running:

```bash
rtk pnpm test:accounts:local
```

Expected: OTP email is captured locally, the six-digit code creates a session,
the claimed campaign reaches Synced, reload retains the session, and sign-out
activates Guest.

- [ ] **Step 8: Run the complete repository gate**

Run:

```bash
rtk pnpm verify
rtk pnpm test:db
rtk git diff --check
```

Expected: formatting, lint, types, unit tests, build, bundle budget, all default
Playwright projects, database tests, and whitespace checks pass.

- [ ] **Step 9: Stop the local Supabase stack**

Run:

```bash
rtk pnpm supabase:stop
```

Expected: local Supabase containers stop without deleting committed migration
or test files.

- [ ] **Step 10: Confirm security and scope**

Run:

```bash
rtk rg -n "service_role|SUPABASE_SERVICE|secret_key" apps/web .env.example
rtk git diff cd4c7d0..HEAD -- packages/simulation packages/content
rtk git status --short
```

Expected:

- no browser service/secret key references;
- no simulation/content changes;
- only pre-existing untracked user assets remain.

- [ ] **Step 11: Commit**

```bash
rtk git add apps/web/src/test/cross-device-sync.test.ts scripts/test-local-accounts.mjs tests/e2e/accounts.spec.ts tests/e2e/persistence.spec.ts playwright.config.ts package.json docs/architecture/save-schema.md docs/cloud-save-setup.md
rtk git commit -m "test: verify cross-device cloud continuation"
```

---

## Milestone 2 Exit Checklist

- [ ] A new visitor plays and saves without an account.
- [ ] A six-digit email code creates or restores a Supabase session.
- [ ] The current played guest campaign is claimed without changing `saveId`.
- [ ] Local saves are isolated by owner and campaign.
- [ ] Browser writes include `user_id`; RLS rejects cross-user CRUD.
- [ ] Every successful command persists locally before cloud scheduling.
- [ ] Cloud work never blocks a game command.
- [ ] Offline/reload retains the newest unsynchronized local snapshot.
- [ ] Reconnect retries the persisted newest revision.
- [ ] Same-lineage higher revisions reconcile deterministically.
- [ ] Divergent branches require a visible choice.
- [ ] The losing branch remains exportable/restorable until explicit deletion.
- [ ] Corrupt or incompatible cloud data never replaces or overwrites local.
- [ ] Unsynchronized sign-out offers Retry Sync, Export Backup, and Cancel.
- [ ] Successful sign-out returns to a separate Guest campaign.
- [ ] Guest and authenticated campaigns both support backup import/export.
- [ ] Resource bar announces Saved locally, Syncing, Synced, Offline, Conflict,
      and Sync failed through a polite live region.
- [ ] `rtk pnpm verify`, `rtk pnpm test:db`, and `rtk git diff --check` pass.

Stop here. Do not begin the 2.5D Caribbean Map until Milestone 2 is implemented,
verified, and reviewed.
