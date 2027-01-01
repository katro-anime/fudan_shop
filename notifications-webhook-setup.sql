-- FUDAN SHOP: dispatch notification_events to the deployed Edge Function.
-- Before running: replace the placeholder with the SAME PUSH_WEBHOOK_SECRET
-- stored in GitHub Actions secrets. Do not commit the replaced value to GitHub.

create extension if not exists pg_net with schema extensions;

select vault.create_secret(
  'REPLACE_WITH_PUSH_WEBHOOK_SECRET',
  'fudan_push_webhook_secret',
  'Shared secret used by the FUDAN SHOP push notification dispatcher'
);

create or replace function public.fudan_dispatch_push_event()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, net, vault, pg_temp
as $$
declare
  v_secret text;
begin
  select decrypted_secret
    into v_secret
  from vault.decrypted_secrets
  where name = 'fudan_push_webhook_secret'
  limit 1;

  if v_secret is null or v_secret = '' then
    raise warning 'FUDAN push secret is missing from Supabase Vault; event was not dispatched.';
    return new;
  end if;

  begin
    perform net.http_post(
      url := 'https://kymzqyeqligmkbpilwzm.supabase.co/functions/v1/send-push',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-webhook-secret', v_secret
      ),
      body := jsonb_build_object('record', to_jsonb(new)),
      timeout_milliseconds := 10000
    );
  exception when others then
    -- Do not block checkout, wallet updates, or top-up requests if push dispatch fails.
    raise warning 'FUDAN push dispatch failed: %', sqlerrm;
  end;

  return new;
end;
$$;

drop trigger if exists fudan_dispatch_push_event_trigger
on public.notification_events;

create trigger fudan_dispatch_push_event_trigger
after insert on public.notification_events
for each row
execute function public.fudan_dispatch_push_event();
