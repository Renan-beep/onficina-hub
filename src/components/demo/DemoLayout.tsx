import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Logo from "@/components/Logo";
import {
  FileText,
  Wrench,
  Users,
  UserRound,
  Calendar,
  Car,
  DollarSign,
  BarChart3,
  LogOut,
  RefreshCw,
  GraduationCap,
  Settings,
  LayoutGrid,
  TrendingUp,
  Bell,
  AlertTriangle,
  CalendarClock,
  FileBarChart2,
  Package,
  Menu,
  X,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

type Notif = {
  id: string;
  tipo: "lembrete" | "os_atrasada";
  titulo: string;
  descricao: string;
  data: string; // ISO date
  refId: string; // cliente_id (lembrete) or os_id (os_atrasada)
};

const baseNavItems = [
  { icon: FileText, label: "Gestão de OS", key: "os" },
  { icon: UserRound, label: "Clientes", key: "clientes" },
  { icon: Wrench, label: "Serviços", key: "servicos" },
  { icon: Users, label: "Colaboradores", key: "colaboradores" },
  { icon: Package, label: "Estoque", key: "estoque" },
  { icon: Calendar, label: "Agenda", key: "agenda" },
  { icon: Car, label: "Veículos", key: "veiculos" },
  { icon: DollarSign, label: "Financeiro", key: "financeiro" },
  { icon: FileBarChart2, label: "Dados de Orçamento", key: "dados-orcamento" },
  { icon: BarChart3, label: "Relatórios", key: "relatorios" },
  { icon: Settings, label: "Configurações", key: "config" },
];

const PRO_ONLY_NAV = [
  { icon: TrendingUp, label: "Analytics", key: "analytics" },
];

const PRO_PLANS = ["pro", "trial", "dev"];

interface DemoLayoutProps {
  activeKey: string;
  onNavigate: (key: string, osId?: string) => void;
  children: React.ReactNode;
}

const DemoLayout = ({ activeKey, onNavigate, children }: DemoLayoutProps) => {
  const navigate = useNavigate();
  const { signOut, oficina, oficina_id, isDono, isInGracePeriod } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const isPro = !!oficina?.plano && (PRO_PLANS.includes(oficina.plano) || isInGracePeriod);

  // Operadores não veem Configurações nem Financeiro
  const filteredBase = baseNavItems.filter((it) => {
    if (isDono) return true;
    return it.key !== "config" && it.key !== "financeiro";
  });

  // Sempre mostrar Pátio e Analytics; bloquear se não-Pro
  type NavItem = {
    icon: typeof FileText;
    label: string;
    key: string;
    proLocked?: boolean;
  };
  const navItems: NavItem[] = [
    filteredBase[0],
    { icon: LayoutGrid, label: "Pátio", key: "patio", proLocked: !isPro },
    ...filteredBase.slice(1),
    { icon: TrendingUp, label: "Analytics", key: "analytics", proLocked: !isPro },
  ];

  const handleNavClick = (item: NavItem) => {
    if (item.proLocked) {
      toast.info(`${item.label} está disponível no plano Pro`, {
        action: { label: "Fazer upgrade", onClick: () => navigate("/assinar") },
      });
      navigate("/assinar");
      return;
    }
    onNavigate(item.key);
  };


  // Badge: agendamentos pendentes
  const [pendentes, setPendentes] = useState(0);

  useEffect(() => {
    if (!oficina_id) return;
    let mounted = true;
    const fetchCount = async () => {
      const { count } = await supabase
        .from("agendamentos")
        .select("id", { count: "exact", head: true })
        .eq("oficina_id", oficina_id)
        .eq("confirmado", false);
      if (mounted) setPendentes(count || 0);
    };
    fetchCount();
    const ch = supabase
      .channel("agenda-badge")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agendamentos", filter: `oficina_id=eq.${oficina_id}` },
        (payload) => {
          fetchCount();
          if (payload.eventType === "INSERT" && (payload.new as { origem?: string })?.origem === "cliente") {
            toast.info("Novo agendamento online recebido!");
          }
        },
      )
      .subscribe();
    return () => {
      mounted = false;
      supabase.removeChannel(ch);
    };
  }, [oficina_id]);

  // Notificações: lembretes vencendo + OS atrasadas
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifReadAt, setNotifReadAt] = useState<number>(() => {
    const v = typeof window !== "undefined" ? localStorage.getItem("notif_read_at") : null;
    return v ? Number(v) : 0;
  });
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!oficina_id) return;
    let mounted = true;

    const fetchNotifs = async () => {
      const today = new Date();
      const todayIso = today.toISOString().slice(0, 10);
      const nowIso = today.toISOString();

      const [lembretesRes, osRes] = await Promise.all([
        supabase
          .from("crm_lembretes")
          .select("id, descricao, data_lembrete, cliente_id, clientes:cliente_id(nome)")
          .eq("oficina_id", oficina_id)
          .eq("concluido", false)
          .lte("data_lembrete", todayIso)
          .order("data_lembrete", { ascending: true }),
        supabase
          .from("ordens_servico")
          .select("id, prazo_estimado, stage, cliente_id, clientes:cliente_id(nome)")
          .eq("oficina_id", oficina_id)
          .lt("prazo_estimado", nowIso)
          .not("stage", "in", "(finalizado,recusado)")
          .order("prazo_estimado", { ascending: true }),
      ]);

      const list: Notif[] = [];
      (lembretesRes.data || []).forEach((l: any) => {
        list.push({
          id: `lemb-${l.id}`,
          tipo: "lembrete",
          titulo: l.clientes?.nome || "Cliente",
          descricao: l.descricao,
          data: l.data_lembrete,
          refId: l.cliente_id,
        });
      });
      (osRes.data || []).forEach((o: any) => {
        list.push({
          id: `os-${o.id}`,
          tipo: "os_atrasada",
          titulo: "OS atrasada",
          descricao: `OS de ${o.clientes?.nome || "cliente"} está atrasada`,
          data: o.prazo_estimado,
          refId: o.id,
        });
      });
      list.sort((a, b) => a.data.localeCompare(b.data));
      if (mounted) setNotifs(list);
    };

    fetchNotifs();
    const interval = setInterval(fetchNotifs, 60_000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [oficina_id]);

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    if (!notifOpen) return;
    const onClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [notifOpen]);

  const unread = notifs.filter((n) => new Date(n.data).getTime() >= notifReadAt).length;

  const toggleNotifs = () => {
    setNotifOpen((o) => {
      const next = !o;
      if (next) {
        const ts = Date.now();
        setNotifReadAt(ts);
        localStorage.setItem("notif_read_at", String(ts));
      }
      return next;
    });
  };

  const handleNotifClick = (n: Notif) => {
    setNotifOpen(false);
    if (n.tipo === "lembrete") onNavigate("clientes", n.refId);
    else onNavigate("os", n.refId);
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="flex h-14 items-center justify-between gap-2 px-3 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Logo size="sm" />
            <span className="hidden text-sm font-medium text-muted-foreground sm:inline">Sistema ONficina</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => onNavigate("treinamentos")}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors sm:px-3 sm:py-2 ${
                activeKey === "treinamentos"
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary/15 text-primary hover:bg-primary/25"
              }`}
              title="Treinamentos"
            >
              <GraduationCap className="h-4 w-4" />
              <span className="hidden sm:inline">Treinamentos</span>
            </button>
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={toggleNotifs}
                className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                title="Notificações"
                aria-label="Notificações"
              >
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-lg border border-border bg-card shadow-xl">
                  <div className="flex items-center justify-between border-b border-border px-3 py-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      Notificações
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {notifs.length} no total
                    </span>
                  </div>
                  {notifs.length === 0 ? (
                    <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                      Tudo em dia! Nenhuma notificação pendente.
                    </div>
                  ) : (
                    <ul className="max-h-96 divide-y divide-border overflow-y-auto">
                      {notifs.map((n) => {
                        const Icon = n.tipo === "lembrete" ? CalendarClock : AlertTriangle;
                        const iconCls =
                          n.tipo === "lembrete" ? "text-amber-400" : "text-red-400";
                        let dataLabel = "";
                        try {
                          const d = n.data.length === 10 ? parseISO(n.data) : new Date(n.data);
                          dataLabel = format(d, "dd/MM/yyyy", { locale: ptBR });
                        } catch {
                          dataLabel = n.data;
                        }
                        return (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => handleNotifClick(n)}
                              className="flex w-full items-start gap-2 px-3 py-2 text-left transition-colors hover:bg-muted"
                            >
                              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconCls}`} />
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-semibold text-foreground">
                                  {n.titulo}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">
                                  {n.descricao}
                                </div>
                                <div className="mt-0.5 text-[10px] text-muted-foreground">
                                  {dataLabel}
                                </div>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
            <button type="button" className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-2 rounded-lg border border-border bg-background px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:px-3 lg:flex"
              title="Sair"
            >
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sair</span>
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border lg:hidden"
              aria-label="Menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <nav className="hidden items-center overflow-x-auto px-3 lg:flex lg:px-6">
          <div className="flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`relative flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  activeKey === item.key
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                } ${item.proLocked ? "opacity-80" : ""}`}
                title={item.proLocked ? "Disponível no plano Pro — clique para fazer upgrade" : undefined}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {item.proLocked && (
                  <span className="ml-1 inline-flex items-center rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary">
                    Pro
                  </span>
                )}
                {item.key === "agenda" && pendentes > 0 && (
                  <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">
                    {pendentes}
                  </span>
                )}
              </button>
            ))}
          </div>
        </nav>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMenuOpen(false)}>
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
          <div
            className="absolute right-0 top-0 h-full w-72 max-w-[85%] overflow-y-auto border-l border-border bg-card p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Menu</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    handleNavClick(item);
                    setMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                    activeKey === item.key
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  <span className="flex-1">{item.label}</span>
                  {item.proLocked && (
                    <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary">
                      Pro
                    </span>
                  )}
                  {item.key === "agenda" && pendentes > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">
                      {pendentes}
                    </span>
                  )}
                </button>
              ))}
              <div className="mt-3 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <LogOut className="h-4 w-4" /> Sair
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="p-3 sm:p-4 lg:p-6">{children}</main>
    </div>
  );
};

export default DemoLayout;
