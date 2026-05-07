import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileText, Car, Wrench, CreditCard, Truck, CheckCircle2, Circle, Check, LayoutGrid,
} from "lucide-react";
import Logo from "@/components/Logo";

const STAGES_ORDER = [
  { key: "orcamento",        label: "Orçamento",  icon: FileText },
  { key: "criado",           label: "OS aberta",  icon: FileText },
  { key: "aguardando_carro", label: "Aguardando", icon: Car },
  { key: "em_atendimento",   label: "Em serviço", icon: Wrench },
  { key: "pagamento",        label: "Pagamento",  icon: CreditCard },
  { key: "entrega",          label: "Entrega",    icon: Truck },
  { key: "finalizado",       label: "Finalizado", icon: CheckCircle2 },
];

const MESSAGES: Record<string, string> = {
  orcamento: "Orçamento em análise. Aguardando aprovação para iniciar o serviço.",
  criado: "Sua OS foi aberta e está sendo preparada.",
  aguardando_carro: "Aguardando a chegada do veículo na oficina.",
  em_atendimento: "Seu veículo está sendo atendido. Acompanhe o progresso abaixo.",
  pagamento: "Serviço concluído! Dirija-se à oficina para pagamento e retirada.",
  entrega: "Pagamento confirmado. Seu veículo está pronto para retirada!",
  finalizado: "Serviço finalizado. Obrigado pela preferência!",
  recusado: "Esta ordem de serviço foi recusada.",
};

const Acompanhar = () => {
  const { token } = useParams<{ token: string }>();
  const queryClient = useQueryClient();
  const [osId, setOsId] = useState<string | null>(null);

  const { data: os, isLoading, error } = useQuery({
    queryKey: ["acompanhar", token],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_os_publica", { _token: token! });
      if (error) throw error;
      if (!data) throw new Error("OS não encontrada");
      return data as any;
    },
    enabled: !!token,
    refetchInterval: 15000,
  });

  // Track OS id (kept for compatibility)
  useEffect(() => {
    if (os?.id) setOsId(os.id);
  }, [os?.id]);


  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!os || error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4">
        <Logo size="md" />
        <p className="text-muted-foreground">OS não encontrada ou link inválido.</p>
      </div>
    );
  }

  const currentIdx = STAGES_ORDER.findIndex((s) => s.key === os.stage);
  const veiculo = os.veiculos as any;
  const cliente = os.clientes as any;
  const servicos = os.os_servicos as any[] || [];

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-lg">
        {/* Header */}
        <div className="mb-8 text-center">
          <Logo size="sm" />
          <h1 className="mt-4 text-lg font-bold text-foreground">
            {veiculo?.marca} {veiculo?.modelo} — {veiculo?.placa}
          </h1>
          <p className="text-sm text-muted-foreground">{cliente?.nome}</p>
        </div>

        {/* Tracker */}
        <div className="mb-8 pb-12">
          <div className="relative">
            <div className="flex items-center justify-between">
              {STAGES_ORDER.map((stage, i) => {
                const Icon = stage.icon;
                const isPast = i < currentIdx;
                const isCurrent = i === currentIdx;
                return (
                  <div key={stage.key} className="relative z-10 flex flex-col items-center gap-1 bg-background px-1">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      isPast ? "bg-green-600" : isCurrent ? "bg-primary" : "bg-muted"
                    }`}>
                      {isPast ? (
                        <Check className="h-5 w-5 text-white" />
                      ) : (
                        <Icon className={`h-5 w-5 ${isCurrent ? "text-primary-foreground" : "text-muted-foreground"}`} />
                      )}
                    </div>
                    <span className={`text-[10px] text-center leading-tight ${
                      isCurrent ? "font-bold text-primary" : isPast ? "text-green-400" : "text-muted-foreground"
                    }`}>
                      {stage.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="absolute left-5 right-5 top-5 flex items-center">
              {STAGES_ORDER.slice(0, -1).map((_, i) => (
                <div key={i} className={`h-0.5 flex-1 ${i < currentIdx ? "bg-green-600" : "bg-muted"}`} />
              ))}
            </div>
          </div>
        </div>

        {/* Message */}
        <div className="mb-6 rounded-xl border border-border bg-card p-5 text-center">
          <p className="text-sm text-foreground">{MESSAGES[os.stage] || ""}</p>
        </div>

        {/* Services (only in em_atendimento) */}
        {os.stage === "em_atendimento" && servicos.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Serviços</h2>
            {servicos.map((srv: any) => {
              const isConcluido = srv.status === "concluido";
              const isEmAndamento =
                !isConcluido && (srv.status === "em_andamento" || srv.status === "iniciado" || (srv.etapa_atual ?? 0) > 0);
              const statusLabel = isConcluido
                ? "Concluído"
                : isEmAndamento
                ? "Em andamento"
                : "Aguardando";
              return (
                <div key={srv.id} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-foreground">{srv.nome_servico}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        isConcluido
                          ? "bg-green-500/15 text-green-500"
                          : isEmAndamento
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isEmAndamento && (
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
                        </span>
                      )}
                      {isConcluido && <Check className="h-3 w-3" />}
                      {statusLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Quilometragem */}
        {(os.km_inicial || os.km_final) && (
          <div className="mt-6 rounded-xl border border-border bg-card p-4">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Quilometragem
            </h2>
            <div className="space-y-1 text-sm">
              {os.km_inicial != null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Entrada:</span>
                  <span className="font-medium text-foreground">
                    {Number(os.km_inicial).toLocaleString("pt-BR")} km
                  </span>
                </div>
              )}
              {os.km_final != null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Saída:</span>
                  <span className="font-medium text-foreground">
                    {Number(os.km_final).toLocaleString("pt-BR")} km
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Histórico */}
        {Array.isArray(os.os_movimentacoes) && os.os_movimentacoes.length > 0 && (
          <div className="mt-6 rounded-xl border border-border bg-card p-4">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Histórico
            </h2>
            <ul className="space-y-3">
              {[...os.os_movimentacoes].reverse().map((m: any, i: number) => (
                <li key={i} className="flex gap-3 text-sm">
                  <Circle className="mt-1 h-2 w-2 shrink-0 fill-primary text-primary" />
                  <div className="flex-1">
                    <p className="text-foreground">{m.descricao}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(m.created_at).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default Acompanhar;
