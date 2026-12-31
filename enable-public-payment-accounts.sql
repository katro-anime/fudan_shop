-- FUDAN SHOP: allow customers to read active payment wallet details.
-- This policy exposes ONLY active payment accounts to the public storefront.
-- It does not grant permission to add, edit, or delete payment accounts.
begin;

grant select on table public.payment_accounts to anon, authenticated;

drop policy if exists "fudan_public_read_active_payment_accounts" on public.payment_accounts;

create policy "fudan_public_read_active_payment_accounts"
on public.payment_accounts
for select
to anon, authenticated
using (active = true);

commit;
