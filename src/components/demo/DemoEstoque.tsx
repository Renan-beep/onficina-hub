import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Package, MoreHorizontal, Plus, Trash2, Phone, Mail,
  TrendingUp, TrendingDown, Settings2, History, Pencil,
} from "lucide-react";

// ─── Constantes ─────────────────────────────────────────
const CATEGORIA_PRODUTO_LABELS: Record<string, string> = {
  tinta_base: "Tinta base",
  verniz: "Verniz",
  primer_selador: "Primer / Selador",
  massa: "Massa",
  catalisador: "Catalisador",
  redutor: "Redutor",
  lixa: "Lixa",
  material_funilaria: "Material de funilaria",
  descartavel: "Descartável",
  peca: "Peça",
  outro: "Outro",
};
const CATEGORIAS_PRODUTO = Object.keys(CATEGORIA_PRODUTO_LABELS);
const CATEGORIAS_COM_COR = ["tinta_base", "verniz"];
const CATEGORIAS_COM_VALIDADE = ["tinta_base", "verniz", "primer_selador", "catalisador", "redutor"];
const UNIDADES = ["L", "kg", "un", "m", "caixa", "galao", "frasco"];
const UNIDADE_LABEL: Record<string, string> = {
  L: "Litro (L)", kg: "Quilo (kg)", un: "Unidade", m: "Metro (m)",
  caixa: "Caixa", galao: "Galão", frasco: "Frasco",
};

const CATEGORIA_FORN_LABELS: Record<string, string> = {
  tinta: "Tinta", abrasivo: "Abrasivo", quimico: "Químico",
  funilaria: "Funilaria", descartavel: "Descartável",
  peca: "Peça", outro: "Outro",
};
const CATEGORIAS_FORN = Object.keys(CATEGORIA_FORN_LABELS);

// ─── Tipos ──────────────────────────────────────────────
type Produto = {
  id: string; nome: string; codigo: string | null; categoria: string;
  unidade: string; codigo_cor: string | null;
  estoque_atual: number; estoque_minimo: number; custo_unitario: number;
  validade: string | null; lote: string | null; localizacao: string | null;
  fornecedor_id: string | null; ativo: boolean;
};
type Fornecedor = {
  id: string; nome: string; cnpj: string | null; telefone: string | null;
  email: string | null; categoria: string | null; observacoes: string | null;
  ativo: boolean;
};
type Movimentacao = {
  id: string; produto_id: string; tipo: "entrada" | "saida" | "ajuste" | "perda";
  quantidade: number; custo_unitario: number; motivo: string | null;
  created_at: string;
};
type Pedido = {
  id: string; numero: number; fornecedor_id: string | null; status: string;
  itens: any[]; valor_total: number; data_pedido: string;
  data_recebimento: string | null; observacoes: string | null; created_at: string;
};

// ─── Helpers ────────────────────────────────────────────
const fmtBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (s: string | null) => {
  if (!s) return "—";
  const d = new Date(s.length === 10 ? s + "T00:00:00" : s);
  return d.toLocaleDateString("pt-BR");
};
const fmtDateTime = (s: string) =>
  new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

// ─────────────────────────────────────────────────────────
const DemoEstoque = () => {
  const { oficina_id } = useAuth();
  const [tab, setTab] = useState("estoque");

  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [movs, setMovs] = useState<Movimentacao[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = async () => {
    if (!oficina_id) return;
    const [p, f, m, pc] = await Promise.all([
      supabase.from("produtos_estoque").select("*").eq("oficina_id", oficina_id).order("nome"),
      supabase.from("fornecedores").select("*").eq("oficina_id", oficina_id).order("nome"),
      supabase.from("movimentacoes_estoque").select("*").eq("oficina_id", oficina_id).order("created_at", { ascending: false }),
      supabase.from("pedidos_compra").select("*").eq("oficina_id", oficina_id).order("created_at", { ascending: false }),
    ]);
    setProdutos((p.data as any) || []);
    setFornecedores((f.data as any) || []);
    setMovs((m.data as any) || []);
    setPedidos((pc.data as any) || []);
    setLoading(false);
  };

  useEffect(() => { reload(); /* eslint-disable-next-line */ }, [oficina_id]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Estoque</h1>
          <p className="text-sm text-muted-foreground">
            Controle de produtos, fornecedores, movimentações e pedidos de compra.
          </p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="estoque">Estoque</TabsTrigger>
          <TabsTrigger value="fornecedores">Fornecedores</TabsTrigger>
          <TabsTrigger value="movimentacoes">Movimentações</TabsTrigger>
          <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
        </TabsList>

        <TabsContent value="estoque" className="mt-4">
          <AbaEstoque produtos={produtos} fornecedores={fornecedores} movs={movs}
            loading={loading} oficinaId={oficina_id || ""} reload={reload} />
        </TabsContent>
        <TabsContent value="fornecedores" className="mt-4">
          <AbaFornecedores fornecedores={fornecedores} produtos={produtos} pedidos={pedidos}
            oficinaId={oficina_id || ""} reload={reload} />
        </TabsContent>
        <TabsContent value="movimentacoes" className="mt-4">
          <AbaMovimentacoes movs={movs} produtos={produtos} />
        </TabsContent>
        <TabsContent value="pedidos" className="mt-4">
          <AbaPedidos pedidos={pedidos} fornecedores={fornecedores} produtos={produtos}
            oficinaId={oficina_id || ""} reload={reload} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// ABA 1 — ESTOQUE
// ═══════════════════════════════════════════════════════════
const AbaEstoque = ({
  produtos, fornecedores, movs, loading, oficinaId, reload,
}: {
  produtos: Produto[]; fornecedores: Fornecedor[]; movs: Movimentacao[];
  loading: boolean; oficinaId: string; reload: () => Promise<void>;
}) => {
  const [busca, setBusca] = useState("");
  const [catFiltro, setCatFiltro] = useState<string>("todas");
  const [soCriticos, setSoCriticos] = useState(false);

  const ativos = produtos.filter((p) => p.ativo);

  const itensCriticos = ativos.filter((p) => Number(p.estoque_atual) <= Number(p.estoque_minimo)).length;
  const valorTotal = ativos.reduce((acc, p) => acc + Number(p.estoque_atual) * Number(p.custo_unitario), 0);
  const vencendo = ativos.filter((p) => {
    if (!p.validade) return false;
    const v = new Date(p.validade + "T00:00:00").getTime();
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const limite = hoje.getTime() + 30 * 86400000;
    return v >= hoje.getTime() && v <= limite;
  }).length;

  const filtrados = useMemo(() => {
    return ativos.filter((p) => {
      if (catFiltro !== "todas" && p.categoria !== catFiltro) return false;
      if (soCriticos && Number(p.estoque_atual) > Number(p.estoque_minimo)) return false;
      if (busca) {
        const q = busca.toLowerCase();
        if (!p.nome.toLowerCase().includes(q) && !(p.codigo || "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [ativos, busca, catFiltro, soCriticos]);

  const [novoOpen, setNovoOpen] = useState(false);
  const [editProd, setEditProd] = useState<Produto | null>(null);
  const [movProd, setMovProd] = useState<{ p: Produto; tipo: "entrada" | "saida" | "ajuste" } | null>(null);
  const [histProd, setHistProd] = useState<Produto | null>(null);
  const [desativarProd, setDesativarProd] = useState<Produto | null>(null);

  const desativar = async () => {
    if (!desativarProd) return;
    const { error } = await supabase.from("produtos_estoque").update({ ativo: false }).eq("id", desativarProd.id);
    if (error) toast.error(error.message); else { toast.success("Produto desativado"); await reload(); }
    setDesativarProd(null);
  };

  const fornecedorNome = (id: string | null) =>
    fornecedores.find((f) => f.id === id)?.nome || "—";

  const statusBadge = (p: Produto) => {
    const at = Number(p.estoque_atual), mi = Number(p.estoque_minimo);
    if (at === 0) return <Badge variant="destructive">Zerado</Badge>;
    if (at <= mi) return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40">Crítico</Badge>;
    return <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40">OK</Badge>;
  };

  const validadeBadge = (p: Produto) => {
    if (!p.validade) return null;
    const v = new Date(p.validade + "T00:00:00").getTime();
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    if (v < hoje.getTime()) return <Badge variant="destructive" className="ml-1">Vencido</Badge>;
    if (v <= hoje.getTime() + 30 * 86400000)
      return <Badge className="ml-1 bg-amber-500/20 text-amber-300 border-amber-500/40">Vence em breve</Badge>;
    return null;
  };

  if (loading) return <div className="text-center text-muted-foreground py-8">Carregando…</div>;

  if (ativos.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-12 text-center">
        <Package className="mx-auto h-12 w-12 text-muted-foreground" />
        <p className="mt-3 text-foreground font-medium">
          Cadastre seus produtos para começar o controle de estoque.
        </p>
        <Button className="mt-4" onClick={() => setNovoOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Primeiro produto
        </Button>
        {novoOpen && (
          <ProdutoFormDialog open={novoOpen} onOpenChange={setNovoOpen}
            fornecedores={fornecedores} oficinaId={oficinaId} onSaved={reload} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid gap-3 md:grid-cols-3">
        <KPI label="Itens críticos" value={String(itensCriticos)} alert={itensCriticos > 0} />
        <KPI label="Valor em estoque" value={fmtBRL(valorTotal)} />
        <KPI label="Vencendo em 30 dias" value={String(vencendo)} alert={vencendo > 0} />
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <Input className="max-w-xs" placeholder="Buscar por nome ou código…"
          value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Select value={catFiltro} onValueChange={setCatFiltro}>
          <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas categorias</SelectItem>
            {CATEGORIAS_PRODUTO.map((c) => (
              <SelectItem key={c} value={c}>{CATEGORIA_PRODUTO_LABELS[c]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2 ml-auto">
          <div className="flex items-center gap-2 mr-2">
            <Switch id="so-criticos" checked={soCriticos} onCheckedChange={setSoCriticos} />
            <Label htmlFor="so-criticos" className="text-sm">Só críticos</Label>
          </div>
          <Button onClick={() => setNovoOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Novo produto
          </Button>
        </div>
      </div>

      {/* Tabela */}
      <div className="rounded-xl border border-border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Unid.</TableHead>
              <TableHead className="text-right">Estoque</TableHead>
              <TableHead className="text-right">Mínimo</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Custo unit.</TableHead>
              <TableHead>Fornecedor</TableHead>
              <TableHead className="w-[40px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">
                  {p.nome}
                  {p.codigo && <span className="text-xs text-muted-foreground ml-1">({p.codigo})</span>}
                  {p.codigo_cor && <span className="text-xs text-muted-foreground ml-1">cor: {p.codigo_cor}</span>}
                </TableCell>
                <TableCell className="text-sm">{CATEGORIA_PRODUTO_LABELS[p.categoria] || p.categoria}</TableCell>
                <TableCell className="text-sm">{p.unidade}</TableCell>
                <TableCell className="text-right">{Number(p.estoque_atual)}</TableCell>
                <TableCell className="text-right text-muted-foreground">{Number(p.estoque_minimo)}</TableCell>
                <TableCell>{statusBadge(p)}{validadeBadge(p)}</TableCell>
                <TableCell className="text-right">{fmtBRL(Number(p.custo_unitario))}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{fornecedorNome(p.fornecedor_id)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setMovProd({ p, tipo: "entrada" })}>
                        <TrendingUp className="h-4 w-4 mr-2" /> Registrar entrada
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setMovProd({ p, tipo: "saida" })}>
                        <TrendingDown className="h-4 w-4 mr-2" /> Registrar saída
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setMovProd({ p, tipo: "ajuste" })}>
                        <Settings2 className="h-4 w-4 mr-2" /> Ajuste de inventário
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setHistProd(p)}>
                        <History className="h-4 w-4 mr-2" /> Ver histórico
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setEditProd(p)}>
                        <Pencil className="h-4 w-4 mr-2" /> Editar produto
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => setDesativarProd(p)}>
                        <Trash2 className="h-4 w-4 mr-2" /> Desativar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {filtrados.length === 0 && (
              <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                Nenhum produto encontrado.
              </TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {novoOpen && (
        <ProdutoFormDialog open={novoOpen} onOpenChange={setNovoOpen}
          fornecedores={fornecedores} oficinaId={oficinaId} onSaved={reload} />
      )}
      {editProd && (
        <ProdutoFormDialog open onOpenChange={(o) => !o && setEditProd(null)}
          fornecedores={fornecedores} oficinaId={oficinaId} onSaved={reload} produto={editProd} />
      )}
      {movProd && (
        <MovimentacaoDialog produto={movProd.p} tipo={movProd.tipo}
          oficinaId={oficinaId} onClose={() => setMovProd(null)} onSaved={reload} />
      )}
      {histProd && (
        <HistoricoSheet produto={histProd} movs={movs.filter((m) => m.produto_id === histProd.id)}
          onClose={() => setHistProd(null)} />
      )}
      <AlertDialog open={!!desativarProd} onOpenChange={(o) => !o && setDesativarProd(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar produto?</AlertDialogTitle>
            <AlertDialogDescription>
              "{desativarProd?.nome}" será ocultado da listagem. O histórico de movimentações é preservado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={desativar}>Desativar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const KPI = ({ label, value, alert }: { label: string; value: string; alert?: boolean }) => (
  <div className="rounded-xl border border-border bg-card p-4">
    <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
    <div className={`mt-2 text-2xl font-bold ${alert ? "text-destructive" : "text-foreground"}`}>{value}</div>
  </div>
);

// ─── Form de produto ────────────────────────────────────
const ProdutoFormDialog = ({
  open, onOpenChange, fornecedores, oficinaId, onSaved, produto,
}: {
  open: boolean; onOpenChange: (o: boolean) => void;
  fornecedores: Fornecedor[]; oficinaId: string;
  onSaved: () => Promise<void>; produto?: Produto;
}) => {
  const [form, setForm] = useState({
    nome: produto?.nome || "",
    categoria: produto?.categoria || "",
    unidade: produto?.unidade || "",
    fornecedor_id: produto?.fornecedor_id || "",
    codigo: produto?.codigo || "",
    codigo_cor: produto?.codigo_cor || "",
    estoque_atual: produto ? String(produto.estoque_atual) : "0",
    estoque_minimo: produto ? String(produto.estoque_minimo) : "0",
    custo_unitario: produto ? String(produto.custo_unitario) : "0",
    validade: produto?.validade || "",
    lote: produto?.lote || "",
    localizacao: produto?.localizacao || "",
  });
  const [saving, setSaving] = useState(false);

  const showCor = CATEGORIAS_COM_COR.includes(form.categoria);
  const showValidade = CATEGORIAS_COM_VALIDADE.includes(form.categoria);

  const submit = async () => {
    if (!form.nome.trim() || !form.categoria || !form.unidade) {
      toast.error("Preencha nome, categoria e unidade"); return;
    }
    setSaving(true);
    const payload: any = {
      oficina_id: oficinaId,
      nome: form.nome.trim(),
      categoria: form.categoria,
      unidade: form.unidade,
      fornecedor_id: form.fornecedor_id || null,
      codigo: form.codigo || null,
      codigo_cor: showCor ? (form.codigo_cor || null) : null,
      estoque_minimo: Number(form.estoque_minimo) || 0,
      custo_unitario: Number(form.custo_unitario) || 0,
      validade: showValidade && form.validade ? form.validade : null,
      lote: form.lote || null,
      localizacao: form.localizacao || null,
    };
    if (!produto) payload.estoque_atual = Number(form.estoque_atual) || 0;

    const { error } = produto
      ? await supabase.from("produtos_estoque").update(payload).eq("id", produto.id)
      : await supabase.from("produtos_estoque").insert(payload);

    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(produto ? "Produto atualizado" : "Produto cadastrado");
    onOpenChange(false);
    await onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{produto ? "Editar produto" : "Novo produto"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label>Nome *</Label>
            <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </div>
          <div>
            <Label>Categoria *</Label>
            <Select value={form.categoria} onValueChange={(v) => setForm({ ...form, categoria: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {CATEGORIAS_PRODUTO.map((c) => (
                  <SelectItem key={c} value={c}>{CATEGORIA_PRODUTO_LABELS[c]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Unidade *</Label>
            <Select value={form.unidade} onValueChange={(v) => setForm({ ...form, unidade: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {UNIDADES.map((u) => (
                  <SelectItem key={u} value={u}>{UNIDADE_LABEL[u]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Fornecedor</Label>
            <Select value={form.fornecedor_id || "none"} onValueChange={(v) => setForm({ ...form, fornecedor_id: v === "none" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— Nenhum —</SelectItem>
                {fornecedores.filter((f) => f.ativo).map((f) => (
                  <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Código interno</Label>
            <Input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} />
          </div>
          {showCor && (
            <div className="sm:col-span-2">
              <Label>Código de cor</Label>
              <Input value={form.codigo_cor} onChange={(e) => setForm({ ...form, codigo_cor: e.target.value })} placeholder="ex: 8L7 prata" />
            </div>
          )}
          {!produto && (
            <div>
              <Label>Estoque inicial</Label>
              <Input type="number" step="0.01" value={form.estoque_atual}
                onChange={(e) => setForm({ ...form, estoque_atual: e.target.value })} />
            </div>
          )}
          <div>
            <Label title="Quando chegar nesse valor você recebe alerta">Estoque mínimo</Label>
            <Input type="number" step="0.01" value={form.estoque_minimo}
              onChange={(e) => setForm({ ...form, estoque_minimo: e.target.value })} />
          </div>
          <div>
            <Label>Custo unitário (R$)</Label>
            <Input type="number" step="0.01" value={form.custo_unitario}
              onChange={(e) => setForm({ ...form, custo_unitario: e.target.value })} />
          </div>
          {showValidade && (
            <div>
              <Label>Validade</Label>
              <Input type="date" value={form.validade}
                onChange={(e) => setForm({ ...form, validade: e.target.value })} />
            </div>
          )}
          <div>
            <Label>Lote</Label>
            <Input value={form.lote} onChange={(e) => setForm({ ...form, lote: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Localização na oficina</Label>
            <Input value={form.localizacao} placeholder="ex: Prateleira A3, Câmara fria"
              onChange={(e) => setForm({ ...form, localizacao: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ─── Movimentação ───────────────────────────────────────
const MovimentacaoDialog = ({
  produto, tipo, oficinaId, onClose, onSaved,
}: {
  produto: Produto; tipo: "entrada" | "saida" | "ajuste";
  oficinaId: string; onClose: () => void; onSaved: () => Promise<void>;
}) => {
  const [qtd, setQtd] = useState("");
  const [custo, setCusto] = useState(String(produto.custo_unitario));
  const [lote, setLote] = useState("");
  const [motivo, setMotivo] = useState("");
  const [motivoSaida, setMotivoSaida] = useState("Uso em serviço");
  const [saving, setSaving] = useState(false);

  const titulo = tipo === "entrada" ? "Registrar entrada"
    : tipo === "saida" ? "Registrar saída" : "Ajuste de inventário";

  const submit = async () => {
    const q = Number(qtd);
    if (!qtd || isNaN(q) || q < 0) { toast.error("Quantidade inválida"); return; }
    if (tipo === "entrada" && q <= 0) { toast.error("Quantidade deve ser positiva"); return; }
    if (tipo === "saida" && q > Number(produto.estoque_atual)) {
      toast.error("Quantidade maior que o estoque disponível"); return;
    }

    let tipoFinal: "entrada" | "saida" | "ajuste" | "perda" = tipo;
    let motivoFinal = motivo;
    if (tipo === "saida") {
      motivoFinal = `${motivoSaida}${motivo ? " — " + motivo : ""}`;
      if (motivoSaida === "Perda/Quebra" || motivoSaida === "Vencimento") tipoFinal = "perda";
    } else if (tipo === "entrada" && lote) {
      motivoFinal = `${motivo || "Compra"} (lote ${lote})`;
    }

    setSaving(true);
    const { error } = await supabase.from("movimentacoes_estoque").insert({
      oficina_id: oficinaId,
      produto_id: produto.id,
      tipo: tipoFinal,
      quantidade: q,
      custo_unitario: Number(custo) || 0,
      motivo: motivoFinal || null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(tipo === "entrada" ? "Entrada registrada!"
      : tipo === "saida" ? "Saída registrada!" : "Ajuste registrado!");
    onClose();
    await onSaved();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{produto.nome} — estoque atual: {Number(produto.estoque_atual)} {produto.unidade}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>{tipo === "ajuste" ? "Quantidade real em estoque" : "Quantidade"}</Label>
            <Input type="number" step="0.01" value={qtd} onChange={(e) => setQtd(e.target.value)} autoFocus />
            {tipo === "ajuste" && qtd && (
              <p className="text-xs text-muted-foreground mt-1">
                Diferença: {(Number(qtd) - Number(produto.estoque_atual)).toFixed(2)} {produto.unidade}
              </p>
            )}
          </div>
          {tipo === "entrada" && (
            <>
              <div>
                <Label>Custo unitário (R$)</Label>
                <Input type="number" step="0.01" value={custo} onChange={(e) => setCusto(e.target.value)} />
              </div>
              <div>
                <Label>Lote (opcional)</Label>
                <Input value={lote} onChange={(e) => setLote(e.target.value)} />
              </div>
              <div>
                <Label>Motivo</Label>
                <Input value={motivo} placeholder="ex: Compra NF 1234" onChange={(e) => setMotivo(e.target.value)} />
              </div>
            </>
          )}
          {tipo === "saida" && (
            <>
              <div>
                <Label>Motivo</Label>
                <Select value={motivoSaida} onValueChange={setMotivoSaida}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Uso em serviço">Uso em serviço</SelectItem>
                    <SelectItem value="Perda/Quebra">Perda/Quebra</SelectItem>
                    <SelectItem value="Vencimento">Vencimento</SelectItem>
                    <SelectItem value="Outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Detalhes (opcional)</Label>
                <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} />
              </div>
            </>
          )}
          {tipo === "ajuste" && (
            <div>
              <Label>Motivo</Label>
              <Input value={motivo} placeholder="ex: Inventário mensal" onChange={(e) => setMotivo(e.target.value)} />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Salvando…" : "Confirmar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ─── Histórico ──────────────────────────────────────────
const HistoricoSheet = ({
  produto, movs, onClose,
}: { produto: Produto; movs: Movimentacao[]; onClose: () => void }) => {
  const tipoBadge = (t: string) => {
    const map: Record<string, string> = {
      entrada: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      saida: "bg-red-500/20 text-red-300 border-red-500/40",
      ajuste: "bg-blue-500/20 text-blue-300 border-blue-500/40",
      perda: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    };
    return <Badge className={map[t]}>{t}</Badge>;
  };

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{produto.nome}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-2">
          {movs.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma movimentação registrada.</p>
          )}
          {movs.map((m) => (
            <div key={m.id} className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{fmtDateTime(m.created_at)}</span>
                {tipoBadge(m.tipo)}
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span>Qtd: <strong>{Number(m.quantidade)}</strong> {produto.unidade}</span>
                <span className="text-muted-foreground">{fmtBRL(Number(m.custo_unitario))}</span>
              </div>
              {m.motivo && <p className="mt-1 text-xs text-muted-foreground">{m.motivo}</p>}
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};

// ═══════════════════════════════════════════════════════════
// ABA 2 — FORNECEDORES
// ═══════════════════════════════════════════════════════════
const AbaFornecedores = ({
  fornecedores, produtos, pedidos, oficinaId, reload,
}: {
  fornecedores: Fornecedor[]; produtos: Produto[]; pedidos: Pedido[];
  oficinaId: string; reload: () => Promise<void>;
}) => {
  const [busca, setBusca] = useState("");
  const [novoOpen, setNovoOpen] = useState(false);
  const [editF, setEditF] = useState<Fornecedor | null>(null);
  const [verF, setVerF] = useState<Fornecedor | null>(null);
  const [toggleF, setToggleF] = useState<Fornecedor | null>(null);

  const filtrados = fornecedores.filter((f) => {
    if (!busca) return true;
    const q = busca.toLowerCase();
    return f.nome.toLowerCase().includes(q) || (f.cnpj || "").toLowerCase().includes(q);
  });

  const countProd = (id: string) => produtos.filter((p) => p.fornecedor_id === id && p.ativo).length;

  const toggleAtivo = async () => {
    if (!toggleF) return;
    const { error } = await supabase.from("fornecedores").update({ ativo: !toggleF.ativo }).eq("id", toggleF.id);
    if (error) toast.error(error.message); else { toast.success(toggleF.ativo ? "Fornecedor desativado" : "Fornecedor reativado"); await reload(); }
    setToggleF(null);
  };

  if (fornecedores.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-12 text-center">
        <Package className="mx-auto h-12 w-12 text-muted-foreground" />
        <p className="mt-3 text-foreground font-medium">Cadastre seus fornecedores para agilizar pedidos de compra.</p>
        <Button className="mt-4" onClick={() => setNovoOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Primeiro fornecedor
        </Button>
        {novoOpen && <FornecedorFormDialog open={novoOpen} onOpenChange={setNovoOpen} oficinaId={oficinaId} onSaved={reload} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input className="max-w-xs" placeholder="Buscar por nome ou CNPJ…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Button className="ml-auto" onClick={() => setNovoOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Novo fornecedor
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {filtrados.map((f) => (
          <div key={f.id} onClick={() => setVerF(f)}
            className="rounded-xl border border-border bg-card p-4 cursor-pointer hover:border-primary/50 transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-foreground">{f.nome}</h3>
                {f.cnpj && <p className="text-xs text-muted-foreground">{f.cnpj}</p>}
              </div>
              <div className="flex flex-col gap-1 items-end">
                {f.categoria && (
                  <Badge variant="outline">{CATEGORIA_FORN_LABELS[f.categoria] || f.categoria}</Badge>
                )}
                <Badge className={f.ativo ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" : "bg-muted text-muted-foreground"}>
                  {f.ativo ? "Ativo" : "Inativo"}
                </Badge>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
              {f.telefone && (
                <a href={`tel:${f.telefone}`} onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 hover:text-foreground">
                  <Phone className="h-3 w-3" /> {f.telefone}
                </a>
              )}
              {f.email && (
                <a href={`mailto:${f.email}`} onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 hover:text-foreground">
                  <Mail className="h-3 w-3" /> {f.email}
                </a>
              )}
              <Badge variant="secondary" className="ml-auto">{countProd(f.id)} produtos</Badge>
            </div>
          </div>
        ))}
      </div>

      {novoOpen && <FornecedorFormDialog open={novoOpen} onOpenChange={setNovoOpen} oficinaId={oficinaId} onSaved={reload} />}
      {editF && <FornecedorFormDialog open onOpenChange={(o) => !o && setEditF(null)} oficinaId={oficinaId} onSaved={reload} fornecedor={editF} />}

      {verF && (
        <Sheet open onOpenChange={(o) => !o && setVerF(null)}>
          <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader><SheetTitle>{verF.nome}</SheetTitle></SheetHeader>
            <div className="mt-4 space-y-3 text-sm">
              {verF.cnpj && <div><span className="text-muted-foreground">CNPJ:</span> {verF.cnpj}</div>}
              {verF.telefone && <div><span className="text-muted-foreground">Telefone:</span> {verF.telefone}</div>}
              {verF.email && <div><span className="text-muted-foreground">Email:</span> {verF.email}</div>}
              {verF.categoria && <div><span className="text-muted-foreground">Categoria:</span> {CATEGORIA_FORN_LABELS[verF.categoria]}</div>}
              {verF.observacoes && <div className="text-muted-foreground whitespace-pre-wrap">{verF.observacoes}</div>}

              <div className="pt-2 border-t border-border">
                <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Produtos vinculados</h4>
                {produtos.filter((p) => p.fornecedor_id === verF.id).length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhum produto vinculado.</p>
                ) : (
                  <ul className="space-y-1">
                    {produtos.filter((p) => p.fornecedor_id === verF.id).map((p) => (
                      <li key={p.id} className="text-sm">{p.nome} <span className="text-muted-foreground">({Number(p.estoque_atual)} {p.unidade})</span></li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-2 border-t border-border">
                <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Histórico de pedidos</h4>
                {pedidos.filter((p) => p.fornecedor_id === verF.id).length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhum pedido.</p>
                ) : (
                  <ul className="space-y-1">
                    {pedidos.filter((p) => p.fornecedor_id === verF.id).map((p) => (
                      <li key={p.id} className="text-sm flex justify-between">
                        <span>#{p.numero} — {fmtDate(p.data_pedido)}</span>
                        <span className="text-muted-foreground">{fmtBRL(Number(p.valor_total))}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
                <Button size="sm" variant="outline" onClick={() => { setEditF(verF); setVerF(null); }}>Editar</Button>
                <Button size="sm" variant="outline" onClick={() => setToggleF(verF)}>
                  {verF.ativo ? "Desativar" : "Reativar"}
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}

      <AlertDialog open={!!toggleF} onOpenChange={(o) => !o && setToggleF(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{toggleF?.ativo ? "Desativar fornecedor?" : "Reativar fornecedor?"}</AlertDialogTitle>
            <AlertDialogDescription>"{toggleF?.nome}"</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={toggleAtivo}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const FornecedorFormDialog = ({
  open, onOpenChange, oficinaId, onSaved, fornecedor,
}: {
  open: boolean; onOpenChange: (o: boolean) => void;
  oficinaId: string; onSaved: () => Promise<void>; fornecedor?: Fornecedor;
}) => {
  const [form, setForm] = useState({
    nome: fornecedor?.nome || "",
    categoria: fornecedor?.categoria || "",
    cnpj: fornecedor?.cnpj || "",
    telefone: fornecedor?.telefone || "",
    email: fornecedor?.email || "",
    observacoes: fornecedor?.observacoes || "",
  });
  const [saving, setSaving] = useState(false);

  const maskCnpj = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 14);
    return d.replace(/^(\d{2})(\d)/, "$1.$2")
      .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1/$2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  };

  const submit = async () => {
    if (!form.nome.trim() || !form.categoria) { toast.error("Preencha nome e categoria"); return; }
    setSaving(true);
    const payload: any = {
      oficina_id: oficinaId,
      nome: form.nome.trim(),
      categoria: form.categoria,
      cnpj: form.cnpj || null,
      telefone: form.telefone || null,
      email: form.email || null,
      observacoes: form.observacoes || null,
    };
    const { error } = fornecedor
      ? await supabase.from("fornecedores").update(payload).eq("id", fornecedor.id)
      : await supabase.from("fornecedores").insert(payload);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(fornecedor ? "Fornecedor atualizado" : "Fornecedor cadastrado");
    onOpenChange(false);
    await onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{fornecedor ? "Editar fornecedor" : "Novo fornecedor"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Nome *</Label>
            <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </div>
          <div>
            <Label>Categoria *</Label>
            <Select value={form.categoria} onValueChange={(v) => setForm({ ...form, categoria: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {CATEGORIAS_FORN.map((c) => (
                  <SelectItem key={c} value={c}>{CATEGORIA_FORN_LABELS[c]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>CNPJ</Label>
              <Input value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: maskCnpj(e.target.value) })} placeholder="00.000.000/0000-00" />
            </div>
            <div>
              <Label>Telefone</Label>
              <Input value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <Label>Observações</Label>
            <Textarea rows={3} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ═══════════════════════════════════════════════════════════
// ABA 3 — MOVIMENTAÇÕES
// ═══════════════════════════════════════════════════════════
const AbaMovimentacoes = ({ movs, produtos }: { movs: Movimentacao[]; produtos: Produto[] }) => {
  const [tipoFiltro, setTipoFiltro] = useState("todos");
  const [busca, setBusca] = useState("");
  const hoje = new Date();
  const [periodo, setPeriodo] = useState(() => `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`);

  const prodMap = new Map(produtos.map((p) => [p.id, p]));

  const filtrados = movs.filter((m) => {
    if (tipoFiltro !== "todos" && m.tipo !== tipoFiltro) return false;
    if (periodo) {
      const d = new Date(m.created_at);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (k !== periodo) return false;
    }
    if (busca) {
      const p = prodMap.get(m.produto_id);
      if (!p?.nome.toLowerCase().includes(busca.toLowerCase())) return false;
    }
    return true;
  });

  const totalEntradas = filtrados.filter((m) => m.tipo === "entrada").reduce((a, m) => a + Number(m.quantidade) * Number(m.custo_unitario), 0);
  const totalSaidas = filtrados.filter((m) => m.tipo === "saida" || m.tipo === "perda").reduce((a, m) => a + Number(m.quantidade) * Number(m.custo_unitario), 0);

  const tipoBadge = (t: string) => {
    const map: Record<string, string> = {
      entrada: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      saida: "bg-red-500/20 text-red-300 border-red-500/40",
      ajuste: "bg-blue-500/20 text-blue-300 border-blue-500/40",
      perda: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    };
    return <Badge className={map[t]}>{t}</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os tipos</SelectItem>
            <SelectItem value="entrada">Entrada</SelectItem>
            <SelectItem value="saida">Saída</SelectItem>
            <SelectItem value="ajuste">Ajuste</SelectItem>
            <SelectItem value="perda">Perda</SelectItem>
          </SelectContent>
        </Select>
        <Input type="month" className="w-[180px]" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
        <Input className="max-w-xs" placeholder="Buscar produto…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data/hora</TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Qtd</TableHead>
              <TableHead className="text-right">Custo unit.</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Motivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.map((m) => {
              const p = prodMap.get(m.produto_id);
              return (
                <TableRow key={m.id}>
                  <TableCell className="text-xs">{fmtDateTime(m.created_at)}</TableCell>
                  <TableCell>{p?.nome || "—"}</TableCell>
                  <TableCell>{tipoBadge(m.tipo)}</TableCell>
                  <TableCell className="text-right">{Number(m.quantidade)} {p?.unidade}</TableCell>
                  <TableCell className="text-right">{fmtBRL(Number(m.custo_unitario))}</TableCell>
                  <TableCell className="text-right">{fmtBRL(Number(m.quantidade) * Number(m.custo_unitario))}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{m.motivo || "—"}</TableCell>
                </TableRow>
              );
            })}
            {filtrados.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                Nenhuma movimentação no período.
              </TableCell></TableRow>
            )}
          </TableBody>
        </Table>
        {filtrados.length > 0 && (
          <div className="flex flex-wrap gap-4 border-t border-border px-4 py-3 text-sm">
            <span><span className="text-muted-foreground">Entradas:</span> <span className="text-emerald-400 font-semibold">{fmtBRL(totalEntradas)}</span></span>
            <span><span className="text-muted-foreground">Saídas:</span> <span className="text-red-400 font-semibold">{fmtBRL(totalSaidas)}</span></span>
            <span className="ml-auto"><span className="text-muted-foreground">Variação:</span> <span className="font-semibold">{fmtBRL(totalEntradas - totalSaidas)}</span></span>
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// ABA 4 — PEDIDOS DE COMPRA
// ═══════════════════════════════════════════════════════════
type PedidoItem = { produto_id: string; nome: string; quantidade: number; custo_unitario: number };

const AbaPedidos = ({
  pedidos, fornecedores, produtos, oficinaId, reload,
}: {
  pedidos: Pedido[]; fornecedores: Fornecedor[]; produtos: Produto[];
  oficinaId: string; reload: () => Promise<void>;
}) => {
  const [statusF, setStatusF] = useState("todos");
  const [fornF, setFornF] = useState("todos");
  const hoje = new Date();
  const [periodo, setPeriodo] = useState(() => `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`);
  const [novoOpen, setNovoOpen] = useState(false);
  const [receber, setReceber] = useState<Pedido | null>(null);
  const [verPedido, setVerPedido] = useState<Pedido | null>(null);
  const [cancelar, setCancelar] = useState<Pedido | null>(null);

  const fornNome = (id: string | null) => fornecedores.find((f) => f.id === id)?.nome || "—";

  const filtrados = pedidos.filter((p) => {
    if (statusF !== "todos" && p.status !== statusF) return false;
    if (fornF !== "todos" && p.fornecedor_id !== fornF) return false;
    if (periodo) {
      const d = new Date(p.created_at);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (k !== periodo) return false;
    }
    return true;
  });

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      rascunho: "bg-muted text-muted-foreground",
      enviado: "bg-blue-500/20 text-blue-300 border-blue-500/40",
      parcial: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      recebido: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      cancelado: "bg-red-500/20 text-red-300 border-red-500/40",
    };
    return <Badge className={map[s]}>{s}</Badge>;
  };

  const marcarEnviado = async (p: Pedido) => {
    const { error } = await supabase.from("pedidos_compra").update({ status: "enviado" }).eq("id", p.id);
    if (error) toast.error(error.message); else { toast.success("Pedido marcado como enviado"); await reload(); }
  };

  const cancelarPedido = async () => {
    if (!cancelar) return;
    const { error } = await supabase.from("pedidos_compra").update({ status: "cancelado" }).eq("id", cancelar.id);
    if (error) toast.error(error.message); else { toast.success("Pedido cancelado"); await reload(); }
    setCancelar(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={statusF} onValueChange={setStatusF}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos status</SelectItem>
            <SelectItem value="rascunho">Rascunho</SelectItem>
            <SelectItem value="enviado">Enviado</SelectItem>
            <SelectItem value="parcial">Parcial</SelectItem>
            <SelectItem value="recebido">Recebido</SelectItem>
            <SelectItem value="cancelado">Cancelado</SelectItem>
          </SelectContent>
        </Select>
        <Select value={fornF} onValueChange={setFornF}>
          <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos fornecedores</SelectItem>
            {fornecedores.map((f) => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="month" className="w-[180px]" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
        <Button className="ml-auto" onClick={() => setNovoOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Novo pedido
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#Nº</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Fornecedor</TableHead>
              <TableHead className="text-right">Itens</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[40px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-mono">#{p.numero}</TableCell>
                <TableCell>{fmtDate(p.data_pedido)}</TableCell>
                <TableCell>{fornNome(p.fornecedor_id)}</TableCell>
                <TableCell className="text-right">{(p.itens || []).length}</TableCell>
                <TableCell className="text-right">{fmtBRL(Number(p.valor_total))}</TableCell>
                <TableCell>{statusBadge(p.status)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setVerPedido(p)}>Ver detalhes</DropdownMenuItem>
                      {p.status === "rascunho" && <DropdownMenuItem onClick={() => marcarEnviado(p)}>Marcar como enviado</DropdownMenuItem>}
                      {(p.status === "enviado" || p.status === "parcial" || p.status === "rascunho") && (
                        <DropdownMenuItem onClick={() => setReceber(p)}>Confirmar recebimento</DropdownMenuItem>
                      )}
                      {p.status !== "cancelado" && p.status !== "recebido" && (
                        <DropdownMenuItem className="text-destructive" onClick={() => setCancelar(p)}>Cancelar pedido</DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {filtrados.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                Nenhum pedido no período.
              </TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {novoOpen && <NovoPedidoDialog open={novoOpen} onOpenChange={setNovoOpen} fornecedores={fornecedores} produtos={produtos} oficinaId={oficinaId} onSaved={reload} />}
      {receber && <ReceberPedidoDialog pedido={receber} oficinaId={oficinaId} onClose={() => setReceber(null)} onSaved={reload} />}
      {verPedido && (
        <Sheet open onOpenChange={(o) => !o && setVerPedido(null)}>
          <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader><SheetTitle>Pedido #{verPedido.numero}</SheetTitle></SheetHeader>
            <div className="mt-4 space-y-3 text-sm">
              <div><span className="text-muted-foreground">Fornecedor:</span> {fornNome(verPedido.fornecedor_id)}</div>
              <div><span className="text-muted-foreground">Data:</span> {fmtDate(verPedido.data_pedido)}</div>
              <div><span className="text-muted-foreground">Status:</span> {statusBadge(verPedido.status)}</div>
              {verPedido.observacoes && <div className="text-muted-foreground whitespace-pre-wrap">{verPedido.observacoes}</div>}
              <div className="pt-2 border-t border-border">
                <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Itens</h4>
                <Table>
                  <TableHeader><TableRow><TableHead>Produto</TableHead><TableHead className="text-right">Qtd</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {(verPedido.itens || []).map((it: PedidoItem, i: number) => (
                      <TableRow key={i}>
                        <TableCell>{it.nome}</TableCell>
                        <TableCell className="text-right">{it.quantidade}</TableCell>
                        <TableCell className="text-right">{fmtBRL(Number(it.quantidade) * Number(it.custo_unitario))}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="text-right mt-2 font-semibold">Total: {fmtBRL(Number(verPedido.valor_total))}</div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}

      <AlertDialog open={!!cancelar} onOpenChange={(o) => !o && setCancelar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar pedido?</AlertDialogTitle>
            <AlertDialogDescription>Pedido #{cancelar?.numero} será marcado como cancelado.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={cancelarPedido}>Cancelar pedido</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const NovoPedidoDialog = ({
  open, onOpenChange, fornecedores, produtos, oficinaId, onSaved,
}: {
  open: boolean; onOpenChange: (o: boolean) => void;
  fornecedores: Fornecedor[]; produtos: Produto[];
  oficinaId: string; onSaved: () => Promise<void>;
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [forn, setForn] = useState("");
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [obs, setObs] = useState("");
  const [itens, setItens] = useState<PedidoItem[]>([]);
  const [saving, setSaving] = useState(false);

  const total = itens.reduce((a, it) => a + Number(it.quantidade) * Number(it.custo_unitario), 0);

  const addItem = () => setItens([...itens, { produto_id: "", nome: "", quantidade: 1, custo_unitario: 0 }]);
  const upItem = (i: number, patch: Partial<PedidoItem>) => {
    setItens(itens.map((it, idx) => idx === i ? { ...it, ...patch } : it));
  };
  const rmItem = (i: number) => setItens(itens.filter((_, idx) => idx !== i));

  const onSelectProd = (i: number, prodId: string) => {
    const p = produtos.find((x) => x.id === prodId);
    if (!p) return;
    upItem(i, { produto_id: p.id, nome: p.nome, custo_unitario: Number(p.custo_unitario) });
  };

  const submit = async () => {
    const valid = itens.filter((it) => it.produto_id && Number(it.quantidade) > 0);
    if (valid.length === 0) { toast.error("Adicione ao menos um item"); return; }
    setSaving(true);
    const { error } = await supabase.from("pedidos_compra").insert({
      oficina_id: oficinaId,
      fornecedor_id: forn || null,
      data_pedido: data,
      observacoes: obs || null,
      itens: valid as any,
      valor_total: valid.reduce((a, it) => a + Number(it.quantidade) * Number(it.custo_unitario), 0),
      status: "rascunho",
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Pedido criado");
    onOpenChange(false);
    await onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo pedido — Passo {step}/2</DialogTitle>
        </DialogHeader>
        {step === 1 ? (
          <div className="space-y-3">
            <div>
              <Label>Fornecedor</Label>
              <Select value={forn || "none"} onValueChange={(v) => setForn(v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Nenhum —</SelectItem>
                  {fornecedores.filter((f) => f.ativo).map((f) => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data do pedido</Label>
              <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea rows={3} value={obs} onChange={(e) => setObs(e.target.value)} />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead className="w-[100px]">Qtd</TableHead>
                  <TableHead className="w-[140px]">Custo unit.</TableHead>
                  <TableHead className="w-[120px] text-right">Total</TableHead>
                  <TableHead className="w-[40px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itens.map((it, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Select value={it.produto_id} onValueChange={(v) => onSelectProd(i, v)}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>
                          {produtos.filter((p) => p.ativo).map((p) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell><Input type="number" step="0.01" value={it.quantidade} onChange={(e) => upItem(i, { quantidade: Number(e.target.value) })} /></TableCell>
                    <TableCell><Input type="number" step="0.01" value={it.custo_unitario} onChange={(e) => upItem(i, { custo_unitario: Number(e.target.value) })} /></TableCell>
                    <TableCell className="text-right">{fmtBRL(Number(it.quantidade) * Number(it.custo_unitario))}</TableCell>
                    <TableCell><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => rmItem(i)}><Trash2 className="h-4 w-4" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Button variant="outline" size="sm" onClick={addItem}><Plus className="h-4 w-4 mr-1" /> Adicionar item</Button>
            <div className="text-right text-lg font-bold">Total: {fmtBRL(total)}</div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          {step === 1 ? (
            <Button onClick={() => setStep(2)}>Próximo →</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>← Voltar</Button>
              <Button onClick={submit} disabled={saving}>{saving ? "Salvando…" : "Salvar pedido"}</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const ReceberPedidoDialog = ({
  pedido, oficinaId, onClose, onSaved,
}: {
  pedido: Pedido; oficinaId: string;
  onClose: () => void; onSaved: () => Promise<void>;
}) => {
  const [qtds, setQtds] = useState<number[]>(() => (pedido.itens || []).map((it: PedidoItem) => Number(it.quantidade)));
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const itens = pedido.itens || [];
    let totalRecebido = 0, totalEsperado = 0;
    const inserts = [];
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i] as PedidoItem;
      const q = Number(qtds[i]) || 0;
      totalRecebido += q;
      totalEsperado += Number(it.quantidade);
      if (q > 0) {
        inserts.push({
          oficina_id: oficinaId,
          produto_id: it.produto_id,
          tipo: "entrada",
          quantidade: q,
          custo_unitario: Number(it.custo_unitario),
          motivo: `Recebimento pedido #${pedido.numero}`,
        });
      }
    }
    if (inserts.length > 0) {
      const { error } = await supabase.from("movimentacoes_estoque").insert(inserts);
      if (error) { setSaving(false); toast.error(error.message); return; }
    }
    const novoStatus = totalRecebido >= totalEsperado ? "recebido" : "parcial";
    const { error: e2 } = await supabase.from("pedidos_compra")
      .update({ status: novoStatus, data_recebimento: new Date().toISOString().slice(0, 10) })
      .eq("id", pedido.id);
    setSaving(false);
    if (e2) { toast.error(e2.message); return; }
    toast.success(novoStatus === "recebido" ? "Recebimento confirmado!" : "Recebimento parcial registrado");
    onClose();
    await onSaved();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Confirmar recebimento — Pedido #{pedido.numero}</DialogTitle>
          <DialogDescription>Ajuste a quantidade recebida de cada item (pode ser parcial).</DialogDescription>
        </DialogHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produto</TableHead>
              <TableHead className="text-right">Pedido</TableHead>
              <TableHead className="w-[140px]">Recebido</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(pedido.itens || []).map((it: PedidoItem, i: number) => (
              <TableRow key={i}>
                <TableCell>{it.nome}</TableCell>
                <TableCell className="text-right">{Number(it.quantidade)}</TableCell>
                <TableCell>
                  <Input type="number" step="0.01" value={qtds[i]}
                    onChange={(e) => setQtds(qtds.map((q, idx) => idx === i ? Number(e.target.value) : q))} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Salvando…" : "Confirmar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DemoEstoque;
