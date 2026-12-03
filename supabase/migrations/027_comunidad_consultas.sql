-- Consultas por WhatsApp de la Comunidad Sakros (tope mensual por miembro).
-- Cada vez que el miembro toca «Hacer una consulta» en su cuenta se registra una.
create table if not exists comunidad_consultas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
create index if not exists comunidad_consultas_user_fecha on comunidad_consultas (user_id, created_at);
alter table comunidad_consultas enable row level security;
