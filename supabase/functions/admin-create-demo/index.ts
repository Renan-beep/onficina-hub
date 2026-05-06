// Edge function: super admin cria conta demo completa (auth user + oficina)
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
    if (!authHeader.startsWith("Bearer ")) {
      return json(401, { error: "Não autenticado." });
    }

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json(401, { error: "Sessão inválida." });

    if ((userData.user.email ?? "").toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase()) {
      return json(403, { error: "Apenas o super admin pode criar contas demo." });
    }

    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? "").trim().toLowerCase();
    const senha = String(body.senha ?? "");
    const nomeOficina = String(body.nomeOficina ?? "").trim();
    const telefone = body.telefone ? String(body.telefone).trim() : null;
    const expiresAt = String(body.expiresAt ?? "");

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(400, { error: "E-mail inválido." });
    }
    if (senha.length < 6) {
      return json(400, { error: "Senha deve ter ao menos 6 caracteres." });
    }
    if (!nomeOficina || nomeOficina.length < 2) {
      return json(400, { error: "Informe o nome da oficina." });
    }
    if (!expiresAt) {
      return json(400, { error: "Defina a data de expiração." });
    }

    // 1) Criar usuário no auth (auto-confirm)
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
      user_metadata: { nomeOficina },
    });
    if (createErr || !created.user) {
      const msg = createErr?.message ?? "Erro ao criar conta.";
      return json(400, {
        error: msg.includes("already") || msg.includes("registered")
          ? "Este e-mail já está em uso."
          : msg,
      });
    }

    const userId = created.user.id;

    // 2) Criar oficina
    const { data: oficina, error: ofErr } = await admin
      .from("oficinas")
      .insert({
        nome: nomeOficina,
        telefone,
        auth_user_id: userId,
        plano: "dev",
        demo_expires_at: expiresAt,
      })
      .select("id")
      .single();

    if (ofErr || !oficina) {
      await admin.auth.admin.deleteUser(userId);
      return json(500, { error: "Erro ao criar oficina: " + (ofErr?.message ?? "") });
    }

    // 3) Vincular como dono em usuarios_oficina
    const { error: linkErr } = await admin
      .from("usuarios_oficina")
      .insert({
        oficina_id: oficina.id,
        user_id: userId,
        role: "dono",
        nome: email.split("@")[0],
        ativo: true,
      });
    if (linkErr) {
      await admin.from("oficinas").delete().eq("id", oficina.id);
      await admin.auth.admin.deleteUser(userId);
      return json(500, { error: "Erro ao vincular dono: " + linkErr.message });
    }

    // 4) Atualizar metadata do auth user com oficina_id
    await admin.auth.admin.updateUserById(userId, {
      user_metadata: { nomeOficina, oficina_id: oficina.id },
    });

    return json(200, { ok: true, user_id: userId, oficina_id: oficina.id });
  } catch (e) {
    return json(500, { error: (e as Error).message });
  }
});
