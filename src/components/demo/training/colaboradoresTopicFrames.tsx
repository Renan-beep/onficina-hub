/**
 * Training frames for the Colaboradores module.
 */

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded border border-white/10 bg-[#111] p-2 space-y-1">{children}</div>
);

const ColabCard = ({
  nome, email, chips, inativo, highlight,
}: {
  nome: string; email?: string; chips?: string[]; inativo?: boolean; highlight?: boolean;
}) => (
  <div className={`flex items-center gap-2 rounded px-1.5 py-1.5 transition-all ${
    highlight ? "bg-white/[0.06] border border-primary/20" : "border border-white/5"
  } ${inativo ? "opacity-40" : ""}`}>
    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-[7px] text-primary font-bold">
      {nome.split(" ").map((n) => n[0]).slice(0, 2).join("")}
    </div>
    <div className="flex-1 min-w-0">
      <div className="text-[7px] font-medium">{nome}</div>
      {email && <div className="text-[5px] text-muted-foreground truncate">{email}</div>}
      {chips && (
        <div className="mt-0.5 flex gap-0.5 flex-wrap">
          {chips.map((c) => (
            <span key={c} className="rounded-full bg-primary/10 border border-primary/20 px-1 py-0.5 text-[5px] text-primary">{c}</span>
          ))}
        </div>
      )}
    </div>
    {inativo && (
      <span className="rounded-full bg-white/10 border border-white/20 px-1.5 py-0.5 text-[5px] text-muted-foreground">Inativo</span>
    )}
  </div>
);

/* ─── Topic 0: Adicionando colaboradores ─── */
export const adicionandoFrames = [
  {
    label: "Clique em '+ Novo' no topo",
    cursor: { x: 88, y: 12 },
    elements: (
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-[7px] font-bold uppercase">Colaboradores</span>
          <span className="rounded bg-primary/15 border border-primary/30 px-1.5 py-0.5 text-[6px] text-primary font-medium">+ Novo</span>
        </div>
      </div>
    ),
  },
  {
    label: "Preencha os dados do colaborador",
    cursor: { x: 50, y: 50 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">Novo colaborador</div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Nome</span>
          <span className="text-[6px]">Carlos Silva</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Email</span>
          <span className="text-[6px]">carlos@email.com</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Telefone</span>
          <span className="text-[6px]">(27) 99999-0000</span>
        </div>
      </Card>
    ),
  },
  {
    label: "Carlos aparece na lista",
    cursor: { x: 30, y: 30 },
    elements: (
      <div className="space-y-1">
        <ColabCard nome="Carlos Silva" email="carlos@email.com" highlight />
      </div>
    ),
  },
];

/* ─── Topic 1: Vínculo com serviços ─── */
export const vinculoFrames = [
  {
    label: "Vincule serviços ao colaborador",
    cursor: { x: 60, y: 40 },
    elements: (
      <ColabCard nome="Carlos Silva" email="carlos@email.com" chips={["Funilaria", "Preparação"]} />
    ),
  },
  {
    label: "Adicione mais serviços via select",
    cursor: { x: 50, y: 60 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">Vincular serviço</div>
        <div className="rounded border border-primary/30 bg-primary/5 px-1.5 py-1 flex justify-between">
          <span className="text-[6px]">Funilaria</span>
          <span className="text-[6px] text-primary">✓</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1 text-[6px] text-muted-foreground">Pintura</div>
        <div className="rounded border border-white/10 px-1.5 py-1 text-[6px] text-muted-foreground">Polimento</div>
      </Card>
    ),
  },
];

/* ─── Topic 2: Limites por plano ─── */
export const limitesFrames = [
  {
    label: "Plano Starter: até 2 colaboradores",
    cursor: { x: 50, y: 20 },
    elements: (
      <div className="space-y-2">
        <div className="flex justify-center">
          <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[6px] text-amber-400 font-medium">2/2 colaboradores · Starter</span>
        </div>
        <ColabCard nome="Carlos Silva" />
        <ColabCard nome="Marcos Lima" />
      </div>
    ),
  },
  {
    label: "Pro libera até 5 colaboradores",
    cursor: { x: 50, y: 20 },
    elements: (
      <div className="space-y-2">
        <div className="flex justify-center">
          <span className="rounded-full bg-green-500/15 border border-green-500/30 px-2 py-0.5 text-[6px] text-green-400 font-medium">3/5 colaboradores · Pro</span>
        </div>
        <ColabCard nome="Carlos Silva" />
        <ColabCard nome="Marcos Lima" />
        <ColabCard nome="Bruno Alves" highlight />
      </div>
    ),
  },
];

/* ─── Topic 3: Desativando colaboradores ─── */
export const desativandoColFrames = [
  {
    label: "Toggle ativo (verde)",
    cursor: { x: 85, y: 30 },
    elements: (
      <div className="flex items-center justify-between rounded border border-white/5 px-1.5 py-1.5">
        <span className="text-[7px]">Carlos Silva</span>
        <span className="rounded-full bg-green-500/20 border border-green-500/40 px-1.5 py-0.5 text-[5px] text-green-400">● Ativo</span>
      </div>
    ),
  },
  {
    label: "Desativado: card esmaecido",
    cursor: { x: 85, y: 30 },
    elements: (
      <ColabCard nome="Carlos Silva" email="carlos@email.com" inativo />
    ),
  },
];
