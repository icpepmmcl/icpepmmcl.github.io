-- Public bucket for copies of post images, because Facebook image links expire.
-- Only the edge function can upload: no write policies are added for visitors.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'facebook-images',
  'facebook-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
