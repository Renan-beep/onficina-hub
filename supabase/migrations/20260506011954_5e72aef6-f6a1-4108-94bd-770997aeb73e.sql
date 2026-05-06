ALTER TABLE public.oficinas
  ADD COLUMN IF NOT EXISTS ultimo_email_retencao timestamptz,
  ADD COLUMN IF NOT EXISTS email_retencao_ativo boolean NOT NULL DEFAULT true;