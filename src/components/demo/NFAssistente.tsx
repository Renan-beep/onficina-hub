import { useMemo, useState } from "react";
import { Receipt, Copy, ExternalLink, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { OSWithRelations } from "./DemoOS";

interface Props {
  os: OSWithRelations;
}

const NFAssistente = ({ os }: Props) => {
  const { oficina_id } = useAuth();
  const { data: nfUrl } = useQuery({
    queryKey: ["nf-prefeitura-url", oficina_id],
    queryFn: async () => {
      if (!oficina_id) return null;
      const { data } = await supabase
        .from("oficinas")
        .select("nf_prefeitura_url")
        .eq("id", oficina_id)
        .maybeSingle();
      return ((data as any)?.nf_prefeitura_url as string | null) || null;
    },
    enabled: !!oficina_id,
  });

  const servicosTexto = useMemo(() => {
    const arr = (os.os_servicos || []).map((s: any) => s.nome_servico).filter(Boolean);
    return arr.length ? arr.join(", ") : "—";
  }, [os.os_servicos]);

  const numeroOS = `#${os.id.slice(0, 8).toUpperCase()}`;
  const dataHoje = format(new Date(), "dd/MM/yyyy", { locale: ptBR });
  const cliente: any = os.clientes || {};
  const docCliente = cliente.cpf || cliente.cnpj || cliente.documento || "";

  const [open, setOpen] = useState(false);
  const [nome, setNome] = useState(cliente.nome || "");
  const [doc, setDoc] = useState(docCliente);
  const [descricao, setDescricao] = useState(servicosTexto);
  const [valor, setValor] = useState(Number(os.valor_total).toFixed(2));
  const [obs, setObs] = useState("");

  const blocoTexto = useMemo(
    () =>
      `----- DADOS PARA EMISSÃO DE NF -----\n` +
      `OS Nº: ${numeroOS}\n` +
      `Data: ${dataHoje}\n` +
      `Cliente: ${nome || "—"}\n` +
      `CPF/CNPJ: ${doc || "—"}\n` +
      `Serviço: ${descricao || "—"}\n` +
      `Valor: R$ ${valor}\n` +
      `Observações: ${obs || "—"}\n` +
      `-------------------------------------`,
    [numeroOS, dataHoje, nome, doc, descricao, valor, obs],
  );

  function copiar() {
    navigator.clipboard.writeText(blocoTexto);
    toast.success("Dados copiados! Cole no sistema da prefeitura para emitir a NF.");
  }

  function abrirPrefeitura() {
    if (!nfUrl) {
      toast.info("Configure o link do sistema da prefeitura em Configurações > Fiscal");
      return;
    }
    window.open(nfUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      {/* Banner Em breve */}
      <div className="rounded-xl border border-blue-700/40 bg-blue-900/10 p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-blue-900/30 p-2">
            <Receipt className="h-5 w-5 text-blue-400" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-foreground">
                🚀 Em breve: Emissão de Nota Fiscal integrada
              </p>
              <span className="rounded-full bg-blue-900/40 px-2 py-0.5 text-[10px] font-semibold uppercase text-blue-300">
                Em breve
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Em breve você poderá emitir NF diretamente pelo ONficina, com um clique.
              Por enquanto, use o assistente abaixo para organizar os dados e emitir
              manualmente no sistema da prefeitura.
            </p>
          </div>
        </div>
      </div>

      {/* Assistente */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">Assistente de Nota Fiscal</p>
        </div>
        <p className="text-xs text-muted-foreground">
          Compile os dados da OS no formato ideal para emitir a NF no sistema da prefeitura.
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full rounded-lg border border-primary/40 bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary/20 transition"
        >
          📋 Preparar dados para emissão de NF
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" /> Dados para emissão de NF
            </DialogTitle>
            <DialogDescription>
              Revise e edite se necessário. Em seguida copie o bloco e cole no sistema da prefeitura.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Field label="OS Nº" value={numeroOS} readOnly />
            <Field label="Data de emissão" value={dataHoje} readOnly />
            <Field label="Cliente / Razão Social" value={nome} onChange={setNome} />
            <Field label="CPF / CNPJ" value={doc} onChange={setDoc} placeholder="000.000.000-00" />
            <Field
              label="Descrição do serviço"
              value={descricao}
              onChange={setDescricao}
              textarea
            />
            <Field label="Valor total (R$)" value={valor} onChange={setValor} />
            <Field
              label="Observações adicionais"
              value={obs}
              onChange={setObs}
              textarea
              placeholder="Opcional"
            />

            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="mb-1 text-[11px] font-medium uppercase text-muted-foreground">
                Pré-visualização
              </p>
              <pre className="whitespace-pre-wrap text-[11px] text-foreground/80 font-mono">
                {blocoTexto}
              </pre>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <button
              type="button"
              onClick={abrirPrefeitura}
              title={!nfUrl ? "Configure o link do sistema da prefeitura em Configurações > Fiscal" : undefined}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                nfUrl
                  ? "border-border bg-background text-foreground hover:border-primary/40"
                  : "border-border bg-background text-muted-foreground cursor-help"
              }`}
            >
              <ExternalLink className="h-4 w-4" /> Acessar sistema da prefeitura
            </button>
            <button
              type="button"
              onClick={copiar}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:brightness-110"
            >
              <Copy className="h-4 w-4" /> Copiar tudo
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

function Field({
  label,
  value,
  onChange,
  readOnly,
  textarea,
  placeholder,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  readOnly?: boolean;
  textarea?: boolean;
  placeholder?: string;
}) {
  const cls =
    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary";
  return (
    <div>
      <label className="mb-1 block text-[11px] font-medium uppercase text-muted-foreground">
        {label}
      </label>
      {textarea ? (
        <textarea
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          rows={2}
          className={cls}
        />
      ) : (
        <input
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          className={cls}
        />
      )}
    </div>
  );
}

export default NFAssistente;
