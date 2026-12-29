-- Rode DEPOIS de criar seu usuário. Troque o email abaixo pelo seu.
with u as (
  select id from auth.users where email = 'SEU_EMAIL_AQUI'
), s as (
  insert into public.silos (owner_id, name, grain, capacity, filled)
  select u.id, v.name, v.grain, v.capacity, v.filled
  from u, (values
    ('Silo A','feijao',500,450), ('Silo B','trigo',1000,820), ('Silo C','milho',800,600),
    ('Silo D','cafe',300,180),   ('Silo E','soja',1200,980),  ('Silo F','arroz',400,340)
  ) as v(name, grain, capacity, filled)
  returning id, name
)
insert into public.sensors (silo_id, code, name, type, location, battery)
select s.id, t.prefixo || right(s.name, 1),
       t.rotulo || ' ' || right(s.name, 1), t.tipo, s.name || ' - Nível 1', 90
from s, (values ('TEMP-','temperature','Sensor Temp'), ('UMID-','humidity','Sensor Umid')) as t(prefixo, tipo, rotulo);

-- 8 leituras por sensor, de 2 em 2 horas
insert into public.readings (sensor_id, value, created_at)
select s.id,
       round(((case when s.type = 'temperature' then 23 else 11.5 end)
         + case when si.grain = 'cafe' then (case when s.type = 'temperature' then 7 else 5 end) else 0 end
         + random() * 2)::numeric, 1),
       now() - (g * interval '2 hours')
from public.sensors s
join public.silos si on si.id = s.silo_id
cross join generate_series(7, 0, -1) as g;
