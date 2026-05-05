
-- 1) financeiro_lancamentos: restrict to donos
DROP POLICY IF EXISTS "Oficina members can view lancamentos" ON public.financeiro_lancamentos;
DROP POLICY IF EXISTS "Oficina members can insert lancamentos" ON public.financeiro_lancamentos;
DROP POLICY IF EXISTS "Oficina members can update lancamentos" ON public.financeiro_lancamentos;
DROP POLICY IF EXISTS "Oficina members can delete lancamentos" ON public.financeiro_lancamentos;

CREATE POLICY "Donos can view lancamentos" ON public.financeiro_lancamentos
  FOR SELECT TO authenticated
  USING (oficina_id = public.get_user_oficina_id() AND public.get_user_role() = 'dono');

CREATE POLICY "Donos can insert lancamentos" ON public.financeiro_lancamentos
  FOR INSERT TO authenticated
  WITH CHECK (oficina_id = public.get_user_oficina_id() AND public.get_user_role() = 'dono');

CREATE POLICY "Donos can update lancamentos" ON public.financeiro_lancamentos
  FOR UPDATE TO authenticated
  USING (oficina_id = public.get_user_oficina_id() AND public.get_user_role() = 'dono');

CREATE POLICY "Donos can delete lancamentos" ON public.financeiro_lancamentos
  FOR DELETE TO authenticated
  USING (oficina_id = public.get_user_oficina_id() AND public.get_user_role() = 'dono');

-- Note: webhooks (mp-webhook, payments-webhook) insert via service_role which bypasses RLS.

-- 2) oficinas: tighten INSERT — also block if user already owns an oficina
DROP POLICY IF EXISTS "Users can create their own oficina" ON public.oficinas;
CREATE POLICY "Users can create their own oficina" ON public.oficinas
  FOR INSERT TO authenticated
  WITH CHECK (
    auth_user_id = auth.uid()
    AND NOT EXISTS (SELECT 1 FROM public.oficinas o WHERE o.auth_user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.usuarios_oficina u WHERE u.user_id = auth.uid() AND u.ativo = true)
  );

-- 3) Storage: explicit UPDATE policy for os-fotos
DROP POLICY IF EXISTS "Oficina members can update os-fotos" ON storage.objects;
CREATE POLICY "Oficina members can update os-fotos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'os-fotos'
    AND EXISTS (
      SELECT 1 FROM public.ordens_servico o
      WHERE o.id::text = (storage.foldername(name))[1]
        AND o.oficina_id = public.get_user_oficina_id()
    )
  )
  WITH CHECK (
    bucket_id = 'os-fotos'
    AND EXISTS (
      SELECT 1 FROM public.ordens_servico o
      WHERE o.id::text = (storage.foldername(name))[1]
        AND o.oficina_id = public.get_user_oficina_id()
    )
  );

-- 4) Realtime authorization: scope channel reads to the user's own oficina.
-- Channels must be named "oficina:{oficina_id}" for live updates.
DROP POLICY IF EXISTS "Users can subscribe to their oficina channel" ON realtime.messages;
CREATE POLICY "Users can subscribe to their oficina channel" ON realtime.messages
  FOR SELECT TO authenticated
  USING (
    realtime.topic() = 'oficina:' || public.get_user_oficina_id()::text
  );
