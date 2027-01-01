-- FUDAN SHOP: assign a unique wallet number to every new profile.
-- Run once in the FUDAN SHOP Supabase SQL Editor.

create or replace function public.fudan_assign_wallet_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  candidate text;
begin
  if new.wallet_number is null or btrim(new.wallet_number) = '' then
    perform pg_advisory_xact_lock(72419031);

    loop
      candidate := (floor(random() * 9000000000)::bigint + 1000000000)::text;
      exit when not exists (
        select 1 from public.profiles p
        where p.wallet_number = candidate
      );
    end loop;

    new.wallet_number := candidate;
  end if;

  return new;
end;
$$;

drop trigger if exists fudan_assign_wallet_number_before_insert on public.profiles;
create trigger fudan_assign_wallet_number_before_insert
before insert on public.profiles
for each row
execute function public.fudan_assign_wallet_number();

-- Give existing profiles without a wallet number one as well.
do $$
declare
  r record;
  candidate text;
begin
  perform pg_advisory_xact_lock(72419031);

  for r in
    select id from public.profiles
    where wallet_number is null or btrim(wallet_number) = ''
  loop
    loop
      candidate := (floor(random() * 9000000000)::bigint + 1000000000)::text;
      exit when not exists (
        select 1 from public.profiles p
        where p.wallet_number = candidate
      );
    end loop;

    update public.profiles
    set wallet_number = candidate
    where id = r.id and (wallet_number is null or btrim(wallet_number) = '');
  end loop;
end;
$$;

-- Ensure each profile has a wallet row. Existing balances are not changed.
insert into public.wallets (user_id, balance)
select p.id, 0
from public.profiles p
where not exists (
  select 1 from public.wallets w where w.user_id = p.id
);

create or replace function public.fudan_ensure_wallet_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.wallets (user_id, balance)
  select new.id, 0
  where not exists (
    select 1 from public.wallets w where w.user_id = new.id
  );

  return new;
end;
$$;

drop trigger if exists fudan_ensure_wallet_after_profile_insert on public.profiles;
create trigger fudan_ensure_wallet_after_profile_insert
after insert on public.profiles
for each row
execute function public.fudan_ensure_wallet_row();
