-- Opiniones que dejan los miembros desde su espacio en /comunidad.
-- Solo el servidor (service role) lee y escribe: RLS activo y sin políticas.
create table if not exists comunidad_opiniones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  nota smallint check (nota between 1 and 5),
  texto text not null check (char_length(texto) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists comunidad_opiniones_fecha on comunidad_opiniones (created_at desc);
alter table comunidad_opiniones enable row level security;
revoke all on comunidad_opiniones from anon, authenticated;
