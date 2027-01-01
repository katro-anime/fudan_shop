-- FUDAN SHOP: phone push notification events
create extension if not exists pgcrypto;
create table if not exists public.push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique,
 subscription jsonb not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "Users manage own push subscriptions" on public.push_subscriptions;
create policy "Users manage own push subscriptions" on public.push_subscriptions
for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

create table if not exists public.notification_events (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 title text not null,
 body text not null,
 target_url text not null default 'account.html',
 created_at timestamptz not null default now()
);
create index if not exists notification_events_user_created_idx on public.notification_events(user_id,created_at desc);
alter table public.notification_events enable row level security;
revoke all on public.notification_events from anon,authenticated;

create or replace function public.fudan_emit_notification(p_user_id uuid,p_title text,p_body text,p_url text default 'account.html')
returns void language plpgsql security definer set search_path=public as $$
begin
 if p_user_id is not null then
  insert into public.notification_events(user_id,title,body,target_url)
  values(p_user_id,p_title,p_body,coalesce(nullif(p_url,''),'account.html'));
 end if;
end; $$;

create or replace function public.fudan_notify_order_changes()
returns trigger language plpgsql security definer set search_path=public as $$
declare admin_id uuid;
begin
 if tg_op='INSERT' then
  perform public.fudan_emit_notification(new.user_id,'تم استلام طلبك','تم تسجيل طلبك بنجاح، ويمكنك متابعة حالته من حسابك.','orders.html');
  for admin_id in select id from public.profiles where role='admin' loop
   perform public.fudan_emit_notification(admin_id,'طلب جديد في FUDAN SHOP','تم إنشاء طلب شراء جديد ويحتاج إلى المراجعة.','admin.html');
  end loop;
 elsif new.status is distinct from old.status then
  perform public.fudan_emit_notification(new.user_id,'تحديث حالة طلبك','تم تحديث حالة طلبك إلى: '||coalesce(new.status,'غير محدد'),'orders.html');
  for admin_id in select id from public.profiles where role='admin' loop
   perform public.fudan_emit_notification(admin_id,'تغيرت حالة طلب','تم تحديث حالة أحد الطلبات في المتجر.','admin.html');
  end loop;
 end if;
 return new;
end; $$;
drop trigger if exists fudan_order_push_trigger on public.orders;
create trigger fudan_order_push_trigger after insert or update of status on public.orders
for each row execute function public.fudan_notify_order_changes();

create or replace function public.fudan_notify_topup_changes()
returns trigger language plpgsql security definer set search_path=public as $$
declare admin_id uuid;
begin
 if tg_op='INSERT' then
  perform public.fudan_emit_notification(new.user_id,'تم استلام طلب شحن المحفظة','استلمنا طلب شحن محفظتك وسيتم مراجعته.','wallet.html');
  for admin_id in select id from public.profiles where role='admin' loop
   perform public.fudan_emit_notification(admin_id,'طلب شحن محفظة جديد','وصل طلب شحن محفظة جديد يحتاج إلى المراجعة.','admin.html');
  end loop;
 elsif new.status is distinct from old.status then
  perform public.fudan_emit_notification(new.user_id,'تحديث طلب شحن المحفظة','تم تحديث حالة طلب الشحن إلى: '||coalesce(new.status,'غير محدد'),'wallet.html');
  for admin_id in select id from public.profiles where role='admin' loop
   perform public.fudan_emit_notification(admin_id,'تحديث طلب شحن محفظة','تم تغيير حالة طلب شحن محفظة في المتجر إلى: '||coalesce(new.status,'غير محدد'),'admin.html');
  end loop;
 end if;
 return new;
 end; $$;
drop trigger if exists fudan_topup_push_trigger on public.topup_requests;
create trigger fudan_topup_push_trigger after insert or update of status on public.topup_requests
for each row execute function public.fudan_notify_topup_changes();

create or replace function public.fudan_notify_wallet_changes()
returns trigger language plpgsql security definer set search_path=public as $$
declare admin_id uuid;
begin
 if new.balance is distinct from old.balance then
  perform public.fudan_emit_notification(new.user_id,'تحديث رصيد المحفظة','رصيد محفظتك الآن: '||to_char(coalesce(new.balance,0),'FM999,999,999,990')||' ج.س','wallet.html');
  for admin_id in select id from public.profiles where role='admin' and id<>new.user_id loop
   perform public.fudan_emit_notification(admin_id,'تغيير رصيد محفظة','تم تغيير رصيد محفظة أحد العملاء في FUDAN SHOP.','admin.html');
  end loop;
 end if;
 return new;
 end; $$;
drop trigger if exists fudan_wallet_push_trigger on public.wallets;
create trigger fudan_wallet_push_trigger after update of balance on public.wallets
for each row execute function public.fudan_notify_wallet_changes();


-- Notify every admin when a new customer profile is created.
create or replace function public.fudan_notify_new_customer()
returns trigger language plpgsql security definer set search_path=public as $$
declare admin_id uuid;
begin
 if coalesce(new.role,'customer')<>'admin' then
  for admin_id in select id from public.profiles where role='admin' loop
   perform public.fudan_emit_notification(admin_id,'عميل جديد في FUDAN SHOP','انضم عميل جديد إلى المتجر.','admin.html');
  end loop;
 end if;
 return new;
end; $$;
drop trigger if exists fudan_new_customer_push_trigger on public.profiles;
create trigger fudan_new_customer_push_trigger
after insert on public.profiles
for each row execute function public.fudan_notify_new_customer();
