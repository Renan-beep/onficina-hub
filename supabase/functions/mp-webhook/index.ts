// Webhook do Mercado Pago — confirma pagamento e avança OS para "entrega"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Verify Mercado Pago webhook HMAC-SHA256 signature.
// MP signs as: id:<data.id>;request-id:<x-request-id>;ts:<ts>;
// The x-signature header looks like: ts=1700000000,v1=<hex_hmac>
// Returns true when the signature is valid OR when no secret is configured
// (so existing setups keep working until the secret is added).
async function verifyMpSignature(req: Request, dataId: string | null): Promise<boolean> {
  const secret = Deno.env.get("MERCADO_PAGO_WEBHOOK_SECRET");
  if (!secret) {
    console.warn("[mp-webhook] MERCADO_PAGO_WEBHOOK_SECRET not set — skipping signature verification (INSECURE)");
    return true;
  }
  const sigHeader = req.headers.get("x-signature") || "";
  const requestId = req.headers.get("x-request-id") || "";
  if (!sigHeader || !dataId) return false;

  const parts = Object.fromEntries(
    sigHeader.split(",").map((p) => {
      const [k, ...rest] = p.trim().split("=");
      return [k, rest.join("=")];
    }),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(manifest));
  const hex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");

  // constant-time compare
  if (hex.length !== v1.length) return false;
  let mismatch = 0;
  for (let i = 0; i < hex.length; i++) mismatch |= hex.charCodeAt(i) ^ v1.charCodeAt(i);
  return mismatch === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const topic =
      url.searchParams.get("type") ||
      url.searchParams.get("topic") ||
      "";
    const dataId = url.searchParams.get("data.id") || url.searchParams.get("id");

    let bodyJson: any = {};
    try {
      bodyJson = await req.json();
    } catch {
      /* GET notifications */
    }

    const paymentId =
      bodyJson?.data?.id || dataId || bodyJson?.id;

    const eventType = bodyJson?.type || topic;
    console.log("[mp-webhook] received", { eventType, paymentId, url: req.url, body: bodyJson });

    if (eventType !== "payment" || !paymentId) {
      // Outros eventos (merchant_order etc): apenas 200
      return new Response("ok", { status: 200, headers: corsHeaders });
    }

    // Verify HMAC signature BEFORE doing any DB work or outbound MP API calls.
    // This prevents resource amplification attacks against the MP API.
    const sigOk = await verifyMpSignature(req, String(paymentId));
    if (!sigOk) {
      console.warn("[mp-webhook] invalid signature — rejecting");
      return new Response("invalid signature", { status: 401, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Localiza OS pelo external_reference. Como o webhook não traz oficina,
    // precisamos consultar a API do MP usando o token da oficina dona.
    // Estratégia: tentar com cada token cadastrado até resolver.
    const { data: oficinas } = await supabase
      .from("oficinas")
      .select("id, mp_access_token")
      .not("mp_access_token", "is", null);

    console.log("[mp-webhook] tentando", oficinas?.length || 0, "oficinas");

    let payment: any = null;
    let paymentOficinaId: string | null = null;
    for (const of of oficinas || []) {
      const r = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
        headers: { Authorization: `Bearer ${of.mp_access_token}` },
      });
      if (r.ok) {
        payment = await r.json();
        paymentOficinaId = of.id;
        console.log("[mp-webhook] payment encontrado via oficina", of.id, "status=", payment.status);
        break;
      } else {
        const errText = await r.text();
        console.log("[mp-webhook] oficina", of.id, "falhou:", r.status, errText.slice(0, 200));
      }
    }

    if (!payment) {
      console.error("[mp-webhook] payment not found for id", paymentId);
      return new Response("ok", { status: 200, headers: corsHeaders });
    }

    const osId = payment.external_reference;
    const status = payment.status; // approved, pending, rejected...
    if (!osId) return new Response("ok", { status: 200, headers: corsHeaders });

    const { data: os } = await supabase
      .from("ordens_servico")
      .select("id, oficina_id, stage, valor_total")
      .eq("id", osId)
      .maybeSingle();
    if (!os) return new Response("ok", { status: 200, headers: corsHeaders });

    // Cross-tenant guard: payment must belong to the oficina that owns the OS.
    // Without this, any oficina could craft a MP payment with another oficina's
    // OS id as external_reference and mark it as paid.
    if (paymentOficinaId !== os.oficina_id) {
      console.warn("[mp-webhook] payment/OS oficina mismatch", {
        paymentOficinaId, osOficinaId: os.oficina_id, osId,
      });
      return new Response("ok", { status: 200, headers: corsHeaders });
    }


    const updates: Record<string, any> = {
      mp_payment_id: String(paymentId),
      mp_payment_status: status,
    };

    if (status === "approved") {
      updates.pagamento_forma = "pix_mp";
      updates.pagamento_confirmado = true;
      updates.pagamento_confirmado_em = new Date().toISOString();
      // Avança somente se ainda estava em "pagamento"
      if (os.stage === "pagamento") {
        updates.stage = "entrega";
      }
    }

    console.log("[mp-webhook] updates a aplicar:", JSON.stringify(updates));
    console.log("[mp-webhook] os.stage atual:", os.stage);
    console.log("[mp-webhook] status pagamento:", status);

    const { error: updateError } = await supabase
      .from("ordens_servico")
      .update(updates)
      .eq("id", os.id);

    if (updateError) {
      console.error("[mp-webhook] ERRO ao atualizar OS:", updateError);
    } else {
      console.log("[mp-webhook] OS atualizada com sucesso");
    }

    if (status === "approved" && os.stage === "pagamento") {
      await supabase.from("os_movimentacoes").insert({
        os_id: os.id,
        stage_anterior: "pagamento",
        stage_novo: "entrega",
        descricao: `Pagamento online confirmado via Mercado Pago (R$ ${Number(os.valor_total).toFixed(2)})`,
      });
      await supabase.from("financeiro_lancamentos").insert({
        oficina_id: os.oficina_id,
        tipo: "entrada",
        descricao: `OS #${String(os.id).slice(0, 8).toUpperCase()} — Pagamento online`,
        valor: Number(os.valor_total),
      });
    }

    return new Response("ok", { status: 200, headers: corsHeaders });
  } catch (err) {
    console.error("mp-webhook error:", err);
    return new Response("ok", { status: 200, headers: corsHeaders });
  }
});
