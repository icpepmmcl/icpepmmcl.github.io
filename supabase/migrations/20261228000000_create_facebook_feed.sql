-- Safe to run whether or not the tables were already created in the dashboard.

-- Single-row table that holds the posts shown on the website.
create table if not exists public.facebook_feed (
  id boolean primary key default true check (id),
  posts jsonb not null default '[]'::jsonb check (jsonb_typeof(posts) = 'array'),
  synced_at timestamptz
);

-- Single-row table that tracks the Bright Data snapshot in progress.
create table if not exists public.facebook_sync_state (
  id boolean primary key default true check (id),
  snapshot_id text,
  started_at timestamptz
);

alter table public.facebook_feed enable row level security;
alter table public.facebook_sync_state enable row level security;

-- Visitors can read the feed. Only the edge function can write or see sync state.
revoke all on public.facebook_feed from anon, authenticated;
revoke all on public.facebook_sync_state from anon, authenticated;
grant select on public.facebook_feed to anon, authenticated;
grant select, insert, update, delete on public.facebook_feed to service_role;
grant select, insert, update, delete on public.facebook_sync_state to service_role;

drop policy if exists "Public can read the Facebook feed" on public.facebook_feed;
create policy "Public can read the Facebook feed"
  on public.facebook_feed
  for select
  to anon, authenticated
  using (true);

insert into public.facebook_sync_state (id, snapshot_id, started_at)
select true, null, null
where not exists (select 1 from public.facebook_sync_state);
