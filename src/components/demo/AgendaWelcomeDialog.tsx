import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { CalendarDays, Phone, Car, ArrowRight } from "lucide-react";
import { format, isSameDay, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Tables } from "@/integrations/supabase/types";

type Agendamento = Tables<"agendamentos">;

const SESSION_KEY = "onficina-agenda-welcome-shown";

function saudacao() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

const AgendaWelcomeDialog = ({ onGoToAgenda }: { onGoToAgenda: () => void }) => {
  const { oficina_id, user } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!oficina_id) return;
    if (sessionStorage.getItem(SESSION_KEY)) return;
    setOpen(true);
    sessionStorage.setItem(SESSION_KEY, "1");
  }, [oficina_id]);

  const { data: agendamentos = [] } = useQuery({
    queryKey: ["agenda-welcome", oficina_id],
    enabled: !!oficina_id && open,
    queryFn: async () => {
      const { data } = await supabase
        .from("agendamentos")
        .select("*")
        .eq("oficina_id", oficina_id!)
        .order("data_entrada", { ascending: true });
      return (data as Agendamento[]) || [];
    },
  });

  const hoje = new Date();
  const doDia = agendamentos.filter((a) => isSameDay(parseISO(a.data_entrada), hoje));

  const nome =
    (user?.user_metadata as any)?.nome ||
    (user?.user_metadata as any)?.full_name ||
    "";
  const primeiroNome = nome ? String(nome).split(" ")[0] : "";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {saudacao()}{primeiroNome ? `, ${primeiroNome}` : ""}! Sua agenda de hoje
          </DialogTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            <CalendarDays className="mr-1 inline h-3.5 w-3.5 text-primary" />
            {format(hoje, "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </p>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-card">
          {doDia.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              Nenhum agendamento para hoje.
            </div>
          ) : (
            <ul className="max-h-80 divide-y divide-border overflow-y-auto">
              {doDia.map((a) => (
                <li key={a.id} className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {a.cliente_nome || "Cliente"}
                    </span>
                    {!a.confirmado && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                        Pendente
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    {a.cliente_telefone && (
                      <span>
                        <Phone className="mr-1 inline h-3 w-3" />
                        {a.cliente_telefone}
                      </span>
                    )}
                    {a.veiculo_placa && (
                      <span>
                        <Car className="mr-1 inline h-3 w-3" />
                        {a.veiculo_placa}
                        {a.veiculo_modelo ? ` · ${a.veiculo_modelo}` : ""}
                      </span>
                    )}
                  </div>
                  {a.observacao && (
                    <div className="mt-1 text-xs text-muted-foreground">{a.observacao}</div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-border bg-background px-4 py-2 text-sm text-muted-foreground hover:bg-muted"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onGoToAgenda();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:brightness-110"
          >
            Ir para agenda <ArrowRight className="h-4 w-4" />
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AgendaWelcomeDialog;
