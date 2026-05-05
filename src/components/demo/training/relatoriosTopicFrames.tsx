/**
 * Training frames for the Relatórios module.
 */

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded border border-white/10 bg-[#111] p-2 space-y-1.5">{children}</div>
);

/* ─── Topic 0: Faturamento mensal ─── */
const meses = [
  { m: "Jan", v: 8, h: 35 },
  { m: "Fev", v: 9, h: 45 },
  { m: "Mar", v: 11, h: 60 },
  { m: "Abr", v: 14, h: 80 },
];

export const faturamentoFrames = [
  {
    label: "Gráfico de barras crescentes",
    cursor: { x: 50, y: 50 },
    elements: (
      <div className="space-y-1">
        <div className="flex items-end gap-1 h-20">
          {meses.map((mm) => (
            <div key={mm.m} className="flex-1 flex flex-col items-center justify-end gap-0.5">
              <span className="text-[5px] text-muted-foreground">R$ {mm.v}k</span>
              <div className="w-full rounded-t bg-primary/40" style={{ height: `${mm.h}%` }} />
              <span className="text-[5px] text-muted-foreground">{mm.m}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    label: "Mês atual destacado em laranja",
    cursor: { x: 80, y: 50 },
    elements: (
      <div className="space-y-1">
        <div className="flex items-end gap-1 h-20">
          {meses.map((mm) => (
            <div key={mm.m} className="flex-1 flex flex-col items-center justify-end gap-0.5">
              <span className="text-[5px] text-muted-foreground">R$ {mm.v}k</span>
              <div className="w-full rounded-t bg-primary/30" style={{ height: `${mm.h}%` }} />
              <span className="text-[5px] text-muted-foreground">{mm.m}</span>
            </div>
          ))}
          <div className="flex-1 flex flex-col items-center justify-end gap-0.5">
            <span className="text-[5px] text-primary font-bold">R$ 16k</span>
            <div className="w-full rounded-t bg-primary" style={{ height: "95%" }} />
            <span className="text-[5px] text-primary font-bold">Mai</span>
          </div>
        </div>
      </div>
    ),
  },
];

/* ─── Topic 1: Taxa de conversão ─── */
export const conversaoFrames = [
  {
    label: "Acompanhe sua taxa de aprovação",
    cursor: { x: 50, y: 50 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">Conversão de orçamentos</div>
        <div className="flex justify-between text-[6px]">
          <span>Enviados</span><span className="font-semibold">15</span>
        </div>
        <div className="flex justify-between text-[6px]">
          <span className="text-green-400">Aprovados</span>
          <span className="font-semibold text-green-400">11</span>
        </div>
        <div className="flex justify-between text-[6px]">
          <span className="text-red-400">Recusados</span>
          <span className="font-semibold text-red-400">4</span>
        </div>
        <div className="pt-1 border-t border-white/10 text-center">
          <span className="text-[10px] font-bold text-green-400">73%</span>
          <span className="text-[5px] text-muted-foreground block">de conversão</span>
        </div>
      </Card>
    ),
  },
];

/* ─── Topic 2: Ticket por serviço ─── */
export const ticketFrames = [
  {
    label: "Ticket médio por tipo de serviço",
    cursor: { x: 30, y: 30 },
    elements: (
      <div className="space-y-1">
        <div className="rounded border border-white/5 px-1.5 py-1 flex justify-between">
          <span className="text-[7px]">Funilaria completa</span>
          <span className="text-[6px] text-primary font-semibold">R$ 3.200 médio</span>
        </div>
        <div className="rounded border border-white/5 px-1.5 py-1 flex justify-between">
          <span className="text-[7px]">Pintura parcial</span>
          <span className="text-[6px] text-primary font-semibold">R$ 1.800 médio</span>
        </div>
        <div className="rounded border border-white/5 px-1.5 py-1 flex justify-between">
          <span className="text-[7px]">Polimento</span>
          <span className="text-[6px] text-primary font-semibold">R$ 450 médio</span>
        </div>
      </div>
    ),
  },
];

/* ─── Topic 3: Filtro de período ─── */
export const filtroFrames = [
  {
    label: "Selecione o período",
    cursor: { x: 80, y: 12 },
    elements: (
      <div className="space-y-1">
        <div className="flex justify-end">
          <span className="rounded border border-primary/30 bg-primary/5 px-2 py-0.5 text-[6px] text-primary font-medium">Março 2026 ▾</span>
        </div>
        <div className="rounded border border-white/5 px-1.5 py-1 text-[6px]">Faturamento: R$ 11.000</div>
      </div>
    ),
  },
  {
    label: "Números atualizam ao trocar mês",
    cursor: { x: 80, y: 12 },
    elements: (
      <div className="space-y-1">
        <div className="flex justify-end">
          <span className="rounded border border-primary/30 bg-primary/5 px-2 py-0.5 text-[6px] text-primary font-medium">Abril 2026 ▾</span>
        </div>
        <div className="rounded border border-primary/30 bg-primary/5 px-1.5 py-1 text-[6px] text-primary">Faturamento: R$ 14.000</div>
      </div>
    ),
  },
];
