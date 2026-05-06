import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { MoreHorizontal, ShieldCheck, Loader2, Info, AlertTriangle, Plus } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import SmokeTest from "@/components/admin/SmokeTest";

const InfoTip = ({ text }: { text: string }) => (
  <TooltipProvider delayDuration={150}>
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors" aria-label="Mais informações">
          <Info className="h-3.5 w-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
        {text}
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const TitleWithTip = ({ title, tip, className = "" }: { title: string; tip: string; className?: string }) => (
  <div className={`flex items-center gap-1.5 ${className}`}>
    <span>{title}</span>
    <InfoTip text={tip} />
  </div>
);

const SUPER_ADMIN_EMAIL = "onficinasaas@outlook.com";
const PRECO_STARTER = 197;
const PRECO_PRO = 297;

type Oficina = {
  id: string;
  nome: string;
  plano: string;
  created_at: string;
};

type OficinaRow = Oficina & {
  total_os: number;
  ultima_os: string | null;
};

const formatBRL = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const planoBadgeVariant = (plano: string): "default" | "secondary" | "outline" => {
  if (plano === "pro") return "default";
  if (plano === "starter") return "secondary";
  return "outline";
};

const BackOffice = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    if (user.email?.toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase()) {
      navigate("/admin", { replace: true });
      return;
    }
    setAuthorized(true);
  }, [user, authLoading, navigate]);

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 max-w-7xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">BackOffice ONficina</h1>
            <p className="text-sm text-muted-foreground">Painel exclusivo do super admin</p>
          </div>
        </div>
        <Badge variant="default" className="text-xs">Super Admin</Badge>
      </header>

      <Tabs defaultValue="metricas">
        <TabsList className="grid w-full grid-cols-6 max-w-3xl">
          <TabsTrigger value="metricas">Métricas</TabsTrigger>
          <TabsTrigger value="oficinas">Oficinas</TabsTrigger>
          <TabsTrigger value="demos">Demos</TabsTrigger>
          <TabsTrigger value="notificacoes">Notificações</TabsTrigger>
          <TabsTrigger value="financeiro">Financeiro</TabsTrigger>
          <TabsTrigger value="diagnostico">Diagnóstico</TabsTrigger>
        </TabsList>

        <TabsContent value="metricas" className="mt-6">
          <MetricasTab />
        </TabsContent>
        <TabsContent value="oficinas" className="mt-6">
          <OficinasTab />
        </TabsContent>
        <TabsContent value="demos" className="mt-6">
          <DemosTab />
        </TabsContent>
        <TabsContent value="notificacoes" className="mt-6">
          <NotificacoesTab />
        </TabsContent>
        <TabsContent value="financeiro" className="mt-6">
          <FinanceiroTab />
        </TabsContent>
        <TabsContent value="diagnostico" className="mt-6">
          <SmokeTest />
        </TabsContent>
      </Tabs>
    </div>
  );
};

/* ==================== MÉTRICAS ==================== */
const MetricasTab = () => {
  const [planos, setPlanos] = useState<Record<string, number>>({});
  const [crescimento, setCrescimento] = useState<{ mes: string; total: number }[]>([]);
  const [atividade, setAtividade] = useState({ osHoje: 0, osMes: 0, orcMes: 0 });
  const [erros, setErros] = useState<{ context: string; total: number; ultimo: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: ofs } = await supabase.from("oficinas").select("plano, created_at");
      const counts: Record<string, number> = {};
      const porMes: Record<string, number> = {};
      const seisMesesAtras = new Date();
      seisMesesAtras.setMonth(seisMesesAtras.getMonth() - 5);
      seisMesesAtras.setDate(1);
      seisMesesAtras.setHours(0, 0, 0, 0);

      ofs?.forEach((o) => {
        if (o.plano === "dev") return; // contas dev não entram nas métricas
        counts[o.plano] = (counts[o.plano] || 0) + 1;
        const d = new Date(o.created_at);
        if (d >= seisMesesAtras) {
          const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          porMes[k] = (porMes[k] || 0) + 1;
        }
      });
      setPlanos(counts);
      setCrescimento(
        Object.entries(porMes)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([mes, total]) => ({ mes, total })),
      );

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const mesInicio = new Date(today.getFullYear(), today.getMonth(), 1);

      const [osHojeR, osMesR, orcMesR] = await Promise.all([
        supabase
          .from("ordens_servico")
          .select("*", { count: "exact", head: true })
          .gte("created_at", today.toISOString()),
        supabase
          .from("ordens_servico")
          .select("*", { count: "exact", head: true })
          .gte("created_at", mesInicio.toISOString()),
        supabase
          .from("orcamentos")
          .select("*", { count: "exact", head: true })
          .gte("created_at", mesInicio.toISOString()),
      ]);

      setAtividade({
        osHoje: osHojeR.count ?? 0,
        osMes: osMesR.count ?? 0,
        orcMes: orcMesR.count ?? 0,
      });

      // Erros recentes (7 dias) agrupados por contexto
      const seteDias = new Date();
      seteDias.setDate(seteDias.getDate() - 7);
      const { data: errLogs } = await supabase
        .from("error_logs")
        .select("context, created_at")
        .gte("created_at", seteDias.toISOString());
      const agg: Record<string, { total: number; ultimo: string }> = {};
      errLogs?.forEach((e: any) => {
        const ctx = e.context ?? "(sem contexto)";
        if (!agg[ctx]) agg[ctx] = { total: 0, ultimo: e.created_at };
        agg[ctx].total++;
        if (e.created_at > agg[ctx].ultimo) agg[ctx].ultimo = e.created_at;
      });
      setErros(
        Object.entries(agg)
          .map(([context, v]) => ({ context, ...v }))
          .sort((a, b) => b.total - a.total)
          .slice(0, 5),
      );

      setLoading(false);
    })();
  }, []);

  const total = Object.values(planos).reduce((a, b) => a + b, 0) || 1;
  const inativas = total - (planos.starter || 0) - (planos.pro || 0);
  const starter = planos.starter || 0;
  const pro = planos.pro || 0;
  const mrr = starter * PRECO_STARTER + pro * PRECO_PRO;

  if (loading) return <Loader2 className="h-6 w-6 animate-spin text-primary" />;

  const maxBar = Math.max(...crescimento.map((c) => c.total), 1);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              <TitleWithTip title="Sem assinatura" tip="Oficinas cadastradas que ainda não assinaram nenhum plano pago. Sem acesso ao sistema até escolherem Starter ou Pro." />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inativas}</div>
            <p className="text-xs text-muted-foreground">{((inativas / total) * 100).toFixed(1)}% do total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              <TitleWithTip title="Starter" tip={`Oficinas no plano Starter (R$ ${PRECO_STARTER}/mês). Pipeline de OS, orçamentos, CRM e financeiro básico — 1 usuário.`} />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{starter}</div>
            <p className="text-xs text-muted-foreground">{formatBRL(starter * PRECO_STARTER)}/mês</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              <TitleWithTip title="Pro" tip={`Oficinas no plano Pro (R$ ${PRECO_PRO}/mês). Tudo do Starter + Pátio, agendamento online, site próprio, equipe e suporte prioritário.`} />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pro}</div>
            <p className="text-xs text-muted-foreground">{formatBRL(pro * PRECO_PRO)}/mês</p>
          </CardContent>
        </Card>
        <Card className="border-primary/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-primary">
              <TitleWithTip title="MRR Total" tip="Monthly Recurring Revenue: receita recorrente mensal estimada. Cálculo: (Starter × R$197) + (Pro × R$297). Não inclui oficinas em trial." />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatBRL(mrr)}</div>
            <p className="text-xs text-muted-foreground">Receita recorrente mensal</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <TitleWithTip title="Crescimento (últimos 6 meses)" tip="Quantidade de novas oficinas cadastradas em cada um dos últimos 6 meses. Indica o ritmo de aquisição de clientes — barras mais altas = mais cadastros no mês." />
          </CardTitle>
        </CardHeader>
        <CardContent>
          {crescimento.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem dados.</p>
          ) : (
            <div className="flex items-end gap-3 h-48">
              {crescimento.map((c) => (
                <div key={c.mes} className="flex-1 flex flex-col items-center gap-2">
                  <div className="text-xs font-medium">{c.total}</div>
                  <div
                    className="w-full bg-primary rounded-t"
                    style={{ height: `${(c.total / maxBar) * 100}%`, minHeight: 4 }}
                  />
                  <div className="text-xs text-muted-foreground">{c.mes}</div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm"><TitleWithTip title="OS hoje" tip="Total de Ordens de Serviço criadas hoje em todas as oficinas da plataforma. Indicador de uso diário do sistema." /></CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{atividade.osHoje}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm"><TitleWithTip title="OS este mês" tip="Total de Ordens de Serviço criadas desde o dia 1 do mês atual em todas as oficinas. Mede o volume de trabalho processado pela plataforma." /></CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{atividade.osMes}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm"><TitleWithTip title="Orçamentos este mês" tip="Total de orçamentos emitidos no mês atual em todas as oficinas. Bom indicador de potencial de vendas — orçamentos viram OS quando aprovados." /></CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{atividade.orcMes}</div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            <TitleWithTip
              title="Erros recentes (7 dias)"
              tip="Top 5 contextos com mais erros registrados nos últimos 7 dias. Útil para detectar regressões e priorizar correções."
            />
          </CardTitle>
        </CardHeader>
        <CardContent>
          {erros.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum erro registrado nos últimos 7 dias. ✅</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contexto</TableHead>
                  <TableHead className="text-right">Ocorrências</TableHead>
                  <TableHead>Último</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {erros.map((e) => (
                  <TableRow key={e.context}>
                    <TableCell className="font-mono text-xs">{e.context}</TableCell>
                    <TableCell className="text-right font-bold">{e.total}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(e.ultimo).toLocaleString("pt-BR")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

/* ==================== OFICINAS ==================== */
const OficinasTab = () => {
  const [rows, setRows] = useState<OficinaRow[]>([]);
  const [busca, setBusca] = useState("");
  const [loading, setLoading] = useState(true);
  const [planoDialog, setPlanoDialog] = useState<Oficina | null>(null);
  const [novoPlano, setNovoPlano] = useState("trial");
  const [notifDialog, setNotifDialog] = useState<Oficina | null>(null);
  const [notifMsg, setNotifMsg] = useState("");

  const carregar = async () => {
    setLoading(true);
    const { data: ofs } = await supabase
      .from("oficinas")
      .select("id, nome, plano, created_at")
      .order("created_at", { ascending: false });

    const ids = (ofs ?? []).map((o) => o.id);
    let osMap: Record<string, { total: number; ultima: string | null }> = {};
    if (ids.length > 0) {
      const { data: os } = await supabase
        .from("ordens_servico")
        .select("oficina_id, created_at")
        .in("oficina_id", ids);
      os?.forEach((o) => {
        const m = osMap[o.oficina_id] ?? { total: 0, ultima: null };
        m.total += 1;
        if (!m.ultima || o.created_at > m.ultima) m.ultima = o.created_at;
        osMap[o.oficina_id] = m;
      });
    }
    setRows(
      (ofs ?? []).map((o) => ({
        ...o,
        total_os: osMap[o.id]?.total ?? 0,
        ultima_os: osMap[o.id]?.ultima ?? null,
      })),
    );
    setLoading(false);
  };

  useEffect(() => {
    carregar();
  }, []);

  const filtradas = useMemo(
    () => rows.filter((r) => r.nome.toLowerCase().includes(busca.toLowerCase())),
    [rows, busca],
  );

  const alterarPlano = async () => {
    if (!planoDialog) return;
    const { error } = await supabase
      .from("oficinas")
      .update({ plano: novoPlano })
      .eq("id", planoDialog.id);
    if (error) return toast.error(error.message);
    toast.success(`Plano de ${planoDialog.nome} alterado para ${novoPlano}`);
    setPlanoDialog(null);
    carregar();
  };

  const enviarNotif = async () => {
    if (!notifDialog || !notifMsg.trim()) return;
    const { error } = await supabase
      .from("notificacoes_sistema")
      .insert({ oficina_id: notifDialog.id, mensagem: notifMsg.trim() });
    if (error) return toast.error(error.message);
    toast.success("Notificação enviada");
    setNotifDialog(null);
    setNotifMsg("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Oficinas cadastradas</CardTitle>
        <Input
          placeholder="Buscar por nome..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="max-w-sm mt-2"
        />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Criada em</TableHead>
                <TableHead>Total OS</TableHead>
                <TableHead>Última OS</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtradas.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.nome}</TableCell>
                  <TableCell>
                    <Badge variant={planoBadgeVariant(r.plano)}>{r.plano}</Badge>
                  </TableCell>
                  <TableCell>{new Date(r.created_at).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell>{r.total_os}</TableCell>
                  <TableCell>
                    {r.ultima_os ? new Date(r.ultima_os).toLocaleDateString("pt-BR") : "—"}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setPlanoDialog(r);
                            setNovoPlano(r.plano);
                          }}
                        >
                          Alterar plano
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setNotifDialog(r)}>
                          Enviar notificação
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {filtradas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Nenhuma oficina encontrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={!!planoDialog} onOpenChange={(o) => !o && setPlanoDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alterar plano de {planoDialog?.nome}</DialogTitle>
          </DialogHeader>
          <Select value={novoPlano} onValueChange={setNovoPlano}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="inativo">Inativo (sem assinatura)</SelectItem>
              <SelectItem value="starter">Starter</SelectItem>
              <SelectItem value="pro">Pro</SelectItem>
              <SelectItem value="dev">Dev (acesso total, fora das métricas)</SelectItem>
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlanoDialog(null)}>Cancelar</Button>
            <Button onClick={alterarPlano}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!notifDialog} onOpenChange={(o) => !o && setNotifDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar notificação para {notifDialog?.nome}</DialogTitle>
          </DialogHeader>
          <Textarea
            value={notifMsg}
            onChange={(e) => setNotifMsg(e.target.value.slice(0, 300))}
            placeholder="Mensagem (máx 300 caracteres)"
            rows={4}
          />
          <p className="text-xs text-muted-foreground">{notifMsg.length}/300</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNotifDialog(null)}>Cancelar</Button>
            <Button onClick={enviarNotif} disabled={!notifMsg.trim()}>Enviar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

/* ==================== NOTIFICAÇÕES ==================== */
const NotificacoesTab = () => {
  const [oficinas, setOficinas] = useState<Oficina[]>([]);
  const [destino, setDestino] = useState("all");
  const [msg, setMsg] = useState("");
  const [historico, setHistorico] = useState<any[]>([]);
  const [enviando, setEnviando] = useState(false);

  const carregar = async () => {
    const { data: ofs } = await supabase
      .from("oficinas")
      .select("id, nome, plano, created_at")
      .order("nome");
    setOficinas(ofs ?? []);

    const { data: hist } = await supabase
      .from("notificacoes_sistema")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    setHistorico(hist ?? []);
  };

  useEffect(() => {
    carregar();
  }, []);

  const enviar = async () => {
    if (!msg.trim()) return;
    setEnviando(true);
    if (destino === "all") {
      const { error } = await supabase
        .from("notificacoes_sistema")
        .insert(oficinas.map((o) => ({ oficina_id: o.id, mensagem: msg.trim() })));
      if (error) {
        toast.error(error.message);
        setEnviando(false);
        return;
      }
    } else {
      const { error } = await supabase
        .from("notificacoes_sistema")
        .insert({ oficina_id: destino, mensagem: msg.trim() });
      if (error) {
        toast.error(error.message);
        setEnviando(false);
        return;
      }
    }
    toast.success("Notificação enviada");
    setMsg("");
    setEnviando(false);
    carregar();
  };

  const nomeOficina = (id: string | null) =>
    id ? oficinas.find((o) => o.id === id)?.nome ?? "—" : "Global";

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Enviar notificação</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <Select value={destino} onValueChange={setDestino}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as oficinas</SelectItem>
              {oficinas.map((o) => (
                <SelectItem key={o.id} value={o.id}>{o.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            value={msg}
            onChange={(e) => setMsg(e.target.value.slice(0, 300))}
            placeholder="Mensagem (máx 300 caracteres)"
            rows={4}
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">{msg.length}/300</span>
            <Button onClick={enviar} disabled={!msg.trim() || enviando}>
              {enviando && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Enviar notificação
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Histórico (últimas 20)</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Destino</TableHead>
                <TableHead>Mensagem</TableHead>
                <TableHead>Lida</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {historico.map((h) => (
                <TableRow key={h.id}>
                  <TableCell>{new Date(h.created_at).toLocaleString("pt-BR")}</TableCell>
                  <TableCell>{nomeOficina(h.oficina_id)}</TableCell>
                  <TableCell className="max-w-md truncate">{h.mensagem}</TableCell>
                  <TableCell>{h.lida ? "Sim" : "Não"}</TableCell>
                </TableRow>
              ))}
              {historico.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    Nenhuma notificação enviada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

/* ==================== FINANCEIRO ==================== */
interface StripeMetrics {
  mrr: number;
  arr: number;
  active_subscriptions: number;
  canceled_this_month: number;
  new_this_month: number;
  net_growth: number;
}

const FinanceiroTab = () => {
  const [metrics, setMetrics] = useState<StripeMetrics | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [historico, setHistorico] = useState<any[]>([]);
  const [oficinasMap, setOficinasMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const fetchStripeMetrics = async () => {
    setMetricsLoading(true);
    setMetricsError(null);
    try {
      const { data, error } = await supabase.functions.invoke("admin-stripe-metrics");
      if (error) throw error;
      setMetrics(data as StripeMetrics);
    } catch (e: any) {
      setMetricsError(e?.message ?? "Erro ao buscar métricas do Stripe");
    } finally {
      setMetricsLoading(false);
    }
  };

  useEffect(() => {
    fetchStripeMetrics();
    (async () => {
      setLoading(true);
      const { data: ofs } = await supabase.from("oficinas").select("id, nome");
      const map: Record<string, string> = {};
      ofs?.forEach((o) => { map[o.id] = o.nome; });
      setOficinasMap(map);

      const trinta = new Date();
      trinta.setDate(trinta.getDate() - 30);
      const { data: hist } = await supabase
        .from("plan_changes")
        .select("*")
        .gte("changed_at", trinta.toISOString())
        .order("changed_at", { ascending: false });
      setHistorico(hist ?? []);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Badge variant="outline" className="gap-1.5 border-emerald-500/40 text-emerald-500">
          <ShieldCheck className="h-3.5 w-3.5" />
          Dados reais do Stripe
        </Badge>
        <Button variant="outline" size="sm" onClick={fetchStripeMetrics} disabled={metricsLoading}>
          {metricsLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
          Atualizar
        </Button>
      </div>

      {metricsError && (
        <Card className="border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {metricsError}
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {metricsLoading && !metrics ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2"><CardTitle className="text-sm"><div className="h-4 w-24 rounded bg-muted animate-pulse" /></CardTitle></CardHeader>
              <CardContent><div className="h-7 w-20 rounded bg-muted animate-pulse" /></CardContent>
            </Card>
          ))
        ) : (
          <>
            <Card className="border-primary/40">
              <CardHeader className="pb-2"><CardTitle className="text-sm"><TitleWithTip title="MRR (Stripe)" tip="Monthly Recurring Revenue real, calculado a partir das assinaturas ativas no Stripe (live). Anuais são divididas por 12." /></CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold">{formatBRL(metrics?.mrr ?? 0)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm"><TitleWithTip title="ARR (Stripe)" tip="Annual Recurring Revenue real. Cálculo: MRR × 12." /></CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold">{formatBRL(metrics?.arr ?? 0)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm"><TitleWithTip title="Assinaturas ativas" tip="Total de assinaturas ativas no Stripe agora." /></CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold">{metrics?.active_subscriptions ?? 0}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm"><TitleWithTip title="Crescimento líquido (30d)" tip="Novas assinaturas menos cancelamentos nos últimos 30 dias (Stripe)." /></CardTitle></CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(metrics?.net_growth ?? 0) > 0 ? "+" : ""}{metrics?.net_growth ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  +{metrics?.new_this_month ?? 0} novas · -{metrics?.canceled_this_month ?? 0} canceladas
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {loading && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
      <Card>
        <CardHeader><CardTitle><TitleWithTip title="Histórico de mudanças de plano (30 dias)" tip="Registro de todas as alterações de plano nos últimos 30 dias: upgrades (trial → starter/pro), downgrades e cancelamentos. Útil para acompanhar movimentação da base." /></CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Oficina</TableHead>
                <TableHead>De</TableHead>
                <TableHead>Para</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {historico.map((h) => (
                <TableRow key={h.id}>
                  <TableCell>{new Date(h.changed_at).toLocaleString("pt-BR")}</TableCell>
                  <TableCell>{oficinasMap[h.oficina_id] ?? "—"}</TableCell>
                  <TableCell><Badge variant="outline">{h.plano_anterior ?? "—"}</Badge></TableCell>
                  <TableCell><Badge variant={planoBadgeVariant(h.plano_novo)}>{h.plano_novo}</Badge></TableCell>
                </TableRow>
              ))}
              {historico.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    Nenhuma mudança nos últimos 30 dias.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

/* ==================== DEMOS ==================== */
type DemoOficina = {
  id: string;
  nome: string;
  plano: string;
  demo_expires_at: string | null;
  created_at: string;
};

const diasAteExpirar = (iso: string | null): number | null => {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
};

const DemosTab = () => {
  const [demos, setDemos] = useState<DemoOficina[]>([]);
  const [loading, setLoading] = useState(true);

  const [criarOpen, setCriarOpen] = useState(false);
  const [novoEmail, setNovoEmail] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [novoNomeOficina, setNovoNomeOficina] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [novaDuracao, setNovaDuracao] = useState<string>("14");
  const [novaDataCustom, setNovaDataCustom] = useState<string>("");
  const [criando, setCriando] = useState(false);

  const [estenderDialog, setEstenderDialog] = useState<DemoOficina | null>(null);
  const [estenderOpcao, setEstenderOpcao] = useState<string>("7");
  const [estenderCustom, setEstenderCustom] = useState<string>("");

  const [revogarDialog, setRevogarDialog] = useState<DemoOficina | null>(null);
  const [converterDialog, setConverterDialog] = useState<DemoOficina | null>(null);

  // Credenciais recém-criadas (mostradas após criar)
  const [credenciaisCriadas, setCredenciaisCriadas] = useState<{
    nomeOficina: string; email: string; senha: string;
  } | null>(null);

  // Detalhes / edição
  const [detalhesOf, setDetalhesOf] = useState<DemoOficina | null>(null);
  const [detalhesLoading, setDetalhesLoading] = useState(false);
  const [editEmail, setEditEmail] = useState("");
  const [editSenha, setEditSenha] = useState("");
  const [editNome, setEditNome] = useState("");
  const [editTelefone, setEditTelefone] = useState("");
  const [salvandoEdit, setSalvandoEdit] = useState(false);

  const abrirDetalhes = async (d: DemoOficina) => {
    setDetalhesOf(d);
    setDetalhesLoading(true);
    setEditEmail(""); setEditSenha(""); setEditNome(d.nome); setEditTelefone("");
    const { data, error } = await supabase.functions.invoke("admin-update-demo", {
      body: { action: "get", oficina_id: d.id },
    });
    setDetalhesLoading(false);
    if (error || (data as any)?.error) {
      toast.error((data as any)?.error ?? error?.message ?? "Erro");
      return;
    }
    setEditEmail((data as any).email ?? "");
    setEditNome((data as any).nome ?? "");
    setEditTelefone((data as any).telefone ?? "");
  };

  const salvarEdit = async () => {
    if (!detalhesOf) return;
    setSalvandoEdit(true);
    const { data, error } = await supabase.functions.invoke("admin-update-demo", {
      body: {
        action: "update",
        oficina_id: detalhesOf.id,
        nome: editNome,
        telefone: editTelefone,
        email: editEmail,
        senha: editSenha || undefined,
      },
    });
    setSalvandoEdit(false);
    if (error || (data as any)?.error) {
      return toast.error((data as any)?.error ?? error?.message ?? "Erro ao salvar");
    }
    toast.success("Conta atualizada");
    setDetalhesOf(null);
    carregar();
  };

  const carregar = async () => {
    setLoading(true);
    const { data: ds } = await supabase
      .from("oficinas")
      .select("id, nome, plano, demo_expires_at, created_at")
      .eq("plano", "dev")
      .order("demo_expires_at", { ascending: true, nullsFirst: false });
    setDemos((ds ?? []) as DemoOficina[]);
    setLoading(false);
  };

  useEffect(() => {
    carregar();
  }, []);

  const demosExpirados = demos.filter((d) => {
    const dias = diasAteExpirar(d.demo_expires_at);
    return dias !== null && dias < 0;
  });

  const calcExpiracao = (opcao: string, custom: string): string | null => {
    if (opcao === "custom") {
      if (!custom) return null;
      return new Date(custom + "T23:59:59").toISOString();
    }
    const dias = parseInt(opcao, 10);
    if (!Number.isFinite(dias)) return null;
    const d = new Date();
    d.setDate(d.getDate() + dias);
    return d.toISOString();
  };

  const criarDemo = async () => {
    if (!novoEmail.trim()) return toast.error("Informe o e-mail");
    if (novaSenha.length < 6) return toast.error("Senha deve ter ao menos 6 caracteres");
    if (!novoNomeOficina.trim()) return toast.error("Informe o nome da oficina");
    const expires = calcExpiracao(novaDuracao, novaDataCustom);
    if (!expires) return toast.error("Defina a duração");
    setCriando(true);
    const { data, error } = await supabase.functions.invoke("admin-create-demo", {
      body: {
        email: novoEmail.trim().toLowerCase(),
        senha: novaSenha,
        nomeOficina: novoNomeOficina.trim(),
        telefone: novoTelefone.trim() || null,
        expiresAt: expires,
      },
    });
    setCriando(false);
    if (error || (data as any)?.error) {
      let msg = (data as any)?.error ?? error?.message ?? "Erro ao criar demo";
      // supabase-js perde o body em respostas não-2xx; tentar extrair
      const ctx = (error as any)?.context;
      if (ctx && typeof ctx.json === "function") {
        try {
          const body = await ctx.json();
          if (body?.error) msg = body.error;
        } catch {
          try {
            const txt = await ctx.text();
            if (txt) msg = txt;
          } catch {}
        }
      }
      return toast.error(msg);
    }
    toast.success(`Demo criado para ${novoNomeOficina}!`);
    setCriarOpen(false);
    setCredenciaisCriadas({
      nomeOficina: novoNomeOficina.trim(),
      email: novoEmail.trim().toLowerCase(),
      senha: novaSenha,
    });
    setNovoEmail("");
    setNovaSenha("");
    setNovoNomeOficina("");
    setNovoTelefone("");
    setNovaDuracao("14");
    setNovaDataCustom("");
    carregar();
  };

  const estenderDemo = async () => {
    if (!estenderDialog) return;
    const expires = calcExpiracao(estenderOpcao, estenderCustom);
    if (!expires) return toast.error("Defina a nova data");
    const { error } = await supabase
      .from("oficinas")
      .update({ demo_expires_at: expires, plano: "dev" })
      .eq("id", estenderDialog.id);
    if (error) return toast.error(error.message);
    toast.success(`Demo de ${estenderDialog.nome} estendido`);
    setEstenderDialog(null);
    setEstenderOpcao("7");
    setEstenderCustom("");
    carregar();
  };

  const revogarDemo = async () => {
    if (!revogarDialog) return;
    const { error } = await supabase
      .from("oficinas")
      .update({ plano: "trial", demo_expires_at: null })
      .eq("id", revogarDialog.id);
    if (error) return toast.error(error.message);
    toast.success("Acesso revogado");
    setRevogarDialog(null);
    carregar();
  };

  const converterDemo = async () => {
    if (!converterDialog) return;
    const { error } = await supabase
      .from("oficinas")
      .update({ plano: "starter", demo_expires_at: null })
      .eq("id", converterDialog.id);
    if (error) return toast.error(error.message);
    toast.success(`${converterDialog.nome} convertido para Starter`);
    setConverterDialog(null);
    carregar();
  };

  const renderBadge = (iso: string | null) => {
    if (!iso) return <Badge variant="outline">Sem expiração</Badge>;
    const dias = diasAteExpirar(iso);
    if (dias === null) return <Badge variant="outline">—</Badge>;
    if (dias < 0)
      return (
        <Badge className="bg-red-500/15 text-red-400 hover:bg-red-500/15 border-red-500/30">
          Expirado
        </Badge>
      );
    if (dias <= 3)
      return (
        <Badge className="bg-amber-500/15 text-amber-400 hover:bg-amber-500/15 border-amber-500/30">
          {dias} dia(s)
        </Badge>
      );
    return (
      <Badge className="bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/15 border-emerald-500/30">
        {dias} dia(s)
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      {demosExpirados.length > 0 && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <p className="text-sm text-red-400">
            {demosExpirados.length} demo(s) expirado(s) — serão revertidos automaticamente pelo cron.
          </p>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Contas demo ativas</CardTitle>
          <Button size="sm" onClick={() => setCriarOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" /> Criar demo
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Criada em</TableHead>
                  <TableHead>Expira em</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {demos.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.nome}</TableCell>
                    <TableCell>{new Date(d.created_at).toLocaleDateString("pt-BR")}</TableCell>
                    <TableCell>
                      {d.demo_expires_at
                        ? new Date(d.demo_expires_at).toLocaleDateString("pt-BR")
                        : "—"}
                    </TableCell>
                    <TableCell>{renderBadge(d.demo_expires_at)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => abrirDetalhes(d)}>
                            Ver / editar detalhes
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setEstenderDialog(d)}>
                            Estender demo
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setRevogarDialog(d)}>
                            Revogar acesso
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setConverterDialog(d)}>
                            Converter para Starter
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
                {demos.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      Nenhuma conta demo ativa.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Criar demo */}
      <Dialog open={criarOpen} onOpenChange={setCriarOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar nova conta demo</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Nome da oficina</label>
              <Input
                value={novoNomeOficina}
                onChange={(e) => setNovoNomeOficina(e.target.value)}
                placeholder="Ex: Restauracar"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">E-mail</label>
                <Input
                  type="email"
                  value={novoEmail}
                  onChange={(e) => setNovoEmail(e.target.value)}
                  placeholder="dono@oficina.com"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Senha</label>
                <Input
                  type="text"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Telefone (opcional)</label>
              <Input
                value={novoTelefone}
                onChange={(e) => setNovoTelefone(e.target.value)}
                placeholder="(27) 99999-9999"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Duração</label>
              <Select value={novaDuracao} onValueChange={setNovaDuracao}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 dias</SelectItem>
                  <SelectItem value="14">14 dias</SelectItem>
                  <SelectItem value="30">30 dias</SelectItem>
                  <SelectItem value="60">60 dias</SelectItem>
                  <SelectItem value="custom">Personalizado</SelectItem>
                </SelectContent>
              </Select>
              {novaDuracao === "custom" && (
                <Input
                  type="date"
                  className="mt-2"
                  value={novaDataCustom}
                  onChange={(e) => setNovaDataCustom(e.target.value)}
                />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCriarOpen(false)} disabled={criando}>Cancelar</Button>
            <Button onClick={criarDemo} disabled={criando}>
              {criando ? "Criando..." : "Criar conta demo"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Estender */}
      <Dialog open={!!estenderDialog} onOpenChange={(o) => !o && setEstenderDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Estender demo de {estenderDialog?.nome}</DialogTitle>
          </DialogHeader>
          <Select value={estenderOpcao} onValueChange={setEstenderOpcao}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">+7 dias</SelectItem>
              <SelectItem value="14">+14 dias</SelectItem>
              <SelectItem value="30">+30 dias</SelectItem>
              <SelectItem value="custom">Data personalizada</SelectItem>
            </SelectContent>
          </Select>
          {estenderOpcao === "custom" && (
            <Input
              type="date"
              value={estenderCustom}
              onChange={(e) => setEstenderCustom(e.target.value)}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEstenderDialog(null)}>Cancelar</Button>
            <Button onClick={estenderDemo}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revogar */}
      <AlertDialog open={!!revogarDialog} onOpenChange={(o) => !o && setRevogarDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revogar acesso de {revogarDialog?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza? A oficina perderá o acesso imediatamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={revogarDemo}>Revogar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Converter */}
      <AlertDialog open={!!converterDialog} onOpenChange={(o) => !o && setConverterDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Converter {converterDialog?.nome} para Starter?</AlertDialogTitle>
            <AlertDialogDescription>
              A oficina passará a ter o plano Starter ativo. Use após cobrança manual confirmada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={converterDemo}>Converter</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Credenciais recém-criadas */}
      <Dialog open={!!credenciaisCriadas} onOpenChange={(o) => !o && setCredenciaisCriadas(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Conta demo criada com sucesso</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">Guarde estas credenciais — a senha não será mostrada novamente.</p>
            <div className="rounded-md border p-3 space-y-1.5 font-mono text-xs">
              <div><span className="text-muted-foreground">Oficina:</span> {credenciaisCriadas?.nomeOficina}</div>
              <div><span className="text-muted-foreground">E-mail:</span> {credenciaisCriadas?.email}</div>
              <div><span className="text-muted-foreground">Senha:</span> {credenciaisCriadas?.senha}</div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (!credenciaisCriadas) return;
                navigator.clipboard.writeText(
                  `Oficina: ${credenciaisCriadas.nomeOficina}\nE-mail: ${credenciaisCriadas.email}\nSenha: ${credenciaisCriadas.senha}`,
                );
                toast.success("Copiado");
              }}
            >
              Copiar
            </Button>
            <Button onClick={() => setCredenciaisCriadas(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detalhes / editar */}
      <Dialog open={!!detalhesOf} onOpenChange={(o) => !o && setDetalhesOf(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detalhes de {detalhesOf?.nome}</DialogTitle>
          </DialogHeader>
          {detalhesLoading ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Nome da oficina</label>
                <Input value={editNome} onChange={(e) => setEditNome(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">E-mail</label>
                <Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Nova senha (deixe vazio para manter)</label>
                <Input type="text" value={editSenha} onChange={(e) => setEditSenha(e.target.value)} placeholder="Mínimo 6 caracteres" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Telefone</label>
                <Input value={editTelefone} onChange={(e) => setEditTelefone(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetalhesOf(null)} disabled={salvandoEdit}>Cancelar</Button>
            <Button onClick={salvarEdit} disabled={salvandoEdit || detalhesLoading}>
              {salvandoEdit ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BackOffice;
