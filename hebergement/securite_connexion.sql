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
    raise exception 'SC_BAD_CODE';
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
