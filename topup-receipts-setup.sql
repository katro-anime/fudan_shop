-- FUDAN SHOP: wallet top-up receipt and terms acceptance
alter table public.topup_requests
  add column if not exists receipt_path text,
  add column if not exists terms_accepted boolean not null default false,
  add column if not exists terms_accepted_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('topup-receipts', 'topup-receipts', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false, file_size_limit=5242880, allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Users upload own topup receipts" on storage.objects;
create policy "Users upload own topup receipts"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'topup-receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Admins read topup receipts" on storage.objects;
create policy "Admins read topup receipts"
on storage.objects for select to authenticated
using (bucket_id = 'topup-receipts' and public.is_admin());
