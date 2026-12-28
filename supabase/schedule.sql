-- Run once in the Supabase SQL Editor. This is not a migration: it needs a
-- secret key that must not be committed, and each trigger uses Bright Data credit.
--
-- 1. Check for existing jobs first, so that the sync does not run twice:
--      select jobid, jobname, schedule, command from cron.job;
--    (An error here means that pg_cron is not enabled yet, so there are no jobs.)
--
-- 2. Save the project URL and the `default` secret key (sb_secret_...) in Vault.
--    Fill these in only in the SQL Editor, never in this file:
--      select vault.create_secret('https://YOUR-PROJECT.supabase.co', 'project_url');
--      select vault.create_secret('YOUR-SECRET-KEY', 'secret_key');
--
-- 3. Run everything below. Running it again updates the same two jobs.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Start one sync each day at 00:00 UTC (8:00 AM in the Philippines).
select cron.schedule(
  'facebook-sync-trigger',
  '0 0 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/sync-facebook-posts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')
    ),
    body := '{"action": "trigger"}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

-- Check for the result every 10 minutes until 01:50 UTC. Idle checks do nothing.
select cron.schedule(
  'facebook-sync-poll',
  '10,20,30,40,50 0,1 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/sync-facebook-posts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')
    ),
    body := '{"action": "poll"}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
