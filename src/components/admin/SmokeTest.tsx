import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle, XCircle, Loader2, Copy, Play } from "lucide-react";
import { toast } from "sonner";

type Status = "pending" | "running" | "ok" | "warn" | "error";

interface Check {
  id: string;
  label: string;
  status: Status;
  message?: string;
  ms?: number;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

const EDGE_FUNCTIONS = [
  "create-checkout",
  "mp-webhook",
  "payments-webhook",
  "upgrade-subscription",
  "daily-digest",
];

const initial: Check[] = [
  { id: "db", label: "Banco de dados", status: "pending" },
  { id: "rls", label: "RLS multi-tenant", status: "pending" },
  { id: "edge", label: "Edge Functions ativas", status: "pending" },
  { id: "auth", label: "Autenticação", status: "pending" },
  { id: "secrets", label: "Secrets críticos", status: "pending" },
];

export default function SmokeTest() {
  const [checks, setChecks] = useState<Check[]>(initial);
  const [running, setRunning] = useState(false);
  const [lastRun, setLastRun] = useState<Date | null>(null);

  const update = (id: string, patch: Partial<Check>) => {
    setChecks((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const timed = async <T,>(fn: () => Promise<T>): Promise<{ result: T; ms: number }> => {
    const t0 = performance.now();
    const result = await fn();
    return { result, ms: Math.round(performance.now() - t0) };
  };

  const run = async () => {
    setRunning(true);
    setChecks(initial.map((c) => ({ ...c, status: "pending" as Status })));

    // 1. Banco
    update("db", { status: "running" });
    try {
      const { ms, result } = await timed(async () =>
        await supabase.from("oficinas").select("id").limit(1)
      );
      if (result.error) {
        update("db", { status: "error", message: `Banco ERRO: ${result.error.message}`, ms });
      } else {
        update("db", { status: "ok", message: "Banco OK", ms });
      }
    } catch (e: any) {
      update("db", { status: "error", message: `Banco ERRO: ${e.message}` });
    }

    // 2. RLS
    update("rls", { status: "running" });
    try {
      const { ms, result } = await timed(async () =>
        await supabase.from("ordens_servico").select("id, oficina_id").limit(50)
      );
      if (result.error) {
        update("rls", { status: "warn", message: `Não foi possível verificar: ${result.error.message}`, ms });
      } else {
        const oficinaIds = new Set((result.data ?? []).map((r: any) => r.oficina_id));
        if (oficinaIds.size <= 1) {
          update("rls", { status: "ok", message: "RLS OK (apenas dados da oficina logada)", ms });
        } else {
          update("rls", { status: "error", message: `RLS FALHOU — ${oficinaIds.size} oficinas vazaram`, ms });
        }
      }
    } catch (e: any) {
      update("rls", { status: "error", message: `Erro: ${e.message}` });
    }

    // 3. Edge Functions
    update("edge", { status: "running" });
    try {
      const t0 = performance.now();
      const results = await Promise.all(
        EDGE_FUNCTIONS.map(async (name) => {
          try {
            const r = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
              method: "OPTIONS",
              headers: { apikey: ANON_KEY },
            });
            return { name, ok: r.status >= 200 && r.status < 500 };
          } catch {
            return { name, ok: false };
          }
        })
      );
      const ms = Math.round(performance.now() - t0);
      const offline = results.filter((r) => !r.ok);
      if (offline.length === 0) {
        update("edge", { status: "ok", message: `${results.length}/${results.length} funções respondendo`, ms });
      } else {
        update("edge", {
          status: "warn",
          message: `Offline: ${offline.map((r) => r.name).join(", ")}`,
          ms,
        });
      }
    } catch (e: any) {
      update("edge", { status: "error", message: `Erro: ${e.message}` });
    }

    // 4. Auth
    update("auth", { status: "running" });
    try {
      const { ms, result } = await timed(() => supabase.auth.getSession());
      if (result.data.session) {
        update("auth", { status: "ok", message: "Sessão válida", ms });
      } else {
        update("auth", { status: "warn", message: "Sem sessão ativa", ms });
      }
    } catch (e: any) {
      update("auth", { status: "error", message: `Erro: ${e.message}` });
    }

    // 5. Secrets
    update("secrets", { status: "running" });
    try {
      const t0 = performance.now();
      const { data, error } = await supabase.functions.invoke("check-secrets");
      const ms = Math.round(performance.now() - t0);
      if (error) {
        update("secrets", { status: "warn", message: `Não verificado: ${error.message}`, ms });
      } else {
        const stripe = !!data?.stripe;
        const mp = !!data?.mp;
        const parts: string[] = [];
        parts.push(stripe ? "Stripe ✓" : "Stripe ausente ⚠");
        parts.push(mp ? "Mercado Pago ✓" : "MP ausente ⚠");
        update("secrets", {
          status: stripe && mp ? "ok" : "warn",
          message: parts.join(" · "),
          ms,
        });
      }
    } catch (e: any) {
      update("secrets", { status: "error", message: `Erro: ${e.message}` });
    }

    setLastRun(new Date());
    setRunning(false);
  };

  const copyReport = async () => {
    const lines = [
      `ONficina · Diagnóstico — ${new Date().toLocaleString("pt-BR")}`,
      "",
      ...checks.map((c) => {
        const icon = c.status === "ok" ? "✓" : c.status === "warn" ? "⚠" : c.status === "error" ? "✗" : "·";
        return `${icon} ${c.label}: ${c.message ?? "-"}${c.ms != null ? ` (${c.ms}ms)` : ""}`;
      }),
    ].join("\n");
    await navigator.clipboard.writeText(lines);
    toast.success("Relatório copiado");
  };

  const okCount = checks.filter((c) => c.status === "ok").length;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>Diagnóstico do sistema</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={copyReport} disabled={running}>
            <Copy className="h-4 w-4 mr-2" /> Copiar relatório
          </Button>
          <Button size="sm" onClick={run} disabled={running}>
            {running ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Rodar diagnóstico
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {checks.map((c) => (
          <div
            key={c.id}
            className="flex items-start justify-between rounded-lg border border-border bg-card/40 p-3"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                {c.status === "ok" && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
                {c.status === "warn" && <AlertTriangle className="h-5 w-5 text-amber-500" />}
                {c.status === "error" && <XCircle className="h-5 w-5 text-destructive" />}
                {c.status === "running" && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
                {c.status === "pending" && (
                  <div className="h-5 w-5 rounded-full border border-muted-foreground/30" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium">{c.label}</p>
                {c.message && (
                  <p className="text-xs text-muted-foreground">{c.message}</p>
                )}
              </div>
            </div>
            {c.ms != null && (
              <span className="text-xs text-muted-foreground">{c.ms}ms</span>
            )}
          </div>
        ))}

        <div className="pt-2 text-xs text-muted-foreground">
          {okCount}/{checks.length} verificações OK
          {lastRun && ` · Última execução: ${lastRun.toLocaleTimeString("pt-BR")}`}
        </div>
      </CardContent>
    </Card>
  );
}
