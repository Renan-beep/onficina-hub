
CREATE TABLE public.fornecedores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  nome text NOT NULL,
  cnpj text,
  telefone text,
  email text,
  categoria text CHECK (categoria IN ('tinta','abrasivo','quimico','funilaria','descartavel','peca','outro')),
  observacoes text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.produtos_estoque (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  nome text NOT NULL,
  codigo text,
  categoria text NOT NULL CHECK (categoria IN ('tinta_base','verniz','primer_selador','massa','catalisador','redutor','lixa','material_funilaria','descartavel','peca','outro')),
  unidade text NOT NULL CHECK (unidade IN ('L','kg','un','m','caixa','galao','frasco')),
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

CREATE TABLE public.movimentacoes_estoque (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  produto_id uuid NOT NULL REFERENCES public.produtos_estoque(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida','ajuste','perda')),
  quantidade numeric NOT NULL,
  custo_unitario numeric NOT NULL DEFAULT 0,
  motivo text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE IF NOT EXISTS public.pedidos_compra_numero_seq;

CREATE TABLE public.pedidos_compra (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  oficina_id uuid NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  numero integer NOT NULL DEFAULT nextval('public.pedidos_compra_numero_seq'),
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','enviado','parcial','recebido','cancelado')),
  itens jsonb NOT NULL DEFAULT '[]'::jsonb,
  valor_total numeric NOT NULL DEFAULT 0,
  data_pedido date NOT NULL DEFAULT CURRENT_DATE,
  data_recebimento date,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fornecedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produtos_estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacoes_estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos_compra ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fornecedores_select" ON public.fornecedores FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "fornecedores_insert" ON public.fornecedores FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "fornecedores_update" ON public.fornecedores FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "fornecedores_delete" ON public.fornecedores FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

CREATE POLICY "produtos_select" ON public.produtos_estoque FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "produtos_insert" ON public.produtos_estoque FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "produtos_update" ON public.produtos_estoque FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "produtos_delete" ON public.produtos_estoque FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

CREATE POLICY "mov_select" ON public.movimentacoes_estoque FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "mov_insert" ON public.movimentacoes_estoque FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "mov_update" ON public.movimentacoes_estoque FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "mov_delete" ON public.movimentacoes_estoque FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

CREATE POLICY "pedidos_select" ON public.pedidos_compra FOR SELECT TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "pedidos_insert" ON public.pedidos_compra FOR INSERT TO authenticated WITH CHECK (oficina_id = get_user_oficina_id());
CREATE POLICY "pedidos_update" ON public.pedidos_compra FOR UPDATE TO authenticated USING (oficina_id = get_user_oficina_id());
CREATE POLICY "pedidos_delete" ON public.pedidos_compra FOR DELETE TO authenticated USING (oficina_id = get_user_oficina_id());

CREATE INDEX idx_produtos_oficina ON public.produtos_estoque(oficina_id);
CREATE INDEX idx_produtos_fornecedor ON public.produtos_estoque(fornecedor_id);
CREATE INDEX idx_mov_produto ON public.movimentacoes_estoque(produto_id);
CREATE INDEX idx_mov_oficina ON public.movimentacoes_estoque(oficina_id);
CREATE INDEX idx_pedidos_oficina ON public.pedidos_compra(oficina_id);
CREATE INDEX idx_fornecedores_oficina ON public.fornecedores(oficina_id);

CREATE OR REPLACE FUNCTION public.atualizar_estoque()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.tipo = 'entrada' THEN
    UPDATE public.produtos_estoque SET estoque_atual = estoque_atual + NEW.quantidade WHERE id = NEW.produto_id;
  ELSIF NEW.tipo IN ('saida','perda') THEN
    UPDATE public.produtos_estoque SET estoque_atual = estoque_atual - NEW.quantidade WHERE id = NEW.produto_id;
  ELSIF NEW.tipo = 'ajuste' THEN
    UPDATE public.produtos_estoque SET estoque_atual = NEW.quantidade WHERE id = NEW.produto_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_atualizar_estoque
  AFTER INSERT ON public.movimentacoes_estoque
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_estoque();
