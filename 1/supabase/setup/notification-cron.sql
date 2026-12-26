-- Retries unsent notifications every minute. Run once in the Supabase SQL editor
-- after replacing both values. CRON_SECRET must match the value set on Vercel.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('https://YOUR-DOMAIN', 'store_url');
select vault.create_secret('YOUR-CRON-SECRET', 'store_cron_secret');

select cron.schedule('order-notifications', '* * * * *', $$
  select net.http_get(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'store_url')
      || '/api/cron/notifications',
    headers := jsonb_build_object('Authorization', 'Bearer ' ||
      (select decrypted_secret from vault.decrypted_secrets where name = 'store_cron_secret')),
    timeout_milliseconds := 30000)
  -- Only call the website when something is due.
  where exists (select 1 from public.order_notifications
    where status in ('pending', 'sending') and next_attempt_at <= now());
$$);
