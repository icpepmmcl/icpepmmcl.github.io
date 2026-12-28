-- One-time full sync. Run in the Supabase SQL Editor, one step at a time.
-- It collects posts from August 8, 2026 onward again, so that images with
-- expired Facebook links can be saved. Step 1 uses Bright Data credit.
-- The Vault secrets from schedule.sql must already exist.

-- Step 1: start the full sync. Run this once.
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
    || '/functions/v1/sync-facebook-posts',
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')
  ),
  body := '{"action": "trigger_full"}'::jsonb,
  timeout_milliseconds := 60000
);

-- Step 2: wait a few minutes, then run this to save the result.
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
    || '/functions/v1/sync-facebook-posts',
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')
  ),
  body := '{"action": "poll"}'::jsonb,
  timeout_milliseconds := 120000
);

-- Step 3: wait up to a minute, then read the replies. The newest should say
-- "complete". If it says "starting" or "running", repeat step 2 later.
select status_code, content, error_msg, created
from net._http_response
order by created desc
limit 5;

-- Step 4: count the saved images.
select
  count(*) filter (where post ->> 'imageUrl' like '%/facebook-images/%') as saved,
  count(*) filter (where post ->> 'imageUrl' like '%fbcdn.net%') as not_saved,
  count(*) filter (where post ->> 'imageUrl' is null) as no_image
from public.facebook_feed, jsonb_array_elements(posts) as post;
