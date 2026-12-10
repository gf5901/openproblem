-- Track 4: call the agent runner every 5 minutes. It does nothing when no problem has budget left.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'run-agent',
  '*/5 * * * *',
  $$ select net.http_post(
       url := 'https://rurbxwljybceabhdobkv.supabase.co/functions/v1/run-agent',
       headers := '{"Content-Type": "application/json"}'::jsonb,
       body := '{}'::jsonb
     ) $$
);
