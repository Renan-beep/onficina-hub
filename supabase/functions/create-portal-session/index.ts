import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { type StripeEnv, createStripeClient } from "../_shared/stripe.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const { returnUrl, environment } = await req.json();
    if (environment !== "sandbox" && environment !== "live") {
      throw new Error("environment inválido");
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Não autenticado");
    const token = authHeader.replace("Bearer ", "");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !user) throw new Error("Token inválido");

    // Descobrir oficina
    const { data: membro } = await supabase
      .from("usuarios_oficina")
      .select("oficina_id")
      .eq("user_id", user.id)
      .eq("ativo", true)
      .maybeSingle();

    let oficinaId: string | null = null;
    let isDono = false;

    if (membro) {
      oficinaId = membro.oficina_id as string;
      // Buscar role do membro para garantir restrição a dono
      const { data: memberRole } = await supabase
        .from("usuarios_oficina")
        .select("role")
        .eq("user_id", user.id)
        .eq("ativo", true)
        .maybeSingle();
      isDono = memberRole?.role === "dono";
    }

    if (!oficinaId) {
      const { data: of } = await supabase
        .from("oficinas")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      if (of) {
        oficinaId = of.id;
        isDono = true; // dono via auth_user_id
      }
    }
    if (!oficinaId) throw new Error("Oficina não encontrada");
    if (!isDono) throw new Error("Acesso restrito ao dono da oficina");

    // Buscar customer_id na assinatura mais recente
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("oficina_id", oficinaId)
      .eq("environment", environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub?.stripe_customer_id) {
      throw new Error("Nenhuma assinatura encontrada");
    }

    const stripe = createStripeClient(environment as StripeEnv);
    const portal = await stripe.billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      ...(returnUrl && { return_url: returnUrl }),
    });

    return new Response(JSON.stringify({ url: portal.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("create-portal-session error:", err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
