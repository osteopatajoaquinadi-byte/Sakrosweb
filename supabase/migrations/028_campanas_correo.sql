-- Campañas por correo enviadas como correos individuales (plan Transactional de Resend),
-- por tandas diarias, y lista de personas que pidieron no recibir más correos.
create table if not exists correo_bajas (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table correo_bajas enable row level security;

create table if not exists campana_envios (
  campana text not null,
  email text not null,
  enviado_at timestamptz not null default now(),
  resend_id text,
  primary key (campana, email)
);
alter table campana_envios enable row level security;
