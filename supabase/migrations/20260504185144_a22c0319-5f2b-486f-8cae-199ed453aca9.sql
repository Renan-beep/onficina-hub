-- Drop antigas (recém criadas, sem dados em produção)
DROP TABLE IF EXISTS public.movimentacoes_estoque CASCADE;
DROP TABLE IF EXISTS public.pedidos_compra CASCADE;
DROP TABLE IF EXISTS public.produtos_estoque CASCADE;
DROP TABLE IF EXISTS public.fornecedores CASCADE;
DROP FUNCTION IF EXISTS public.atualizar_estoque() CASCADE;
DROP SEQUENCE IF EXISTS public.pedidos_compra_numero_seq;

-- Fornecedores
CREATE TABLE public.fornecedores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  nome text NOT NULL,
  cnpj text,
  telefone text,
  email text,
  tipo text CHECK (tipo IN ('insumos','pecas','equipamentos','geral')) DEFAULT 'geral',
  observacoes text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fornecedores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fornecedores_select" ON public.fornecedores FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "fornecedores_insert" ON public.fornecedores FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "fornecedores_update" ON public.fornecedores FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "fornecedores_delete" ON public.fornecedores FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

-- Insumos
CREATE TABLE public.estoque_insumos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  nome text NOT NULL,
  codigo text,
  categoria text NOT NULL CHECK (categoria IN ('tinta_base','verniz','primer_selador','massa','catalisador','redutor','lixa','descartavel','outro_insumo')),
  unidade text NOT NULL CHECK (unidade IN ('L','kg','un','m','caixa','galao','frasco','rolo')),
  codigo_cor text,
  estoque_atual numeric NOT NULL DEFAULT 0,
  estoque_minimo numeric NOT NULL DEFAULT 0,
  custo_unitario numeric NOT NULL DEFAULT 0,
  validade date,
  lote text,
  localizacao text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.estoque_insumos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "insumos_select" ON public.estoque_insumos FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "insumos_insert" ON public.estoque_insumos FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "insumos_update" ON public.estoque_insumos FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "insumos_delete" ON public.estoque_insumos FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

-- Peças
CREATE TABLE public.estoque_pecas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  nome text NOT NULL,
  codigo text,
  codigo_fabricante text,
  categoria text NOT NULL CHECK (categoria IN ('lataria','para_choque','farol_lanterna','vidro','retrovisor','friso_moldura','motor_mecanica','outro_peca')),
  unidade text NOT NULL DEFAULT 'un',
  marca text,
  modelo_compativel text,
  estoque_atual numeric NOT NULL DEFAULT 0,
  estoque_minimo numeric NOT NULL DEFAULT 0,
  custo_unitario numeric NOT NULL DEFAULT 0,
  preco_venda numeric NOT NULL DEFAULT 0,
  localizacao text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.estoque_pecas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pecas_select" ON public.estoque_pecas FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "pecas_insert" ON public.estoque_pecas FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "pecas_update" ON public.estoque_pecas FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "pecas_delete" ON public.estoque_pecas FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

-- Equipamentos
CREATE TABLE public.estoque_equipamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  nome text NOT NULL,
  codigo_patrimonio text,
  categoria text NOT NULL CHECK (categoria IN ('pistola_pintura','politriz','lixadeira','compressor','maca_funilaria','solda','ferramenta_manual','equipamento_medicao','outro_equipamento')),
  marca text,
  modelo text,
  numero_serie text,
  estado text NOT NULL DEFAULT 'bom' CHECK (estado IN ('novo','bom','regular','manutencao','inativo')),
  data_aquisicao date,
  valor_aquisicao numeric NOT NULL DEFAULT 0,
  proxima_manutencao date,
  localizacao text,
  observacoes text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.estoque_equipamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "equip_select" ON public.estoque_equipamentos FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "equip_insert" ON public.estoque_equipamentos FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "equip_update" ON public.estoque_equipamentos FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "equip_delete" ON public.estoque_equipamentos FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

-- Movimentações
CREATE TABLE public.movimentacoes_estoque (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  tipo_estoque text NOT NULL CHECK (tipo_estoque IN ('insumo','peca')),
  produto_id uuid NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida','ajuste','perda')),
  quantidade numeric NOT NULL,
  custo_unitario numeric NOT NULL DEFAULT 0,
  preco_venda numeric NOT NULL DEFAULT 0,
  motivo text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.movimentacoes_estoque ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mov_select" ON public.movimentacoes_estoque FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "mov_insert" ON public.movimentacoes_estoque FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "mov_update" ON public.movimentacoes_estoque FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "mov_delete" ON public.movimentacoes_estoque FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

-- Manutenções
CREATE TABLE public.manutencoes_equipamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  equipamento_id uuid NOT NULL REFERENCES public.estoque_equipamentos(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('preventiva','corretiva','calibracao')),
  descricao text,
  custo numeric NOT NULL DEFAULT 0,
  data_manutencao date NOT NULL DEFAULT CURRENT_DATE,
  proxima_manutencao date,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.manutencoes_equipamento ENABLE ROW LEVEL SECURITY;
CREATE POLICY "manut_select" ON public.manutencoes_equipamento FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "manut_insert" ON public.manutencoes_equipamento FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "manut_update" ON public.manutencoes_equipamento FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "manut_delete" ON public.manutencoes_equipamento FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

-- Pedidos de compra
CREATE SEQUENCE public.pedidos_compra_numero_seq;
CREATE TABLE public.pedidos_compra (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  numero integer NOT NULL DEFAULT nextval('public.pedidos_compra_numero_seq'),
  tipo_estoque text CHECK (tipo_estoque IN ('insumo','peca','equipamento','misto')) DEFAULT 'misto',
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','enviado','parcial','recebido','cancelado')),
  itens jsonb NOT NULL DEFAULT '[]'::jsonb,
  valor_total numeric NOT NULL DEFAULT 0,
  data_pedido date NOT NULL DEFAULT CURRENT_DATE,
  data_recebimento date,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pedidos_compra ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ped_select" ON public.pedidos_compra FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "ped_insert" ON public.pedidos_compra FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "ped_update" ON public.pedidos_compra FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "ped_delete" ON public.pedidos_compra FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

-- Trigger atualizar estoque
CREATE OR REPLACE FUNCTION public.atualizar_estoque()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.tipo_estoque = 'insumo' THEN
    IF NEW.tipo = 'entrada' THEN
      UPDATE public.estoque_insumos SET estoque_atual = estoque_atual + NEW.quantidade WHERE id = NEW.produto_id;
    ELSIF NEW.tipo IN ('saida','perda') THEN
      UPDATE public.estoque_insumos SET estoque_atual = estoque_atual - NEW.quantidade WHERE id = NEW.produto_id;
    ELSIF NEW.tipo = 'ajuste' THEN
      UPDATE public.estoque_insumos SET estoque_atual = NEW.quantidade WHERE id = NEW.produto_id;
    END IF;
  ELSIF NEW.tipo_estoque = 'peca' THEN
    IF NEW.tipo = 'entrada' THEN
      UPDATE public.estoque_pecas SET estoque_atual = estoque_atual + NEW.quantidade WHERE id = NEW.produto_id;
    ELSIF NEW.tipo IN ('saida','perda') THEN
      UPDATE public.estoque_pecas SET estoque_atual = estoque_atual - NEW.quantidade WHERE id = NEW.produto_id;
    ELSIF NEW.tipo = 'ajuste' THEN
      UPDATE public.estoque_pecas SET estoque_atual = NEW.quantidade WHERE id = NEW.produto_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_atualizar_estoque
  AFTER INSERT ON public.movimentacoes_estoque
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_estoque();

-- Trigger manutenção
CREATE OR REPLACE FUNCTION public.atualizar_proxima_manutencao()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.proxima_manutencao IS NOT NULL THEN
    UPDATE public.estoque_equipamentos
      SET proxima_manutencao = NEW.proxima_manutencao,
          estado = CASE WHEN NEW.tipo = 'corretiva' THEN 'bom' ELSE estado END
      WHERE id = NEW.equipamento_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_manutencao
  AFTER INSERT ON public.manutencoes_equipamento
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_proxima_manutencao();