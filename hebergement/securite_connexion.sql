-- ============================================================
-- Speedix · Sécurité de connexion (à exécuter une fois dans Supabase › SQL Editor › New query › Run)
-- 1) Mot de passe oublié SANS e-mail : le client choisit un nouveau mot de passe avec
--    son e-mail + le code d'accès SC-… donné par le cabinet.
--    Protections : 5 essais ratés = blocage 15 minutes, délai d'une seconde à chaque
--    échec, mot de passe de 10 caractères minimum avec lettres et chiffres,
--    impossible pour un compte éditeur, sessions ouvertes déconnectées.
-- Aucune clé secrète n'est nécessaire : la fonction s'exécute dans la base.
-- ============================================================
create or replace function public.sc_reset_password(p_email text, p_code text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  em text := lower(trim(coalesce(p_email, '')));
  inv jsonb; u uuid; tries int; last timestamptz;
  norm text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if length(coalesce(p_new, '')) < 10 or p_new !~ '[A-Za-z]' or p_new !~ '[0-9]' then raise exception 'SC_WEAK'; end if;
  select data into inv from public.sc_docs where path = 'invites/' || em;
  if inv is null then perform pg_sleep(1); raise exception 'SC_BAD_CODE'; end if;
  tries := coalesce((inv ->> 'rtries')::int, 0);
  last := nullif(inv ->> 'rlast', '')::timestamptz;
  if tries >= 5 and last > now() - interval '15 minutes' then raise exception 'SC_LOCKED'; end if;
  if coalesce(inv ->> 'statut', '') = 'suspendu' or norm = ''
     or upper(regexp_replace(coalesce(inv ->> 'code', ''), '[^A-Za-z0-9]', '', 'g')) <> norm then
    update public.sc_docs
       set data = data || jsonb_build_object('rtries', case when last > now() - interval '15 minutes' then tries + 1 else 1 end, 'rlast', now()),
           updated_at = now()
     where path = 'invites/' || em;
    perform pg_sleep(1);
    return 'SC_BAD_CODE';  -- renvoyé (et non levé) : le compteur d'essais reste enregistré
  end if;
  select id into u from auth.users where lower(email) = em;
  if u is null then raise exception 'SC_NO_ACCOUNT'; end if;
  if exists (select 1 from public.sc_editors where user_id = u) then raise exception 'SC_IS_EDITOR'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_new, extensions.gen_salt('bf')), updated_at = now() where id = u;
  begin delete from auth.refresh_tokens where user_id::text = u::text; exception when others then null; end;
  update public.sc_docs set data = (data - 'rtries' - 'rlast') || jsonb_build_object('pwreset', now()), updated_at = now() where path = 'invites/' || em;
  return 'ok';
end $$;
revoke all on function public.sc_reset_password(text, text, text) from public;
grant execute on function public.sc_reset_password(text, text, text) to anon, authenticated;

-- ============================================================
-- 2) Secours pour l'ÉDITEUR seulement (si vous avez oublié VOTRE mot de passe et qu'aucun
--    e-mail n'arrive) : remplacez l'adresse et le mot de passe, puis exécutez CETTE ligne seule.
-- update auth.users set encrypted_password = extensions.crypt('VotreNouveauMotDePasse2026', extensions.gen_salt('bf')) where lower(email) = 'votre@adresse.fr';
-- ============================================================

-- ============================================================
-- 3) PREMIÈRE CONNEXION d'un client invité : e-mail + code d'accès SC-… + mot de passe choisi.
--    Le compte est créé dans la base, adresse validée d'office : aucun e-mail de confirmation,
--    fonctionne même sans serveur d'envoi (SMTP) et quel que soit le réglage « Confirm email ».
--    Mêmes protections que ci-dessus (5 essais = blocage 15 min, mot de passe solide,
--    invitation suspendue refusée, compte éditeur refusé). La société préparée par le cabinet
--    passe dans l'espace du client et l'accès est relié à sa fiche (déclencheur sc_on_signup).
-- ============================================================
create or replace function public.sc_first_login(p_email text, p_code text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  em text := lower(trim(coalesce(p_email, '')));
  inv jsonb; u uuid; tries int; last timestamptz; inst uuid; col text;
  norm text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if em !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'SC_BAD_CODE'; end if;
  if length(coalesce(p_new, '')) < 10 or p_new !~ '[A-Za-z]' or p_new !~ '[0-9]' then raise exception 'SC_WEAK'; end if;
  select data into inv from public.sc_docs where path = 'invites/' || em;
  if inv is null then perform pg_sleep(1); raise exception 'SC_BAD_CODE'; end if;
  tries := coalesce((inv ->> 'rtries')::int, 0);
  last := nullif(inv ->> 'rlast', '')::timestamptz;
  if tries >= 5 and last > now() - interval '15 minutes' then raise exception 'SC_LOCKED'; end if;
  if norm = '' or upper(regexp_replace(coalesce(inv ->> 'code', ''), '[^A-Za-z0-9]', '', 'g')) <> norm then
    update public.sc_docs
       set data = data || jsonb_build_object('rtries', case when last > now() - interval '15 minutes' then tries + 1 else 1 end, 'rlast', now()),
           updated_at = now()
     where path = 'invites/' || em;
    perform pg_sleep(1);
    return 'SC_BAD_CODE';  -- renvoyé (et non levé) : le compteur d'essais reste enregistré
  end if;
  if coalesce(inv ->> 'statut', '') = 'suspendu' then raise exception 'SC_SUSPENDED'; end if;

  select id into u from auth.users where lower(email) = em;
  if u is not null then
    -- compte déjà créé (essai précédent) : le bon code permet d'y fixer le mot de passe
    if exists (select 1 from public.sc_editors where user_id = u) then raise exception 'SC_IS_EDITOR'; end if;
    if inv ? 'uid' and inv ->> 'uid' <> u::text and exists (select 1 from auth.users x where x.id::text = inv ->> 'uid') then raise exception 'SC_TAKEN'; end if;
    update auth.users set encrypted_password = extensions.crypt(p_new, extensions.gen_salt('bf')),
           email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = u;
    update public.sc_docs set data = (data - 'rtries' - 'rlast') || jsonb_build_object('pwset', now()), updated_at = now() where path = 'invites/' || em;
    return 'exists';
  end if;

  -- création du compte : d'abord avec le code (le déclencheur sc_on_signup vérifie l'invitation,
  -- donne l'accès de l'offre et transfère la société), puis avec le mot de passe choisi
  select instance_id into inst from auth.users where instance_id is not null limit 1;
  u := gen_random_uuid();
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (coalesce(inst, '00000000-0000-0000-0000-000000000000'::uuid), u, 'authenticated', 'authenticated', em,
          extensions.crypt(inv ->> 'code', extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());
  -- colonnes de jetons : chaîne vide (et non NULL), comme les crée Supabase
  for col in select column_name from information_schema.columns
              where table_schema = 'auth' and table_name = 'users' and data_type in ('character varying', 'text')
                and (column_name like '%token%' or column_name in ('email_change', 'phone_change')) and is_generated = 'NEVER' loop
    execute format('update auth.users set %I = '''' where id = $1 and %I is null', col, col) using u;
  end loop;
  begin
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u, u::text, jsonb_build_object('sub', u::text, 'email', em, 'email_verified', true, 'phone_verified', false), 'email', now(), now(), now());
  exception when undefined_column or datatype_mismatch then
    execute 'insert into auth.identities (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at) values ($1, $2, $3, ''email'', now(), now(), now())'
      using u::text, u, jsonb_build_object('sub', u::text, 'email', em, 'email_verified', true);
  end;
  update auth.users set encrypted_password = extensions.crypt(p_new, extensions.gen_salt('bf')), updated_at = now() where id = u;
  update public.sc_docs set data = (data - 'rtries' - 'rlast') || jsonb_build_object('pwset', now()), updated_at = now() where path = 'invites/' || em;
  return 'created';
end $$;
revoke all on function public.sc_first_login(text, text, text) from public;
grant execute on function public.sc_first_login(text, text, text) to anon, authenticated;
