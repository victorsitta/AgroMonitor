-- PASSO 8 de 8 · copiado de supabase/09_historico.sql por scripts/colar.mjs em 2026-12-29. Edite o original.

-- AgroMonitor: as leituras, rápidas. O passado do ar e da umidade/CO₂ do grão (Histórico e "Ar agora")
-- e as consultas que abrem a plataforma. Só cria funções (nenhuma tabela). Rode depois do 07_admin.sql;
-- pode rodar de novo.
--
-- Por que "security definer": a regra (RLS) das leituras era conferida linha por linha, e com 30 dias de
-- dados isso passava de 1 segundo. Aqui a permissão é conferida UMA vez, em can_read_farm(), antes de ler:
-- quem não é da fazenda (nem admin) recebe zero linhas. As tabelas continuam com as regras delas.

create or replace function public.can_read_farm(p_farm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.role() = 'service_role', false)
      or exists (select 1 from public.farm_members where farm_id = p_farm and user_id = auth.uid() and status = 'ativo')
      or public.is_admin();
$$;

-- última leitura de cada ponto: vai direto pelo índice, um ponto por vez
create or replace function public.last_readings(p_farm uuid)
returns table (
  point_id uuid, silo_code text, cable_position int, height_m numeric, point_code text,
  at timestamptz, temp numeric, co2 numeric, moisture numeric
)
language sql stable security definer set search_path = public as $$
  select p.id, s.code, c.position, p.height_m, p.code, r.at, r.temp, r.co2, r.moisture
    from public.silos s
    join public.cables c on c.silo_id = s.id
    join public.points p on p.cable_id = c.id
    cross join lateral (select x.at, x.temp, x.co2, x.moisture from public.readings x where x.point_id = p.id order by x.at desc limit 1) r
   where s.farm_id = p_farm and (select public.can_read_farm(p_farm));
$$;

create or replace function public.last_air(p_farm uuid)
returns table (silo_code text, at timestamptz, co2 numeric, temp_in numeric, humidity_in numeric, temp_out numeric)
language sql stable security definer set search_path = public as $$
  select s.code, a.at, a.co2, a.temp_in, a.humidity_in, a.temp_out
    from public.silos s
    cross join lateral (select x.* from public.air_readings x where x.silo_id = s.id order by x.at desc limit 1) a
   where s.farm_id = p_farm and (select public.can_read_farm(p_farm));
$$;

-- temperatura por ponto em blocos de `p_step_hours` horas: [[epoch_ms, temp], …]
create or replace function public.readings_history(p_farm uuid, p_days int default 30, p_step_hours int default 6)
returns table (point_id uuid, samples jsonb)
language sql stable security definer set search_path = public as $$
  with b as (
    select r.point_id, floor(extract(epoch from r.at) / (p_step_hours * 3600)) * (p_step_hours * 3600) as t, round(avg(r.temp)::numeric, 1) as temp
      from public.readings r
      join public.points p on p.id = r.point_id
      join public.silos s on s.id = p.silo_id
     where s.farm_id = p_farm and (select public.can_read_farm(p_farm))
       and r.at >= now() - make_interval(days => greatest(p_days, 1))
     group by r.point_id, t
  )
  select point_id, jsonb_agg(jsonb_build_array((t * 1000)::bigint, temp) order by t) from b group by point_id;
$$;

-- ar de cada silo: de hora em hora nos últimos 3 dias e de 6 em 6 horas antes disso, como lista
-- [[epoch_ms, co2, temp_dentro, umidade_dentro, temp_fora], …] (uma linha por silo)
create or replace function public.air_history(p_farm uuid, p_days int default 30)
returns table (silo_code text, samples jsonb)
language sql stable security definer set search_path = public as $$
  with a as (
    select s.code, r.co2, r.temp_in, r.humidity_in, r.temp_out,
           case when r.at >= now() - interval '3 days' then 3600 else 6 * 3600 end as step, r.at
      from public.air_readings r
      join public.silos s on s.id = r.silo_id
     where s.farm_id = p_farm and (select public.can_read_farm(p_farm))
       and r.at >= now() - make_interval(days => greatest(p_days, 1))
  ), b as (
    select code, floor(extract(epoch from at) / step) * step as t,
           round(avg(co2)::numeric) as co2, round(avg(temp_in)::numeric, 1) as tin, round(avg(humidity_in)::numeric) as hin, round(avg(temp_out)::numeric, 1) as tout
      from a
     group by code, t
  )
  select code, jsonb_agg(jsonb_build_array((t * 1000)::bigint, co2, tin, hin, tout) order by t) from b group by code;
$$;

-- umidade e CO₂ do grão por ponto, nos mesmos blocos do readings_history: [[epoch_ms, umidade, co2], …]
create or replace function public.gas_history(p_farm uuid, p_days int default 30, p_step_hours int default 6)
returns table (point_id uuid, samples jsonb)
language sql stable security definer set search_path = public as $$
  with b as (
    select r.point_id, floor(extract(epoch from r.at) / (p_step_hours * 3600)) * (p_step_hours * 3600) as t,
           round(avg(r.moisture)::numeric, 1) as moisture, round(avg(r.co2)::numeric) as co2
      from public.readings r
      join public.points p on p.id = r.point_id
      join public.silos s on s.id = p.silo_id
     where s.farm_id = p_farm and (select public.can_read_farm(p_farm))
       and r.at >= now() - make_interval(days => greatest(p_days, 1))
     group by r.point_id, t
  )
  select point_id, jsonb_agg(jsonb_build_array((t * 1000)::bigint, moisture, co2) order by t) from b group by point_id;
$$;

revoke all on function public.can_read_farm(uuid), public.last_readings(uuid), public.last_air(uuid), public.readings_history(uuid, int, int),
  public.air_history(uuid, int), public.gas_history(uuid, int, int) from public, anon;
grant execute on function public.can_read_farm(uuid), public.last_readings(uuid), public.last_air(uuid), public.readings_history(uuid, int, int),
  public.air_history(uuid, int), public.gas_history(uuid, int, int) to authenticated, service_role;
