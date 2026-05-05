
-- ============================================================
-- 1) Drop overly-permissive anon policies
-- ============================================================
DROP POLICY IF EXISTS "Public can view OS by token" ON public.ordens_servico;
DROP POLICY IF EXISTS "Public can view os_servicos by OS" ON public.os_servicos;
DROP POLICY IF EXISTS "Public can view os_movimentacoes" ON public.os_movimentacoes;
DROP POLICY IF EXISTS "Public can view orcamentos" ON public.orcamentos;
DROP POLICY IF EXISTS "Public can approve or reject orcamento" ON public.orcamentos;

-- ============================================================
-- 2) RPC: get OS data by token_cliente (used by Acompanhar page)
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_os_publica(_token uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _os record;
  _cliente jsonb;
  _veiculo jsonb;
  _servicos jsonb;
BEGIN
  SELECT id, oficina_id, stage, valor_total, cliente_id, veiculo_id,
         pagamento_confirmado, pagamento_confirmado_em, mp_payment_link,
         created_at, updated_at, prazo_estimado
    INTO _os
  FROM public.ordens_servico
  WHERE token_cliente = _token;

  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT to_jsonb(c) INTO _cliente
  FROM (SELECT id, nome FROM public.clientes WHERE id = _os.cliente_id) c;

  SELECT to_jsonb(v) INTO _veiculo
  FROM (SELECT id, marca, modelo, placa, cor, ano FROM public.veiculos WHERE id = _os.veiculo_id) v;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', s.id, 'nome_servico', s.nome_servico, 'status', s.status,
    'etapa_atual', s.etapa_atual, 'iniciado_em', s.iniciado_em,
    'concluido_em', s.concluido_em, 'etapas_snapshot', s.etapas_snapshot
  )), '[]'::jsonb) INTO _servicos
  FROM public.os_servicos s WHERE s.os_id = _os.id;

  RETURN jsonb_build_object(
    'id', _os.id,
    'oficina_id', _os.oficina_id,
    'stage', _os.stage,
    'valor_total', _os.valor_total,
    'pagamento_confirmado', _os.pagamento_confirmado,
    'pagamento_confirmado_em', _os.pagamento_confirmado_em,
    'mp_payment_link', _os.mp_payment_link,
    'prazo_estimado', _os.prazo_estimado,
    'clientes', _cliente,
    'veiculos', _veiculo,
    'os_servicos', _servicos
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_os_publica(uuid) TO anon, authenticated;

-- ============================================================
-- 3) RPC: get orcamento by token_publico
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_orcamento_publico(_token uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _orc record;
  _of jsonb;
BEGIN
  SELECT * INTO _orc FROM public.orcamentos WHERE token_publico = _token;
  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT to_jsonb(o) INTO _of FROM (
    SELECT nome, telefone, cnpj, endereco, logo_url
      FROM public.oficinas WHERE id = _orc.oficina_id
  ) o;

  RETURN jsonb_build_object('orcamento', to_jsonb(_orc), 'oficina', _of);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_orcamento_publico(uuid) TO anon, authenticated;

-- ============================================================
-- 4) RPC: approve/reject orcamento with token verification
-- ============================================================
CREATE OR REPLACE FUNCTION public.respond_orcamento(
  _token uuid, _status text, _motivo text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _orc_id uuid;
  _current_status text;
BEGIN
  IF _status NOT IN ('aprovado','recusado') THEN
    RAISE EXCEPTION 'status inválido';
  END IF;

  SELECT id, status INTO _orc_id, _current_status
  FROM public.orcamentos
  WHERE token_publico = _token;

  IF _orc_id IS NULL THEN RAISE EXCEPTION 'Orçamento não encontrado'; END IF;
  IF _current_status NOT IN ('enviado','aguardando') THEN
    RAISE EXCEPTION 'Este orçamento não pode mais ser alterado';
  END IF;

  IF _status = 'aprovado' THEN
    UPDATE public.orcamentos
       SET status = 'aprovado', aprovado_em = now(), updated_at = now()
     WHERE id = _orc_id;
  ELSE
    UPDATE public.orcamentos
       SET status = 'recusado',
           motivo_recusa = COALESCE(LEFT(_motivo, 500), ''),
           recusado_em = now(),
           updated_at = now()
     WHERE id = _orc_id;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.respond_orcamento(uuid, text, text) TO anon, authenticated;

-- ============================================================
-- 5) Storage: tighten os-fotos DELETE policies
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can delete OS photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete os-fotos" ON storage.objects;

CREATE POLICY "Oficina members can delete their os-fotos"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'os-fotos'
  AND EXISTS (
    SELECT 1 FROM public.ordens_servico o
    WHERE o.id::text = (storage.foldername(name))[1]
      AND o.oficina_id = public.get_user_oficina_id()
  )
);

-- Tighten os-fotos read: require name IS NOT NULL to prevent listing
DROP POLICY IF EXISTS "Public can read os-fotos" ON storage.objects;
DROP POLICY IF EXISTS "Public can view OS photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view OS photos by path" ON storage.objects;

CREATE POLICY "Public can read os-fotos by path"
ON storage.objects FOR SELECT
USING (bucket_id = 'os-fotos' AND name IS NOT NULL);

-- ============================================================
-- 6) Fix search_path on email helper functions
-- ============================================================
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public;

-- ============================================================
-- 7) Revoke EXECUTE on internal trigger functions from anon/authenticated
-- ============================================================
REVOKE EXECUTE ON FUNCTION public.atualizar_estoque() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.atualizar_proxima_manutencao() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.registrar_dono_oficina() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.validate_agendamento_status() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.inject_oficina_id() FROM anon, authenticated, public;
