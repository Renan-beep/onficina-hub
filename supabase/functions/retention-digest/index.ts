import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

const SUPORTE_WHATSAPP = 'https://wa.me/5511999999999'
const ADMIN_URL = 'https://onficina.com/admin'

function parseJwtClaims(token: string): Record<string, unknown> | null {
  const parts = token.split('.')
  if (parts.length < 2) return null
  try {
    const payload = parts[1]
      .replaceAll('-', '+')
      .replaceAll('_', '/')
      .padEnd(Math.ceil(parts[1].length / 4) * 4, '=')
    return JSON.parse(atob(payload)) as Record<string, unknown>
  } catch {
    return null
  }
}

function buildHtml(opts: { oficinaNome: string }): string {
  const { oficinaNome } = opts
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Como está sua oficina?</title>
</head>
<body style="margin:0;padding:0;background:#ffffff;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #E5E7EB;border-radius:12px;padding:32px;">
          <tr>
            <td>
              <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:700;color:#0F172A;">Como está indo sua oficina, ${oficinaNome}?</h1>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;">
                Notamos que você não criou nenhuma Ordem de Serviço nos últimos 7 dias.
              </p>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#334155;">
                Precisa de ajuda para usar o sistema? Estamos por aqui para apoiar.
              </p>
              <p style="margin:0 0 28px 0;">
                <a href="${ADMIN_URL}" style="display:inline-block;background:#F59E0B;color:#0F172A;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:8px;font-size:15px;">Abrir meu sistema</a>
              </p>
              <p style="margin:0 0 0 0;font-size:14px;color:#475569;">
                Prefere falar com a gente? <a href="${SUPORTE_WHATSAPP}" style="color:#F59E0B;text-decoration:underline;">Falar com o suporte no WhatsApp</a>
              </p>
            </td>
          </tr>
        </table>
        <p style="margin:16px 0 0 0;font-size:11px;color:#94A3B8;">© ${new Date().getFullYear()} ONficina</p>
      </td>
    </tr>
  </table>
</body>
</html>`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !supabaseServiceKey) {
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // Apenas service-role pode disparar (cron)
  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  const token = authHeader.slice('Bearer '.length).trim()
  const claims = parseJwtClaims(token)
  if (claims?.role !== 'service_role') {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  const now = new Date()
  const seteDiasAtras = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const quatorzeDiasAtras = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString()

  // Oficinas em planos ativos com email de retenção habilitado
  const { data: oficinas, error: ofErr } = await supabase
    .from('oficinas')
    .select('id, nome, email_digest, email_retencao_ativo, ultimo_email_retencao, plano')
    .in('plano', ['starter', 'pro'])
    .eq('email_retencao_ativo', true)
    .not('email_digest', 'is', null)

  if (ofErr) {
    console.error('Failed to load oficinas', ofErr)
    return new Response(JSON.stringify({ error: 'Failed to load oficinas' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let sent = 0
  let skipped = 0
  let failed = 0

  for (const of of oficinas ?? []) {
    const destino = (of.email_digest ?? '').trim()
    if (!destino) {
      skipped++
      continue
    }

    // Não reenviar dentro de 14 dias
    if (of.ultimo_email_retencao && of.ultimo_email_retencao > quatorzeDiasAtras) {
      skipped++
      continue
    }

    try {
      // OS criadas nos últimos 7 dias
      const { count: osRecentes } = await supabase
        .from('ordens_servico')
        .select('id', { count: 'exact', head: true })
        .eq('oficina_id', of.id)
        .gte('created_at', seteDiasAtras)

      if ((osRecentes ?? 0) > 0) {
        skipped++
        continue
      }

      const subject = `Como está indo sua oficina, ${of.nome}?`
      const html = buildHtml({ oficinaNome: of.nome })

      const { error: sendErr } = await supabase.functions.invoke(
        'send-transactional-email',
        {
          body: {
            to: destino,
            subject,
            html,
            label: 'retention_digest',
            purpose: 'transactional',
            idempotency_key: `retention-${of.id}-${now.toISOString().slice(0, 10)}`,
          },
        },
      )

      if (sendErr) {
        console.error('retention-digest send failed', { oficina_id: of.id, error: sendErr })
        failed++
      } else {
        await supabase
          .from('oficinas')
          .update({ ultimo_email_retencao: now.toISOString() })
          .eq('id', of.id)
        sent++
      }
    } catch (e) {
      console.error('retention-digest unexpected error', { oficina_id: of.id, error: e })
      failed++
    }
  }

  return new Response(
    JSON.stringify({
      ok: true,
      total: oficinas?.length ?? 0,
      sent,
      skipped,
      failed,
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
})
