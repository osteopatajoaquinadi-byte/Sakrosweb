-- Traumatología con el Dr. Christian González Jofre: $45.000, 20 minutos,
-- lunes 17:30–20:00 cada 20 minutos. Se paga solo por transferencia antes de
-- la consulta (ver pagoSoloTransferencia en lib/site-config.ts).
-- El acceso al panel (staff_users) se crea aparte, para no guardar la clave aquí.

insert into services (name, slug, duration_minutes, slot_interval_minutes, price_clp, active)
values ('Traumatología', 'traumatologia', 20, 20, 45000, true)
on conflict do nothing;

insert into professionals (name, slug, role)
select 'Christian González Jofre', 'christian', 'Traumatólogo'
where not exists (select 1 from professionals where slug = 'christian');

insert into schedule_windows (professional_id, service_id, day_of_week, start_time, end_time)
select p.id, s.id, 1, '17:30', '20:00'
from professionals p, services s
where p.slug = 'christian' and s.slug = 'traumatologia'
  and not exists (
    select 1 from schedule_windows w where w.professional_id = p.id and w.service_id = s.id and w.day_of_week = 1
  );
