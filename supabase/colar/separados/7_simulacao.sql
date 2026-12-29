-- PASSO 7 de 8 · copiado de supabase/06_simulacao.sql por scripts/colar.mjs em 2026-12-29. Edite o original.

-- AgroMonitor: a central de mentira DENTRO do banco (só para fazendas com demo = true)
--
-- ANTES DE RODAR (Supabase hospedado): ligue a extensão pg_cron em Database › Extensions. Sem ela a
-- função é criada, mas não fica agendada (o arquivo avisa). No banco local (supabase start) já vem.
--
-- O que faz, a cada 5 minutos (cron "agromonitor-simulacao"), para cada fazenda demo:
--   • uma leitura nova por ponto, andando devagar em cima da última: temperatura perto do "pico" de
--     cada silo (mais quente no fundo e no centro), umidade e CO₂ coerentes com a temperatura;
--   • o Silo D tem um foco no cabo do centro, a 3 m, perto de 32 °C (os vizinhos acompanham um pouco;
--     o CO₂ do grão e do ar sobem junto) e o Silo C passa um pouco do limite no centro, a 7 m;
--   • ar de cada silo: temperatura de fora pela hora do dia (mínima ~5 h, máxima ~15 h, Brasília);
--   • a central: last_seen_at = agora, bateria e sinal variando;
--   • de vez em quando um sensor fica mudo por 2 a 4 h (tabela sim_mutes), para a tela mostrar o aviso;
--   • apaga leituras com mais de 30 dias das fazendas demo e, passados 2 dias, guarda só uma por hora:
--     a tabela não cresce para sempre.
-- Traz também seed_demo_history(fazenda): 30 dias de leituras de hora em hora, com os focos que os avisos
-- antigos contam. Só mexe em fazenda demo, e só nos silos do exemplo (silo-a … silo-f).
-- Rodar à mão: select public.simulate_tick();   (devolve um resumo em JSON)
-- Mais seguido no banco local: npm run db:simular (chama a função a cada 60 s).
-- Pode rodar o arquivo de novo: recria a função e o agendamento sem duplicar.

-- fazendas de demonstração (também no 01_schema.sql; aqui para bancos criados antes)
alter table public.farms add column if not exists demo boolean not null default false;

-- sensores mudos da simulação: até quando cada ponto fica sem mandar
create table if not exists public.sim_mutes (
  point_id  uuid primary key references public.points(id) on delete cascade,
  until     timestamptz not null
);
alter table public.sim_mutes enable row level security;
revoke all on public.sim_mutes from anon, authenticated;
grant all on public.sim_mutes to service_role;

create or replace function public.simulate_tick() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_now    timestamptz := now();
  -- hora do dia em Brasília, com fração (14,5 = 14h30)
  v_hour   numeric := extract(hour from (now() at time zone 'America/Sao_Paulo')) + extract(minute from (now() at time zone 'America/Sao_Paulo')) / 60.0;
  v_out    numeric := 22 + 6 * sin((v_hour - 9) / 24.0 * 2 * pi());
  f        record;
  s        record;
  p        record;
  v_last   record;
  v_peak   numeric;
  v_target numeric;
  v_temp   numeric;
  v_moist  numeric;
  v_co2    numeric;
  v_depth  numeric;
  v_hot    boolean;
  v_near   boolean;
  v_center int;
  v_ncab   int;
  v_sum    numeric;
  v_max    numeric;
  v_n      int;
  n_farms  int := 0;
  n_read   int := 0;
  n_air    int := 0;
  n_mute   int := 0;
begin
  for f in select id from public.farms where demo loop
    n_farms := n_farms + 1;

    for s in select id, code, height_m from public.silos where farm_id = f.id loop
      -- temperatura típica do ponto mais quente de cada silo do exemplo
      v_peak := case s.code
        when 'silo-a' then 24.5 when 'silo-b' then 22.8 when 'silo-c' then 25.2
        when 'silo-d' then 25.4 when 'silo-e' then 23.1 when 'silo-f' then 25.0 else 23.5 end;
      select count(*) into v_ncab from public.cables where silo_id = s.id;
      v_center := (greatest(v_ncab, 1) - 1) / 2;  -- 1 cabo → 0, 3 → 1, 5 → 2
      v_sum := 0; v_n := 0; v_max := null;

      for p in
        select pt.id, pt.height_m, c.position
          from public.points pt join public.cables c on c.id = pt.cable_id
         where pt.silo_id = s.id
      loop
        -- sensor mudo: não manda nada até a hora passar
        if exists (select 1 from public.sim_mutes m where m.point_id = p.id and m.until > v_now) then
          continue;
        end if;
        delete from public.sim_mutes where point_id = p.id and until <= v_now;
        -- de vez em quando (≈ uma vez a cada 6 h na fazenda toda) um sensor cala por 2 a 4 h
        if random() < 0.0001 then
          insert into public.sim_mutes (point_id, until) values (p.id, v_now + make_interval(hours => 2 + floor(random() * 3)::int))
          on conflict (point_id) do update set until = excluded.until;
          n_mute := n_mute + 1;
          continue;
        end if;

        v_depth := 1 - p.height_m / s.height_m;                       -- 0 no topo, ~1 no fundo
        v_hot   := s.code = 'silo-d' and p.position = v_center and p.height_m = 3;
        v_near  := s.code = 'silo-d' and not v_hot and abs(p.position - v_center) + abs(p.height_m - 3) / 2 = 1;

        select temp, co2, moisture into v_last from public.readings where point_id = p.id order by at desc limit 1;

        -- para onde a temperatura tende: perto do pico, um pouco mais quente no fundo e no centro
        v_target := v_peak - 1.8 + v_depth * 0.8 + case when p.position = v_center then 0.2 else 0 end;
        if v_hot then
          v_target := 32.1;
        elsif v_near then
          v_target := v_target + 1.8;
        elsif s.code = 'silo-c' and p.position = v_center and p.height_m = 7 then
          v_target := 25.8;
        end if;
        v_temp := coalesce(v_last.temp, v_target);
        v_temp := v_temp + (v_target - v_temp) * 0.15 + (random() - 0.5) * 0.2;
        v_temp := least(45, greatest(5, v_temp));

        -- umidade do grão: perto de 13 %, um pouco mais onde esquenta
        v_moist := coalesce(v_last.moisture, 12.6 + random() * 1.2) + (random() - 0.5) * 0.1 + case when v_hot then 0.01 else 0 end;
        v_moist := least(15, greatest(11, v_moist));

        -- CO₂ do grão: ~460 ppm em silo calmo; o foco sobe até ~2 000 ppm
        v_co2 := coalesce(v_last.co2, 430 + random() * 80);
        if v_hot then
          v_co2 := least(2000, v_co2 + 6 + (random() - 0.5) * 16);
        elsif v_near then
          v_co2 := least(900, v_co2 + 2 + (random() - 0.5) * 16);
        else
          v_co2 := v_co2 + (460 - v_co2) * 0.05 + (random() - 0.5) * 16;
        end if;
        v_co2 := least(3000, greatest(380, v_co2));

        insert into public.readings (point_id, at, temp, co2, moisture)
        values (p.id, v_now, round(v_temp, 1), round(v_co2), round(v_moist, 1));
        n_read := n_read + 1;
        v_sum := v_sum + v_temp; v_n := v_n + 1;
        v_max := greatest(coalesce(v_max, v_temp), v_temp);
      end loop;

      -- o ar do silo: dentro segue a média do grão; o CO₂ do ar sobe com o foco do Silo D
      if v_n > 0 then
        insert into public.air_readings (silo_id, at, co2, temp_in, humidity_in, temp_out)
        values (
          s.id, v_now,
          round(450 + random() * 60 + case when s.code = 'silo-d' then greatest(0, v_max - 31) * 120 else 0 end),
          round((v_sum / v_n + (random() - 0.5))::numeric, 1),
          round(56 + random() * 10),
          round((v_out + (random() - 0.5) * 0.8)::numeric, 1)
        );
        n_air := n_air + 1;
      end if;
    end loop;

    -- a central falou agora
    update public.gateways
       set last_seen_at = v_now,
           battery  = least(100, greatest(60, 86 + round(4 * sin(v_hour / 24.0 * 2 * pi()))))::int,
           signal   = round(-72 + (random() - 0.5) * 10)::int,
           firmware = coalesce(firmware, '1.4.2')
     where farm_id = f.id;
    if not found then
      insert into public.gateways (farm_id, name, last_seen_at, battery, signal, firmware)
      values (f.id, 'Central', v_now, 86, -72, '1.4.2');
    end if;

    -- uma vez por hora: do que passou de 2 dias, fica só a leitura da hora cheia
    if extract(minute from v_now) < 5 then
      delete from public.readings r using public.points pt join public.silos sl on sl.id = pt.silo_id
       where r.point_id = pt.id and sl.farm_id = f.id and r.at < v_now - interval '2 days' and r.at > v_now - interval '4 days'
         and extract(minute from r.at) >= 5
         and exists (select 1 from public.readings k where k.point_id = r.point_id and k.at >= date_trunc('hour', r.at) and k.at < date_trunc('hour', r.at) + interval '5 minutes');
    end if;

    -- não acumula além de 30 dias
    delete from public.readings r using public.points pt join public.silos sl on sl.id = pt.silo_id
     where r.point_id = pt.id and sl.farm_id = f.id and r.at < v_now - interval '30 days';
    delete from public.air_readings a using public.silos sl
     where a.silo_id = sl.id and sl.farm_id = f.id and a.at < v_now - interval '30 days';
    delete from public.load_positions where farm_id = f.id and at < v_now - interval '30 days';
  end loop;

  return jsonb_build_object('fazendas', n_farms, 'leituras', n_read, 'ar', n_air, 'sensores_mudos', n_mute, 'em', v_now);
end $$;

-- só o servidor roda a simulação (o cron roda como dono do banco); o Supabase dá execute a anon e
-- authenticated por padrão em toda função nova, por isso o revoke é nominal
revoke all on function public.simulate_tick() from public, anon, authenticated;
grant execute on function public.simulate_tick() to service_role;

-- ---------- 30 dias de história ----------
-- Refaz as leituras da fazenda demo, de hora em hora, com os focos que os avisos do exemplo contam:
-- cada foco sobe devagar até a hora em que o aviso abriu e desce até a hora em que foi resolvido.
create or replace function public.seed_demo_history(p_farm uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_now timestamptz := now();
  v_n   int;
begin
  if not exists (select 1 from public.farms where id = p_farm and demo) then
    raise exception 'Só dá para inventar leituras em fazenda de exemplo.';
  end if;

  delete from public.readings r using public.points p join public.silos s on s.id = p.silo_id
   where r.point_id = p.id and s.farm_id = p_farm and s.code in ('silo-a','silo-b','silo-c','silo-d','silo-e','silo-f');
  delete from public.air_readings a using public.silos s
   where a.silo_id = s.id and s.farm_id = p_farm and s.code in ('silo-a','silo-b','silo-c','silo-d','silo-e','silo-f');

  insert into public.readings (point_id, at, temp, co2, moisture)
  with pts as (
    select p.id, s.code, c.position as pos, p.height_m as h, s.height_m as top,
           (count(*) over (partition by s.id, p.height_m) - 1) / 2 as center,
           case s.code when 'silo-a' then 24.5 when 'silo-b' then 22.8 when 'silo-c' then 25.2
                       when 'silo-d' then 25.4 when 'silo-e' then 23.1 else 25.0 end as peak,
           12.6 + random() * 0.9 as moist, random() * 6 as phase
      from public.points p join public.cables c on c.id = p.cable_id join public.silos s on s.id = p.silo_id
     where s.farm_id = p_farm and s.code in ('silo-a','silo-b','silo-c','silo-d','silo-e','silo-f')
  ),
  -- focos: silo, cabo, altura, há quantas horas começou, abriu o aviso e voltou ao normal, e a temperatura no auge
  focos (code, pos, h, h_start, h_open, h_end, top_temp) as (values
    ('silo-d', 1, 3,  200,  0,   -1, 32.1),
    ('silo-c', 2, 7,  260,  60,  -1, 25.8),
    ('silo-a', 1, 7,  190,  96,  44, 26.4),
    ('silo-f', 0, 9,  400,  300, 240, 27.1),
    ('silo-e', 2, 3,  600,  490, 420, 31.4),
    ('silo-a', 2, 3,  640,  530, 490, 25.8),
    ('silo-d', 0, 1,  720,  640, 585, 26.2)
  ),
  horas as (select g as ago, date_trunc('hour', v_now) - make_interval(hours => g) as at from generate_series(0, 719) g),
  base as (
    select pts.*, horas.ago, horas.at,
           pts.peak - 1.8 + (1 - pts.h / pts.top) * 0.8 + case when pts.pos = pts.center then 0.2 else 0 end
             + 0.25 * sin(horas.ago / 40.0 + pts.phase) + (random() - 0.5) * 0.2 as t0
      from pts cross join horas
  ),
  quente as (
    -- o quanto cada foco pesa agora (0 a 1), inteiro no ponto e um quarto nos vizinhos
    select b.id, b.ago, max(
             case when b.ago >= f.h_start then 0
                  when b.ago >= f.h_open then (f.h_start - b.ago)::numeric / (f.h_start - f.h_open)
                  when f.h_end < 0 then 1
                  when b.ago > f.h_end then (b.ago - f.h_end)::numeric / (f.h_open - f.h_end)
                  else 0 end
             * (f.top_temp - b.t0) * case when b.pos = f.pos and b.h = f.h then 1 else 0.25 end) as extra
      from base b join focos f on f.code = b.code and abs(b.pos - f.pos) + abs(b.h - f.h) / 2 <= 1
     group by b.id, b.ago
  )
  select b.id, b.at, round((b.t0 + greatest(0, coalesce(q.extra, 0)))::numeric, 1),
         round((450 + 25 * sin(b.ago / 30.0 + b.phase) + (random() - 0.5) * 20 + 120 * greatest(0, coalesce(q.extra, 0)))::numeric),
         round((b.moist + 0.15 * sin(b.ago / 90.0 + b.phase) + 0.05 * greatest(0, coalesce(q.extra, 0)))::numeric, 1)
    from base b left join quente q on q.id = b.id and q.ago = b.ago;
  get diagnostics v_n = row_count;

  insert into public.air_readings (silo_id, at, co2, temp_in, humidity_in, temp_out)
  select x.id, x.at, round((x.co2 + random() * 60)::numeric), round((23.6 + x.dia * 1.6 + (random() - 0.5) * 0.6)::numeric, 1),
         round((60 - x.dia * 5 + (random() - 0.5) * 4)::numeric), round((22 + x.dia * 6 + 1.5 * sin(x.g / 70.0) + (random() - 0.5) * 0.8)::numeric, 1)
    from (
      select s.id, g, date_trunc('hour', v_now) - make_interval(hours => g) as at,
             450 + case when s.code = 'silo-d' then greatest(0, 200 - g) * 0.9 when s.code = 'silo-e' and g between 420 and 600 then 90 else 0 end as co2,
             sin((extract(hour from (date_trunc('hour', v_now) - make_interval(hours => g)) at time zone 'America/Sao_Paulo') - 9) / 24.0 * 2 * pi())::numeric as dia
        from public.silos s cross join generate_series(0, 719) g
       where s.farm_id = p_farm and s.code in ('silo-a','silo-b','silo-c','silo-d','silo-e','silo-f')
    ) x;

  -- o sensor do Silo C (cabo Oeste, 3 m) parou ontem e volta em uns dias
  delete from public.readings r using public.points p join public.cables c on c.id = p.cable_id join public.silos s on s.id = p.silo_id
   where r.point_id = p.id and s.farm_id = p_farm
     and s.code = 'silo-c' and c.position = 0 and p.height_m = 3 and r.at > v_now - interval '26 hours';
  insert into public.sim_mutes (point_id, until)
  select p.id, v_now + interval '5 days' from public.points p join public.cables c on c.id = p.cable_id join public.silos s on s.id = p.silo_id
   where s.farm_id = p_farm and s.code = 'silo-c' and c.position = 0 and p.height_m = 3
  on conflict (point_id) do update set until = excluded.until;

  return v_n;
end $$;
revoke all on function public.seed_demo_history(uuid) from public, anon, authenticated;
grant execute on function public.seed_demo_history(uuid) to service_role;

-- ---------- agendamento: pg_cron a cada 5 minutos ----------
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron não pôde ser ligado por aqui (%). Ligue em Database › Extensions e rode este arquivo de novo.', sqlerrm;
  end;
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'Sem pg_cron: a função simulate_tick existe, mas não ficou agendada.';
    return;
  end if;
  -- apaga o agendamento antigo, se houver, e cria de novo
  perform cron.unschedule(jobid) from cron.job where jobname = 'agromonitor-simulacao';
  perform cron.schedule('agromonitor-simulacao', '*/5 * * * *', 'select public.simulate_tick()');
  raise notice 'Simulação agendada: select public.simulate_tick() a cada 5 minutos, para toda fazenda com demo = true.';
  -- Quer que a demonstração "rejuvenesça" sozinha (cargas, agenda e diário sempre em volta de hoje)?
  -- Isso apaga o que foi mudado na fazenda demo. Se quiser, tire o comentário:
  -- perform cron.unschedule(jobid) from cron.job where jobname = 'agromonitor-demo-estado';
  -- perform cron.schedule('agromonitor-demo-estado', '0 6 * * *', $job$select public.seed_demo_state('Fazenda Santa Luzia')$job$);
end $$;

-- fazenda demo com pouca história (ou recém-criada) ganha os 30 dias
select f.name, public.seed_demo_history(f.id) as leituras
  from public.farms f
 where f.demo and exists (select 1 from public.silos s where s.farm_id = f.id and s.code in ('silo-a','silo-b','silo-c','silo-d','silo-e','silo-f'))
   and not exists (select 1 from public.readings r join public.points p on p.id = r.point_id join public.silos s on s.id = p.silo_id
                    where s.farm_id = f.id and r.at < now() - interval '20 days');

-- uma rodada agora, para já ter leitura fresca (e para o arquivo falhar aqui se algo estiver errado)
select public.simulate_tick();
