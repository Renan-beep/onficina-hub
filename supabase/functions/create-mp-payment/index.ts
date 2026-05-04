// Cria preferência de pagamento Mercado Pago para uma OS
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PUBLIC_BASE_URL = "https://onficina.com";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const { os_id } = await req.json();
    if (!os_id || typeof os_id !== "string") throw new Error("os_id obrigatório");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Não autenticado");
    const token = authHeader.replace("Bearer ", "");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: `Bearer ${token}` } } },
    );
    const { data: userData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !userData?.user) throw new Error("Token inválido");
    const userId = userData.user.id;

    // OS + oficina
    const { data: os, error: osErr } = await supabase
      .from("ordens_servico")
      .select("id, oficina_id, valor_total, clientes(nome,email,telefone), token_cliente")
      .eq("id", os_id)
      .maybeSingle();
    if (osErr || !os) throw new Error("OS não encontrada");

    // Confere acesso
    const { data: membro } = await supabase
      .from("usuarios_oficina")
      .select("oficina_id")
      .eq("user_id", userId)
      .eq("ativo", true)
      .maybeSingle();
    let userOficinaId: string | null = membro?.oficina_id ?? null;
    if (!userOficinaId) {
      const { data: of } = await supabase
        .from("oficinas")
        .select("id")
        .eq("auth_user_id", userId)
        .maybeSingle();
      userOficinaId = of?.id ?? null;
    }
    if (userOficinaId !== os.oficina_id) throw new Error("Sem acesso a esta OS");

    const { data: oficina } = await supabase
      .from("oficinas")
      .select("id, nome, mp_access_token")
      .eq("id", os.oficina_id)
      .maybeSingle();

    const accessToken = oficina?.mp_access_token;
    if (!accessToken) {
      throw new Error("Mercado Pago não configurado. Vá em Configurações para conectar.");
    }

    const valor = Number(os.valor_total);
    if (!valor || valor < 1) throw new Error("Valor inválido");

    const cliente = (os as any).clientes;
    const notificationUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/mp-webhook`;
    const returnUrl = `${PUBLIC_BASE_URL}/acompanhar/${os.token_cliente}`;

    const prefBody = {
      items: [
        {
          id: os.id,
          title: `OS #${os.id.slice(0, 8).toUpperCase()} — ${oficina?.nome ?? "Oficina"}`,
          quantity: 1,
          currency_id: "BRL",
          unit_price: Number(valor.toFixed(2)),
        },
      ],
      payer: cliente
        ? {
            name: cliente.nome ?? undefined,
            email: cliente.email ?? undefined,
          }
        : undefined,
      external_reference: os.id,
      notification_url: notificationUrl,
      back_urls: {
        success: returnUrl,
        pending: returnUrl,
        failure: returnUrl,
      },
      auto_return: "approved",
      payment_methods: {
        excluded_payment_types: [{ id: "atm" }],
      },
    };

    const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(prefBody),
    });
    const mpData = await mpRes.json();
    if (!mpRes.ok) {
      console.error("[create-mp-payment] mp error:", mpData);
      throw new Error(mpData?.message || "Erro ao gerar link de pagamento");
    }

    const link: string = mpData.init_point || mpData.sandbox_init_point;

    await supabase
      .from("ordens_servico")
      .update({
        mp_preference_id: mpData.id,
        mp_payment_link: link,
        mp_payment_status: "pending",
      })
      .eq("id", os.id);

    return new Response(
      JSON.stringify({ link, preference_id: mpData.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("create-mp-payment error:", err);
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
