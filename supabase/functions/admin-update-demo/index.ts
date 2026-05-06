// Edge function: super admin visualiza/edita conta demo (email, senha, nome, telefone)
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const SUPER_ADMIN_EMAIL = "onficinasaas@outlook.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const ANON_KEY = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
      Deno.env.get("SUPABASE_ANON_KEY")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json(401, { error: "Não autenticado." });

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json(401, { error: "Sessão inválida." });
    if ((userData.user.email ?? "").toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase()) {
      return json(403, { error: "Apenas o super admin." });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "get");
    const oficinaId = String(body.oficina_id ?? "");
    if (!oficinaId) return json(400, { error: "oficina_id obrigatório." });

    const { data: oficina, error: ofErr } = await admin
      .from("oficinas")
      .select("id, nome, telefone, auth_user_id, plano, demo_expires_at")
      .eq("id", oficinaId)
      .maybeSingle();
    if (ofErr || !oficina) return json(404, { error: "Oficina não encontrada." });

    if (action === "get") {
      let email: string | null = null;
      if (oficina.auth_user_id) {
        const { data: u } = await admin.auth.admin.getUserById(oficina.auth_user_id);
        email = u?.user?.email ?? null;
      }
      return json(200, { ...oficina, email });
    }

    if (action === "update") {
      const nome = body.nome ? String(body.nome).trim() : null;
      const telefone = body.telefone !== undefined ? (body.telefone ? String(body.telefone).trim() : null) : undefined;
      const email = body.email ? String(body.email).trim().toLowerCase() : null;
      const senha = body.senha ? String(body.senha) : null;

      const ofUpdate: Record<string, unknown> = {};
      if (nome) ofUpdate.nome = nome;
      if (telefone !== undefined) ofUpdate.telefone = telefone;
      if (Object.keys(ofUpdate).length) {
        const { error } = await admin.from("oficinas").update(ofUpdate).eq("id", oficinaId);
        if (error) return json(500, { error: "Erro ao atualizar oficina: " + error.message });
      }

      if ((email || senha) && oficina.auth_user_id) {
        const upd: Record<string, unknown> = {};
        if (email) upd.email = email;
        if (senha) {
          if (senha.length < 6) return json(400, { error: "Senha deve ter ao menos 6 caracteres." });
          upd.password = senha;
        }
        const { error } = await admin.auth.admin.updateUserById(oficina.auth_user_id, upd);
        if (error) return json(400, { error: error.message });
      }

      return json(200, { ok: true });
    }

    return json(400, { error: "Ação inválida." });
  } catch (e) {
    console.error("admin-update-demo", e);
    return json(500, { error: (e as Error).message });
  }
});
