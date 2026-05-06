-- Função que identifica o super admin pelo email
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid()
      AND lower(email) = 'onficinasaas@outlook.com'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- OFICINAS: super admin lê e atualiza tudo (para alterar plano)
CREATE POLICY "Super admin can view all oficinas"
  ON public.oficinas FOR SELECT TO authenticated
  USING (public.is_super_admin());

CREATE POLICY "Super admin can update all oficinas"
  ON public.oficinas FOR UPDATE TO authenticated
  USING (public.is_super_admin());

-- ORDENS_SERVICO: super admin lê tudo (métricas)
CREATE POLICY "Super admin can view all OS"
  ON public.ordens_servico FOR SELECT TO authenticated
  USING (public.is_super_admin());

-- ORCAMENTOS: super admin lê tudo (métricas)
CREATE POLICY "Super admin can view all orcamentos"
  ON public.orcamentos FOR SELECT TO authenticated
  USING (public.is_super_admin());

-- PLAN_CHANGES: super admin lê tudo (financeiro)
CREATE POLICY "Super admin can view plan_changes"
  ON public.plan_changes FOR SELECT TO authenticated
  USING (public.is_super_admin());

-- NOTIFICACOES_SISTEMA: super admin pode inserir/ler/atualizar tudo
CREATE POLICY "Super admin can insert notificacoes"
  ON public.notificacoes_sistema FOR INSERT TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin can view all notificacoes"
  ON public.notificacoes_sistema FOR SELECT TO authenticated
  USING (public.is_super_admin());