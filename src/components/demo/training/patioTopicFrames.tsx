/**
 * Training frames for the Pátio module.
 */

const Tabs = ({ active }: { active: number }) => {
  const labels = ["Por técnico", "Por serviço", "Por OS"];
  return (
    <div className="flex gap-1">
      {labels.map((l, i) => (
        <span
          key={l}
          className={`flex-1 rounded px-1.5 py-0.5 text-center text-[6px] ${
            active === i
              ? "bg-primary/15 border border-primary/30 text-primary font-medium"
              : "border border-white/10 text-muted-foreground"
          }`}
        >
          {active === i ? `${l} ✓` : l}
        </span>
      ))}
    </div>
  );
};

/* ─── Topic 0: 3 visões do pátio ─── */
export const visoesPatioFrames = [
  {
    label: "3 visões disponíveis",
    cursor: { x: 15, y: 15 },
    elements: <Tabs active={0} />,
  },
  {
    label: "Visão 'Por técnico' agrupa por colaborador",
    cursor: { x: 50, y: 50 },
    elements: (
      <div className="space-y-1">
        <Tabs active={0} />
        <div className="rounded border border-white/5 px-1.5 py-1 flex justify-between">
          <span className="text-[7px] font-medium">Carlos</span>
          <span className="text-[6px] text-muted-foreground">BMW M3 · Funilaria 🔵</span>
        </div>
        <div className="rounded border border-white/5 px-1.5 py-1 flex justify-between">
          <span className="text-[7px] font-medium">Marcos</span>
          <span className="text-[6px] text-muted-foreground">VW Golf · Pintura ⏳</span>
        </div>
      </div>
    ),
  },
  {
    label: "Visão 'Por serviço' mostra carga por etapa",
    cursor: { x: 45, y: 15 },
    elements: (
      <div className="space-y-1">
        <Tabs active={1} />
        <div className="rounded border border-white/5 px-1.5 py-1 flex justify-between">
          <span className="text-[7px]">Funilaria</span>
          <span className="text-[6px] text-primary font-semibold">3 carros</span>
        </div>
        <div className="rounded border border-white/5 px-1.5 py-1 flex justify-between">
          <span className="text-[7px]">Pintura</span>
          <span className="text-[6px] text-primary font-semibold">2 carros</span>
        </div>
      </div>
    ),
  },
];

/* ─── Topic 1: Acompanhar em tempo real ─── */
export const tempoRealPatioFrames = [
  {
    label: "Dot azul: serviço em andamento",
    cursor: { x: 20, y: 30 },
    elements: (
      <div className="flex items-center gap-2 rounded border border-white/5 px-1.5 py-1.5">
        <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse" />
        <span className="text-[7px]">BMW M3 · Carlos · Em andamento</span>
      </div>
    ),
  },
  {
    label: "Dot verde: serviço concluído",
    cursor: { x: 20, y: 30 },
    elements: (
      <div className="flex items-center gap-2 rounded border border-green-500/20 bg-green-500/5 px-1.5 py-1.5">
        <span className="h-2 w-2 rounded-full bg-green-400" />
        <span className="text-[7px]">BMW M3 · Carlos · Concluído ✓</span>
      </div>
    ),
  },
];

/* ─── Topic 2: Integração com Pipeline ─── */
export const integracaoPatioFrames = [
  {
    label: "Carro entra no pátio ao iniciar atendimento",
    cursor: { x: 30, y: 30 },
    elements: (
      <div className="space-y-1">
        <div className="text-[6px] text-muted-foreground">Pipeline → Em Atendimento</div>
        <div className="rounded border border-primary/30 bg-primary/5 px-1.5 py-1.5 text-[7px]">
          🚗 BMW M3 entrou no pátio
        </div>
      </div>
    ),
  },
  {
    label: "Carro some quando vai para Pagamento",
    cursor: { x: 30, y: 30 },
    elements: (
      <div className="space-y-1">
        <div className="text-[6px] text-muted-foreground">Pipeline → Pagamento</div>
        <div className="rounded border border-white/10 bg-white/[0.02] px-1.5 py-1.5 text-[7px] text-muted-foreground line-through">
          🚗 BMW M3 saiu do pátio
        </div>
      </div>
    ),
  },
];
