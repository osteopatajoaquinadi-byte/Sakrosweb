-- Comunidad Sakros: membresía mensual ($19.990) que incluye Sakros Go Entrenamiento,
-- precio de miembro en Osteopatía, Kinesiología y Estudio biomecánico (plantillas)
-- y las charlas mensuales. Se cobra como una suscripción de Sakros Go con plan «comunidad».
alter table go_accesos drop constraint if exists go_accesos_plan_check;
alter table go_accesos add constraint go_accesos_plan_check
  check (plan = any (array['prep', 'entrenamiento', 'comunidad']));

-- Precio cobrado en la reserva y si se aplicó el precio de miembro.
alter table bookings add column if not exists precio_clp integer;
alter table bookings add column if not exists comunidad boolean not null default false;
