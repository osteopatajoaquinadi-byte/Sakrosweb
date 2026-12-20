-- Horarios con fecha de inicio y término (null = sin límite).
alter table schedule_windows
  add column if not exists valid_from date,
  add column if not exists valid_until date;

-- Posturología, lunes: 18:30–20:30 hasta el 17-01-2027; desde el 18-01-2027,
-- solo 17:00 y 18:00 (ventana 17:00–19:00, sesiones de 60 min).
update schedule_windows w set valid_until = '2027-01-17'
from services s
where s.id = w.service_id and s.slug = 'posturologia' and w.day_of_week = 1 and w.start_time = '18:30';

insert into schedule_windows (professional_id, service_id, day_of_week, start_time, end_time, valid_from)
select w.professional_id, w.service_id, 1, '17:00', '19:00', '2027-01-18'
from schedule_windows w join services s on s.id = w.service_id
where s.slug = 'posturologia' and w.day_of_week = 1 and w.start_time = '18:30'
  and not exists (
    select 1 from schedule_windows x
    where x.service_id = w.service_id and x.day_of_week = 1 and x.start_time = '17:00'
  );
