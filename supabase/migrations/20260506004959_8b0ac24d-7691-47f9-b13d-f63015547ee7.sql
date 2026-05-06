-- Notificações do sistema
CREATE TABLE IF NOT EXISTS public.notificacoes_sistema (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid REFERENCES public.oficinas(id) ON DELETE CASCADE,
  mensagem text NOT NULL,
  lida boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notificacoes_sistema ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notif_select_membros" ON public.notificacoes_sistema
  FOR SELECT TO authenticated
  USING (oficina_id = public.get_user_oficina_id() OR oficina_id IS NULL);

CREATE POLICY "notif_update_membros" ON public.notificacoes_sistema
  FOR UPDATE TO authenticated
  USING (oficina_id = public.get_user_oficina_id() OR oficina_id IS NULL);

CREATE POLICY "notif_service_all" ON public.notificacoes_sistema
  FOR ALL TO public
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE INDEX IF NOT EXISTS idx_notif_oficina ON public.notificacoes_sistema(oficina_id, created_at DESC);

-- Histórico de mudanças de plano
CREATE TABLE IF NOT EXISTS public.plan_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid REFERENCES public.oficinas(id) ON DELETE CASCADE,
  plano_anterior text,
  plano_novo text,
  changed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plan_changes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "plan_changes_service" ON public.plan_changes
  FOR ALL TO public
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE INDEX IF NOT EXISTS idx_plan_changes_at ON public.plan_changes(changed_at DESC);

-- Trigger para registrar mudanças de plano
CREATE OR REPLACE FUNCTION public.log_plan_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.plano IS DISTINCT FROM NEW.plano THEN
    INSERT INTO public.plan_changes (oficina_id, plano_anterior, plano_novo)
    VALUES (NEW.id, OLD.plano, NEW.plano);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_log_plan_change ON public.oficinas;
CREATE TRIGGER trigger_log_plan_change
  AFTER UPDATE ON public.oficinas
  FOR EACH ROW EXECUTE FUNCTION public.log_plan_change();