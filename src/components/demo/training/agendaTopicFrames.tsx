/**
 * Training frames for the Agenda module.
 */

const dias = [
  { dia: "Seg", h: "08:00–18:00", aberto: true },
  { dia: "Ter", h: "08:00–18:00", aberto: true },
  { dia: "Qua", h: "08:00–18:00", aberto: true },
  { dia: "Qui", h: "08:00–18:00", aberto: true },
  { dia: "Sex", h: "08:00–18:00", aberto: true },
  { dia: "Sáb", h: "08:00–12:00", aberto: true },
  { dia: "Dom", h: "Fechado", aberto: false },
];

/* ─── Topic 0: Horários de trabalho ─── */
export const horariosFrames = [
  {
    label: "Configure os horários da semana",
    cursor: { x: 30, y: 30 },
    elements: (
      <div className="space-y-0.5">
        {dias.map((d) => (
          <div key={d.dia} className={`flex justify-between rounded border px-1.5 py-1 ${
            d.aberto ? "border-white/5" : "border-white/5 opacity-40"
          }`}>
            <span className="text-[7px] font-medium">{d.dia}</span>
            <span className="text-[6px] text-muted-foreground">{d.h}</span>
            {d.aberto && <span className="text-[6px] text-green-400">✓</span>}
          </div>
        ))}
      </div>
    ),
  },
];

const Bar = ({ label, start, width, color }: { label: string; start: number; width: number; color: string }) => (
  <div className="relative h-3 rounded bg-white/[0.03] border border-white/5">
    <div
      className={`absolute top-0 h-full rounded ${color} flex items-center px-1`}
      style={{ left: `${start}%`, width: `${width}%` }}
    >
      <span className="text-[5px] text-white truncate">{label}</span>
    </div>
  </div>
);

/* ─── Topic 1: Agendamentos automáticos ─── */
export const agendamentosAutoFrames = [
  {
    label: "OS gera barra automática na agenda",
    cursor: { x: 40, y: 40 },
    elements: (
      <div className="space-y-1">
        <div className="flex justify-between text-[5px] text-muted-foreground px-1">
          <span>05/05</span><span>06/05</span><span>07/05</span><span>08/05</span><span>09/05</span>
        </div>
        <Bar label="BMW M3 · Carlos" start={0} width={60} color="bg-primary/70" />
      </div>
    ),
  },
  {
    label: "Várias OS aparecem em paralelo",
    cursor: { x: 50, y: 60 },
    elements: (
      <div className="space-y-1">
        <div className="flex justify-between text-[5px] text-muted-foreground px-1">
          <span>05/05</span><span>06/05</span><span>07/05</span><span>08/05</span><span>09/05</span>
        </div>
        <Bar label="BMW M3 · Carlos" start={0} width={60} color="bg-primary/70" />
        <Bar label="VW Golf · Marcos" start={20} width={60} color="bg-blue-500/70" />
      </div>
    ),
  },
];

/* ─── Topic 2: Capacidade ─── */
export const capacidadeFrames = [
  {
    label: "Vagas disponíveis no dia",
    cursor: { x: 50, y: 30 },
    elements: (
      <div className="rounded border border-white/10 bg-[#111] p-2 space-y-1.5">
        <div className="text-[7px] font-bold">06/05/2026 · Quarta</div>
        <div className="space-y-0.5">
          <div className="rounded border border-white/5 px-1.5 py-0.5 text-[6px]">🚗 BMW M3</div>
          <div className="rounded border border-white/5 px-1.5 py-0.5 text-[6px]">🚗 VW Golf</div>
          <div className="rounded border border-white/5 px-1.5 py-0.5 text-[6px]">🚗 Fiat Uno</div>
        </div>
        <span className="rounded-full bg-green-500/15 border border-green-500/30 px-2 py-0.5 text-[6px] text-green-400 font-medium block text-center">3 vagas disponíveis</span>
      </div>
    ),
  },
  {
    label: "Dia lotado: capacidade máxima",
    cursor: { x: 50, y: 30 },
    elements: (
      <div className="rounded border border-white/10 bg-[#111] p-2 space-y-1.5">
        <div className="text-[7px] font-bold">07/05/2026 · Quinta</div>
        <span className="rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[6px] text-red-400 font-medium block text-center">Capacidade máxima</span>
      </div>
    ),
  },
];
