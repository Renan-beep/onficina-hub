import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: expirados, error } = await supabase
    .from("oficinas")
    .select("id, nome, plano")
    .eq("plano", "dev")
    .not("demo_expires_at", "is", null)
    .lt("demo_expires_at", new Date().toISOString());

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!expirados?.length) {
    return new Response(JSON.stringify({ expired: 0 }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const ids = expirados.map((o) => o.id);
  await supabase
    .from("oficinas")
    .update({ plano: "trial", demo_expires_at: null })
    .in("id", ids);

  console.log(
    `[expire-demos] ${ids.length} demos expirados:`,
    expirados.map((o) => o.nome),
  );

  return new Response(JSON.stringify({ expired: ids.length }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
