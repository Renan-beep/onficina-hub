CREATE OR REPLACE FUNCTION public.get_os_publica(_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _os record;
  _cliente jsonb;
  _veiculo jsonb;
  _servicos jsonb;
  _movs jsonb;
BEGIN
  SELECT id, oficina_id, stage, valor_total, cliente_id, veiculo_id,
         pagamento_confirmado, pagamento_confirmado_em, mp_payment_link,
         created_at, updated_at, prazo_estimado, km_inicial, km_final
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

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'descricao', m.descricao,
    'created_at', m.created_at,
    'stage_anterior', m.stage_anterior,
    'stage_novo', m.stage_novo
  ) ORDER BY m.created_at), '[]'::jsonb) INTO _movs
  FROM public.os_movimentacoes m WHERE m.os_id = _os.id;

  RETURN jsonb_build_object(
    'id', _os.id,
    'oficina_id', _os.oficina_id,
    'stage', _os.stage,
    'valor_total', _os.valor_total,
    'pagamento_confirmado', _os.pagamento_confirmado,
    'pagamento_confirmado_em', _os.pagamento_confirmado_em,
    'mp_payment_link', _os.mp_payment_link,
    'prazo_estimado', _os.prazo_estimado,
    'km_inicial', _os.km_inicial,
    'km_final', _os.km_final,
    'clientes', _cliente,
    'veiculos', _veiculo,
    'os_servicos', _servicos,
    'os_movimentacoes', _movs
  );
END;
$function$;