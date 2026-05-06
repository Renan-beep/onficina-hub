-- Conta dev tem acesso total mas não entra em métricas
UPDATE public.oficinas
   SET plano = 'dev', trial_expires_at = NULL
 WHERE auth_user_id = (SELECT id FROM auth.users WHERE lower(email) = 'renamattos28@gmail.com');

-- has_pro_plan libera tudo para dev também
CREATE OR REPLACE FUNCTION public.has_pro_plan(_oficina_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.oficinas
    WHERE id = _oficina_id AND plano IN ('pro','dev')
  );
$function$;