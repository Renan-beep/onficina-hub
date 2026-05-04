import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  FlaskConical, Car, Wrench, ArrowLeft, Plus, Search, MoreVertical,
  Package, AlertTriangle, TrendingUp, CalendarClock, History, Pencil,
  Power, ArrowDownCircle, ArrowUpCircle, Settings2, Truck, ShoppingCart,
  Mail, Phone, Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { format, parseISO, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";

// ─────────────────────────── Tipos ───────────────────────────
type Insumo = {
  id: string; oficina_id: string; fornecedor_id: string | null;
  nome: string; codigo: string | null; categoria: string; unidade: string;
  codigo_cor: string | null; estoque_atual: number; estoque_minimo: number;
  custo_unitario: number; validade: string | null; lote: string | null;
  localizacao: string | null; ativo: boolean;
};
type Peca = {
  id: string; oficina_id: string; fornecedor_id: string | null;
  nome: string; codigo: string | null; codigo_fabricante: string | null;
  categoria: string; unidade: string; marca: string | null; modelo_compativel: string | null;
  estoque_atual: number; estoque_minimo: number; custo_unitario: number;
  preco_venda: number; localizacao: string | null; ativo: boolean;
};
type Equip = {
  id: string; oficina_id: string; fornecedor_id: string | null;
  nome: string; codigo_patrimonio: string | null; categoria: string;
  marca: string | null; modelo: string | null; numero_serie: string | null;
  estado: string; data_aquisicao: string | null; valor_aquisicao: number;
  proxima_manutencao: string | null; localizacao: string | null;
  observacoes: string | null; ativo: boolean;
};
type Fornecedor = {
  id: string; oficina_id: string; nome: string; cnpj: string | null;
  telefone: string | null; email: string | null; tipo: string;
  observacoes: string | null; ativo: boolean;
};

const INSUMO_CATS: Record<string, string> = {
  tinta_base: "Tinta Base", verniz: "Verniz", primer_selador: "Primer / Selador",
  massa: "Massa", catalisador: "Catalisador", redutor: "Redutor",
  lixa: "Lixa", descartavel: "Descartável", outro_insumo: "Outro",
};
const PECA_CATS: Record<string, string> = {
  lataria: "Lataria", para_choque: "Para-choque", farol_lanterna: "Farol / Lanterna",
  vidro: "Vidro", retrovisor: "Retrovisor", friso_moldura: "Friso / Moldura",
  motor_mecanica: "Motor / Mecânica", outro_peca: "Outro",
};
const EQUIP_CATS: Record<string, string> = {
  pistola_pintura: "Pistola de Pintura", politriz: "Politriz", lixadeira: "Lixadeira",
  compressor: "Compressor", maca_funilaria: "Maca de Funilaria", solda: "Solda",
  ferramenta_manual: "Ferramenta Manual", equipamento_medicao: "Equipamento de Medição",
  outro_equipamento: "Outro",
};
const UNIDADES = ["L","kg","un","m","caixa","galao","frasco","rolo"];
const COM_VALIDADE = ["tinta_base","verniz","primer_selador","catalisador","redutor"];
const COM_COR = ["tinta_base","verniz"];

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// ─────────────────────────── Componente principal ───────────────────────────
type ActiveType = null | "insumos" | "pecas" | "equipamentos" | "fornecedores" | "pedidos";

const DemoEstoque = () => {
  const { oficina_id } = useAuth();
  const [activeType, setActiveType] = useState<ActiveType>(null);
  const [criticosInsumos, setCriticosInsumos] = useState(0);
  const [criticosPecas, setCriticosPecas] = useState(0);
  const [manutAtrasadas, setManutAtrasadas] = useState(0);

  const fetchBadges = async () => {
    if (!oficina_id) return;
    const today = new Date().toISOString().slice(0, 10);
    const [i, p, e] = await Promise.all([
      supabase.from("estoque_insumos").select("estoque_atual,estoque_minimo")
        .eq("oficina_id", oficina_id).eq("ativo", true),
      supabase.from("estoque_pecas").select("estoque_atual,estoque_minimo")
        .eq("oficina_id", oficina_id).eq("ativo", true),
      supabase.from("estoque_equipamentos").select("proxima_manutencao,estado")
        .eq("oficina_id", oficina_id).eq("ativo", true),
    ]);
    setCriticosInsumos((i.data || []).filter((x: any) => Number(x.estoque_atual) <= Number(x.estoque_minimo)).length);
    setCriticosPecas((p.data || []).filter((x: any) => Number(x.estoque_atual) <= Number(x.estoque_minimo)).length);
    setManutAtrasadas((e.data || []).filter((x: any) =>
      x.proxima_manutencao && x.proxima_manutencao < today && x.estado !== "inativo").length);
  };

  useEffect(() => { fetchBadges(); }, [oficina_id]);

  if (activeType === "insumos") return <SubInsumos onBack={() => { setActiveType(null); fetchBadges(); }} />;
  if (activeType === "pecas") return <SubPecas onBack={() => { setActiveType(null); fetchBadges(); }} />;
  if (activeType === "equipamentos") return <SubEquipamentos onBack={() => { setActiveType(null); fetchBadges(); }} />;
  if (activeType === "fornecedores") return <SubFornecedores onBack={() => setActiveType(null)} />;
  if (activeType === "pedidos") return <SubPedidos onBack={() => setActiveType(null)} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Controle de Estoque</h1>
        <p className="text-sm text-muted-foreground">Selecione o tipo de estoque que deseja gerenciar.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <TipoCard
          icon={FlaskConical} colorBg="bg-[#E85500]" colorRing="ring-[#E85500]/30"
          title="Insumos de Produção"
          desc="Tintas, vernizes, lixas, primers, catalisadores e tudo que é consumido nos serviços."
          badge={criticosInsumos > 0 ? `${criticosInsumos} crítico${criticosInsumos > 1 ? "s" : ""}` : null}
          badgeColor="bg-amber-500/20 text-amber-300"
          onClick={() => setActiveType("insumos")}
        />
        <TipoCard
          icon={Car} colorBg="bg-[#185FA5]" colorRing="ring-[#185FA5]/30"
          title="Peças para Revenda"
          desc="Para-choques, lataria, faróis e peças que você instala e cobra do cliente."
          badge={criticosPecas > 0 ? `${criticosPecas} crítico${criticosPecas > 1 ? "s" : ""}` : null}
          badgeColor="bg-amber-500/20 text-amber-300"
          onClick={() => setActiveType("pecas")}
        />
        <TipoCard
          icon={Wrench} colorBg="bg-[#3C3489]" colorRing="ring-[#3C3489]/30"
          title="Equipamentos e Ferramentas"
          desc="Pistolas, politrizes, compressores e patrimônio da oficina. Controle de manutenção."
          badge={manutAtrasadas > 0 ? `${manutAtrasadas} manutenção atrasada` : null}
          badgeColor="bg-red-500/20 text-red-300"
          onClick={() => setActiveType("equipamentos")}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button variant="outline" size="sm" onClick={() => setActiveType("fornecedores")}>
          <Truck className="mr-2 h-4 w-4" /> Fornecedores
        </Button>
        <Button variant="outline" size="sm" onClick={() => setActiveType("pedidos")}>
          <ShoppingCart className="mr-2 h-4 w-4" /> Pedidos de Compra
        </Button>
      </div>
    </div>
  );
};

const TipoCard = ({ icon: Icon, colorBg, colorRing, title, desc, badge, badgeColor, onClick }: any) => (
  <button
    type="button" onClick={onClick}
    className={`group flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-6 text-left transition-all hover:scale-[1.02] hover:ring-2 ${colorRing}`}
  >
    <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${colorBg} text-white shadow-lg`}>
      <Icon className="h-7 w-7" />
    </div>
    <div className="space-y-1">
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </div>
    {badge && (
      <span className={`mt-1 inline-flex items-center rounded-full px-2 py-1 text-xs font-bold ${badgeColor}`}>
        <AlertTriangle className="mr-1 h-3 w-3" /> {badge}
      </span>
    )}
  </button>
);

// ─────────────────────────── KPI Card ───────────────────────────
const KpiCard = ({ icon: Icon, label, value, color = "text-foreground" }: any) => (
  <Card>
    <CardContent className="flex items-center justify-between p-4">
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
      </div>
      <Icon className="h-8 w-8 text-muted-foreground/40" />
    </CardContent>
  </Card>
);

// ═══════════════════════════════════════════════════════════════
// SUB-MÓDULO: INSUMOS
// ═══════════════════════════════════════════════════════════════
const SubInsumos = ({ onBack }: { onBack: () => void }) => {
  const { oficina_id } = useAuth();
  const [items, setItems] = useState<Insumo[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [search, setSearch] = useState("");
  const [catFiltro, setCatFiltro] = useState<string>("__all__");
  const [soCriticos, setSoCriticos] = useState(false);
  const [loading, setLoading] = useState(true);

  // Dialogs
  const [novoOpen, setNovoOpen] = useState(false);
  const [editItem, setEditItem] = useState<Insumo | null>(null);
  const [movItem, setMovItem] = useState<{ item: Insumo; tipo: "entrada" | "saida" | "ajuste" } | null>(null);
  const [histItem, setHistItem] = useState<Insumo | null>(null);
  const [delItem, setDelItem] = useState<Insumo | null>(null);

  const fetchAll = async () => {
    if (!oficina_id) return;
    setLoading(true);
    const [i, f] = await Promise.all([
      supabase.from("estoque_insumos").select("*").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
      supabase.from("fornecedores").select("*").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
    ]);
    setItems((i.data as Insumo[]) || []);
    setFornecedores((f.data as Fornecedor[]) || []);
    setLoading(false);
  };
  useEffect(() => { fetchAll(); }, [oficina_id]);

  const filtered = useMemo(() => {
    const t = new Date().toISOString().slice(0, 10);
    return items.filter((x) => {
      if (search && !x.nome.toLowerCase().includes(search.toLowerCase()) &&
          !(x.codigo || "").toLowerCase().includes(search.toLowerCase())) return false;
      if (catFiltro !== "__all__" && x.categoria !== catFiltro) return false;
      if (soCriticos && Number(x.estoque_atual) > Number(x.estoque_minimo)) return false;
      return true;
    }).map((x) => ({ ...x, _hoje: t }));
  }, [items, search, catFiltro, soCriticos]);

  const today = new Date();
  const in30 = new Date(); in30.setDate(in30.getDate() + 30);
  const todayIso = today.toISOString().slice(0, 10);
  const in30Iso = in30.toISOString().slice(0, 10);

  const kpiCriticos = items.filter((x) => Number(x.estoque_atual) <= Number(x.estoque_minimo)).length;
  const kpiValor = items.reduce((s, x) => s + Number(x.estoque_atual) * Number(x.custo_unitario), 0);
  const kpiVencendo = items.filter((x) => x.validade && x.validade >= todayIso && x.validade <= in30Iso).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
        </Button>
        <Button size="sm" onClick={() => setNovoOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Novo insumo
        </Button>
      </div>

      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <FlaskConical className="h-6 w-6 text-[#E85500]" /> Insumos de Produção
        </h1>
        <p className="text-sm text-muted-foreground">Tintas, vernizes, lixas, primers e descartáveis.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <KpiCard icon={AlertTriangle} label="Itens críticos" value={kpiCriticos} color={kpiCriticos > 0 ? "text-amber-400" : ""} />
        <KpiCard icon={Package} label="Valor em estoque" value={brl(kpiValor)} />
        <KpiCard icon={CalendarClock} label="Vencendo em 30 dias" value={kpiVencendo} color={kpiVencendo > 0 ? "text-amber-400" : ""} />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar por nome ou código..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={catFiltro} onValueChange={setCatFiltro}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todas categorias</SelectItem>
            {Object.entries(INSUMO_CATS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={soCriticos} onCheckedChange={setSoCriticos} /> Só críticos
        </label>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">Nome</th>
                  <th className="p-3">Categoria</th>
                  <th className="p-3">Un.</th>
                  <th className="p-3 text-right">Estoque</th>
                  <th className="p-3 text-right">Mín.</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Custo un.</th>
                  <th className="p-3">Fornecedor</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading && <tr><td colSpan={9} className="p-6 text-center text-muted-foreground">Carregando...</td></tr>}
                {!loading && filtered.length === 0 && (
                  <tr><td colSpan={9} className="p-6 text-center text-muted-foreground">Nenhum insumo encontrado.</td></tr>
                )}
                {filtered.map((x) => {
                  const ea = Number(x.estoque_atual), em = Number(x.estoque_minimo);
                  const venc = x.validade && x.validade < todayIso;
                  const vencSoon = x.validade && !venc && x.validade <= in30Iso;
                  const fornec = fornecedores.find((f) => f.id === x.fornecedor_id);
                  return (
                    <tr key={x.id} className="hover:bg-muted/30">
                      <td className="p-3 font-medium">
                        {x.nome}
                        {x.codigo && <div className="text-xs text-muted-foreground">{x.codigo}</div>}
                      </td>
                      <td className="p-3 text-muted-foreground">{INSUMO_CATS[x.categoria] || x.categoria}</td>
                      <td className="p-3 text-muted-foreground">{x.unidade}</td>
                      <td className="p-3 text-right font-mono">{ea}</td>
                      <td className="p-3 text-right font-mono text-muted-foreground">{em}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {ea === 0 ? <Badge variant="destructive">Zerado</Badge>
                            : ea <= em ? <Badge className="bg-amber-500 text-amber-50 hover:bg-amber-500">Crítico</Badge>
                              : <Badge className="bg-green-600 text-green-50 hover:bg-green-600">OK</Badge>}
                          {venc && <Badge variant="destructive">Vencido</Badge>}
                          {vencSoon && <Badge className="bg-amber-500 text-amber-50 hover:bg-amber-500">Vence em breve</Badge>}
                        </div>
                      </td>
                      <td className="p-3 text-right font-mono">{brl(Number(x.custo_unitario))}</td>
                      <td className="p-3 text-muted-foreground">{fornec?.nome || "—"}</td>
                      <td className="p-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setMovItem({ item: x, tipo: "entrada" })}>
                              <ArrowDownCircle className="mr-2 h-4 w-4 text-green-500" /> Registrar entrada
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setMovItem({ item: x, tipo: "saida" })}>
                              <ArrowUpCircle className="mr-2 h-4 w-4 text-amber-500" /> Registrar saída
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setMovItem({ item: x, tipo: "ajuste" })}>
                              <Settings2 className="mr-2 h-4 w-4" /> Ajuste de inventário
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setHistItem(x)}>
                              <History className="mr-2 h-4 w-4" /> Ver histórico
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setEditItem(x)}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setDelItem(x)} className="text-destructive">
                              <Power className="mr-2 h-4 w-4" /> Desativar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {(novoOpen || editItem) && (
        <InsumoFormDialog
          open={true} onOpenChange={(o) => { if (!o) { setNovoOpen(false); setEditItem(null); } }}
          item={editItem} fornecedores={fornecedores}
          onSaved={() => { setNovoOpen(false); setEditItem(null); fetchAll(); }}
        />
      )}
      {movItem && (
        <MovimentacaoDialog
          tipoEstoque="insumo" item={movItem.item} tipo={movItem.tipo}
          open={true} onOpenChange={() => setMovItem(null)}
          onDone={() => { setMovItem(null); fetchAll(); }}
        />
      )}
      {histItem && (
        <HistoricoSheet
          tipoEstoque="insumo" produto={histItem}
          open={true} onOpenChange={() => setHistItem(null)}
        />
      )}
      {delItem && (
        <ConfirmDesativar
          nome={delItem.nome} open={true} onOpenChange={() => setDelItem(null)}
          onConfirm={async () => {
            await supabase.from("estoque_insumos").update({ ativo: false }).eq("id", delItem.id);
            toast.success("Insumo desativado");
            setDelItem(null); fetchAll();
          }}
        />
      )}
    </div>
  );
};

// ─── Form Insumo ───
const InsumoFormDialog = ({ open, onOpenChange, item, fornecedores, onSaved }: any) => {
  const { oficina_id } = useAuth();
  const [f, setF] = useState<any>(item || {
    nome: "", categoria: "tinta_base", unidade: "L", codigo: "", codigo_cor: "",
    estoque_atual: 0, estoque_minimo: 0, custo_unitario: 0, validade: "", lote: "",
    localizacao: "", fornecedor_id: null,
  });
  const [saving, setSaving] = useState(false);
  const showCor = COM_COR.includes(f.categoria);
  const showVal = COM_VALIDADE.includes(f.categoria);

  const save = async () => {
    if (!f.nome.trim()) return toast.error("Nome obrigatório");
    setSaving(true);
    const payload = {
      nome: f.nome.trim(), categoria: f.categoria, unidade: f.unidade,
      codigo: f.codigo || null, codigo_cor: showCor ? (f.codigo_cor || null) : null,
      estoque_atual: Number(f.estoque_atual) || 0,
      estoque_minimo: Number(f.estoque_minimo) || 0,
      custo_unitario: Number(f.custo_unitario) || 0,
      validade: showVal && f.validade ? f.validade : null,
      lote: f.lote || null, localizacao: f.localizacao || null,
      fornecedor_id: f.fornecedor_id || null,
    };
    const { error } = item
      ? await supabase.from("estoque_insumos").update(payload).eq("id", item.id)
      : await supabase.from("estoque_insumos").insert({ ...payload, oficina_id: oficina_id! });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(item ? "Insumo atualizado" : "Insumo criado");
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{item ? "Editar insumo" : "Novo insumo"}</DialogTitle></DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2"><Label>Nome *</Label><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div>
            <Label>Categoria *</Label>
            <Select value={f.categoria} onValueChange={(v) => setF({ ...f, categoria: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(INSUMO_CATS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Unidade *</Label>
            <Select value={f.unidade} onValueChange={(v) => setF({ ...f, unidade: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{UNIDADES.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Código</Label><Input value={f.codigo || ""} onChange={(e) => setF({ ...f, codigo: e.target.value })} /></div>
          <div>
            <Label>Fornecedor</Label>
            <Select value={f.fornecedor_id || "__none__"} onValueChange={(v) => setF({ ...f, fornecedor_id: v === "__none__" ? null : v })}>
              <SelectTrigger><SelectValue placeholder="Nenhum" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Nenhum</SelectItem>
                {fornecedores.map((x: Fornecedor) => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {showCor && (
            <div><Label>Código de cor</Label><Input value={f.codigo_cor || ""} onChange={(e) => setF({ ...f, codigo_cor: e.target.value })} /></div>
          )}
          <div><Label>Estoque inicial</Label><Input type="number" step="0.01" value={f.estoque_atual} onChange={(e) => setF({ ...f, estoque_atual: e.target.value })} /></div>
          <div><Label>Estoque mínimo</Label><Input type="number" step="0.01" value={f.estoque_minimo} onChange={(e) => setF({ ...f, estoque_minimo: e.target.value })} /></div>
          <div><Label>Custo unitário (R$)</Label><Input type="number" step="0.01" value={f.custo_unitario} onChange={(e) => setF({ ...f, custo_unitario: e.target.value })} /></div>
          {showVal && (
            <div><Label>Validade</Label><Input type="date" value={f.validade || ""} onChange={(e) => setF({ ...f, validade: e.target.value })} /></div>
          )}
          <div><Label>Lote</Label><Input value={f.lote || ""} onChange={(e) => setF({ ...f, lote: e.target.value })} /></div>
          <div><Label>Localização</Label><Input value={f.localizacao || ""} onChange={(e) => setF({ ...f, localizacao: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ═══════════════════════════════════════════════════════════════
// SUB-MÓDULO: PEÇAS
// ═══════════════════════════════════════════════════════════════
const SubPecas = ({ onBack }: { onBack: () => void }) => {
  const { oficina_id } = useAuth();
  const [items, setItems] = useState<Peca[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [search, setSearch] = useState("");
  const [catFiltro, setCatFiltro] = useState("__all__");
  const [soCriticos, setSoCriticos] = useState(false);
  const [loading, setLoading] = useState(true);
  const [novoOpen, setNovoOpen] = useState(false);
  const [editItem, setEditItem] = useState<Peca | null>(null);
  const [movItem, setMovItem] = useState<{ item: Peca; tipo: "entrada" | "saida" | "ajuste" } | null>(null);
  const [histItem, setHistItem] = useState<Peca | null>(null);
  const [delItem, setDelItem] = useState<Peca | null>(null);

  const fetchAll = async () => {
    if (!oficina_id) return;
    setLoading(true);
    const [p, f] = await Promise.all([
      supabase.from("estoque_pecas").select("*").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
      supabase.from("fornecedores").select("*").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
    ]);
    setItems((p.data as Peca[]) || []);
    setFornecedores((f.data as Fornecedor[]) || []);
    setLoading(false);
  };
  useEffect(() => { fetchAll(); }, [oficina_id]);

  const filtered = useMemo(() => items.filter((x) => {
    if (search && !x.nome.toLowerCase().includes(search.toLowerCase()) &&
        !(x.codigo || "").toLowerCase().includes(search.toLowerCase())) return false;
    if (catFiltro !== "__all__" && x.categoria !== catFiltro) return false;
    if (soCriticos && Number(x.estoque_atual) > Number(x.estoque_minimo)) return false;
    return true;
  }), [items, search, catFiltro, soCriticos]);

  const kpiCriticos = items.filter((x) => Number(x.estoque_atual) <= Number(x.estoque_minimo)).length;
  const kpiValor = items.reduce((s, x) => s + Number(x.estoque_atual) * Number(x.custo_unitario), 0);
  const margens = items.filter((x) => Number(x.custo_unitario) > 0)
    .map((x) => (Number(x.preco_venda) - Number(x.custo_unitario)) / Number(x.custo_unitario) * 100);
  const margemMedia = margens.length ? margens.reduce((a, b) => a + b, 0) / margens.length : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Button>
        <Button size="sm" onClick={() => setNovoOpen(true)}><Plus className="mr-2 h-4 w-4" /> Nova peça</Button>
      </div>
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Car className="h-6 w-6 text-[#185FA5]" /> Peças para Revenda
        </h1>
        <p className="text-sm text-muted-foreground">Para-choques, lataria, faróis e peças cobradas do cliente.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <KpiCard icon={AlertTriangle} label="Itens críticos" value={kpiCriticos} color={kpiCriticos > 0 ? "text-amber-400" : ""} />
        <KpiCard icon={Package} label="Valor em estoque" value={brl(kpiValor)} />
        <KpiCard icon={TrendingUp} label="Margem média" value={`${margemMedia.toFixed(1)}%`} color={margemMedia > 30 ? "text-green-400" : margemMedia > 10 ? "text-amber-400" : "text-red-400"} />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={catFiltro} onValueChange={setCatFiltro}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todas categorias</SelectItem>
            {Object.entries(PECA_CATS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={soCriticos} onCheckedChange={setSoCriticos} /> Só críticos
        </label>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3">Nome</th><th className="p-3">Categoria</th><th className="p-3">Marca</th>
                  <th className="p-3">Compatível</th><th className="p-3 text-right">Estoque</th>
                  <th className="p-3 text-right">Mín.</th><th className="p-3 text-right">Custo</th>
                  <th className="p-3 text-right">Venda</th><th className="p-3 text-right">Margem</th><th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading && <tr><td colSpan={10} className="p-6 text-center text-muted-foreground">Carregando...</td></tr>}
                {!loading && filtered.length === 0 && <tr><td colSpan={10} className="p-6 text-center text-muted-foreground">Nenhuma peça encontrada.</td></tr>}
                {filtered.map((x) => {
                  const ea = Number(x.estoque_atual), em = Number(x.estoque_minimo);
                  const cu = Number(x.custo_unitario), pv = Number(x.preco_venda);
                  const margem = cu > 0 ? ((pv - cu) / cu) * 100 : 0;
                  const margCls = margem > 30 ? "bg-green-600 text-green-50" : margem >= 10 ? "bg-amber-500 text-amber-50" : "bg-red-600 text-red-50";
                  return (
                    <tr key={x.id} className="hover:bg-muted/30">
                      <td className="p-3 font-medium">
                        {x.nome}
                        {x.codigo && <div className="text-xs text-muted-foreground">{x.codigo}</div>}
                      </td>
                      <td className="p-3 text-muted-foreground">{PECA_CATS[x.categoria] || x.categoria}</td>
                      <td className="p-3 text-muted-foreground">{x.marca || "—"}</td>
                      <td className="p-3 text-muted-foreground text-xs">{x.modelo_compativel || "—"}</td>
                      <td className="p-3 text-right font-mono">
                        {ea} {ea === 0 ? <Badge variant="destructive" className="ml-1">0</Badge> : ea <= em ? <Badge className="ml-1 bg-amber-500 text-amber-50 hover:bg-amber-500">!</Badge> : null}
                      </td>
                      <td className="p-3 text-right font-mono text-muted-foreground">{em}</td>
                      <td className="p-3 text-right font-mono">{brl(cu)}</td>
                      <td className="p-3 text-right font-mono">{brl(pv)}</td>
                      <td className="p-3 text-right">
                        {cu > 0 ? <Badge className={`${margCls} hover:${margCls}`}>{margem.toFixed(0)}%</Badge> : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="p-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setMovItem({ item: x, tipo: "entrada" })}><ArrowDownCircle className="mr-2 h-4 w-4 text-green-500" /> Entrada</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setMovItem({ item: x, tipo: "saida" })}><ArrowUpCircle className="mr-2 h-4 w-4 text-amber-500" /> Saída</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setMovItem({ item: x, tipo: "ajuste" })}><Settings2 className="mr-2 h-4 w-4" /> Ajuste</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setHistItem(x)}><History className="mr-2 h-4 w-4" /> Histórico</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setEditItem(x)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setDelItem(x)} className="text-destructive"><Power className="mr-2 h-4 w-4" /> Desativar</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {(novoOpen || editItem) && (
        <PecaFormDialog open={true} onOpenChange={(o) => { if (!o) { setNovoOpen(false); setEditItem(null); } }}
          item={editItem} fornecedores={fornecedores}
          onSaved={() => { setNovoOpen(false); setEditItem(null); fetchAll(); }} />
      )}
      {movItem && (
        <MovimentacaoDialog tipoEstoque="peca" item={movItem.item} tipo={movItem.tipo}
          open={true} onOpenChange={() => setMovItem(null)}
          onDone={() => { setMovItem(null); fetchAll(); }} />
      )}
      {histItem && (
        <HistoricoSheet tipoEstoque="peca" produto={histItem} open={true} onOpenChange={() => setHistItem(null)} />
      )}
      {delItem && (
        <ConfirmDesativar nome={delItem.nome} open={true} onOpenChange={() => setDelItem(null)}
          onConfirm={async () => {
            await supabase.from("estoque_pecas").update({ ativo: false }).eq("id", delItem.id);
            toast.success("Peça desativada");
            setDelItem(null); fetchAll();
          }} />
      )}
    </div>
  );
};

const PecaFormDialog = ({ open, onOpenChange, item, fornecedores, onSaved }: any) => {
  const { oficina_id } = useAuth();
  const [f, setF] = useState<any>(item || {
    nome: "", categoria: "lataria", codigo: "", codigo_fabricante: "", marca: "",
    modelo_compativel: "", estoque_atual: 0, estoque_minimo: 0, custo_unitario: 0,
    preco_venda: 0, localizacao: "", fornecedor_id: null,
  });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!f.nome.trim()) return toast.error("Nome obrigatório");
    setSaving(true);
    const payload = {
      nome: f.nome.trim(), categoria: f.categoria, codigo: f.codigo || null,
      codigo_fabricante: f.codigo_fabricante || null, marca: f.marca || null,
      modelo_compativel: f.modelo_compativel || null,
      estoque_atual: Number(f.estoque_atual) || 0,
      estoque_minimo: Number(f.estoque_minimo) || 0,
      custo_unitario: Number(f.custo_unitario) || 0,
      preco_venda: Number(f.preco_venda) || 0,
      localizacao: f.localizacao || null, fornecedor_id: f.fornecedor_id || null,
    };
    const { error } = item
      ? await supabase.from("estoque_pecas").update(payload).eq("id", item.id)
      : await supabase.from("estoque_pecas").insert({ ...payload, oficina_id: oficina_id! });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(item ? "Peça atualizada" : "Peça criada");
    onSaved();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{item ? "Editar peça" : "Nova peça"}</DialogTitle></DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2"><Label>Nome *</Label><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div>
            <Label>Categoria *</Label>
            <Select value={f.categoria} onValueChange={(v) => setF({ ...f, categoria: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(PECA_CATS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Fornecedor</Label>
            <Select value={f.fornecedor_id || "__none__"} onValueChange={(v) => setF({ ...f, fornecedor_id: v === "__none__" ? null : v })}>
              <SelectTrigger><SelectValue placeholder="Nenhum" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Nenhum</SelectItem>
                {fornecedores.map((x: Fornecedor) => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Código interno</Label><Input value={f.codigo || ""} onChange={(e) => setF({ ...f, codigo: e.target.value })} /></div>
          <div><Label>Código fabricante</Label><Input value={f.codigo_fabricante || ""} onChange={(e) => setF({ ...f, codigo_fabricante: e.target.value })} /></div>
          <div><Label>Marca</Label><Input value={f.marca || ""} onChange={(e) => setF({ ...f, marca: e.target.value })} /></div>
          <div className="md:col-span-2"><Label>Modelo compatível</Label><Input placeholder="Ex: Gol G6 2013-2016" value={f.modelo_compativel || ""} onChange={(e) => setF({ ...f, modelo_compativel: e.target.value })} /></div>
          <div><Label>Estoque inicial</Label><Input type="number" step="0.01" value={f.estoque_atual} onChange={(e) => setF({ ...f, estoque_atual: e.target.value })} /></div>
          <div><Label>Estoque mínimo</Label><Input type="number" step="0.01" value={f.estoque_minimo} onChange={(e) => setF({ ...f, estoque_minimo: e.target.value })} /></div>
          <div><Label>Custo unitário (R$)</Label><Input type="number" step="0.01" value={f.custo_unitario} onChange={(e) => setF({ ...f, custo_unitario: e.target.value })} /></div>
          <div><Label>Preço de venda (R$)</Label><Input type="number" step="0.01" value={f.preco_venda} onChange={(e) => setF({ ...f, preco_venda: e.target.value })} /></div>
          <div className="md:col-span-2"><Label>Localização</Label><Input placeholder="Ex: Prateleira B2" value={f.localizacao || ""} onChange={(e) => setF({ ...f, localizacao: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ═══════════════════════════════════════════════════════════════
// Movimentação (insumo/peça)
// ═══════════════════════════════════════════════════════════════
const MovimentacaoDialog = ({ tipoEstoque, item, tipo, open, onOpenChange, onDone }: any) => {
  const { oficina_id } = useAuth();
  const [qtd, setQtd] = useState<string>(tipo === "ajuste" ? String(item.estoque_atual) : "");
  const [custo, setCusto] = useState<string>(String(item.custo_unitario || 0));
  const [precoVenda, setPrecoVenda] = useState<string>(String(item.preco_venda || 0));
  const [lote, setLote] = useState("");
  const [motivo, setMotivo] = useState<string>(tipo === "saida" ? "Uso em serviço" : "");
  const [saving, setSaving] = useState(false);

  const titulo = tipo === "entrada" ? "Registrar entrada" : tipo === "saida" ? "Registrar saída" : "Ajuste de inventário";
  const isPeca = tipoEstoque === "peca";
  const motivosSaida = ["Uso em serviço", "Perda", "Vencimento", "Outro"];

  const submit = async () => {
    const q = Number(qtd);
    if (!q || q <= 0) return toast.error("Quantidade inválida");
    if (tipo === "saida" && q > Number(item.estoque_atual)) return toast.error("Quantidade maior que estoque atual");
    setSaving(true);
    const realTipo = tipo === "saida" && motivo === "Perda" ? "perda" : tipo;
    const motivoFinal = tipo === "entrada" && lote ? `Lote ${lote}${motivo ? " · " + motivo : ""}` : motivo || null;
    const { error } = await supabase.from("movimentacoes_estoque").insert({
      oficina_id: oficina_id!, tipo_estoque: tipoEstoque, produto_id: item.id,
      tipo: realTipo, quantidade: q,
      custo_unitario: Number(custo) || 0,
      preco_venda: Number(precoVenda) || 0,
      motivo: motivoFinal,
    });
    if (!error && tipo === "entrada") {
      const upd: any = { custo_unitario: Number(custo) || 0 };
      if (isPeca) upd.preco_venda = Number(precoVenda) || 0;
      await supabase.from(isPeca ? "estoque_pecas" : "estoque_insumos").update(upd).eq("id", item.id);
    }
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Movimentação registrada");
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{item.nome} — Estoque atual: {item.estoque_atual}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>{tipo === "ajuste" ? "Quantidade real" : "Quantidade"} *</Label>
            <Input type="number" step="0.01" value={qtd} onChange={(e) => setQtd(e.target.value)} />
          </div>
          {tipo === "entrada" && (
            <>
              <div><Label>Custo unitário (R$)</Label><Input type="number" step="0.01" value={custo} onChange={(e) => setCusto(e.target.value)} /></div>
              {isPeca && <div><Label>Preço de venda (R$)</Label><Input type="number" step="0.01" value={precoVenda} onChange={(e) => setPrecoVenda(e.target.value)} /></div>}
              <div><Label>Lote</Label><Input value={lote} onChange={(e) => setLote(e.target.value)} /></div>
              <div><Label>Motivo</Label><Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex: Compra fornecedor X" /></div>
            </>
          )}
          {tipo === "saida" && (
            <div>
              <Label>Motivo</Label>
              <Select value={motivo} onValueChange={setMotivo}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{motivosSaida.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          {tipo === "ajuste" && (
            <div><Label>Motivo do ajuste</Label><Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex: Inventário físico" /></div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Salvando..." : "Confirmar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const HistoricoSheet = ({ tipoEstoque, produto, open, onOpenChange }: any) => {
  const [movs, setMovs] = useState<any[]>([]);
  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("movimentacoes_estoque").select("*")
        .eq("produto_id", produto.id).eq("tipo_estoque", tipoEstoque)
        .order("created_at", { ascending: false });
      setMovs(data || []);
    })();
  }, [produto.id, tipoEstoque]);
  const tipoCls = (t: string) => t === "entrada" ? "bg-green-600 text-green-50" : t === "ajuste" ? "bg-blue-600 text-blue-50" : t === "perda" ? "bg-red-600 text-red-50" : "bg-amber-500 text-amber-50";
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader><SheetTitle>Histórico — {produto.nome}</SheetTitle></SheetHeader>
        <div className="mt-4">
          {movs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma movimentação registrada.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr><th className="py-2">Data</th><th>Tipo</th><th className="text-right">Qtd</th><th className="text-right">Custo</th><th>Motivo</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movs.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 text-xs">{format(new Date(m.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}</td>
                    <td><Badge className={`${tipoCls(m.tipo)} hover:${tipoCls(m.tipo)}`}>{m.tipo}</Badge></td>
                    <td className="text-right font-mono">{m.quantidade}</td>
                    <td className="text-right font-mono text-xs">{brl(Number(m.custo_unitario))}</td>
                    <td className="text-xs text-muted-foreground">{m.motivo || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

const ConfirmDesativar = ({ nome, open, onOpenChange, onConfirm }: any) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Desativar "{nome}"?</AlertDialogTitle>
        <AlertDialogDescription>O item ficará oculto da lista. Você pode reativá-lo depois.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction onClick={onConfirm}>Desativar</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

// ═══════════════════════════════════════════════════════════════
// SUB-MÓDULO: EQUIPAMENTOS
// ═══════════════════════════════════════════════════════════════
const SubEquipamentos = ({ onBack }: { onBack: () => void }) => {
  const { oficina_id } = useAuth();
  const [items, setItems] = useState<Equip[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [novoOpen, setNovoOpen] = useState(false);
  const [editItem, setEditItem] = useState<Equip | null>(null);
  const [manutItem, setManutItem] = useState<Equip | null>(null);
  const [histItem, setHistItem] = useState<Equip | null>(null);
  const [estadoItem, setEstadoItem] = useState<Equip | null>(null);
  const [delItem, setDelItem] = useState<Equip | null>(null);

  const fetchAll = async () => {
    if (!oficina_id) return;
    setLoading(true);
    const [e, f] = await Promise.all([
      supabase.from("estoque_equipamentos").select("*").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
      supabase.from("fornecedores").select("*").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
    ]);
    setItems((e.data as Equip[]) || []);
    setFornecedores((f.data as Fornecedor[]) || []);
    setLoading(false);
  };
  useEffect(() => { fetchAll(); }, [oficina_id]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const filtered = items.filter((x) =>
    !search || x.nome.toLowerCase().includes(search.toLowerCase()) ||
    (x.codigo_patrimonio || "").toLowerCase().includes(search.toLowerCase())
  );

  const kpiTotal = items.length;
  const kpiManut = items.filter((x) => x.estado === "manutencao").length;
  const kpiAtras = items.filter((x) => x.proxima_manutencao && x.proxima_manutencao < todayIso && x.estado !== "inativo").length;

  const estadoCls = (e: string) => ({
    novo: "bg-blue-600 text-blue-50", bom: "bg-green-600 text-green-50",
    regular: "bg-amber-500 text-amber-50", manutencao: "bg-red-600 text-red-50",
    inativo: "bg-gray-600 text-gray-50",
  } as any)[e] || "bg-gray-500";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Button>
        <Button size="sm" onClick={() => setNovoOpen(true)}><Plus className="mr-2 h-4 w-4" /> Novo equipamento</Button>
      </div>
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Wrench className="h-6 w-6 text-[#3C3489]" /> Equipamentos e Ferramentas
        </h1>
        <p className="text-sm text-muted-foreground">Patrimônio da oficina e controle de manutenção.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <KpiCard icon={Package} label="Total ativos" value={kpiTotal} />
        <KpiCard icon={Wrench} label="Em manutenção" value={kpiManut} color={kpiManut > 0 ? "text-red-400" : ""} />
        <KpiCard icon={AlertTriangle} label="Manutenção atrasada" value={kpiAtras} color={kpiAtras > 0 ? "text-red-400" : ""} />
      </div>
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar por nome ou patrimônio..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? <p className="text-center text-sm text-muted-foreground py-8">Carregando...</p> :
       filtered.length === 0 ? <p className="text-center text-sm text-muted-foreground py-8">Nenhum equipamento cadastrado.</p> : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((x) => {
            const atras = x.proxima_manutencao && x.proxima_manutencao < todayIso;
            const proxIn15 = x.proxima_manutencao && !atras &&
              differenceInDays(parseISO(x.proxima_manutencao), new Date()) <= 15;
            return (
              <Card key={x.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold">{x.nome}</h3>
                      <p className="text-xs text-muted-foreground">{EQUIP_CATS[x.categoria] || x.categoria}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setManutItem(x)}><Wrench className="mr-2 h-4 w-4" /> Registrar manutenção</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setHistItem(x)}><History className="mr-2 h-4 w-4" /> Histórico</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setEstadoItem(x)}><Settings2 className="mr-2 h-4 w-4" /> Alterar estado</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setEditItem(x)}><Pencil className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDelItem(x)} className="text-destructive"><Power className="mr-2 h-4 w-4" /> Desativar</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`${estadoCls(x.estado)} hover:${estadoCls(x.estado)}`}>{x.estado}</Badge>
                    {x.codigo_patrimonio && <span className="text-xs text-muted-foreground">#{x.codigo_patrimonio}</span>}
                  </div>
                  {(x.marca || x.modelo) && <p className="text-xs text-muted-foreground">{[x.marca, x.modelo].filter(Boolean).join(" · ")}</p>}
                  {x.proxima_manutencao && (
                    <p className={`text-xs ${atras ? "text-red-400" : proxIn15 ? "text-amber-400" : "text-muted-foreground"}`}>
                      <CalendarClock className="mr-1 inline h-3 w-3" />
                      Próx. manutenção: {format(parseISO(x.proxima_manutencao), "dd/MM/yyyy")}
                      {atras && " · ATRASADA"}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {(novoOpen || editItem) && (
        <EquipFormDialog open={true} onOpenChange={(o) => { if (!o) { setNovoOpen(false); setEditItem(null); } }}
          item={editItem} fornecedores={fornecedores}
          onSaved={() => { setNovoOpen(false); setEditItem(null); fetchAll(); }} />
      )}
      {manutItem && <ManutencaoDialog equip={manutItem} open={true} onOpenChange={() => setManutItem(null)} onDone={() => { setManutItem(null); fetchAll(); }} />}
      {histItem && <ManutHistoricoSheet equip={histItem} open={true} onOpenChange={() => setHistItem(null)} />}
      {estadoItem && <AlterarEstadoDialog equip={estadoItem} open={true} onOpenChange={() => setEstadoItem(null)} onDone={() => { setEstadoItem(null); fetchAll(); }} />}
      {delItem && (
        <ConfirmDesativar nome={delItem.nome} open={true} onOpenChange={() => setDelItem(null)}
          onConfirm={async () => {
            await supabase.from("estoque_equipamentos").update({ ativo: false }).eq("id", delItem.id);
            toast.success("Equipamento desativado");
            setDelItem(null); fetchAll();
          }} />
      )}
    </div>
  );
};

const EquipFormDialog = ({ open, onOpenChange, item, fornecedores, onSaved }: any) => {
  const { oficina_id } = useAuth();
  const [f, setF] = useState<any>(item || {
    nome: "", categoria: "pistola_pintura", codigo_patrimonio: "", marca: "", modelo: "",
    numero_serie: "", estado: "bom", data_aquisicao: "", valor_aquisicao: 0,
    proxima_manutencao: "", localizacao: "", observacoes: "", fornecedor_id: null,
  });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!f.nome.trim()) return toast.error("Nome obrigatório");
    setSaving(true);
    const payload = {
      nome: f.nome.trim(), categoria: f.categoria,
      codigo_patrimonio: f.codigo_patrimonio || null, marca: f.marca || null,
      modelo: f.modelo || null, numero_serie: f.numero_serie || null,
      estado: f.estado, data_aquisicao: f.data_aquisicao || null,
      valor_aquisicao: Number(f.valor_aquisicao) || 0,
      proxima_manutencao: f.proxima_manutencao || null,
      localizacao: f.localizacao || null, observacoes: f.observacoes || null,
      fornecedor_id: f.fornecedor_id || null,
    };
    const { error } = item
      ? await supabase.from("estoque_equipamentos").update(payload).eq("id", item.id)
      : await supabase.from("estoque_equipamentos").insert({ ...payload, oficina_id: oficina_id! });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(item ? "Atualizado" : "Equipamento criado");
    onSaved();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{item ? "Editar equipamento" : "Novo equipamento"}</DialogTitle></DialogHeader>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2"><Label>Nome *</Label><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div>
            <Label>Categoria *</Label>
            <Select value={f.categoria} onValueChange={(v) => setF({ ...f, categoria: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(EQUIP_CATS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Estado</Label>
            <Select value={f.estado} onValueChange={(v) => setF({ ...f, estado: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["novo","bom","regular","manutencao","inativo"].map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Código de patrimônio</Label><Input value={f.codigo_patrimonio || ""} onChange={(e) => setF({ ...f, codigo_patrimonio: e.target.value })} /></div>
          <div>
            <Label>Fornecedor</Label>
            <Select value={f.fornecedor_id || "__none__"} onValueChange={(v) => setF({ ...f, fornecedor_id: v === "__none__" ? null : v })}>
              <SelectTrigger><SelectValue placeholder="Nenhum" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Nenhum</SelectItem>
                {fornecedores.map((x: Fornecedor) => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Marca</Label><Input value={f.marca || ""} onChange={(e) => setF({ ...f, marca: e.target.value })} /></div>
          <div><Label>Modelo</Label><Input value={f.modelo || ""} onChange={(e) => setF({ ...f, modelo: e.target.value })} /></div>
          <div><Label>Número de série</Label><Input value={f.numero_serie || ""} onChange={(e) => setF({ ...f, numero_serie: e.target.value })} /></div>
          <div><Label>Data de aquisição</Label><Input type="date" value={f.data_aquisicao || ""} onChange={(e) => setF({ ...f, data_aquisicao: e.target.value })} /></div>
          <div><Label>Valor de aquisição (R$)</Label><Input type="number" step="0.01" value={f.valor_aquisicao} onChange={(e) => setF({ ...f, valor_aquisicao: e.target.value })} /></div>
          <div><Label>Próxima manutenção</Label><Input type="date" value={f.proxima_manutencao || ""} onChange={(e) => setF({ ...f, proxima_manutencao: e.target.value })} /></div>
          <div><Label>Localização</Label><Input value={f.localizacao || ""} onChange={(e) => setF({ ...f, localizacao: e.target.value })} /></div>
          <div className="md:col-span-2"><Label>Observações</Label><Textarea value={f.observacoes || ""} onChange={(e) => setF({ ...f, observacoes: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const ManutencaoDialog = ({ equip, open, onOpenChange, onDone }: any) => {
  const { oficina_id } = useAuth();
  const [tipo, setTipo] = useState("preventiva");
  const [descricao, setDescricao] = useState("");
  const [custo, setCusto] = useState("0");
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [proxima, setProxima] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const { error } = await supabase.from("manutencoes_equipamento").insert({
      oficina_id: oficina_id!, equipamento_id: equip.id, tipo,
      descricao: descricao || null, custo: Number(custo) || 0,
      data_manutencao: data, proxima_manutencao: proxima || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Manutenção registrada");
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar manutenção</DialogTitle>
          <DialogDescription>{equip.nome}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Tipo</Label>
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="preventiva">Preventiva</SelectItem>
                <SelectItem value="corretiva">Corretiva</SelectItem>
                <SelectItem value="calibracao">Calibração</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label>Descrição</Label><Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} /></div>
          <div><Label>Custo (R$)</Label><Input type="number" step="0.01" value={custo} onChange={(e) => setCusto(e.target.value)} /></div>
          <div><Label>Data da manutenção</Label><Input type="date" value={data} onChange={(e) => setData(e.target.value)} /></div>
          <div><Label>Próxima manutenção</Label><Input type="date" value={proxima} onChange={(e) => setProxima(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "..." : "Registrar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const ManutHistoricoSheet = ({ equip, open, onOpenChange }: any) => {
  const [list, setList] = useState<any[]>([]);
  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("manutencoes_equipamento").select("*")
        .eq("equipamento_id", equip.id).order("data_manutencao", { ascending: false });
      setList(data || []);
    })();
  }, [equip.id]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader><SheetTitle>Histórico — {equip.nome}</SheetTitle></SheetHeader>
        <div className="mt-4 space-y-3">
          {list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma manutenção registrada.</p> :
            list.map((m) => (
              <div key={m.id} className="rounded-lg border border-border p-3">
                <div className="flex justify-between">
                  <Badge>{m.tipo}</Badge>
                  <span className="text-xs text-muted-foreground">{format(parseISO(m.data_manutencao), "dd/MM/yyyy")}</span>
                </div>
                {m.descricao && <p className="mt-2 text-sm">{m.descricao}</p>}
                <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                  <span>Custo: {brl(Number(m.custo))}</span>
                  {m.proxima_manutencao && <span>Próxima: {format(parseISO(m.proxima_manutencao), "dd/MM/yyyy")}</span>}
                </div>
              </div>
            ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};

const AlterarEstadoDialog = ({ equip, open, onOpenChange, onDone }: any) => {
  const [estado, setEstado] = useState(equip.estado);
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    setSaving(true);
    const { error } = await supabase.from("estoque_equipamentos").update({ estado }).eq("id", equip.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Estado atualizado");
    onDone();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Alterar estado — {equip.nome}</DialogTitle></DialogHeader>
        <div>
          <Label>Estado</Label>
          <Select value={estado} onValueChange={setEstado}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["novo","bom","regular","manutencao","inativo"].map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ═══════════════════════════════════════════════════════════════
// SUB-MÓDULO: FORNECEDORES
// ═══════════════════════════════════════════════════════════════
const SubFornecedores = ({ onBack }: { onBack: () => void }) => {
  const { oficina_id } = useAuth();
  const [items, setItems] = useState<Fornecedor[]>([]);
  const [counts, setCounts] = useState<Record<string, { insumos: number; pecas: number }>>({});
  const [search, setSearch] = useState("");
  const [novoOpen, setNovoOpen] = useState(false);
  const [editItem, setEditItem] = useState<Fornecedor | null>(null);

  const fetchAll = async () => {
    if (!oficina_id) return;
    const [f, i, p] = await Promise.all([
      supabase.from("fornecedores").select("*").eq("oficina_id", oficina_id).order("nome"),
      supabase.from("estoque_insumos").select("fornecedor_id").eq("oficina_id", oficina_id).eq("ativo", true),
      supabase.from("estoque_pecas").select("fornecedor_id").eq("oficina_id", oficina_id).eq("ativo", true),
    ]);
    setItems((f.data as Fornecedor[]) || []);
    const c: Record<string, { insumos: number; pecas: number }> = {};
    (i.data || []).forEach((x: any) => {
      if (!x.fornecedor_id) return;
      c[x.fornecedor_id] = c[x.fornecedor_id] || { insumos: 0, pecas: 0 };
      c[x.fornecedor_id].insumos++;
    });
    (p.data || []).forEach((x: any) => {
      if (!x.fornecedor_id) return;
      c[x.fornecedor_id] = c[x.fornecedor_id] || { insumos: 0, pecas: 0 };
      c[x.fornecedor_id].pecas++;
    });
    setCounts(c);
  };
  useEffect(() => { fetchAll(); }, [oficina_id]);

  const filtered = items.filter((x) =>
    !search || x.nome.toLowerCase().includes(search.toLowerCase()) ||
    (x.cnpj || "").includes(search)
  );

  const tipoLabel: any = { insumos: "Insumos", pecas: "Peças", equipamentos: "Equipamentos", geral: "Geral" };

  const toggleAtivo = async (x: Fornecedor) => {
    await supabase.from("fornecedores").update({ ativo: !x.ativo }).eq("id", x.id);
    fetchAll();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Button>
        <Button size="sm" onClick={() => setNovoOpen(true)}><Plus className="mr-2 h-4 w-4" /> Novo fornecedor</Button>
      </div>
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Truck className="h-6 w-6" /> Fornecedores</h1>
      </div>
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar por nome ou CNPJ..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {filtered.length === 0 && <p className="col-span-full text-center text-sm text-muted-foreground py-6">Nenhum fornecedor.</p>}
        {filtered.map((x) => {
          const c = counts[x.id] || { insumos: 0, pecas: 0 };
          return (
            <Card key={x.id} className={x.ativo ? "" : "opacity-60"}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold">{x.nome}</h3>
                    <Badge variant="outline" className="mt-1">{tipoLabel[x.tipo]}</Badge>
                  </div>
                  <Switch checked={x.ativo} onCheckedChange={() => toggleAtivo(x)} />
                </div>
                {x.cnpj && <p className="text-xs text-muted-foreground"><Building2 className="mr-1 inline h-3 w-3" />{x.cnpj}</p>}
                {x.telefone && <a href={`tel:${x.telefone}`} className="block text-xs text-primary"><Phone className="mr-1 inline h-3 w-3" />{x.telefone}</a>}
                {x.email && <a href={`mailto:${x.email}`} className="block text-xs text-primary truncate"><Mail className="mr-1 inline h-3 w-3" />{x.email}</a>}
                <p className="text-xs text-muted-foreground">{c.insumos} insumo{c.insumos !== 1 && "s"} · {c.pecas} peça{c.pecas !== 1 && "s"}</p>
                <Button size="sm" variant="outline" className="w-full" onClick={() => setEditItem(x)}>Editar</Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {(novoOpen || editItem) && (
        <FornecedorFormDialog open={true} onOpenChange={(o: boolean) => { if (!o) { setNovoOpen(false); setEditItem(null); } }}
          item={editItem} onSaved={() => { setNovoOpen(false); setEditItem(null); fetchAll(); }} />
      )}
    </div>
  );
};

const FornecedorFormDialog = ({ open, onOpenChange, item, onSaved }: any) => {
  const { oficina_id } = useAuth();
  const [f, setF] = useState<any>(item || {
    nome: "", tipo: "geral", cnpj: "", telefone: "", email: "", observacoes: "",
  });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!f.nome.trim()) return toast.error("Nome obrigatório");
    setSaving(true);
    const payload = {
      nome: f.nome.trim(), tipo: f.tipo, cnpj: f.cnpj || null,
      telefone: f.telefone || null, email: f.email || null,
      observacoes: f.observacoes || null,
    };
    const { error } = item
      ? await supabase.from("fornecedores").update(payload).eq("id", item.id)
      : await supabase.from("fornecedores").insert({ ...payload, oficina_id: oficina_id! });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(item ? "Atualizado" : "Criado");
    onSaved();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item ? "Editar fornecedor" : "Novo fornecedor"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Nome *</Label><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div>
            <Label>Tipo *</Label>
            <Select value={f.tipo} onValueChange={(v) => setF({ ...f, tipo: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="insumos">Insumos</SelectItem>
                <SelectItem value="pecas">Peças</SelectItem>
                <SelectItem value="equipamentos">Equipamentos</SelectItem>
                <SelectItem value="geral">Geral</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>CNPJ</Label><Input value={f.cnpj || ""} onChange={(e) => setF({ ...f, cnpj: e.target.value })} /></div>
            <div><Label>Telefone</Label><Input value={f.telefone || ""} onChange={(e) => setF({ ...f, telefone: e.target.value })} /></div>
          </div>
          <div><Label>E-mail</Label><Input type="email" value={f.email || ""} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div><Label>Observações</Label><Textarea value={f.observacoes || ""} onChange={(e) => setF({ ...f, observacoes: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "..." : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ═══════════════════════════════════════════════════════════════
// SUB-MÓDULO: PEDIDOS DE COMPRA
// ═══════════════════════════════════════════════════════════════
type PedidoItem = {
  tipo_item: "insumo" | "peca" | "equipamento";
  produto_id?: string;
  nome: string;
  quantidade: number;
  custo_unitario: number;
  // for new equipment
  categoria?: string;
};

const SubPedidos = ({ onBack }: { onBack: () => void }) => {
  const { oficina_id } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [statusFiltro, setStatusFiltro] = useState("__all__");
  const [fornFiltro, setFornFiltro] = useState("__all__");
  const [novoOpen, setNovoOpen] = useState(false);
  const [recebItem, setRecebItem] = useState<any | null>(null);

  const fetchAll = async () => {
    if (!oficina_id) return;
    const [p, f] = await Promise.all([
      supabase.from("pedidos_compra").select("*").eq("oficina_id", oficina_id).order("created_at", { ascending: false }),
      supabase.from("fornecedores").select("*").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
    ]);
    setItems(p.data || []);
    setFornecedores((f.data as Fornecedor[]) || []);
  };
  useEffect(() => { fetchAll(); }, [oficina_id]);

  const filtered = items.filter((x) => {
    if (statusFiltro !== "__all__" && x.status !== statusFiltro) return false;
    if (fornFiltro !== "__all__" && x.fornecedor_id !== fornFiltro) return false;
    return true;
  });

  const statusCls: any = {
    rascunho: "bg-gray-500", enviado: "bg-blue-600", parcial: "bg-amber-500",
    recebido: "bg-green-600", cancelado: "bg-red-600",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Button>
        <Button size="sm" onClick={() => setNovoOpen(true)}><Plus className="mr-2 h-4 w-4" /> Novo pedido</Button>
      </div>
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><ShoppingCart className="h-6 w-6" /> Pedidos de Compra</h1>
      </div>
      <div className="flex flex-wrap gap-3 rounded-lg border border-border bg-card p-3">
        <Select value={statusFiltro} onValueChange={setStatusFiltro}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todos status</SelectItem>
            {Object.keys(statusCls).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={fornFiltro} onValueChange={setFornFiltro}>
          <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todos fornecedores</SelectItem>
            {fornecedores.map((f) => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr><th className="p-3">Nº</th><th className="p-3">Data</th><th className="p-3">Fornecedor</th><th className="p-3">Status</th><th className="p-3 text-right">Valor</th><th className="p-3"></th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Nenhum pedido.</td></tr>}
              {filtered.map((p) => {
                const f = fornecedores.find((x) => x.id === p.fornecedor_id);
                return (
                  <tr key={p.id}>
                    <td className="p-3 font-mono">#{p.numero}</td>
                    <td className="p-3 text-muted-foreground">{format(parseISO(p.data_pedido), "dd/MM/yyyy")}</td>
                    <td className="p-3">{f?.nome || "—"}</td>
                    <td className="p-3"><Badge className={`${statusCls[p.status]} text-white hover:${statusCls[p.status]}`}>{p.status}</Badge></td>
                    <td className="p-3 text-right font-mono">{brl(Number(p.valor_total))}</td>
                    <td className="p-3 text-right">
                      {(p.status === "enviado" || p.status === "rascunho" || p.status === "parcial") && (
                        <Button size="sm" variant="outline" onClick={() => setRecebItem(p)}>Receber</Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {novoOpen && (
        <PedidoFormDialog open={true} onOpenChange={() => setNovoOpen(false)}
          fornecedores={fornecedores} onSaved={() => { setNovoOpen(false); fetchAll(); }} />
      )}
      {recebItem && (
        <ReceberPedidoDialog pedido={recebItem} open={true} onOpenChange={() => setRecebItem(null)}
          onDone={() => { setRecebItem(null); fetchAll(); }} />
      )}
    </div>
  );
};

const PedidoFormDialog = ({ open, onOpenChange, fornecedores, onSaved }: any) => {
  const { oficina_id } = useAuth();
  const [step, setStep] = useState(1);
  const [fornecedor, setFornecedor] = useState("");
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [obs, setObs] = useState("");
  const [linhas, setLinhas] = useState<PedidoItem[]>([]);
  const [insumos, setInsumos] = useState<any[]>([]);
  const [pecas, setPecas] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!oficina_id) return;
    (async () => {
      const [i, p] = await Promise.all([
        supabase.from("estoque_insumos").select("id,nome,custo_unitario").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
        supabase.from("estoque_pecas").select("id,nome,custo_unitario").eq("oficina_id", oficina_id).eq("ativo", true).order("nome"),
      ]);
      setInsumos(i.data || []);
      setPecas(p.data || []);
    })();
  }, [oficina_id]);

  const addLinha = () => setLinhas([...linhas, { tipo_item: "insumo", nome: "", quantidade: 1, custo_unitario: 0 }]);
  const updLinha = (i: number, patch: Partial<PedidoItem>) => setLinhas(linhas.map((l, idx) => idx === i ? { ...l, ...patch } : l));
  const remLinha = (i: number) => setLinhas(linhas.filter((_, idx) => idx !== i));

  const total = linhas.reduce((s, l) => s + (Number(l.quantidade) * Number(l.custo_unitario)), 0);
  const tipos = new Set(linhas.map((l) => l.tipo_item));
  const tipoEstoque = tipos.size > 1 ? "misto" : (linhas[0]?.tipo_item || "misto") as any;

  const save = async () => {
    if (linhas.length === 0) return toast.error("Adicione ao menos um item");
    setSaving(true);
    const { error } = await supabase.from("pedidos_compra").insert({
      oficina_id: oficina_id!,
      fornecedor_id: fornecedor || null,
      tipo_estoque: tipoEstoque === "equipamento" ? "equipamento" : tipoEstoque,
      itens: linhas as any,
      valor_total: total,
      data_pedido: data,
      observacoes: obs || null,
      status: "enviado",
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Pedido criado");
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Novo pedido — Passo {step}/2</DialogTitle></DialogHeader>
        {step === 1 ? (
          <div className="space-y-3">
            <div>
              <Label>Fornecedor</Label>
              <Select value={fornecedor || "__none__"} onValueChange={(v) => setFornecedor(v === "__none__" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Sem fornecedor</SelectItem>
                  {fornecedores.map((x: Fornecedor) => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Data do pedido</Label><Input type="date" value={data} onChange={(e) => setData(e.target.value)} /></div>
            <div><Label>Observações</Label><Textarea value={obs} onChange={(e) => setObs(e.target.value)} /></div>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button onClick={() => setStep(2)}>Próximo</Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-3">
            {linhas.map((l, i) => (
              <div key={i} className="rounded-lg border border-border p-3 space-y-2">
                <div className="grid gap-2 md:grid-cols-4">
                  <Select value={l.tipo_item} onValueChange={(v) => updLinha(i, { tipo_item: v as any, produto_id: undefined, nome: "" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="insumo">Insumo</SelectItem>
                      <SelectItem value="peca">Peça</SelectItem>
                      <SelectItem value="equipamento">Equipamento</SelectItem>
                    </SelectContent>
                  </Select>
                  {l.tipo_item === "equipamento" ? (
                    <>
                      <Input className="md:col-span-2" placeholder="Nome do novo equipamento" value={l.nome} onChange={(e) => updLinha(i, { nome: e.target.value })} />
                      <Select value={l.categoria || "outro_equipamento"} onValueChange={(v) => updLinha(i, { categoria: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{Object.entries(EQUIP_CATS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                      </Select>
                    </>
                  ) : (
                    <Select value={l.produto_id || ""} onValueChange={(v) => {
                      const list = l.tipo_item === "insumo" ? insumos : pecas;
                      const prod = list.find((x: any) => x.id === v);
                      updLinha(i, { produto_id: v, nome: prod?.nome || "", custo_unitario: Number(prod?.custo_unitario) || 0 });
                    }}>
                      <SelectTrigger className="md:col-span-3"><SelectValue placeholder="Selecionar produto" /></SelectTrigger>
                      <SelectContent>
                        {(l.tipo_item === "insumo" ? insumos : pecas).map((x: any) => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="grid gap-2 md:grid-cols-3">
                  <div><Label className="text-xs">Quantidade</Label><Input type="number" step="0.01" value={l.quantidade} onChange={(e) => updLinha(i, { quantidade: Number(e.target.value) })} /></div>
                  <div><Label className="text-xs">Custo unitário</Label><Input type="number" step="0.01" value={l.custo_unitario} onChange={(e) => updLinha(i, { custo_unitario: Number(e.target.value) })} /></div>
                  <div className="flex items-end"><Button variant="outline" size="sm" onClick={() => remLinha(i)}>Remover</Button></div>
                </div>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addLinha}><Plus className="mr-2 h-4 w-4" /> Adicionar item</Button>
            <div className="text-right text-lg font-bold">Total: {brl(total)}</div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setStep(1)}>Voltar</Button>
              <Button onClick={save} disabled={saving || linhas.length === 0}>{saving ? "..." : "Criar pedido"}</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const ReceberPedidoDialog = ({ pedido, open, onOpenChange, onDone }: any) => {
  const { oficina_id } = useAuth();
  const [saving, setSaving] = useState(false);

  const receber = async () => {
    setSaving(true);
    const itens: PedidoItem[] = (pedido.itens || []) as any;
    for (const it of itens) {
      if (it.tipo_item === "insumo" && it.produto_id) {
        await supabase.from("movimentacoes_estoque").insert({
          oficina_id: oficina_id!, tipo_estoque: "insumo", produto_id: it.produto_id,
          tipo: "entrada", quantidade: it.quantidade,
          custo_unitario: it.custo_unitario, motivo: `Pedido #${pedido.numero}`,
        });
        await supabase.from("estoque_insumos").update({ custo_unitario: it.custo_unitario }).eq("id", it.produto_id);
      } else if (it.tipo_item === "peca" && it.produto_id) {
        await supabase.from("movimentacoes_estoque").insert({
          oficina_id: oficina_id!, tipo_estoque: "peca", produto_id: it.produto_id,
          tipo: "entrada", quantidade: it.quantidade,
          custo_unitario: it.custo_unitario, motivo: `Pedido #${pedido.numero}`,
        });
        await supabase.from("estoque_pecas").update({ custo_unitario: it.custo_unitario }).eq("id", it.produto_id);
      } else if (it.tipo_item === "equipamento") {
        await supabase.from("estoque_equipamentos").insert({
          oficina_id: oficina_id!, nome: it.nome,
          categoria: (it.categoria as any) || "outro_equipamento",
          fornecedor_id: pedido.fornecedor_id,
          valor_aquisicao: it.custo_unitario, estado: "novo",
          data_aquisicao: new Date().toISOString().slice(0, 10),
        });
      }
    }
    await supabase.from("pedidos_compra").update({
      status: "recebido", data_recebimento: new Date().toISOString().slice(0, 10),
    }).eq("id", pedido.id);
    setSaving(false);
    toast.success("Pedido recebido — estoque atualizado");
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Receber pedido #{pedido.numero}</DialogTitle>
          <DialogDescription>
            Confirmar a entrada de {(pedido.itens || []).length} item(ns) no estoque.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-1 text-sm">
          {(pedido.itens || []).map((it: PedidoItem, i: number) => (
            <li key={i} className="flex justify-between border-b border-border py-1">
              <span>{it.nome} <Badge variant="outline">{it.tipo_item}</Badge></span>
              <span className="font-mono">{it.quantidade} × {brl(it.custo_unitario)}</span>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={receber} disabled={saving}>{saving ? "Processando..." : "Confirmar recebimento"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DemoEstoque;
