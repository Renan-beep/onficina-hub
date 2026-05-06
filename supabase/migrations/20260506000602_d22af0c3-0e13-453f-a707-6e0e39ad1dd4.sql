CREATE POLICY "Members can view their oficina"
ON public.oficinas
FOR SELECT
TO authenticated
USING (id = public.get_user_oficina_id());