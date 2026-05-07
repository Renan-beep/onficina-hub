export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      agenda_config: {
        Row: {
          created_at: string
          dias_antecedencia_max: number
          dias_antecedencia_min: number
          id: string
          limite_por_dia: number
          modo_cliente_ativo: boolean
          oficina_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          dias_antecedencia_max?: number
          dias_antecedencia_min?: number
          id?: string
          limite_por_dia?: number
          modo_cliente_ativo?: boolean
          oficina_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dias_antecedencia_max?: number
          dias_antecedencia_min?: number
          id?: string
          limite_por_dia?: number
          modo_cliente_ativo?: boolean
          oficina_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_config_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: true
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      agendamentos: {
        Row: {
          cliente_nome: string | null
          cliente_telefone: string | null
          confirmado: boolean
          created_at: string
          data_entrada: string
          data_prevista_saida: string | null
          id: string
          observacao: string | null
          oficina_id: string
          origem: string
          os_id: string | null
          status: string
          updated_at: string
          veiculo_modelo: string | null
          veiculo_placa: string | null
        }
        Insert: {
          cliente_nome?: string | null
          cliente_telefone?: string | null
          confirmado?: boolean
          created_at?: string
          data_entrada: string
          data_prevista_saida?: string | null
          id?: string
          observacao?: string | null
          oficina_id: string
          origem?: string
          os_id?: string | null
          status?: string
          updated_at?: string
          veiculo_modelo?: string | null
          veiculo_placa?: string | null
        }
        Update: {
          cliente_nome?: string | null
          cliente_telefone?: string | null
          confirmado?: boolean
          created_at?: string
          data_entrada?: string
          data_prevista_saida?: string | null
          id?: string
          observacao?: string | null
          oficina_id?: string
          origem?: string
          os_id?: string | null
          status?: string
          updated_at?: string
          veiculo_modelo?: string | null
          veiculo_placa?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agendamentos_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes: {
        Row: {
          comentario: string | null
          created_at: string
          id: string
          nome_cliente: string | null
          nota: number
          oficina_id: string
          os_id: string
        }
        Insert: {
          comentario?: string | null
          created_at?: string
          id?: string
          nome_cliente?: string | null
          nota: number
          oficina_id: string
          os_id: string
        }
        Update: {
          comentario?: string | null
          created_at?: string
          id?: string
          nome_cliente?: string | null
          nota?: number
          oficina_id?: string
          os_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nome: string
          oficina_id: string
          telefone: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          nome: string
          oficina_id: string
          telefone?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          oficina_id?: string
          telefone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      colaboradores: {
        Row: {
          ativo: boolean
          created_at: string
          funcao: string | null
          id: string
          max_carros_simultaneos: number
          nome: string
          oficina_id: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          funcao?: string | null
          id?: string
          max_carros_simultaneos?: number
          nome: string
          oficina_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          funcao?: string | null
          id?: string
          max_carros_simultaneos?: number
          nome?: string
          oficina_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "colaboradores_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_lembretes: {
        Row: {
          cliente_id: string
          concluido: boolean
          created_at: string
          data_lembrete: string
          descricao: string
          id: string
          oficina_id: string
          tipo: string
        }
        Insert: {
          cliente_id: string
          concluido?: boolean
          created_at?: string
          data_lembrete: string
          descricao: string
          id?: string
          oficina_id: string
          tipo?: string
        }
        Update: {
          cliente_id?: string
          concluido?: boolean
          created_at?: string
          data_lembrete?: string
          descricao?: string
          id?: string
          oficina_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_lembretes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_lembretes_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          context: string | null
          created_at: string
          extra: Json | null
          id: string
          message: string | null
          url: string | null
          user_id: string | null
        }
        Insert: {
          context?: string | null
          created_at?: string
          extra?: Json | null
          id?: string
          message?: string | null
          url?: string | null
          user_id?: string | null
        }
        Update: {
          context?: string | null
          created_at?: string
          extra?: Json | null
          id?: string
          message?: string | null
          url?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      estoque_equipamentos: {
        Row: {
          ativo: boolean
          categoria: string
          codigo_patrimonio: string | null
          created_at: string
          data_aquisicao: string | null
          estado: string
          fornecedor_id: string | null
          id: string
          localizacao: string | null
          marca: string | null
          modelo: string | null
          nome: string
          numero_serie: string | null
          observacoes: string | null
          oficina_id: string
          proxima_manutencao: string | null
          valor_aquisicao: number
        }
        Insert: {
          ativo?: boolean
          categoria: string
          codigo_patrimonio?: string | null
          created_at?: string
          data_aquisicao?: string | null
          estado?: string
          fornecedor_id?: string | null
          id?: string
          localizacao?: string | null
          marca?: string | null
          modelo?: string | null
          nome: string
          numero_serie?: string | null
          observacoes?: string | null
          oficina_id: string
          proxima_manutencao?: string | null
          valor_aquisicao?: number
        }
        Update: {
          ativo?: boolean
          categoria?: string
          codigo_patrimonio?: string | null
          created_at?: string
          data_aquisicao?: string | null
          estado?: string
          fornecedor_id?: string | null
          id?: string
          localizacao?: string | null
          marca?: string | null
          modelo?: string | null
          nome?: string
          numero_serie?: string | null
          observacoes?: string | null
          oficina_id?: string
          proxima_manutencao?: string | null
          valor_aquisicao?: number
        }
        Relationships: [
          {
            foreignKeyName: "estoque_equipamentos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_insumos: {
        Row: {
          ativo: boolean
          categoria: string
          codigo: string | null
          codigo_cor: string | null
          created_at: string
          custo_unitario: number
          estoque_atual: number
          estoque_minimo: number
          fornecedor_id: string | null
          id: string
          localizacao: string | null
          lote: string | null
          nome: string
          oficina_id: string
          unidade: string
          validade: string | null
        }
        Insert: {
          ativo?: boolean
          categoria: string
          codigo?: string | null
          codigo_cor?: string | null
          created_at?: string
          custo_unitario?: number
          estoque_atual?: number
          estoque_minimo?: number
          fornecedor_id?: string | null
          id?: string
          localizacao?: string | null
          lote?: string | null
          nome: string
          oficina_id: string
          unidade: string
          validade?: string | null
        }
        Update: {
          ativo?: boolean
          categoria?: string
          codigo?: string | null
          codigo_cor?: string | null
          created_at?: string
          custo_unitario?: number
          estoque_atual?: number
          estoque_minimo?: number
          fornecedor_id?: string | null
          id?: string
          localizacao?: string | null
          lote?: string | null
          nome?: string
          oficina_id?: string
          unidade?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_insumos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_pecas: {
        Row: {
          ativo: boolean
          categoria: string
          codigo: string | null
          codigo_fabricante: string | null
          created_at: string
          custo_unitario: number
          estoque_atual: number
          estoque_minimo: number
          fornecedor_id: string | null
          id: string
          localizacao: string | null
          marca: string | null
          modelo_compativel: string | null
          nome: string
          oficina_id: string
          preco_venda: number
          unidade: string
        }
        Insert: {
          ativo?: boolean
          categoria: string
          codigo?: string | null
          codigo_fabricante?: string | null
          created_at?: string
          custo_unitario?: number
          estoque_atual?: number
          estoque_minimo?: number
          fornecedor_id?: string | null
          id?: string
          localizacao?: string | null
          marca?: string | null
          modelo_compativel?: string | null
          nome: string
          oficina_id: string
          preco_venda?: number
          unidade?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          codigo?: string | null
          codigo_fabricante?: string | null
          created_at?: string
          custo_unitario?: number
          estoque_atual?: number
          estoque_minimo?: number
          fornecedor_id?: string | null
          id?: string
          localizacao?: string | null
          marca?: string | null
          modelo_compativel?: string | null
          nome?: string
          oficina_id?: string
          preco_venda?: number
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "estoque_pecas_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lancamentos: {
        Row: {
          created_at: string
          data: string
          descricao: string
          id: string
          oficina_id: string
          tipo: string
          valor: number
        }
        Insert: {
          created_at?: string
          data?: string
          descricao: string
          id?: string
          oficina_id: string
          tipo?: string
          valor?: number
        }
        Update: {
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          oficina_id?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedores: {
        Row: {
          ativo: boolean
          cnpj: string | null
          created_at: string
          email: string | null
          id: string
          nome: string
          observacoes: string | null
          oficina_id: string
          telefone: string | null
          tipo: string | null
        }
        Insert: {
          ativo?: boolean
          cnpj?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          oficina_id: string
          telefone?: string | null
          tipo?: string | null
        }
        Update: {
          ativo?: boolean
          cnpj?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          oficina_id?: string
          telefone?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      manutencoes_equipamento: {
        Row: {
          created_at: string
          custo: number
          data_manutencao: string
          descricao: string | null
          equipamento_id: string
          id: string
          oficina_id: string
          proxima_manutencao: string | null
          tipo: string
        }
        Insert: {
          created_at?: string
          custo?: number
          data_manutencao?: string
          descricao?: string | null
          equipamento_id: string
          id?: string
          oficina_id: string
          proxima_manutencao?: string | null
          tipo: string
        }
        Update: {
          created_at?: string
          custo?: number
          data_manutencao?: string
          descricao?: string | null
          equipamento_id?: string
          id?: string
          oficina_id?: string
          proxima_manutencao?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "manutencoes_equipamento_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "estoque_equipamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes_estoque: {
        Row: {
          created_at: string
          custo_unitario: number
          id: string
          motivo: string | null
          oficina_id: string
          preco_venda: number
          produto_id: string
          quantidade: number
          tipo: string
          tipo_estoque: string
        }
        Insert: {
          created_at?: string
          custo_unitario?: number
          id?: string
          motivo?: string | null
          oficina_id: string
          preco_venda?: number
          produto_id: string
          quantidade: number
          tipo: string
          tipo_estoque: string
        }
        Update: {
          created_at?: string
          custo_unitario?: number
          id?: string
          motivo?: string | null
          oficina_id?: string
          preco_venda?: number
          produto_id?: string
          quantidade?: number
          tipo?: string
          tipo_estoque?: string
        }
        Relationships: []
      }
      notificacoes_sistema: {
        Row: {
          created_at: string
          id: string
          lida: boolean
          mensagem: string
          oficina_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          lida?: boolean
          mensagem: string
          oficina_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lida?: boolean
          mensagem?: string
          oficina_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_sistema_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      oficinas: {
        Row: {
          auth_user_id: string | null
          cnpj: string | null
          created_at: string
          demo_expires_at: string | null
          email_digest: string | null
          email_digest_ativo: boolean
          email_retencao_ativo: boolean
          endereco: string | null
          google_review_url: string | null
          grace_period_until: string | null
          id: string
          landing_ativo: boolean | null
          landing_descricao: string | null
          landing_servicos_exibidos: Json | null
          landing_template: number | null
          logo_url: string | null
          mp_access_token: string | null
          mp_public_key: string | null
          nf_prefeitura_url: string | null
          nome: string
          onboarding_completed: boolean
          plano: string
          site_avaliacoes_exibidas: string[]
          site_fotos: Json
          slug: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          telefone: string | null
          trial_expires_at: string | null
          ultimo_email_retencao: string | null
        }
        Insert: {
          auth_user_id?: string | null
          cnpj?: string | null
          created_at?: string
          demo_expires_at?: string | null
          email_digest?: string | null
          email_digest_ativo?: boolean
          email_retencao_ativo?: boolean
          endereco?: string | null
          google_review_url?: string | null
          grace_period_until?: string | null
          id?: string
          landing_ativo?: boolean | null
          landing_descricao?: string | null
          landing_servicos_exibidos?: Json | null
          landing_template?: number | null
          logo_url?: string | null
          mp_access_token?: string | null
          mp_public_key?: string | null
          nf_prefeitura_url?: string | null
          nome: string
          onboarding_completed?: boolean
          plano?: string
          site_avaliacoes_exibidas?: string[]
          site_fotos?: Json
          slug?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          telefone?: string | null
          trial_expires_at?: string | null
          ultimo_email_retencao?: string | null
        }
        Update: {
          auth_user_id?: string | null
          cnpj?: string | null
          created_at?: string
          demo_expires_at?: string | null
          email_digest?: string | null
          email_digest_ativo?: boolean
          email_retencao_ativo?: boolean
          endereco?: string | null
          google_review_url?: string | null
          grace_period_until?: string | null
          id?: string
          landing_ativo?: boolean | null
          landing_descricao?: string | null
          landing_servicos_exibidos?: Json | null
          landing_template?: number | null
          logo_url?: string | null
          mp_access_token?: string | null
          mp_public_key?: string | null
          nf_prefeitura_url?: string | null
          nome?: string
          onboarding_completed?: boolean
          plano?: string
          site_avaliacoes_exibidas?: string[]
          site_fotos?: Json
          slug?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          telefone?: string | null
          trial_expires_at?: string | null
          ultimo_email_retencao?: string | null
        }
        Relationships: []
      }
      orcamentos: {
        Row: {
          ano: number | null
          aprovado_em: string | null
          created_at: string
          data_orcamento: string
          enviado_em: string | null
          id: string
          mao_obra_descricao: string | null
          mao_obra_valor: number
          marca: string | null
          modelo: string | null
          motivo_recusa: string | null
          nome_cliente: string
          numero: number
          observacao: string | null
          oficina_id: string
          os_id: string | null
          pecas: Json
          placa: string | null
          recusado_em: string | null
          servicos: Json
          status: string
          telefone_cliente: string | null
          tipo_veiculo: string | null
          token_publico: string
          total_geral: number
          total_pecas: number
          updated_at: string
          versao: string | null
          whatsapp_enviado: boolean
        }
        Insert: {
          ano?: number | null
          aprovado_em?: string | null
          created_at?: string
          data_orcamento?: string
          enviado_em?: string | null
          id?: string
          mao_obra_descricao?: string | null
          mao_obra_valor?: number
          marca?: string | null
          modelo?: string | null
          motivo_recusa?: string | null
          nome_cliente: string
          numero?: number
          observacao?: string | null
          oficina_id: string
          os_id?: string | null
          pecas?: Json
          placa?: string | null
          recusado_em?: string | null
          servicos?: Json
          status?: string
          telefone_cliente?: string | null
          tipo_veiculo?: string | null
          token_publico?: string
          total_geral?: number
          total_pecas?: number
          updated_at?: string
          versao?: string | null
          whatsapp_enviado?: boolean
        }
        Update: {
          ano?: number | null
          aprovado_em?: string | null
          created_at?: string
          data_orcamento?: string
          enviado_em?: string | null
          id?: string
          mao_obra_descricao?: string | null
          mao_obra_valor?: number
          marca?: string | null
          modelo?: string | null
          motivo_recusa?: string | null
          nome_cliente?: string
          numero?: number
          observacao?: string | null
          oficina_id?: string
          os_id?: string | null
          pecas?: Json
          placa?: string | null
          recusado_em?: string | null
          servicos?: Json
          status?: string
          telefone_cliente?: string | null
          tipo_veiculo?: string | null
          token_publico?: string
          total_geral?: number
          total_pecas?: number
          updated_at?: string
          versao?: string | null
          whatsapp_enviado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "orcamentos_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
        ]
      }
      ordens_servico: {
        Row: {
          cliente_id: string | null
          cliente_notificado_entrega: boolean | null
          colaborador_id: string | null
          comprovante_pagamento: string | null
          created_at: string
          fotos_entrada: Json | null
          fotos_saida: Json | null
          id: string
          km_final: number | null
          km_inicial: number | null
          motivo_recusa: string | null
          mp_payment_id: string | null
          mp_payment_link: string | null
          mp_payment_status: string | null
          mp_preference_id: string | null
          observacoes: string | null
          oficina_id: string
          pagamento_confirmado: boolean | null
          pagamento_confirmado_em: string | null
          pagamento_forma: string | null
          pecas: Json
          prazo_estimado: string | null
          prazo_horas_calculado: number | null
          stage: string
          token_cliente: string
          updated_at: string
          valor_total: number
          veiculo_id: string | null
        }
        Insert: {
          cliente_id?: string | null
          cliente_notificado_entrega?: boolean | null
          colaborador_id?: string | null
          comprovante_pagamento?: string | null
          created_at?: string
          fotos_entrada?: Json | null
          fotos_saida?: Json | null
          id?: string
          km_final?: number | null
          km_inicial?: number | null
          motivo_recusa?: string | null
          mp_payment_id?: string | null
          mp_payment_link?: string | null
          mp_payment_status?: string | null
          mp_preference_id?: string | null
          observacoes?: string | null
          oficina_id: string
          pagamento_confirmado?: boolean | null
          pagamento_confirmado_em?: string | null
          pagamento_forma?: string | null
          pecas?: Json
          prazo_estimado?: string | null
          prazo_horas_calculado?: number | null
          stage?: string
          token_cliente?: string
          updated_at?: string
          valor_total?: number
          veiculo_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          cliente_notificado_entrega?: boolean | null
          colaborador_id?: string | null
          comprovante_pagamento?: string | null
          created_at?: string
          fotos_entrada?: Json | null
          fotos_saida?: Json | null
          id?: string
          km_final?: number | null
          km_inicial?: number | null
          motivo_recusa?: string | null
          mp_payment_id?: string | null
          mp_payment_link?: string | null
          mp_payment_status?: string | null
          mp_preference_id?: string | null
          observacoes?: string | null
          oficina_id?: string
          pagamento_confirmado?: boolean | null
          pagamento_confirmado_em?: string | null
          pagamento_forma?: string | null
          pecas?: Json
          prazo_estimado?: string | null
          prazo_horas_calculado?: number | null
          stage?: string
          token_cliente?: string
          updated_at?: string
          valor_total?: number
          veiculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      os_movimentacoes: {
        Row: {
          created_at: string | null
          descricao: string
          id: string
          os_id: string
          stage_anterior: string | null
          stage_novo: string | null
          valor_anterior: number | null
          valor_novo: number | null
        }
        Insert: {
          created_at?: string | null
          descricao: string
          id?: string
          os_id: string
          stage_anterior?: string | null
          stage_novo?: string | null
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Update: {
          created_at?: string | null
          descricao?: string
          id?: string
          os_id?: string
          stage_anterior?: string | null
          stage_novo?: string | null
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "os_movimentacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
        ]
      }
      os_servicos: {
        Row: {
          concluido_em: string | null
          created_at: string | null
          etapa_atual: number
          etapas_snapshot: Json | null
          id: string
          iniciado_em: string | null
          nome_servico: string
          os_id: string
          servico_id: string | null
          status: string
          valor: number
        }
        Insert: {
          concluido_em?: string | null
          created_at?: string | null
          etapa_atual?: number
          etapas_snapshot?: Json | null
          id?: string
          iniciado_em?: string | null
          nome_servico?: string
          os_id: string
          servico_id?: string | null
          status?: string
          valor?: number
        }
        Update: {
          concluido_em?: string | null
          created_at?: string | null
          etapa_atual?: number
          etapas_snapshot?: Json | null
          id?: string
          iniciado_em?: string | null
          nome_servico?: string
          os_id?: string
          servico_id?: string | null
          status?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "os_servicos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_servicos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "servicos_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_compra: {
        Row: {
          created_at: string
          data_pedido: string
          data_recebimento: string | null
          fornecedor_id: string | null
          id: string
          itens: Json
          numero: number
          observacoes: string | null
          oficina_id: string
          status: string
          tipo_estoque: string | null
          valor_total: number
        }
        Insert: {
          created_at?: string
          data_pedido?: string
          data_recebimento?: string | null
          fornecedor_id?: string | null
          id?: string
          itens?: Json
          numero?: number
          observacoes?: string | null
          oficina_id: string
          status?: string
          tipo_estoque?: string | null
          valor_total?: number
        }
        Update: {
          created_at?: string
          data_pedido?: string
          data_recebimento?: string | null
          fornecedor_id?: string | null
          id?: string
          itens?: Json
          numero?: number
          observacoes?: string | null
          oficina_id?: string
          status?: string
          tipo_estoque?: string | null
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_compra_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_changes: {
        Row: {
          changed_at: string
          id: string
          oficina_id: string | null
          plano_anterior: string | null
          plano_novo: string | null
        }
        Insert: {
          changed_at?: string
          id?: string
          oficina_id?: string | null
          plano_anterior?: string | null
          plano_novo?: string | null
        }
        Update: {
          changed_at?: string
          id?: string
          oficina_id?: string | null
          plano_anterior?: string | null
          plano_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_changes_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      servicos_catalogo: {
        Row: {
          created_at: string
          descricao: string | null
          etapas: Json | null
          id: string
          nome: string
          oficina_id: string
          preco_base: number
          tempo_medio_horas: number | null
        }
        Insert: {
          created_at?: string
          descricao?: string | null
          etapas?: Json | null
          id?: string
          nome: string
          oficina_id: string
          preco_base?: number
          tempo_medio_horas?: number | null
        }
        Update: {
          created_at?: string
          descricao?: string | null
          etapas?: Json | null
          id?: string
          nome?: string
          oficina_id?: string
          preco_base?: number
          tempo_medio_horas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "servicos_catalogo_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          oficina_id: string
          price_id: string
          product_id: string | null
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          oficina_id: string
          price_id: string
          product_id?: string | null
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          oficina_id?: string
          price_id?: string
          product_id?: string | null
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      usuarios_oficina: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string | null
          oficina_id: string
          role: string
          user_id: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string | null
          oficina_id: string
          role?: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string | null
          oficina_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_oficina_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculos: {
        Row: {
          ano: number | null
          cliente_id: string
          cor: string | null
          created_at: string
          id: string
          marca: string | null
          modelo: string | null
          oficina_id: string
          placa: string
        }
        Insert: {
          ano?: number | null
          cliente_id: string
          cor?: string | null
          created_at?: string
          id?: string
          marca?: string | null
          modelo?: string | null
          oficina_id: string
          placa: string
        }
        Update: {
          ano?: number | null
          cliente_id?: string
          cor?: string | null
          created_at?: string
          id?: string
          marca?: string | null
          modelo?: string | null
          oficina_id?: string
          placa?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "veiculos_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculos_customizados: {
        Row: {
          created_at: string
          id: string
          marca: string
          modelo: string | null
          oficina_id: string
          tipo: string
        }
        Insert: {
          created_at?: string
          id?: string
          marca: string
          modelo?: string | null
          oficina_id: string
          tipo: string
        }
        Update: {
          created_at?: string
          id?: string
          marca?: string
          modelo?: string | null
          oficina_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculos_customizados_oficina_id_fkey"
            columns: ["oficina_id"]
            isOneToOne: false
            referencedRelation: "oficinas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_oficina_for_user:
        | { Args: { _nome: string; _telefone?: string }; Returns: string }
        | {
            Args: { _cnpj?: string; _nome: string; _telefone?: string }
            Returns: string
          }
      criar_agendamento_publico: {
        Args: {
          _cliente_nome: string
          _cliente_telefone: string
          _data_entrada: string
          _observacao: string
          _slug: string
          _veiculo_modelo: string
          _veiculo_placa: string
        }
        Returns: string
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_mp_status: { Args: { _oficina_id: string }; Returns: Json }
      get_oficina_publica_by_slug: { Args: { _slug: string }; Returns: Json }
      get_orcamento_publico: { Args: { _token: string }; Returns: Json }
      get_os_publica: { Args: { _token: string }; Returns: Json }
      get_site_oficina_by_slug: { Args: { _slug: string }; Returns: Json }
      get_user_oficina_id: { Args: never; Returns: string }
      get_user_role: { Args: never; Returns: string }
      has_active_subscription: {
        Args: { _env?: string; _oficina_id: string }
        Returns: boolean
      }
      has_pro_plan: { Args: { _oficina_id: string }; Returns: boolean }
      is_super_admin: { Args: never; Returns: boolean }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      respond_orcamento: {
        Args: { _motivo?: string; _status: string; _token: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
