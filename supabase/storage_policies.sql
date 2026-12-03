-- Optional: Run this in SQL Editor only if your project role owns storage.objects.
-- If you get "ERROR: 42501: must be owner of table objects", add these 3 policies
-- using the Supabase Dashboard UI: Storage -> Policies -> objects.

drop policy if exists "Authenticated users can read college-notes" on storage.objects;
create policy "Authenticated users can read college-notes"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'college-notes');

drop policy if exists "Only teachers can upload to college-notes" on storage.objects;
create policy "Only teachers can upload to college-notes"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'college-notes'
    and public.is_teacher()
  );

drop policy if exists "Only teachers can delete from college-notes" on storage.objects;
create policy "Only teachers can delete from college-notes"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'college-notes'
    and public.is_teacher()
  );
