-- Vincula al Dr. Christian González con Traumatología para que aparezca como
-- profesional al agendar desde el panel.
insert into professional_services (professional_id, service_id)
select p.id, s.id
from professionals p, services s
where p.slug = 'christian' and s.slug = 'traumatologia'
  and not exists (
    select 1 from professional_services ps where ps.professional_id = p.id and ps.service_id = s.id
  );
