import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Star, ExternalLink, Loader2, Upload, X, CalendarDays, Copy, Globe, Users, UserPlus, Trash2, MessageCircle, Info, Building2, User as UserIcon, CreditCard, Bell, ChevronRight, Settings as SettingsIcon, Check, Lock, Sparkles, ArrowUpRight, Wallet, Receipt } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { publicUrl, getPublicBaseUrl } from "@/lib/publicUrl";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StripeEmbeddedCheckout } from "@/components/StripeEmbeddedCheckout";

const DemoConfig = () => {
  const { oficina_id, user, isDono, session } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [checkoutPlano, setCheckoutPlano] = useState<"starter_monthly" | "pro_monthly" | null>(null);
  const [loadingCheckout, setLoadingCheckout] = useState<"starter" | "pro" | null>(null);

  const handleContratarPlano = async (plano: "starter" | "pro") => {
    setLoadingCheckout(plano);
    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (!currentSession?.access_token) {
        toast.error("Sessão expirada. Faça login novamente.");
        return;
      }
      if (!oficina_id) {
        toast.error("Oficina não encontrada. Faça login novamente.");
        return;
      }
      // Bloqueia dupla-assinatura: se já tem plano pago, manda pro Portal Stripe
      const planoAtual = (oficina?.plano || "trial").toLowerCase();
      if (planoAtual === "pro" || planoAtual === "starter") {
        toast.info("Você já tem uma assinatura ativa. Use 'Gerenciar assinatura' para mudar de plano.");
        navigate("/painel/assinatura");
        return;
      }
      setCheckoutPlano(plano === "starter" ? "starter_monthly" : "pro_monthly");
    } catch (err: any) {
      console.error("Erro ao abrir checkout:", err);
      toast.error(err?.message ?? "Erro ao iniciar checkout. Tente novamente.");
    } finally {
      setLoadingCheckout(null);
    }
  };

  const { data: oficina, isLoading } = useQuery({
    queryKey: ["oficina-config", oficina_id],
    enabled: !!oficina_id,
    queryFn: async () => {
      const { data } = await supabase
        .from("oficinas")
        .select("id, nome, telefone, plano, trial_expires_at, google_review_url, logo_url, cnpj, endereco, slug, landing_template, landing_ativo, landing_descricao, landing_servicos_exibidos, email_digest_ativo, email_digest, email_retencao_ativo, mp_public_key, nf_prefeitura_url")
        .eq("id", oficina_id!)
        .maybeSingle();
      return data;
    },
  });

  const { data: agendaConfig } = useQuery({
    queryKey: ["agenda-config-cfg", oficina_id],
    enabled: !!oficina_id,
    queryFn: async () => {
      const { data } = await supabase
        .from("agenda_config")
        .select("*")
        .eq("oficina_id", oficina_id!)
        .maybeSingle();
      return data;
    },
  });

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [endereco, setEndereco] = useState("");
  const [googleUrl, setGoogleUrl] = useState("");
  const [nfUrl, setNfUrl] = useState("");
  const [savingNf, setSavingNf] = useState(false);
  const [savingDados, setSavingDados] = useState(false);
  const [savingGoogle, setSavingGoogle] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // ===== Site da oficina (Pro) =====
  const [siteAtivo, setSiteAtivo] = useState(false);
  const [siteSlug, setSiteSlug] = useState("");
  const [siteTemplate, setSiteTemplate] = useState<number>(1);
  const [siteDescricao, setSiteDescricao] = useState("");
  const [siteServicos, setSiteServicos] = useState<string[]>([]);
  const [savingSite, setSavingSite] = useState(false);

  // ===== Notificações por e-mail =====
  const [digestAtivo, setDigestAtivo] = useState(false);
  const [digestEmail, setDigestEmail] = useState("");
  const [retencaoAtivo, setRetencaoAtivo] = useState(true);
  const [savingDigest, setSavingDigest] = useState(false);

  // ===== Mercado Pago =====
  const [mpToken, setMpToken] = useState("");
  const [mpPublicKey, setMpPublicKey] = useState("");
  const [savingMp, setSavingMp] = useState(false);

  // ===== Fotos e avaliações do site =====
  type SiteFoto = { url: string; servico_id?: string | null; servico_nome?: string | null };
  const [siteFotos, setSiteFotos] = useState<SiteFoto[]>([]);
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [fotoServicoId, setFotoServicoId] = useState<string>("");
  const [avaliacoesBanco, setAvaliacoesBanco] = useState<any[]>([]);
  const [avaliacoesExibidas, setAvaliacoesExibidas] = useState<string[]>([]);

  useEffect(() => {
    if (!oficina_id) return;
    (async () => {
      const { data: of } = await supabase
        .from("oficinas")
        .select("site_fotos, site_avaliacoes_exibidas")
        .eq("id", oficina_id)
        .maybeSingle();
      const fotos = (of as any)?.site_fotos;
      const arr: SiteFoto[] = Array.isArray(fotos)
        ? fotos.map((f: any) =>
            typeof f === "string"
              ? { url: f, servico_id: null, servico_nome: null }
              : { url: f.url, servico_id: f.servico_id ?? null, servico_nome: f.servico_nome ?? null }
          )
        : [];
      setSiteFotos(arr);
      const sel = (of as any)?.site_avaliacoes_exibidas;
      setAvaliacoesExibidas(Array.isArray(sel) ? sel : []);
      const { data: avs } = await supabase
        .from("avaliacoes")
        .select("id, nota, comentario, nome_cliente, created_at")
        .eq("oficina_id", oficina_id)
        .order("created_at", { ascending: false });
      setAvaliacoesBanco(avs || []);
    })();
  }, [oficina_id]);

  const { data: servicosCatalogo } = useQuery({
    queryKey: ["servicos-catalogo-config", oficina_id],
    enabled: !!oficina_id,
    queryFn: async () => {
      const { data } = await supabase
        .from("servicos_catalogo")
        .select("id, nome")
        .eq("oficina_id", oficina_id!)
        .order("nome");
      return data ?? [];
    },
  });

  // ===== Equipe (só dono) =====
  const [novoEmail, setNovoEmail] = useState("");
  const [novoNome, setNovoNome] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [criandoMembro, setCriandoMembro] = useState(false);
  const [section, setSection] = useState<string>("dados");

  const { data: membros, refetch: refetchMembros } = useQuery({
    queryKey: ["usuarios-oficina", oficina_id],
    enabled: !!oficina_id && isDono,
    queryFn: async () => {
      const { data } = await supabase
        .from("usuarios_oficina")
        .select("id, user_id, nome, role, ativo, created_at")
        .eq("oficina_id", oficina_id!)
        .order("created_at", { ascending: true });
      return data ?? [];
    },
  });

  async function criarMembro() {
    if (!novoEmail.trim() || !novoNome.trim() || novaSenha.length < 6) {
      toast.error("Preencha nome, e-mail e senha (mín. 6 caracteres).");
      return;
    }
    setCriandoMembro(true);
    const { data, error } = await supabase.functions.invoke("criar-membro-oficina", {
      body: {
        email: novoEmail.trim(),
        nome: novoNome.trim(),
        senha: novaSenha,
      },
    });
    setCriandoMembro(false);
    if (error || (data as any)?.error) {
      toast.error((data as any)?.error || error?.message || "Erro ao criar membro.");
      return;
    }
    toast.success("Membro criado! Compartilhe as credenciais com ele.");
    setNovoEmail("");
    setNovoNome("");
    setNovaSenha("");
    refetchMembros();
  }

  async function toggleMembroAtivo(id: string, atual: boolean) {
    const { error } = await supabase
      .from("usuarios_oficina")
      .update({ ativo: !atual })
      .eq("id", id);
    if (error) {
      toast.error("Erro ao atualizar membro.");
      return;
    }
    toast.success(!atual ? "Membro reativado." : "Membro desativado.");
    refetchMembros();
  }

  async function removerMembro(id: string) {
    const { error } = await supabase
      .from("usuarios_oficina")
      .delete()
      .eq("id", id);
    if (error) {
      toast.error("Erro ao remover membro.");
      return;
    }
    toast.success("Membro removido.");
    refetchMembros();
  }

  useEffect(() => {
    if (oficina) {
      setNome(oficina.nome || "");
      setTelefone(oficina.telefone || "");
      setCnpj(oficina.cnpj || "");
      setEndereco(oficina.endereco || "");
      setGoogleUrl(oficina.google_review_url || "");
      setNfUrl((oficina as any).nf_prefeitura_url || "");
      setSiteAtivo(!!(oficina as any).landing_ativo);
      setSiteSlug(oficina.slug || "");
      setSiteTemplate(Number((oficina as any).landing_template) || 1);
      setSiteDescricao((oficina as any).landing_descricao || "");
      const arr = (oficina as any).landing_servicos_exibidos;
      setSiteServicos(Array.isArray(arr) ? arr : []);
      setDigestAtivo(!!(oficina as any).email_digest_ativo);
      setDigestEmail((oficina as any).email_digest || "");
      setRetencaoAtivo((oficina as any).email_retencao_ativo !== false);
      // mp_access_token é write-only (não retornado ao cliente por segurança)
      setMpPublicKey((oficina as any).mp_public_key || "");
    }
  }, [oficina]);

  async function salvarDigest(novoAtivo: boolean, novoEmail: string) {
    if (!oficina_id) return;
    if (novoAtivo) {
      const e = novoEmail.trim();
      if (!e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
        toast.error("Informe um e-mail válido para receber o resumo.");
        return;
      }
    }
    setSavingDigest(true);
    const { error } = await supabase
      .from("oficinas")
      .update({
        email_digest_ativo: novoAtivo,
        email_digest: novoAtivo ? novoEmail.trim() : null,
      } as any)
      .eq("id", oficina_id);
    setSavingDigest(false);
    if (error) {
      toast.error("Erro ao salvar notificações.");
      return;
    }
    toast.success(
      novoAtivo ? "Resumo diário ativado!" : "Resumo diário desativado.",
    );
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
  }

  async function salvarRetencao(novoAtivo: boolean) {
    if (!oficina_id) return;
    setRetencaoAtivo(novoAtivo);
    const { error } = await supabase
      .from("oficinas")
      .update({ email_retencao_ativo: novoAtivo } as any)
      .eq("id", oficina_id);
    if (error) {
      toast.error("Erro ao salvar preferência.");
      setRetencaoAtivo(!novoAtivo);
      return;
    }
    toast.success(
      novoAtivo
        ? "Alertas de inatividade ativados."
        : "Alertas de inatividade desativados.",
    );
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
  }

  async function salvarMp() {
    if (!oficina_id) return;
    const token = mpToken.trim();
    if (token && !token.startsWith("APP_USR-") && !token.startsWith("TEST-")) {
      toast.error("Access Token inválido. Deve começar com APP_USR- ou TEST-.");
      return;
    }
    setSavingMp(true);
    // Só sobrescreve mp_access_token se o usuário digitou um novo (campo é write-only).
    const updates: Record<string, any> = {
      mp_public_key: mpPublicKey.trim() || null,
    };
    if (token) updates.mp_access_token = token;
    const { error } = await supabase
      .from("oficinas")
      .update(updates as any)
      .eq("id", oficina_id);
    setSavingMp(false);
    if (error) {
      toast.error("Erro ao salvar credenciais.");
      return;
    }
    toast.success(token ? "Mercado Pago conectado!" : "Credenciais salvas.");
    setMpToken("");
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
  }

  function slugify(v: string) {
    return v
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 50);
  }

  async function salvarSite() {
    if (!oficina_id) return;
    const cleanSlug = slugify(siteSlug);
    if (siteAtivo && cleanSlug.length < 3) {
      toast.error("Informe um endereço com pelo menos 3 caracteres.");
      return;
    }
    setSavingSite(true);
    const { error } = await supabase
      .from("oficinas")
      .update({
        landing_ativo: siteAtivo,
        slug: cleanSlug || null,
        landing_template: siteTemplate,
        landing_descricao: siteDescricao.trim() || null,
        landing_servicos_exibidos: siteServicos as any,
      } as any)
      .eq("id", oficina_id);
    setSavingSite(false);
    if (error) {
      toast.error(
        error.message?.includes("duplicate")
          ? "Esse endereço já está em uso. Escolha outro."
          : "Erro ao salvar site.",
      );
      return;
    }
    setSiteSlug(cleanSlug);
    toast.success("Site atualizado!");
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
  }

  function toggleServico(id: string) {
    setSiteServicos((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function salvarDados() {
    if (!oficina_id) return;
    setSavingDados(true);
    const { error } = await supabase
      .from("oficinas")
      .update({
        nome: nome.trim(),
        telefone: telefone.trim() || null,
        cnpj: cnpj.trim() || null,
        endereco: endereco.trim() || null,
      })
      .eq("id", oficina_id);
    setSavingDados(false);
    if (error) {
      toast.error("Erro ao salvar dados.");
      return;
    }
    toast.success("Dados da oficina atualizados.");
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
  }

  async function salvarGoogle() {
    if (!oficina_id) return;
    const value = googleUrl.trim();
    if (value && !/^https?:\/\//i.test(value)) {
      toast.error("Cole uma URL válida (começa com https://)");
      return;
    }
    setSavingGoogle(true);
    const { error } = await supabase
      .from("oficinas")
      .update({ google_review_url: value || null })
      .eq("id", oficina_id);
    setSavingGoogle(false);
    if (error) {
      toast.error("Erro ao salvar link.");
      return;
    }
    toast.success("Link do Google salvo.");
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
  }

  async function salvarNf() {
    if (!oficina_id) return;
    const value = nfUrl.trim();
    if (value && !/^https?:\/\//i.test(value)) {
      toast.error("Cole uma URL válida (começa com https://)");
      return;
    }
    setSavingNf(true);
    const { error } = await supabase
      .from("oficinas")
      .update({ nf_prefeitura_url: value || null } as any)
      .eq("id", oficina_id);
    setSavingNf(false);
    if (error) {
      toast.error("Erro ao salvar link.");
      return;
    }
    toast.success("Link da prefeitura salvo.");
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
    qc.invalidateQueries({ queryKey: ["nf-prefeitura-url"] });
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !oficina_id) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Imagem muito grande (máx. 2MB).");
      return;
    }
    setUploadingLogo(true);
    const ext = file.name.split(".").pop() || "png";
    const path = `${oficina_id}/logo.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("oficina-logos")
      .upload(path, file, { upsert: true, contentType: file.type });
    if (upErr) {
      setUploadingLogo(false);
      toast.error("Erro ao enviar logo.");
      return;
    }
    const { data: pub } = supabase.storage.from("oficina-logos").getPublicUrl(path);
    const url = `${pub.publicUrl}?v=${Date.now()}`;
    const { error: updErr } = await supabase
      .from("oficinas")
      .update({ logo_url: url })
      .eq("id", oficina_id);
    setUploadingLogo(false);
    if (updErr) {
      toast.error("Logo enviada mas não salva no perfil.");
      return;
    }
    toast.success("Logo atualizada!");
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
  }

  async function removerLogo() {
    if (!oficina_id) return;
    const { error } = await supabase
      .from("oficinas")
      .update({ logo_url: null })
      .eq("id", oficina_id);
    if (error) {
      toast.error("Erro ao remover.");
      return;
    }
    toast.success("Logo removida.");
    qc.invalidateQueries({ queryKey: ["oficina-config"] });
  }

  async function toggleModoCliente(novo: boolean) {
    if (!oficina_id) return;
    if (agendaConfig) {
      await supabase
        .from("agenda_config")
        .update({ modo_cliente_ativo: novo })
        .eq("oficina_id", oficina_id);
    } else {
      await supabase.from("agenda_config").insert({
        oficina_id,
        modo_cliente_ativo: novo,
      });
    }
    qc.invalidateQueries({ queryKey: ["agenda-config-cfg", oficina_id] });
    toast.success(novo ? "Agendamento online ativado!" : "Agendamento online desativado.");
  }

  async function salvarLimites(limite: number, min: number, max: number) {
    if (!oficina_id) return;
    if (agendaConfig) {
      await supabase
        .from("agenda_config")
        .update({ limite_por_dia: limite, dias_antecedencia_min: min, dias_antecedencia_max: max })
        .eq("oficina_id", oficina_id);
    } else {
      await supabase.from("agenda_config").insert({
        oficina_id,
        limite_por_dia: limite,
        dias_antecedencia_min: min,
        dias_antecedencia_max: max,
      });
    }
    qc.invalidateQueries({ queryKey: ["agenda-config-cfg", oficina_id] });
    toast.success("Configurações da agenda salvas.");
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Carregando configurações...
      </div>
    );
  }

  const trialDias = oficina?.trial_expires_at
    ? Math.max(
        0,
        Math.ceil(
          (new Date(oficina.trial_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
        ),
      )
    : null;

  const sections = [
    { key: "dados", label: "Dados da oficina", icon: Building2, desc: "Logo, nome, endereço e contato" },
    { key: "perfil", label: "Meu perfil", icon: UserIcon, desc: "Seu e-mail de acesso" },
    { key: "assinatura", label: "Assinatura", icon: CreditCard, desc: "Plano atual e mudanças" },
    { key: "notificacoes", label: "Notificações", icon: Bell, desc: "Resumo diário por e-mail" },
    { key: "google", label: "Avaliação do Google", icon: Star, desc: "Link para reviews públicas" },
    { key: "pagamentos", label: "Pagamentos online", icon: Wallet, desc: "Conecte o Mercado Pago (PIX e cartão)" },
    { key: "fiscal", label: "Fiscal", icon: Receipt, desc: "Link do sistema de NF da prefeitura" },
    { key: "agenda", label: "Agendamento online", icon: CalendarDays, desc: "Janela e limites de agenda" },
    { key: "site", label: "Site da oficina", icon: Globe, desc: "Página pública e templates" },
    ...(isDono ? [{ key: "equipe", label: "Minha equipe", icon: Users, desc: "Operadores e permissões" }] : []),
  ];
  const ActiveIcon = sections.find((s) => s.key === section)?.icon ?? SettingsIcon;
  const activeLabel = sections.find((s) => s.key === section)?.label ?? "Configurações";

  return (
    <>
      <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <SettingsIcon className="h-4 w-4" />
        <span className="font-bold uppercase tracking-wide">Configurações</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <ActiveIcon className="h-4 w-4 text-primary" />
        <span className="font-medium text-foreground">{activeLabel}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Painel de navegação */}
        <aside className="space-y-1 lg:sticky lg:top-4 lg:self-start">
          {sections.map((s) => {
            const Icon = s.icon;
            const active = section === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setSection(s.key)}
                className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
                  active
                    ? "border-primary/40 bg-primary/10 text-foreground"
                    : "border-border bg-card hover:border-primary/30 hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <Icon className={`h-4 w-4 flex-shrink-0 ${active ? "text-primary" : ""}`} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm ${active ? "font-semibold text-foreground" : "font-medium"}`}>
                    {s.label}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">{s.desc}</p>
                </div>
                {active && <ChevronRight className="h-4 w-4 text-primary" />}
              </button>
            );
          })}
        </aside>

        {/* Área de conteúdo (mostra só a seção ativa) */}
        <div className="space-y-6 min-w-0">
        {/* Workshop data */}
        <div hidden={section !== "dados"}>
        <div className="rounded-lg border border-border p-5">
          <h3 className="mb-4 text-sm font-medium text-foreground">Dados da oficina</h3>
          <div className="grid gap-4 md:grid-cols-[140px_1fr]">
            {/* Logo */}
            <div className="flex flex-col items-center">
              <label className="mb-2 block text-xs text-muted-foreground self-start">Logo</label>
              <div className="relative h-28 w-28 overflow-hidden rounded-full border-2 border-border bg-muted/20 flex items-center justify-center">
                {oficina?.logo_url ? (
                  <img src={oficina.logo_url} alt="Logo" className="h-full w-full object-cover" />
                ) : (
                  <Upload className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
              <div className="mt-2 flex gap-1">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadingLogo}
                  className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground hover:bg-muted disabled:opacity-50"
                >
                  {uploadingLogo ? "..." : "Enviar"}
                </button>
                {oficina?.logo_url && (
                  <button
                    type="button"
                    onClick={removerLogo}
                    className="rounded-md border border-border bg-background p-1 text-muted-foreground hover:bg-muted"
                    aria-label="Remover logo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
              />
            </div>

            {/* Fields */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-muted-foreground">Nome</label>
                <input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Telefone</label>
                <input
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(11) 99999-0000"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">CNPJ</label>
                <input
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
                  placeholder="00.000.000/0000-00"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs text-muted-foreground">Endereço</label>
                <input
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Rua, número – bairro – cidade – UF"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  onClick={salvarDados}
                  disabled={savingDados}
                  className="w-full rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
                >
                  {savingDados ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </div>
          </div>
        </div>

        </div>
        {/* Profile */}
        <div hidden={section !== "perfil"}>
        <div className="rounded-lg border border-border p-5">
          <h3 className="mb-4 text-sm font-medium text-foreground">Meu perfil</h3>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">E-mail</label>
              <input
                value={user?.email || ""}
                disabled
                className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground outline-none"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Seu e-mail é usado para login e não pode ser alterado por aqui.
            </p>
          </div>
        </div>

        </div>
        {/* Subscription */}
        <div hidden={section !== "assinatura"}>
        {(() => {
          const planoAtual = (oficina?.plano || "trial").toLowerCase();
          const isPro = planoAtual === "pro";
          const isTrial = planoAtual === "trial";
          const isStarter = planoAtual === "starter" || planoAtual === "basico" || planoAtual === "básico";

          const PRECOS: Record<string, number> = { starter: 197, pro: 297, trial: 0 };
          const precoAtual = PRECOS[planoAtual] ?? 0;

          const featuresStarter = [
            "Orçamentos profissionais em PDF + WhatsApp",
            "Gestão completa de OS pela Pipeline",
            "Mensagens prontas no WhatsApp em cada etapa",
            "Serviço Ao Vivo — cliente acompanha em tempo real",
            "Painel do técnico no celular (sem app)",
            "Fotos de entrada e saída do veículo",
            "CRM — controle e gestão de clientes",
            "Avaliação no sistema e no Google",
            "Controle financeiro completo",
            "Indicadores da sua oficina",
            "Notificações por e-mail",
            "Onboarding guiado + treinamentos",
          ];
          const featuresPro = [
            "Gestão de Pátio — onde está cada carro por técnico",
            "Controle de Agendamento online com seus clientes",
            "Site próprio da oficina (3 modelos prontos)",
            "Gestão de performance da equipe",
            "Analytics avançado do negócio",
            "Gestão de acessos e permissões da equipe",
            "Suporte prioritário",
          ];

          return (
            <div className="space-y-5">
              {/* Card Plano Atual */}
              <div className={`rounded-xl border p-5 ${isPro ? "border-primary/40 bg-primary/5" : "border-border"}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-foreground">
                        Plano {isTrial ? "Trial" : isPro ? "Pro" : "Starter"}
                      </h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        isPro ? "bg-primary/20 text-primary" : isTrial ? "bg-amber-500/20 text-amber-400" : "bg-muted text-muted-foreground"
                      }`}>
                        {isPro ? "Pro" : isTrial ? "Trial" : "Atual"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {isTrial
                        ? "Você está testando todos os recursos Pro gratuitamente."
                        : isPro
                        ? "Você tem acesso a todas as funcionalidades."
                        : "Você está no plano Starter."}
                    </p>
                    {isTrial && trialDias !== null && (
                      <p className="mt-2 text-xs font-medium text-amber-400">
                        ⏱ {trialDias} {trialDias === 1 ? "dia restante" : "dias restantes"} de trial
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-foreground">
                      {isTrial ? "Grátis" : `R$ ${precoAtual}`}
                    </p>
                    {!isTrial && <p className="text-[11px] text-muted-foreground">/mês</p>}
                  </div>
                </div>

                {/* Features incluídas no plano atual */}
                <div className="mt-4 border-t border-border pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Incluído no seu plano
                  </p>
                  <ul className="space-y-1.5">
                    {featuresStarter.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-foreground">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-500" />
                        <span>{f}</span>
                      </li>
                    ))}
                    {(isPro || isTrial) && featuresPro.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-foreground">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-500" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {(isTrial || isStarter) && (
                  <button
                    onClick={() => isTrial ? handleContratarPlano("starter") : navigate("/painel/assinatura")}
                    disabled={loadingCheckout !== null}
                    className="mt-4 w-full rounded-lg border border-border bg-background py-2 text-sm font-medium text-foreground transition-all hover:bg-muted disabled:opacity-50"
                  >
                    {loadingCheckout === "starter" ? "Aguarde..." : isTrial ? "Contratar plano agora" : "Gerenciar assinatura"}
                  </button>
                )}
                {isPro && (
                  <button
                    onClick={() => navigate("/painel/assinatura")}
                    className="mt-4 w-full rounded-lg border border-border bg-background py-2 text-sm font-medium text-foreground transition-all hover:bg-muted"
                  >
                    Gerenciar assinatura
                  </button>
                )}
              </div>

              {/* Card Upgrade Pro — apenas para Starter */}
              {isStarter && (
                <div className="relative overflow-hidden rounded-xl border-2 border-primary/40 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-5 shadow-[0_0_30px_rgba(249,115,22,0.15)]">
                  <div className="absolute right-3 top-3">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-foreground">Upgrade para o Pro</h3>
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
                      Recomendado
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Para oficinas que querem crescer com controle.
                  </p>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-foreground">R$ 297</span>
                    <span className="text-xs text-muted-foreground">/mês</span>
                    <span className="ml-2 text-[11px] text-muted-foreground line-through">
                      R$ {precoAtual} atual
                    </span>
                  </div>

                  <p className="mt-4 mb-2 text-xs font-semibold uppercase tracking-wide text-primary">
                    Você desbloqueia
                  </p>
                  <ul className="space-y-1.5">
                    {featuresPro.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs">
                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="text-foreground">{f}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => handleContratarPlano("pro")}
                    disabled={loadingCheckout !== null}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
                  >
                    {loadingCheckout === "pro" ? "Aguarde..." : "Fazer upgrade para Pro"}
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          );
        })()}
        </div>
        {/* Notificações por e-mail */}
        <div hidden={section !== "notificacoes"}>
        <div className="rounded-lg border border-border p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium text-foreground">Notificações</h3>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={digestAtivo}
                onChange={(e) => {
                  const v = e.target.checked;
                  setDigestAtivo(v);
                  if (!v) {
                    salvarDigest(false, "");
                  }
                }}
                className="h-4 w-4 accent-primary"
              />
              Receber resumo diário por e-mail
            </label>
          </div>
          <p className="mb-3 text-xs text-muted-foreground">
            Enviamos todo dia às 18h um resumo com OS abertas, finalizadas, atrasos e
            faturamento confirmado.
          </p>
          {digestAtivo && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                value={digestEmail}
                onChange={(e) => setDigestEmail(e.target.value)}
                placeholder="seu@email.com"
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <button
                onClick={() => salvarDigest(true, digestEmail)}
                disabled={savingDigest}
                className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
              >
                {savingDigest ? "Salvando..." : "Salvar"}
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 rounded-lg border border-border p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-medium text-foreground">Alertas de inatividade</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Receber e-mail quando o sistema ficar 7 dias sem novas Ordens de Serviço criadas.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={retencaoAtivo}
                onChange={(e) => salvarRetencao(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Ativo
            </label>
          </div>
        </div>

        </div>
        {/* Google Reviews */}
        <div hidden={section !== "google"}>
        <div className="rounded-lg border border-border p-5">
          <div className="mb-2 flex items-center gap-2">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <h3 className="text-sm font-medium text-foreground">Link de avaliação do Google</h3>
          </div>
          <p className="mb-4 text-xs text-muted-foreground">
            Acesse <strong className="text-foreground">Google Meu Negócio → Avaliações → Receber mais
            avaliações</strong> e copie o link aqui. Após o cliente avaliar pelo seu sistema, ele
            será convidado a publicar a mesma avaliação no Google.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={googleUrl}
              onChange={(e) => setGoogleUrl(e.target.value)}
              placeholder="https://g.page/r/..."
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              onClick={salvarGoogle}
              disabled={savingGoogle}
              className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
            >
              {savingGoogle ? "Salvando..." : "Salvar"}
            </button>
          </div>
          {googleUrl && /^https?:\/\//i.test(googleUrl) && (
            <a
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <ExternalLink className="h-3 w-3" /> Testar link
            </a>
          )}
        </div>

        </div>

        {/* Fiscal — Link do sistema da prefeitura */}
        <div hidden={section !== "fiscal"}>
          <div className="rounded-lg border border-border p-5">
            <div className="mb-2 flex items-center gap-2">
              <Receipt className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-medium text-foreground">Link do sistema de NF da prefeitura</h3>
            </div>
            <p className="mb-4 text-xs text-muted-foreground">
              Este link será usado no botão de acesso rápido ao emitir notas fiscais manualmente,
              dentro do Assistente de NF na etapa de Pagamento da OS.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={nfUrl}
                onChange={(e) => setNfUrl(e.target.value)}
                placeholder="https://nfe.suaprefeitura.gov.br"
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <button
                onClick={salvarNf}
                disabled={savingNf}
                className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
              >
                {savingNf ? "Salvando..." : "Salvar"}
              </button>
            </div>
            {nfUrl && /^https?:\/\//i.test(nfUrl) && (
              <a
                href={nfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <ExternalLink className="h-3 w-3" /> Testar link
              </a>
            )}
          </div>
        </div>

        {/* Pagamentos online — Mercado Pago */}
        <div hidden={section !== "pagamentos"}>
          <div className="rounded-lg border border-border p-5 space-y-4">
            {(() => {
              const t = mpToken.trim();
              const isProd = t.startsWith("APP_USR-");
              const isTest = t.startsWith("TEST-");
              const isValid = isProd || isTest;
              return (
                <>
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-medium text-foreground">Conta Mercado Pago</h3>
                    {t && isProd && (
                      <span className="ml-auto rounded-full bg-green-900/30 px-2 py-0.5 text-[11px] font-medium text-green-400">
                        Produção reconhecida
                      </span>
                    )}
                    {t && isTest && (
                      <span className="ml-auto rounded-full bg-amber-900/30 px-2 py-0.5 text-[11px] font-medium text-amber-400">
                        Modo de teste
                      </span>
                    )}
                    {t && !isValid && (
                      <span className="ml-auto rounded-full bg-red-900/30 px-2 py-0.5 text-[11px] font-medium text-red-400">
                        Token inválido
                      </span>
                    )}
                  </div>

                  {!t && (
                    <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                      ⚠️ Nenhum token configurado. Sem isso, os botões de “Gerar link de pagamento”
                      na OS não funcionam. Cole seu Access Token abaixo para ativar.
                    </div>
                  )}
                  {t && !isValid && (
                    <div className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                      O token não começa com <code>APP_USR-</code> nem <code>TEST-</code>. Verifique
                      se você copiou o <strong>Access Token</strong> correto (e não a Public Key).
                    </div>
                  )}
                </>
              );
            })()}
            <p className="text-xs text-muted-foreground">
              Conecte sua conta Mercado Pago para receber pagamentos online por PIX ou cartão.
              Os valores caem direto na sua conta. Pegue suas credenciais em{" "}
              <a
                href="https://www.mercadopago.com.br/developers/panel/app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                mercadopago.com.br/developers
              </a>{" "}
              → seu app → Credenciais de produção.
            </p>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Access Token (privado)
              </label>
              <input
                type="password"
                value={mpToken}
                onChange={(e) => setMpToken(e.target.value)}
                placeholder="APP_USR-..."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm outline-none focus:border-primary"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Começa com <code>APP_USR-</code> (produção) ou <code>TEST-</code> (testes).
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Public Key (opcional)
              </label>
              <input
                value={mpPublicKey}
                onChange={(e) => setMpPublicKey(e.target.value)}
                placeholder="APP_USR-..."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm outline-none focus:border-primary"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={salvarMp}
                disabled={savingMp}
                className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
              >
                {savingMp ? "Salvando..." : "Salvar"}
              </button>
              {mpToken && (
                <button
                  onClick={() => {
                    setMpToken("");
                    setMpPublicKey("");
                  }}
                  className="rounded-lg border border-border bg-background px-4 py-2 text-sm text-muted-foreground hover:text-destructive"
                >
                  Desconectar
                </button>
              )}
            </div>

            <div className="rounded-md border border-border bg-muted/30 p-3 text-[11px] text-muted-foreground">
              <strong className="text-foreground">Como funciona:</strong> na etapa de Pagamento da OS,
              clique em <em>“Gerar link de pagamento online”</em>. O link pode ser enviado ao cliente
              por WhatsApp ou e-mail. Quando ele paga, a OS avança automaticamente para Entrega e o
              valor é registrado no Financeiro.
            </div>
          </div>
        </div>

        {/* Agendamento online (Pro) */}
        <div hidden={section !== "agenda"}>
        <div className="rounded-lg border border-border p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-medium text-foreground">Agendamento online pelo cliente</h3>
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={!!agendaConfig?.modo_cliente_ativo}
                onChange={(e) => toggleModoCliente(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Ativar
            </label>
          </div>
          <p className="mb-3 text-xs text-muted-foreground">
            Quando ativo, seus clientes podem escolher um dia disponível e solicitar a entrada do
            veículo pela URL pública abaixo.
          </p>
          {agendaConfig?.modo_cliente_ativo && oficina?.slug && (
            <div className="mb-3 flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 sm:flex-row sm:items-center">
              <code className="flex-1 truncate text-xs text-primary">
                {getPublicBaseUrl()}/agendar/{oficina.slug}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(publicUrl(`/agendar/${oficina.slug}`));
                  toast.success("Link copiado!");
                }}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground hover:bg-muted"
              >
                <Copy className="h-3 w-3" /> Copiar
              </button>
            </div>
          )}
          <TooltipProvider delayDuration={150}>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                  Vagas/dia
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-muted-foreground hover:text-foreground" aria-label="Sobre Vagas/dia">
                        <Info className="h-3 w-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[240px] text-xs">
                      Quantidade máxima de agendamentos que sua oficina aceita por dia. Quando o limite é atingido, o cliente não consegue mais escolher aquela data.
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="number"
                  min={1}
                  defaultValue={agendaConfig?.limite_por_dia ?? 4}
                  key={`lim-${agendaConfig?.limite_por_dia}`}
                  onBlur={(e) =>
                    salvarLimites(
                      Math.max(1, Number(e.target.value) || 4),
                      agendaConfig?.dias_antecedencia_min ?? 1,
                      agendaConfig?.dias_antecedencia_max ?? 14,
                    )
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                  Mín. dias futuros
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-muted-foreground hover:text-foreground" aria-label="Sobre Mín. dias futuros">
                        <Info className="h-3 w-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[240px] text-xs">
                      Antecedência mínima exigida para agendar. Ex.: "1" significa que o cliente só pode marcar a partir de amanhã. Use "0" para permitir agendamento no mesmo dia.
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="number"
                  min={0}
                  defaultValue={agendaConfig?.dias_antecedencia_min ?? 1}
                  key={`min-${agendaConfig?.dias_antecedencia_min}`}
                  onBlur={(e) =>
                    salvarLimites(
                      agendaConfig?.limite_por_dia ?? 4,
                      Math.max(0, Number(e.target.value) || 1),
                      agendaConfig?.dias_antecedencia_max ?? 14,
                    )
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                  Máx. dias futuros
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-muted-foreground hover:text-foreground" aria-label="Sobre Máx. dias futuros">
                        <Info className="h-3 w-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[240px] text-xs">
                      Janela máxima de agendamento à frente. Ex.: "14" permite que o cliente marque até 14 dias no futuro. Evita reservas longe demais que possam ser esquecidas.
                    </TooltipContent>
                  </Tooltip>
                </label>
                <input
                  type="number"
                  min={1}
                  defaultValue={agendaConfig?.dias_antecedencia_max ?? 14}
                  key={`max-${agendaConfig?.dias_antecedencia_max}`}
                  onBlur={(e) =>
                    salvarLimites(
                      agendaConfig?.limite_por_dia ?? 4,
                      agendaConfig?.dias_antecedencia_min ?? 1,
                      Math.max(1, Number(e.target.value) || 14),
                    )
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </TooltipProvider>
        </div>

        </div>
        {/* Site da oficina (Pro) */}
        <div hidden={section !== "site"}>
        <div className="rounded-lg border border-border p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-medium text-foreground">Site da oficina</h3>
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={siteAtivo}
                onChange={(e) => setSiteAtivo(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Ativar site público
            </label>
          </div>
          <p className="mb-4 text-xs text-muted-foreground">
            Tenha uma página pública profissional para sua oficina, com seus serviços e
            avaliações. Personalizado sob consulta — fale com o suporte para algo único.
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Endereço do site</label>
              <div className="flex items-stretch overflow-hidden rounded-lg border border-border bg-background">
                <span className="flex items-center px-2 text-xs text-muted-foreground">
                  /oficina/
                </span>
                <input
                  value={siteSlug}
                  onChange={(e) => setSiteSlug(slugify(e.target.value))}
                  placeholder="restauracar"
                  className="flex-1 bg-transparent px-1 py-2 text-sm outline-none"
                />
              </div>
              {siteSlug && (
                <p className="mt-1 truncate text-xs text-primary">
                  {getPublicBaseUrl()}/oficina/{siteSlug}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Template visual</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 1, label: "Bold escuro", bg: "bg-zinc-900", accent: "bg-amber-500" },
                  { id: 2, label: "Clean claro", bg: "bg-zinc-100", accent: "bg-zinc-900" },
                  { id: 3, label: "Cor primária", bg: "bg-primary/30", accent: "bg-primary" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSiteTemplate(t.id)}
                    className={`group flex flex-col items-stretch gap-1 rounded-lg border-2 p-1.5 text-left transition ${
                      siteTemplate === t.id
                        ? "border-primary"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className={`h-12 rounded ${t.bg} relative overflow-hidden`}>
                      <div className={`absolute bottom-1 left-1 h-1.5 w-6 rounded-full ${t.accent}`} />
                      <div className="absolute top-1 left-1 h-2 w-2 rounded-full bg-foreground/30" />
                    </div>
                    <span className="text-[10px] font-medium text-foreground">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs text-muted-foreground">
                Descrição da oficina
              </label>
              <textarea
                value={siteDescricao}
                onChange={(e) => setSiteDescricao(e.target.value.slice(0, 280))}
                rows={3}
                placeholder="Conte em 1 ou 2 frases o que sua oficina faz de melhor."
                className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <p className="mt-1 text-right text-[10px] text-muted-foreground">
                {siteDescricao.length}/280
              </p>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs text-muted-foreground">
                Serviços a exibir <span className="text-[10px]">(vazio = todos)</span>
              </label>
              {servicosCatalogo && servicosCatalogo.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {servicosCatalogo.map((s) => {
                    const active = siteServicos.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleServico(s.id)}
                        className={`rounded-full border px-3 py-1 text-xs transition ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:border-primary/50"
                        }`}
                      >
                        {s.nome}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Cadastre serviços no catálogo para selecioná-los aqui.
                </p>
              )}
            </div>
          </div>

          {/* Galeria de fotos por serviço */}
          <div className="mt-4 rounded-lg border border-border p-5">
            <div className="mb-3">
              <h3 className="text-sm font-medium text-foreground">Fotos dos serviços</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Selecione um serviço já cadastrado e anexe fotos. Elas aparecem agrupadas no site.
              </p>
            </div>

            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1 block text-xs text-muted-foreground">Serviço</label>
                <select
                  value={fotoServicoId}
                  onChange={(e) => setFotoServicoId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="">Selecione um serviço…</option>
                  {(servicosCatalogo ?? []).map((s: any) => (
                    <option key={s.id} value={s.id}>{s.nome}</option>
                  ))}
                </select>
              </div>
              <label
                className={`cursor-pointer rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110 ${
                  uploadingFoto || !fotoServicoId ? "pointer-events-none opacity-50" : ""
                }`}
              >
                {uploadingFoto ? "Enviando..." : "+ Anexar fotos"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={uploadingFoto || !fotoServicoId}
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (!files.length || !oficina_id || !fotoServicoId) return;
                    const srv = (servicosCatalogo ?? []).find((s: any) => s.id === fotoServicoId);
                    setUploadingFoto(true);
                    try {
                      const novas: SiteFoto[] = [];
                      for (const file of files) {
                        const ext = file.name.split(".").pop() || "jpg";
                        const path = `${oficina_id}/site_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
                        const { error } = await supabase.storage
                          .from("oficina-logos")
                          .upload(path, file, { upsert: false });
                        if (!error) {
                          const { data: u } = supabase.storage.from("oficina-logos").getPublicUrl(path);
                          novas.push({
                            url: u.publicUrl,
                            servico_id: fotoServicoId,
                            servico_nome: (srv as any)?.nome ?? null,
                          });
                        }
                      }
                      const todas = [...siteFotos, ...novas];
                      setSiteFotos(todas);
                      await supabase.from("oficinas").update({ site_fotos: todas as any } as any).eq("id", oficina_id);
                      toast.success(`${novas.length} foto(s) adicionada(s)`);
                    } finally {
                      setUploadingFoto(false);
                      (e.target as HTMLInputElement).value = "";
                    }
                  }}
                />
              </label>
            </div>

            {siteFotos.length === 0 ? (
              <p className="text-xs italic text-muted-foreground">Nenhuma foto adicionada ainda.</p>
            ) : (
              <div className="space-y-4">
                {Array.from(
                  siteFotos.reduce((map, f, idx) => {
                    const key = f.servico_id || "_sem";
                    const nome = f.servico_nome || "Sem serviço";
                    const arr = map.get(key) || { nome, items: [] as { foto: SiteFoto; idx: number }[] };
                    arr.items.push({ foto: f, idx });
                    map.set(key, arr);
                    return map;
                  }, new Map<string, { nome: string; items: { foto: SiteFoto; idx: number }[] }>())
                ).map(([key, group]) => (
                  <div key={key}>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {group.nome}
                    </p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {group.items.map(({ foto, idx }) => (
                        <div key={idx} className="group relative aspect-square">
                          <img src={foto.url} alt="" className="h-full w-full rounded-lg border border-border object-cover" />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!oficina_id) return;
                              const novas = siteFotos.filter((_, j) => j !== idx);
                              setSiteFotos(novas);
                              await supabase.from("oficinas").update({ site_fotos: novas as any } as any).eq("id", oficina_id);
                            }}
                            className="absolute right-1 top-1 hidden items-center justify-center rounded-full bg-black/70 p-1 text-white hover:bg-red-600 group-hover:flex"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Avaliações exibidas */}
          <div className="mt-4 rounded-lg border border-border p-5">
            <div className="mb-3">
              <h3 className="text-sm font-medium text-foreground">Avaliações do site</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Selecione até 6 avaliações para exibir no seu site. Só aparecem as que você marcar.
              </p>
            </div>
            {avaliacoesBanco.length === 0 ? (
              <p className="text-xs italic text-muted-foreground">
                Nenhuma avaliação recebida ainda. Elas aparecem aqui após os clientes avaliarem.
              </p>
            ) : (
              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {avaliacoesBanco.map((av) => {
                  const selecionada = avaliacoesExibidas.includes(av.id);
                  const limite = !selecionada && avaliacoesExibidas.length >= 6;
                  return (
                    <label
                      key={av.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                        selecionada ? "border-primary/40 bg-primary/5" : "border-border hover:bg-muted/30"
                      } ${limite ? "pointer-events-none opacity-40" : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={selecionada}
                        disabled={limite}
                        onChange={async () => {
                          if (!oficina_id) return;
                          const novas = selecionada
                            ? avaliacoesExibidas.filter((id) => id !== av.id)
                            : [...avaliacoesExibidas, av.id];
                          setAvaliacoesExibidas(novas);
                          await supabase
                            .from("oficinas")
                            .update({ site_avaliacoes_exibidas: novas } as any)
                            .eq("id", oficina_id);
                        }}
                        className="mt-0.5 h-4 w-4 flex-shrink-0 accent-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`h-3 w-3 ${
                                  n <= av.nota ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-medium text-foreground">
                            {av.nome_cliente || "Cliente"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(av.created_at).toLocaleDateString("pt-BR")}
                          </span>
                        </div>
                        {av.comentario && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">"{av.comentario}"</p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              {avaliacoesExibidas.length}/6 avaliações selecionadas
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              onClick={salvarSite}
              disabled={savingSite}
              className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
            >
              {savingSite ? "Salvando..." : "Salvar site"}
            </button>
            {siteAtivo && siteSlug && (
              <a
                href={`/oficina/${siteSlug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10"
              >
                <ExternalLink className="h-4 w-4" /> Ver meu site
              </a>
            )}
          </div>

          <a
            href="https://wa.me/5527997750964?text=Ol%C3%A1%2C%20gostaria%20de%20um%20site%20personalizado%20para%20minha%20oficina"
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm transition hover:bg-primary/10"
          >
            <div>
              <p className="font-medium text-foreground">Quer um site personalizado?</p>
              <p className="text-xs text-muted-foreground">
                Templates exclusivos e identidade visual única para sua oficina — fale com a gente.
              </p>
            </div>
            <MessageCircle className="ml-3 h-5 w-5 flex-shrink-0 text-primary" />
          </a>
        </div>
        </div>

        {/* Minha equipe (só dono) */}
        {isDono && (
          <div hidden={section !== "equipe"}>
          <div className="rounded-lg border border-border p-5">
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-medium text-foreground">Minha equipe</h3>
            </div>
            <p className="mb-4 text-xs text-muted-foreground">
              Crie contas para seus operadores. Eles acessam tudo, exceto Configurações e
              Financeiro. As credenciais são entregues por você (WhatsApp, etc).
            </p>

            {/* Form criar membro */}
            <div className="mb-5 grid gap-2 rounded-lg border border-border bg-muted/20 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <input
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder="Nome do operador"
                className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <input
                type="email"
                value={novoEmail}
                onChange={(e) => setNovoEmail(e.target.value)}
                placeholder="email@exemplo.com"
                className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <input
                type="text"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Senha (mín. 6)"
                className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={criarMembro}
                disabled={criandoMembro}
                className="inline-flex items-center justify-center gap-1 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
              >
                {criandoMembro ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" /> Criar
                  </>
                )}
              </button>
            </div>

            {/* Lista de membros */}
            <div className="space-y-2">
              {!membros || membros.length === 0 ? (
                <p className="rounded-md border border-dashed border-border bg-card/50 px-3 py-4 text-center text-xs text-muted-foreground">
                  Nenhum membro cadastrado ainda.
                </p>
              ) : (
                membros.map((m) => {
                  const isMe = m.user_id === user?.id;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {m.nome || "(sem nome)"} {isMe && <span className="text-xs text-muted-foreground">(você)</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                              m.role === "dono"
                                ? "bg-primary/15 text-primary"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {m.role}
                          </span>
                          {!m.ativo && <span className="ml-2 text-amber-500">Inativo</span>}
                        </p>
                      </div>
                      {!isMe && m.role !== "dono" && (
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 text-xs text-muted-foreground">
                            <input
                              type="checkbox"
                              checked={m.ativo}
                              onChange={() => toggleMembroAtivo(m.id, m.ativo)}
                              className="h-4 w-4 accent-primary"
                            />
                            Ativo
                          </label>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <button
                                type="button"
                                className="rounded-md border border-border p-1.5 text-muted-foreground hover:border-destructive hover:text-destructive"
                                aria-label="Remover"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remover {m.nome}?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  O acesso dessa pessoa será revogado imediatamente. Esta ação
                                  não pode ser desfeita.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => removerMembro(m.id)}>
                                  Remover
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
          </div>
        )}
        </div>
      </div>

      <Dialog open={!!checkoutPlano} onOpenChange={(open) => !open && setCheckoutPlano(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>Finalizar assinatura</DialogTitle>
          </DialogHeader>
          <div className="p-2 sm:p-4">
            {checkoutPlano && (
              <StripeEmbeddedCheckout
                priceId={checkoutPlano}
                returnUrl={`${window.location.origin}/painel/assinatura?status=success&session_id={CHECKOUT_SESSION_ID}`}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default DemoConfig;
