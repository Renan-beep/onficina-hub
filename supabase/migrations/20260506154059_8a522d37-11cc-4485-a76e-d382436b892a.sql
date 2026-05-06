
ALTER TABLE public.oficinas
  ADD COLUMN IF NOT EXISTS site_fotos jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS site_avaliacoes_exibidas uuid[] NOT NULL DEFAULT '{}';

CREATE OR REPLACE FUNCTION public.get_site_oficina_by_slug(_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _of record;
  _servicos jsonb;
  _avg numeric;
  _count int;
  _avaliacoes_exibidas jsonb;
BEGIN
  SELECT id, nome, slug, telefone, endereco, logo_url,
         landing_template, landing_ativo, landing_descricao,
         landing_servicos_exibidos, google_review_url,
         site_fotos, site_avaliacoes_exibidas
    INTO _of
  FROM public.oficinas
  WHERE slug = _slug AND landing_ativo = true;

  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', s.id, 'nome', s.nome, 'descricao', s.descricao, 'preco_base', s.preco_base
  )), '[]'::jsonb)
  INTO _servicos
  FROM public.servicos_catalogo s
  WHERE s.oficina_id = _of.id
    AND (
      jsonb_array_length(COALESCE(_of.landing_servicos_exibidos, '[]'::jsonb)) = 0
      OR _of.landing_servicos_exibidos ? s.id::text
    );

  SELECT COALESCE(avg(nota), 0)::numeric(3,2), count(*)::int
    INTO _avg, _count
  FROM public.avaliacoes WHERE oficina_id = _of.id;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', a.id,
    'nota', a.nota,
    'comentario', a.comentario,
    'nome_cliente', a.nome_cliente,
    'created_at', a.created_at
  ) ORDER BY a.created_at DESC), '[]'::jsonb)
  INTO _avaliacoes_exibidas
  FROM (
    SELECT id, nota, comentario, nome_cliente, created_at
    FROM public.avaliacoes
    WHERE oficina_id = _of.id
      AND id = ANY(COALESCE(_of.site_avaliacoes_exibidas, '{}'::uuid[]))
    ORDER BY created_at DESC
    LIMIT 6
  ) a;

  RETURN jsonb_build_object(
    'oficina', to_jsonb(_of),
    'servicos', _servicos,
    'avaliacoes', jsonb_build_object('media', _avg, 'total', _count),
    'avaliacoes_exibidas', _avaliacoes_exibidas
  );
END;
$function$;
