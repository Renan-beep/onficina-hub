UPDATE public.ordens_servico
SET pagamento_forma = 'pix_mp',
    pagamento_confirmado = true,
    pagamento_confirmado_em = now(),
    mp_payment_status = 'approved',
    mp_payment_id = '157743433332',
    stage = 'entrega'
WHERE id = 'f150208e-24ff-487a-bc8e-bd663f99cfae' AND stage = 'pagamento';