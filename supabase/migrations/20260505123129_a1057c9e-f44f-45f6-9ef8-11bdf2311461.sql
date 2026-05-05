
-- 1) Hide Mercado Pago secret token from client reads
REVOKE SELECT (mp_access_token) ON public.oficinas FROM authenticated, anon;

-- Helper RPC so the UI can know whether MP is configured (without leaking the token)
CREATE OR REPLACE FUNCTION public.get_mp_status(_oficina_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _tok text;
  _pub text;
BEGIN
  IF _oficina_id <> public.get_user_oficina_id() THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;
  SELECT mp_access_token, mp_public_key INTO _tok, _pub
    FROM public.oficinas WHERE id = _oficina_id;
  RETURN jsonb_build_object(
    'configured', _tok IS NOT NULL AND length(_tok) > 0,
    'mp_public_key', _pub
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_mp_status(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_mp_status(uuid) TO authenticated;

-- 2) Tighten os-fotos INSERT — only allow uploads into a folder belonging to the user's oficina OS
DROP POLICY IF EXISTS "Authenticated users can upload OS photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload os-fotos" ON storage.objects;

CREATE POLICY "Oficina members can upload to their os-fotos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'os-fotos'
  AND EXISTS (
    SELECT 1 FROM public.ordens_servico o
    WHERE o.id::text = (storage.foldername(name))[1]
      AND o.oficina_id = public.get_user_oficina_id()
  )
);

-- 3) Restrict avaliacoes SELECT — public site reads aggregates via SECURITY DEFINER RPC,
--    so anon does not need direct access to nome_cliente.
DROP POLICY IF EXISTS "Anyone can view avaliacoes" ON public.avaliacoes;

CREATE POLICY "Oficina members can view avaliacoes"
ON public.avaliacoes FOR SELECT TO authenticated
USING (oficina_id = public.get_user_oficina_id());
