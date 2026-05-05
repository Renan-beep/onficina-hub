/**
 * Training frames for the Financeiro module.
 */

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded border border-white/10 bg-[#111] p-2 space-y-1">{children}</div>
);

const Kpi = ({ valor, label, color = "text-foreground" }: { valor: string; label: string; color?: string }) => (
  <div className="rounded border border-white/10 bg-white/[0.02] p-1.5 text-center">
    <div className={`text-[8px] font-bold ${color}`}>{valor}</div>
    <div className="text-[5px] text-muted-foreground">{label}</div>
  </div>
);

/* ─── Topic 0: Dashboard financeiro ─── */
export const dashboardFrames = [
  {
    label: "4 KPIs principais no topo",
    cursor: { x: 50, y: 25 },
    elements: (
      <div className="grid grid-cols-2 gap-1">
        <Kpi valor="R$ 12.400" label="Faturamento" color="text-primary" />
        <Kpi valor="R$ 2.480" label="Ticket médio" />
        <Kpi valor="R$ 4.200" label="A receber" color="text-amber-400" />
        <Kpi valor="5" label="OS finalizadas" />
      </div>
    ),
  },
];

/* ─── Topic 1: Registrando recebimento ─── */
export const recebimentoFrames = [
  {
    label: "OS paga aparece com badge verde",
    cursor: { x: 80, y: 35 },
    elements: (
      <div className="flex items-center justify-between rounded border border-white/5 px-1.5 py-1.5">
        <div className="flex flex-col">
          <span className="text-[6px] font-mono text-primary">#A1B2C3</span>
          <span className="text-[7px]">João Silva · BMW M3</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[7px] text-primary font-semibold">R$ 4.200</span>
          <span className="rounded-full bg-green-500/20 border border-green-500/40 px-1.5 py-0.5 text-[5px] text-green-400">Pago · PIX</span>
        </div>
      </div>
    ),
  },
  {
    label: "Selecione a forma de pagamento",
    cursor: { x: 30, y: 50 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">Forma de pagamento</div>
        <div className="flex gap-1">
          <span className="flex-1 rounded bg-primary/15 border border-primary/30 px-1.5 py-1 text-center text-[6px] text-primary">PIX ✓</span>
          <span className="flex-1 rounded border border-white/10 px-1.5 py-1 text-center text-[6px] text-muted-foreground">Cartão</span>
          <span className="flex-1 rounded border border-white/10 px-1.5 py-1 text-center text-[6px] text-muted-foreground">Dinheiro</span>
        </div>
      </Card>
    ),
  },
];

/* ─── Topic 2: ID de pagamento ─── */
export const idPagamentoFrames = [
  {
    label: "Cada OS tem ID único de pagamento",
    cursor: { x: 25, y: 30 },
    elements: (
      <div className="rounded border border-white/5 px-1.5 py-1.5 space-y-0.5">
        <div className="text-[9px] font-mono text-primary font-bold">#A1B2C3</div>
        <div className="text-[6px] text-muted-foreground">João Silva — ABC1234</div>
      </div>
    ),
  },
];

/* ─── Topic 3: Lançamentos manuais ─── */
export const lancamentosFrames = [
  {
    label: "Botão para registrar despesa",
    cursor: { x: 88, y: 12 },
    elements: (
      <div className="flex justify-end">
        <span className="rounded bg-red-500/15 border border-red-500/30 px-1.5 py-0.5 text-[6px] text-red-400 font-medium">+ Despesa</span>
      </div>
    ),
  },
  {
    label: "Preencha descrição, valor e categoria",
    cursor: { x: 50, y: 50 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">Nova despesa</div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Descrição</span>
          <span className="text-[6px]">Tinta automotiva</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Valor</span>
          <span className="text-[6px]">R$ 320,00</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Categoria</span>
          <span className="text-[6px]">Insumos</span>
        </div>
      </Card>
    ),
  },
  {
    label: "Lançamento aparece em vermelho",
    cursor: { x: 30, y: 30 },
    elements: (
      <div className="flex items-center justify-between rounded border border-red-500/20 bg-red-500/5 px-1.5 py-1.5">
        <span className="text-[7px]">↓ Tinta automotiva</span>
        <span className="text-[7px] text-red-400 font-semibold">R$ 320,00</span>
      </div>
    ),
  },
];
