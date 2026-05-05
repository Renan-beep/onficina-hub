/**
 * Training frames for the Serviços module.
 */

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded border border-white/10 bg-[#111] p-2 space-y-1">{children}</div>
);

const ServicoRow = ({
  ordem, nome, duracao, ativo = true, highlight, action,
}: {
  ordem: number; nome: string; duracao: string; ativo?: boolean; highlight?: boolean; action?: React.ReactNode;
}) => (
  <div className={`flex items-center justify-between rounded px-1.5 py-1 transition-all ${
    highlight ? "bg-white/[0.06] border border-primary/20" : "border border-white/5"
  } ${!ativo ? "opacity-40" : ""}`}>
    <div className="flex items-center gap-1.5">
      <span className="text-[7px] font-bold text-primary w-3">{ordem}</span>
      <span className="text-[7px]">{nome}</span>
      <span className="text-[5px] text-muted-foreground">· {duracao}</span>
    </div>
    {action}
  </div>
);

/* ─── Topic 0: Cadastrando um serviço ─── */
export const cadastrandoFrames = [
  {
    label: "Clique em '+ Novo serviço'",
    cursor: { x: 88, y: 12 },
    elements: (
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-[7px] font-bold uppercase">Serviços</span>
          <span className="rounded bg-primary/15 border border-primary/30 px-1.5 py-0.5 text-[6px] text-primary font-medium">+ Novo serviço</span>
        </div>
        <ServicoRow ordem={1} nome="Pintura" duracao="180 min" />
      </div>
    ),
  },
  {
    label: "Preencha nome e duração",
    cursor: { x: 50, y: 50 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">Novo serviço</div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Nome</span>
          <span className="text-[6px]">Funilaria</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Duração</span>
          <span className="text-[6px]">120 min</span>
        </div>
        <div className="flex justify-end">
          <span className="rounded bg-primary/15 border border-primary/30 px-2 py-0.5 text-[6px] text-primary">Salvar</span>
        </div>
      </Card>
    ),
  },
  {
    label: "Serviço aparece na lista",
    cursor: { x: 30, y: 30 },
    elements: (
      <div className="space-y-1">
        <ServicoRow ordem={1} nome="Funilaria" duracao="120 min" highlight />
        <ServicoRow ordem={2} nome="Pintura" duracao="180 min" />
      </div>
    ),
  },
];

/* ─── Topic 1: Ordem de execução ─── */
export const ordemFrames = [
  {
    label: "Cada serviço tem ordem fixa",
    cursor: { x: 12, y: 30 },
    elements: (
      <div className="space-y-1">
        <ServicoRow ordem={1} nome="Funilaria" duracao="120 min" />
        <ServicoRow ordem={2} nome="Preparação" duracao="60 min" />
        <ServicoRow ordem={3} nome="Pintura" duracao="180 min" />
        <ServicoRow ordem={4} nome="Polimento" duracao="90 min" />
      </div>
    ),
  },
  {
    label: "Sequência de cima para baixo",
    cursor: { x: 12, y: 70 },
    elements: (
      <div className="space-y-1 relative">
        <ServicoRow ordem={1} nome="Funilaria" duracao="120 min" highlight />
        <div className="text-[8px] text-primary text-center">↓</div>
        <ServicoRow ordem={2} nome="Preparação" duracao="60 min" highlight />
        <div className="text-[8px] text-primary text-center">↓</div>
        <ServicoRow ordem={3} nome="Pintura" duracao="180 min" />
      </div>
    ),
  },
];

/* ─── Topic 2: Ativando e desativando ─── */
export const toggleFrames = [
  {
    label: "Serviço ativo aparece nas opções",
    cursor: { x: 85, y: 30 },
    elements: (
      <ServicoRow
        ordem={1} nome="Funilaria" duracao="120 min"
        action={<span className="rounded-full bg-green-500/20 border border-green-500/40 px-1.5 py-0.5 text-[5px] text-green-400">● Ativo</span>}
      />
    ),
  },
  {
    label: "Inativo: esmaecido e oculto em orçamentos",
    cursor: { x: 85, y: 30 },
    elements: (
      <ServicoRow
        ordem={1} nome="Funilaria" duracao="120 min" ativo={false}
        action={<span className="rounded-full bg-white/10 border border-white/20 px-1.5 py-0.5 text-[5px] text-muted-foreground">○ Inativo</span>}
      />
    ),
  },
];

/* ─── Topic 3: Editando e excluindo ─── */
export const editandoFrames = [
  {
    label: "Use o ícone de lápis",
    cursor: { x: 80, y: 30 },
    elements: (
      <ServicoRow
        ordem={1} nome="Funilaria" duracao="120 min"
        action={
          <div className="flex gap-1">
            <span className="rounded bg-primary/15 border border-primary/30 px-1 py-0.5 text-[5px] text-primary">✎</span>
            <span className="rounded bg-white/5 border border-white/10 px-1 py-0.5 text-[5px] text-muted-foreground">🗑</span>
          </div>
        }
      />
    ),
  },
  {
    label: "Edite nome, duração ou ordem",
    cursor: { x: 50, y: 50 },
    elements: (
      <Card>
        <div className="text-[7px] font-bold">Editar serviço</div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Nome</span>
          <span className="text-[6px]">Funilaria completa</span>
        </div>
        <div className="rounded border border-white/10 px-1.5 py-1">
          <span className="text-[5px] text-muted-foreground block">Duração</span>
          <span className="text-[6px]">150 min</span>
        </div>
        <div className="flex justify-end gap-1">
          <span className="rounded bg-white/5 border border-white/10 px-2 py-0.5 text-[6px] text-muted-foreground">Cancelar</span>
          <span className="rounded bg-primary/15 border border-primary/30 px-2 py-0.5 text-[6px] text-primary">Salvar</span>
        </div>
      </Card>
    ),
  },
];
