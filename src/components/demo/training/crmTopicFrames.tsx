/**
 * Training frames for the CRM (Clientes) module.
 */

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded border border-white/10 bg-[#111] p-2 space-y-1">{children}</div>
);

const ClienteRow = ({
  nome, veiculo, qtdOs, total, highlight,
}: {
  nome: string; veiculo: string; qtdOs: number; total: string; highlight?: boolean;
}) => (
  <div className={`flex items-center justify-between rounded px-1.5 py-1 transition-all ${
    highlight ? "bg-white/[0.06] border border-primary/20" : "border border-white/5"
  }`}>
    <div className="flex flex-col">
      <span className="text-[7px] font-medium">{nome}</span>
      <span className="text-[5px] text-muted-foreground">{veiculo}</span>
    </div>
    <div className="flex flex-col items-end">
      <span className="text-[6px] text-muted-foreground">{qtdOs} OS</span>
      <span className="text-[6px] text-primary font-semibold">{total}</span>
    </div>
  </div>
);

/* ─── Topic 0: Lista de clientes ─── */
export const listaClientesFrames = [
  {
    label: "Tabela com todos os clientes",
    cursor: { x: 30, y: 30 },
    elements: (
      <div className="space-y-1">
        <ClienteRow nome="João Silva" veiculo="BMW M3" qtdOs={3} total="R$ 8.400" />
        <ClienteRow nome="Maria Costa" veiculo="Fiat Uno" qtdOs={1} total="R$ 1.200" />
        <ClienteRow nome="Pedro Alves" veiculo="VW Golf" qtdOs={2} total="R$ 3.800" />
      </div>
    ),
  },
  {
    label: "Busca em tempo real por nome ou veículo",
    cursor: { x: 50, y: 12 },
    elements: (
      <div className="space-y-1.5">
        <div className="rounded border border-primary/30 bg-primary/5 px-1.5 py-1 text-[6px]">🔍 BMW</div>
        <ClienteRow nome="João Silva" veiculo="BMW M3" qtdOs={3} total="R$ 8.400" highlight />
      </div>
    ),
  },
];

/* ─── Topic 1: Histórico do cliente ─── */
export const historicoClienteFrames = [
  {
    label: "Sheet lateral com histórico completo",
    cursor: { x: 60, y: 35 },
    elements: (
      <Card>
        <div className="flex justify-between items-center">
          <div>
            <div className="text-[7px] font-bold">João Silva</div>
            <div className="text-[5px] text-muted-foreground">(27) 99999-1234</div>
          </div>
          <span className="text-[6px] text-muted-foreground">✕</span>
        </div>
        <div className="space-y-0.5 pt-1 border-t border-white/10">
          <div className="flex justify-between text-[6px]">
            <span>OS #A1B2C3 · BMW M3</span>
            <span className="text-green-400">R$ 4.200</span>
          </div>
          <div className="flex justify-between text-[6px]">
            <span>OS #D4E5F6 · BMW M3</span>
            <span className="text-green-400">R$ 4.200</span>
          </div>
        </div>
      </Card>
    ),
  },
  {
    label: "Total acumulado do cliente",
    cursor: { x: 75, y: 80 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">João Silva</div>
        <div className="flex justify-end pt-1">
          <span className="rounded-full bg-green-500/15 border border-green-500/30 px-2 py-0.5 text-[6px] text-green-400 font-medium">R$ 8.400 gastos</span>
        </div>
      </Card>
    ),
  },
];

/* ─── Topic 2: Lembretes ─── */
export const lembretesFrames = [
  {
    label: "Seção de lembretes do cliente",
    cursor: { x: 40, y: 50 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">Lembretes</div>
        <div className="rounded border border-white/10 px-1.5 py-1 flex justify-between">
          <span className="text-[6px]">📅 Retorno 30 dias · 15/06/2026</span>
          <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-1 text-[5px] text-amber-400">Pendente</span>
        </div>
      </Card>
    ),
  },
  {
    label: "Adicione novo lembrete",
    cursor: { x: 50, y: 50 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">+ Lembrete</div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Tipo</span>
          <span className="text-[6px]">Retorno</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Data</span>
          <span className="text-[6px]">15/06/2026</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Descrição</span>
          <span className="text-[6px]">Ligar para João sobre revisão</span>
        </div>
      </Card>
    ),
  },
];

/* ─── Topic 3: Status ativo/inativo ─── */
export const statusFrames = [
  {
    label: "Cliente ativo (visita recente)",
    cursor: { x: 80, y: 30 },
    elements: (
      <div className="flex items-center justify-between rounded border border-white/5 px-1.5 py-1.5">
        <span className="text-[7px]">João Silva</span>
        <span className="rounded-full bg-green-500/20 border border-green-500/40 px-1.5 py-0.5 text-[5px] text-green-400">● Ativo</span>
      </div>
    ),
  },
  {
    label: "Inativo: sem visita há 90+ dias",
    cursor: { x: 80, y: 30 },
    elements: (
      <div className="flex items-center justify-between rounded border border-white/5 px-1.5 py-1.5 opacity-60">
        <span className="text-[7px]">Pedro Alves</span>
        <span className="rounded-full bg-red-500/20 border border-red-500/40 px-1.5 py-0.5 text-[5px] text-red-400">● Inativo</span>
      </div>
    ),
  },
];
