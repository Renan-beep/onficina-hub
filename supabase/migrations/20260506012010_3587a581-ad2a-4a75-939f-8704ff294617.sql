-- Garantir extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Remover job anterior (caso exista) para evitar duplicado
DO $$
BEGIN
  PERFORM cron.unschedule('retention-digest');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'retention-digest',
  '0 9 * * *',
  $$
  SELECT net.http_post(
    url := 'https://yzjliinoeliqlxduhrds.supabase.co/functions/v1/retention-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'email_queue_service_role_key' LIMIT 1)
    ),
    body := '{}'::jsonb
  );
  $$
);