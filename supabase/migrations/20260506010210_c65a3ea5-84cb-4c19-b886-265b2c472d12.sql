DO $$
DECLARE
  _user_id uuid;
  _email text := 'onficinasaas@outlook.com';
  _password text := 'GFh@tcj#Oalkr5HWVbFn';
BEGIN
  SELECT id INTO _user_id FROM auth.users WHERE email = _email;
  IF _user_id IS NULL THEN
    _user_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data, is_super_admin, confirmation_token,
      email_change, email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', _user_id, 'authenticated', 'authenticated',
      _email, crypt(_password, gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, false, '', '', '', ''
    );
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), _user_id, jsonb_build_object('sub', _user_id::text, 'email', _email), 'email', _user_id::text, now(), now(), now());
  ELSE
    UPDATE auth.users SET encrypted_password = crypt(_password, gen_salt('bf')), email_confirmed_at = COALESCE(email_confirmed_at, now()), updated_at = now() WHERE id = _user_id;
  END IF;
END $$;