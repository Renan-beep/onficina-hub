-- Remover trial de 14 dias para novas oficinas
ALTER TABLE public.oficinas ALTER COLUMN plano SET DEFAULT 'inativo';
ALTER TABLE public.oficinas ALTER COLUMN trial_expires_at DROP DEFAULT;

-- Atualizar função has_pro_plan: trial não libera mais nada
CREATE OR REPLACE FUNCTION public.has_pro_plan(_oficina_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.oficinas
    WHERE id = _oficina_id AND plano = 'pro'
  );
$function$;

-- Marcar conta dev (renamattos28) como pro permanente
UPDATE public.oficinas
   SET plano = 'pro', trial_expires_at = NULL
 WHERE auth_user_id = (SELECT id FROM auth.users WHERE lower(email) = 'renamattos28@gmail.com');