-- Comunidad Sakros con entrada propia (sakros.cl/comunidad), separada de Sakros Go.
-- Un miembro es una cuenta de Supabase Auth (la misma que usa Sakros Go con ese correo)
-- con una suscripción mensual de Mercado Pago (external_reference "comunidad:{user_id}").

create table if not exists comunidad_miembros (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  mp_preapproval_id text,
  mp_estado text,
  hasta timestamptz,
  -- Cobros de suscripciones anteriores (si cancela y vuelve) + cobros de la actual.
  cobros_base integer not null default 0,
  cobros integer not null default 0,
  -- Método REST: ninguno | temporal (dado por la membresía) | permanente (3 meses pagados)
  -- | previo (ya tenía el Método completo antes de entrar).
  rest_estado text not null default 'ninguno'
    check (rest_estado in ('ninguno', 'temporal', 'permanente', 'previo')),
  -- true cuando ya se procesó el fin de la membresía (REST quitado, precio de Go normal).
  vencimiento_procesado boolean not null default false,
  terminos_v text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Solo el servidor (service role) lee y escribe.
alter table comunidad_miembros enable row level security;

-- Da el Método REST completo a un correo. Devuelve:
--   'nuevo'  si se creó la cuenta (la persona crea su contraseña en metodorest.cl/recuperar),
--   'ebook'  si tenía solo el ebook y se subió a completo,
--   'previo' si ya tenía el Método completo (no se toca).
create or replace function comunidad_rest_dar(p_email text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  e text := lower(trim(p_email));
  n text;
begin
  select nivel_acceso into n from mr_users where lower(email) = e limit 1 for update;
  if not found then
    insert into mr_users (email, password_hash, nivel_acceso)
    values (e, crypt(gen_random_uuid()::text, gen_salt('bf', 10)), 'completo');
    return 'nuevo';
  end if;
  if n = 'ebook' then
    update mr_users set nivel_acceso = 'completo' where lower(email) = e;
    return 'ebook';
  end if;
  return 'previo';
end $$;

-- Al terminar la membresía antes de los 3 meses: vuelve al ebook.
create or replace function comunidad_rest_quitar(p_email text) returns void
language sql security definer set search_path = public as $$
  update mr_users set nivel_acceso = 'ebook' where lower(email) = lower(trim(p_email));
$$;

revoke all on function comunidad_rest_dar(text) from public, anon, authenticated;
revoke all on function comunidad_rest_quitar(text) from public, anon, authenticated;
