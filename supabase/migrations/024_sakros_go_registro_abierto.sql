-- Sakros Go: registro abierto. Con config/venta.registro = true, cualquier
-- correo puede pedir el enlace y al entrar se le crea su ficha de atleta
-- (vacía, con su correo) para hacer el onboarding y la prueba gratis.
-- Para volver a «solo invitados», poner registro en false.

create or replace function public.go_registro_abierto()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select (data ->> 'registro')::boolean from go_docs where path = 'config' and id = 'venta'), false);
$$;

create or replace function public.go_email_autorizado(p_email text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select go_registro_abierto()
      or exists (select 1 from go_coaches where lower(email) = lower(trim(p_email)))
      or exists (select 1 from go_miembros where lower(email) = lower(trim(p_email)))
      or exists (select 1 from go_docs where path = 'atletas' and lower(data ->> 'email') = lower(trim(p_email)));
$$;

create or replace function public.go_vincular()
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  uid uuid := auth.uid();
  em text;
  m go_miembros;
  aid text;
begin
  if uid is null then
    raise exception 'Sin sesión';
  end if;
  select lower(email) into em from auth.users where id = uid;

  select * into m from go_miembros where user_id = uid;
  if found then
    return jsonb_build_object('rol', m.rol, 'atleta', m.atleta, 'email', m.email);
  end if;

  if exists (select 1 from go_coaches where lower(email) = em) then
    insert into go_miembros (user_id, email, rol) values (uid, em, 'coach');
    return jsonb_build_object('rol', 'coach', 'atleta', null, 'email', em);
  end if;

  select d.id into aid from go_docs d
  where d.path = 'atletas' and lower(d.data ->> 'email') = em
    and not exists (select 1 from go_miembros x where x.atleta = d.id)
  limit 1;

  if aid is null and go_registro_abierto() then
    aid := 'u' || substr(md5(uid::text || clock_timestamp()::text), 1, 10);
    -- «atleta» es una columna generada: no se escribe.
    insert into go_docs (path, id, data)
    values ('atletas', aid, jsonb_build_object('email', em, 't', (extract(epoch from now()) * 1000)::bigint));
  end if;

  if aid is null then
    raise exception 'no_autorizado';
  end if;

  insert into go_miembros (user_id, email, rol, atleta) values (uid, em, 'cliente', aid);
  return jsonb_build_object('rol', 'cliente', 'atleta', aid, 'email', em);
end;
$$;

revoke all on function go_registro_abierto() from public, anon, authenticated;
revoke all on function go_email_autorizado(text) from public, anon, authenticated;
revoke all on function go_vincular() from public, anon;
grant execute on function go_vincular() to authenticated;
