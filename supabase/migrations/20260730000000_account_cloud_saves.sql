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
