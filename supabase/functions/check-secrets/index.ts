const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve((req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const stripe =
    !!Deno.env.get("STRIPE_SECRET_KEY") ||
    !!Deno.env.get("STRIPE_LIVE_API_KEY") ||
    !!Deno.env.get("STRIPE_SANDBOX_API_KEY");
  const mp =
    !!Deno.env.get("MP_ACCESS_TOKEN") ||
    !!Deno.env.get("MERCADO_PAGO_WEBHOOK_SECRET");

  return new Response(JSON.stringify({ stripe, mp }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 200,
  });
});
