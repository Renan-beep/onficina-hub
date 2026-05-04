
-- Mercado Pago fields per workshop
ALTER TABLE public.oficinas 
  ADD COLUMN IF NOT EXISTS mp_access_token text,
  ADD COLUMN IF NOT EXISTS mp_public_key text;

-- Online payment fields on OS
ALTER TABLE public.ordens_servico
  ADD COLUMN IF NOT EXISTS mp_preference_id text,
  ADD COLUMN IF NOT EXISTS mp_payment_id text,
  ADD COLUMN IF NOT EXISTS mp_payment_link text,
  ADD COLUMN IF NOT EXISTS mp_payment_status text;
