import { useState } from "react";
import {
  FileText, Wrench, Users, Calendar, Car, Activity,
  DollarSign, BarChart3, ChevronRight, Clock, BookOpen,
  UserCircle, Warehouse,
} from "lucide-react";
import TopicSimulation from "./training/TopicSimulation";
import {
  pipelineFrames,
  filtrandoFrames,
  respondendoFrames,
  avancandoFrames,
  aprovacaoFrames,
} from "./training/orcamentosTopicFrames";
import {
  cadastrandoFrames as svCadastrandoFrames,
  ordemFrames as svOrdemFrames,
  toggleFrames as svToggleFrames,
  editandoFrames as svEditandoFrames,
} from "./training/servicosTopicFrames";
import {
  adicionandoFrames as colAdicionandoFrames,
  vinculoFrames as colVinculoFrames,
  limitesFrames as colLimitesFrames,
  desativandoColFrames,
} from "./training/colaboradoresTopicFrames";
import {
  listaClientesFrames,
  historicoClienteFrames,
  lembretesFrames,
  statusFrames as crmStatusFrames,
} from "./training/crmTopicFrames";
import {
  dashboardFrames as finDashboardFrames,
  recebimentoFrames,
  idPagamentoFrames,
  lancamentosFrames,
} from "./training/financeiroTopicFrames";
import {
  visoesPatioFrames,
  tempoRealPatioFrames,
  integracaoPatioFrames,
} from "./training/patioTopicFrames";
import {
  horariosFrames,
  agendamentosAutoFrames,
  capacidadeFrames,
} from "./training/agendaTopicFrames";
import {
  faturamentoFrames,
  conversaoFrames,
  ticketFrames,
  filtroFrames,
} from "./training/relatoriosTopicFrames";

/* ───── Frames map por módulo/tópico ───── */
const topicFramesMap: Record<string, Record<number, any[]>> = {
  orcamentos: {
    0: pipelineFrames,
    1: filtrandoFrames,
    2: respondendoFrames,
    3: avancandoFrames,
    4: aprovacaoFrames,
  },
  servicos: {
    0: svCadastrandoFrames,
    1: svOrdemFrames,
    2: svToggleFrames,
    3: svEditandoFrames,
  },
  colaboradores: {
    0: colAdicionandoFrames,
    1: colVinculoFrames,
    2: colLimitesFrames,
    3: desativandoColFrames,
  },
  crm: {
    0: listaClientesFrames,
    1: historicoClienteFrames,
    2: lembretesFrames,
    3: crmStatusFrames,
  },
  financeiro: {
    0: finDashboardFrames,
    1: recebimentoFrames,
    2: idPagamentoFrames,
    3: lancamentosFrames,
  },
  patio: {
    0: visoesPatioFrames,
    1: tempoRealPatioFrames,
    2: integracaoPatioFrames,
  },
  agenda: {
    0: horariosFrames,
    1: agendamentosAutoFrames,
    2: capacidadeFrames,
  },
  relatorios: {
    0: faturamentoFrames,
    1: conversaoFrames,
    2: ticketFrames,
    3: filtroFrames,
  },
};

/* ───── Módulos de treinamento ───── */
const modulos = [
  {
    key: "orcamentos",
    icon: FileText,
    titulo: "Orçamentos (Pipeline)",
    duracao: "8 min",
    resumo: "Gerencie todo o ciclo de vida de um orçamento — do recebimento até a finalização — com a pipeline kanban de 8 estágios.",
    topicos: [
      { titulo: "Entendendo a Pipeline", descricao: "A pipeline é dividida em 8 estágios sequenciais: Enviado → Orçado → Aprovado → Aguardando Carro → Em Atendimento → Pagamento → Finalizados → Recusado. Cada card no topo mostra a quantidade de OS naquele estágio." },
      { titulo: "Filtrando por estágio", descricao: "Clique em qualquer card de estágio para filtrar a lista abaixo e ver apenas as OS daquele status. O card selecionado fica destacado com borda laranja." },
      { titulo: "Respondendo um orçamento", descricao: "Na etapa 'Enviado', abra a OS para definir os serviços necessários, atribuir valor a cada um e enviar a proposta ao cliente por WhatsApp ou e-mail." },
      { titulo: "Avançando etapas", descricao: "Use o botão de avançar (→) à direita de cada OS para mover para o próximo estágio. A transição de 'Pagamento' para 'Finalizados' só é permitida quando o pagamento está registrado." },
      { titulo: "Enviando link de aprovação", descricao: "Na etapa 'Orçado', gere o link de aprovação que será enviado ao cliente. Ele pode aprovar ou recusar diretamente pelo link, sem precisar de login." },
    ],
  },
  {
    key: "servicos",
    icon: Wrench,
    titulo: "Serviços",
    duracao: "4 min",
    resumo: "Cadastre e organize os serviços que sua oficina oferece, definindo ordem de execução e tempo estimado.",
    topicos: [
      { titulo: "Cadastrando um serviço", descricao: "Clique em '+ Novo' no canto superior direito. Preencha: nome do serviço (ex: Funilaria), duração estimada em minutos e a ordem de execução no fluxo da oficina." },
      { titulo: "Ordem de execução", descricao: "O número à esquerda de cada serviço define a sequência. Exemplo: 1-Funilaria → 2-Preparação → 3-Pintura → 4-Polimento → 5-Montagem." },
      { titulo: "Ativando e desativando", descricao: "Serviços inativos ficam esmaecidos e não aparecem como opção ao criar orçamentos." },
      { titulo: "Editando e excluindo", descricao: "Use o ícone de lápis para editar nome, duração ou ordem. O ícone de lixeira remove o serviço permanentemente." },
    ],
  },
  {
    key: "colaboradores",
    icon: Users,
    titulo: "Colaboradores",
    duracao: "5 min",
    resumo: "Gerencie a equipe da oficina, vincule colaboradores aos serviços e respeite os limites do seu plano.",
    topicos: [
      { titulo: "Adicionando colaboradores", descricao: "Clique em '+ Novo' e preencha nome, e-mail e telefone. O sistema mostra quantas vagas estão disponíveis no seu plano." },
      { titulo: "Vínculo com serviços", descricao: "Cada colaborador pode ser vinculado a um ou mais serviços. Isso define quais etapas ele pode executar no módulo 'Em Atendimento'." },
      { titulo: "Limites por plano", descricao: "Starter: até 2 colaboradores. Pro: até 5." },
      { titulo: "Desativando colaboradores", descricao: "Colaboradores podem ser desativados sem excluir. Útil para férias ou afastamentos." },
    ],
  },
  {
    key: "crm",
    icon: UserCircle,
    titulo: "Clientes (CRM)",
    duracao: "5 min",
    resumo: "Centralize informações dos clientes, consulte histórico de OS, configure lembretes e acompanhe status de relacionamento.",
    topicos: [
      { titulo: "Lista de clientes", descricao: "Veja todos os clientes com nome, veículo principal, quantidade de OS realizadas e total já gasto. Use a busca para filtrar por nome, veículo ou placa em tempo real." },
      { titulo: "Histórico do cliente", descricao: "Abra qualquer cliente para ver o painel lateral com dados de contato e o histórico completo de ordens de serviço, com valores e status." },
      { titulo: "Lembretes", descricao: "Crie lembretes vinculados ao cliente — como retorno em 30 dias, revisão programada ou ligação de pós-venda — com data e descrição." },
      { titulo: "Status ativo/inativo", descricao: "Clientes com visita recente aparecem como 'Ativo'. Quem está há 90+ dias sem voltar é marcado como 'Inativo' para você priorizar reativações." },
    ],
  },
  {
    key: "patio",
    icon: Warehouse,
    titulo: "Pátio",
    duracao: "5 min",
    resumo: "Visualize em tempo real os carros que estão na oficina, organizados por técnico, por serviço ou por OS.",
    topicos: [
      { titulo: "3 visões do pátio", descricao: "Alterne entre 'Por técnico' (carga de trabalho de cada colaborador), 'Por serviço' (quantos carros em cada etapa) e 'Por OS' (lista detalhada)." },
      { titulo: "Acompanhar em tempo real", descricao: "Cada carro mostra um indicador colorido: azul pulsando (em andamento), verde (concluído), cinza (aguardando)." },
      { titulo: "Integração com Pipeline", descricao: "Carros entram automaticamente no pátio ao avançar para 'Em Atendimento' e saem quando vão para 'Pagamento'. Sem cadastro manual." },
    ],
  },
  {
    key: "agenda",
    icon: Calendar,
    titulo: "Agenda",
    duracao: "4 min",
    resumo: "Configure os horários de funcionamento e visualize todos os agendamentos automáticos gerados pelas OS.",
    topicos: [
      { titulo: "Horários de trabalho", descricao: "Configure hora de início e fim de cada dia da semana. Dias fechados (ex: domingo) ficam desabilitados na agenda." },
      { titulo: "Agendamentos automáticos", descricao: "Toda OS em atendimento aparece como uma barra horizontal cobrindo os dias previstos de trabalho, com nome do veículo e técnico responsável." },
      { titulo: "Capacidade", descricao: "Cada dia mostra quantos carros simultâneos cabem. Quando bate o limite, o dia é marcado como 'Capacidade máxima' para evitar sobrecarga." },
    ],
  },
  {
    key: "veiculos",
    icon: Car,
    titulo: "Veículos",
    duracao: "3 min",
    resumo: "Consulte o histórico completo de veículos que já passaram pela oficina.",
    topicos: [
      { titulo: "Lista de veículos", descricao: "Cada veículo mostra: placa, marca/modelo/ano, cor, nome do proprietário e quantidade de OS realizadas." },
      { titulo: "Busca rápida", descricao: "Use o campo de busca para filtrar por placa, modelo ou nome do proprietário. A busca é em tempo real." },
      { titulo: "Histórico do veículo", descricao: "Clique nos três pontos (⋯) para ver o histórico completo de serviços realizados naquele veículo." },
    ],
  },
  {
    key: "atendimento",
    icon: Activity,
    titulo: "Em Atendimento",
    duracao: "5 min",
    resumo: "Acompanhe o progresso dos serviços em execução. Cada serviço é iniciado e concluído por inteiro pelo técnico responsável.",
    topicos: [
      { titulo: "Visão geral", descricao: "Cada OS em atendimento mostra: número, veículo, cliente, lista de serviços e valor orçado." },
      { titulo: "Iniciando e concluindo serviços", descricao: "Clique em 'Iniciar' para marcar um serviço como em andamento. Quando o técnico terminar, clique em 'Concluir'. Não há sub-etapas — cada serviço é tratado por inteiro." },
      { titulo: "Observações", descricao: "Adicione observações em cada serviço para registrar peças usadas, particularidades do veículo ou orientações para o próximo turno." },
    ],
  },
  {
    key: "financeiro",
    icon: DollarSign,
    titulo: "Financeiro",
    duracao: "6 min",
    resumo: "Controle simples de recebimentos, despesas e indicadores financeiros da oficina.",
    topicos: [
      { titulo: "Dashboard financeiro", descricao: "No topo, 4 indicadores: Faturamento mensal, Ticket médio, Valor a receber e OS finalizadas." },
      { titulo: "Registrando recebimento", descricao: "Para cada OS em pagamento, escolha a forma (PIX, cartão, dinheiro) e registre o recebimento. A OS avança automaticamente para 'Finalizados'." },
      { titulo: "ID de pagamento", descricao: "Cada OS recebe um ID curto e único que aparece em destaque, facilitando a identificação no extrato bancário e no recibo." },
      { titulo: "Lançamentos manuais", descricao: "Registre despesas avulsas (insumos, contas, manutenção) com descrição, valor e categoria. Elas entram no cálculo do resultado mensal." },
    ],
  },
  {
    key: "relatorios",
    icon: BarChart3,
    titulo: "Relatórios",
    duracao: "4 min",
    resumo: "Visualize métricas de desempenho da oficina com gráficos e indicadores-chave.",
    topicos: [
      { titulo: "Faturamento mensal", descricao: "Gráfico de barras mostrando a evolução do faturamento mês a mês, com destaque para o mês corrente." },
      { titulo: "Taxa de conversão", descricao: "Acompanhe quantos orçamentos foram enviados, quantos viraram OS aprovadas e qual é o percentual de conversão da oficina." },
      { titulo: "Ticket por serviço", descricao: "Veja qual é o ticket médio de cada tipo de serviço (funilaria, pintura, polimento) para entender onde está sua maior receita." },
      { titulo: "Filtro de período", descricao: "Use o seletor de mês para filtrar todos os indicadores e comparar resultados entre períodos diferentes." },
    ],
  },
];

const DemoTreinamentos = () => {
  const [moduloAtivo, setModuloAtivo] = useState(modulos[0].key);
  const [topicoAberto, setTopicoAberto] = useState<number | null>(0);

  const modulo = modulos.find((m) => m.key === moduloAtivo)!;
  const Icon = modulo.icon;

  const getTopicFrames = (topicIndex: number) => {
    return topicFramesMap[moduloAtivo]?.[topicIndex] || null;
  };

  return (
    <>
      <div className="mb-6 flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold uppercase tracking-wide">Treinamentos do Sistema</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Sidebar — lista de módulos */}
        <div className="space-y-1">
          {modulos.map((m) => {
            const MIcon = m.icon;
            const isActive = moduloAtivo === m.key;
            return (
              <button
                key={m.key}
                onClick={() => { setModuloAtivo(m.key); setTopicoAberto(0); }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "text-muted-foreground hover:bg-white/5 border border-transparent"
                }`}
              >
                <MIcon className="h-4 w-4 shrink-0" />
                <span className="flex-1 truncate">{m.titulo}</span>
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {m.duracao}
                </span>
              </button>
            );
          })}
        </div>

        {/* Conteúdo do módulo */}
        <div>
          {/* Header do módulo */}
          <div className="mb-5 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-bold">{modulo.titulo}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{modulo.resumo}</p>
            </div>
          </div>

          {/* Lista de tópicos com simulação inline */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
              Conteúdo do treinamento — {modulo.topicos.length} tópicos
            </p>
            {modulo.topicos.map((topico, i) => {
              const isOpen = topicoAberto === i;
              const frames = getTopicFrames(i);
              return (
                <div key={i} className="rounded-lg border border-white/10 overflow-hidden">
                  <button
                    onClick={() => setTopicoAberto(isOpen ? null : i)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.02] transition-colors"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/5 text-[10px] font-bold text-muted-foreground">
                      {i + 1}
                    </span>
                    <span className="flex-1 text-sm font-medium">{topico.titulo}</span>
                    {frames && (
                      <span className="text-[9px] text-primary bg-primary/10 px-1.5 py-0.5 rounded">simulação</span>
                    )}
                    <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? "rotate-90" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pl-[52px] space-y-3">
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {topico.descricao}
                      </p>
                      {frames ? (
                        <TopicSimulation frames={frames} descricao={topico.descricao} titulo={topico.titulo} />
                      ) : (
                        <div className="w-full max-w-md rounded-lg border border-white/10 bg-[#0a0a0a] p-4 flex items-center justify-center" style={{ minHeight: 100 }}>
                          <span className="text-[10px] text-muted-foreground">Simulação em breve</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};

export default DemoTreinamentos;
