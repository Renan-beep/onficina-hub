import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { createStripeClient } from "../_shared/stripe.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SUPER_ADMIN_EMAIL = "onficinasaas@outlook.com";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autenticado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Não autenticado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if ((user.email ?? "").toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase()) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const stripe = createStripeClient("live");
    const monthAgo = Math.floor(Date.now() / 1000) - 30 * 24 * 60 * 60;

    const subscriptions = await stripe.subscriptions.list({
      status: "active",
      limit: 100,
    });

    const mrr = subscriptions.data.reduce((sum, sub) => {
      const monthly = sub.items.data.reduce((s, item) => {
        const amount = item.price.unit_amount || 0;
        const interval = item.price.recurring?.interval;
        return s + (interval === "year" ? amount / 12 : amount);
      }, 0);
      return sum + monthly / 100;
    }, 0);

    const canceled = await stripe.subscriptions.list({
      status: "canceled",
      created: { gte: monthAgo },
      limit: 100,
    });

    const newSubs = subscriptions.data.filter((sub) => sub.created > monthAgo);

    const result = {
      mrr,
      arr: mrr * 12,
      active_subscriptions: subscriptions.data.length,
      canceled_this_month: canceled.data.length,
      new_this_month: newSubs.length,
      net_growth: newSubs.length - canceled.data.length,
    };

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("admin-stripe-metrics error:", e);
    return new Response(
      JSON.stringify({ error: (e as Error).message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
