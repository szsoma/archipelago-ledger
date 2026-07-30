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
