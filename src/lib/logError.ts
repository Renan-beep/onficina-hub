import { supabase } from "@/integrations/supabase/client";

export async function logError(
  context: string,
  error: unknown,
  extra?: Record<string, any>,
) {
  const msg = error instanceof Error ? error.message : String(error);

  console.error(`[${context}]`, msg, extra);

  try {
    await supabase.from("error_logs").insert({
      context,
      message: msg,
      extra: extra ?? null,
      url: typeof window !== "undefined" ? window.location.pathname : null,
    });
  } catch {
    // silencioso — não pode gerar erro ao logar erro
  }
}
