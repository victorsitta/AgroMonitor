-- AgroMonitor · atualização: histórico do ar e dados simulados da fazenda de exemplo · gerado por scripts/colar.mjs em 2026-12-29.
-- Para quem JÁ colou o 01_tudo.sql. Pode rodar quantas vezes quiser: refaz só a "Fazenda Santa Luzia" (cargas,
-- contratos, motoristas, agenda, estoque, diário, avisos, e-mails e 30 dias de leituras) com datas em volta de hoje.
-- O que foi mudado à mão nessa fazenda de exemplo volta ao começo. As fazendas dos clientes não são tocadas.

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
-- GERADO por scripts/export-seed.ts (npm run db:seed-estado) em 2026-12-29. Não edite à mão: mude o seed no código e gere de novo.
--
-- O estado de exemplo da "Fazenda Santa Luzia" nascendo NO BANCO: um documento por tela em farm_state (configurações,
-- contatos, limites, silos, estoque, motoristas, contratos, cargas, agenda, diário, equipamento), os links,
-- etapas e posições do motorista e alguns e-mails em email_log. É o mesmo conteúdo que o modo exemplo mostra
-- sem banco; com o banco ligado o navegador não inventa mais nada, só mostra o que está aqui.
--
-- Rode DEPOIS de 01_schema.sql, 03_motorista.sql, 04_emails.sql e 02_dados_de_exemplo.sql (a fazenda precisa existir).
-- Pode rodar de novo quando quiser: substitui os documentos (version + 1, a plataforma aberta puxa na hora) e
-- recoloca as datas relativas a hoje. Trocou v_email no 02 e o nome da fazenda? Troque p_farm_name na chamada do fim.

-- fazendas de demonstração: a simulação (06_simulacao.sql) só roda nelas
alter table public.farms add column if not exists demo boolean not null default false;

-- troca os marcadores "__DIA+3__" (dia, a partir de hoje em Brasília) e "__MS-93600000__" (instante em ms,
-- a partir de agora) por valores de verdade, em qualquer profundidade do JSON
create or replace function public.seed_relative(j jsonb, base timestamptz default now()) returns jsonb
language plpgsql stable set search_path = public as $fn$
declare
  t text := jsonb_typeof(j);
  s text;
  m text[];
begin
  if t = 'object' then
    return coalesce((select jsonb_object_agg(key, public.seed_relative(value, base)) from jsonb_each(j)), '{}'::jsonb);
  elsif t = 'array' then
    return coalesce((select jsonb_agg(public.seed_relative(value, base) order by ordinality) from jsonb_array_elements(j) with ordinality), '[]'::jsonb);
  elsif t = 'string' then
    s := j #>> '{}';
    m := regexp_match(s, '^__DIA([+-]\d+)__$');
    if m is not null then
      return to_jsonb(to_char((base at time zone 'America/Sao_Paulo') + make_interval(days => m[1]::int), 'YYYY-MM-DD'));
    end if;
    m := regexp_match(s, '^__MS([+-]\d+)__$');
    if m is not null then
      return to_jsonb((extract(epoch from base) * 1000)::bigint + m[1]::bigint);
    end if;
    m := regexp_match(s, '^__HD([+-]\d+)\+(\d+)__$');
    if m is not null then
      return to_jsonb((extract(epoch from (date_trunc('day', base at time zone 'America/Sao_Paulo') + make_interval(days => m[1]::int, secs => m[2]::int)) at time zone 'America/Sao_Paulo') * 1000)::bigint);
    end if;
  end if;
  return j;
end $fn$;

-- por id: a central de admin usa para pôr o exemplo em outra fazenda (07_admin.sql › admin_seed_demo)
create or replace function public.seed_demo_state_farm(p_farm uuid) returns uuid
language plpgsql security definer set search_path = public as $fn$
declare
  v_farm uuid := p_farm;
  v_base timestamptz := now();
  -- o link do motorista é único no banco todo: se outra fazenda já usa os do exemplo, esta ganha um final próprio
  v_sfx  text := '';
begin
  if not exists (select 1 from public.farms where id = v_farm) then
    raise exception 'Fazenda % não encontrada', p_farm;
  end if;
  if exists (select 1 from public.load_links where farm_id <> v_farm and token in ('MLIMA1046X', 'JSOUZ1047X', 'RALVE1048X', 'EPERE1049X', 'ARAMO1050X', 'SEMMT1051X', 'MLIMA1052X', 'JSOUZ1054X', 'LTEIX1055X', 'JSOUZ1056X', 'PDIAS1057X', 'EPERE1058X', 'SNOGU1059X', 'MLIMA1060X', 'LTEIX1061X', 'MLIMA1062X', 'SEMMT1063X', 'PDIAS1064X')) then
    v_sfx := upper(left(replace(v_farm::text, '-', ''), 6));
  end if;
  update public.farms set demo = true where id = v_farm;

  -- ---------- um documento por tela (o que o navegador guardava) ----------
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'journal', public.seed_relative($j$[{"id":"j1","at":"__MS-9634000__","siloId":"silo-d","kind":"carga","text":"Carga C-1053 entregue: 13,84 t para Torrefação Serra Clara","by":"Carlos Mendes"},{"id":"j2","at":"__MS-28834000__","siloId":"silo-d","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j3","at":"__HD-1+72000__","siloId":"silo-d","kind":"aeracao","text":"Aeração ligada: ar de fora a 18 °C","by":"Carlos Mendes"},{"id":"j4","at":"__HD-1+50400__","siloId":"silo-c","kind":"alerta","text":"Assumiu o aviso: técnico marcado para trocar o conector","by":"Carlos Mendes"},{"id":"j5","at":"__HD-1+39600__","siloId":"silo-c","kind":"equipamento","text":"Sensor do cabo Oeste, 3 m, parou de enviar","by":"Sistema"},{"id":"j6","at":"__HD-2+61234__","siloId":"silo-a","kind":"alerta","text":"Aviso resolvido: Aeração por 8 h; voltou a 24 °C","by":"Você"},{"id":"j7","at":"__HD-2+61200__","siloId":"silo-e","kind":"carga","text":"Carga C-1045 entregue: 13,88 t para Cooperativa Vale Verde","by":"Carlos Mendes"},{"id":"j8","at":"__HD-2+50400__","siloId":"silo-c","kind":"carga","text":"Carga C-1044 entregue: 36,68 t para Cerealista Boa Safra","by":"Carlos Mendes"},{"id":"j9","at":"__HD-2+32400__","kind":"nota","text":"Previsão de noites mais frias: aproveitar para aerar o Silo D","by":"Você"},{"id":"j10","at":"__HD-2+10800__","siloId":"silo-a","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j11","at":"__HD-3+68400__","siloId":"silo-a","kind":"aeracao","text":"Aeração ligada: ar de fora a 17 °C","by":"Carlos Mendes"},{"id":"j12","at":"__HD-3+14400__","siloId":"silo-d","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j13","at":"__HD-4+75600__","siloId":"silo-d","kind":"aeracao","text":"Aeração ligada: ar de fora a 19 °C","by":"Carlos Mendes"},{"id":"j14","at":"__HD-4+57600__","siloId":"silo-e","kind":"carga","text":"Carga C-1043 entregue: 47,81 t para Cooperativa Vale Verde","by":"Carlos Mendes"},{"id":"j15","at":"__HD-4+46834__","siloId":"silo-a","kind":"alerta","text":"Aviso aberto: grão esquentando. 26,4 °C no cabo Centro, a 7 m, +2,3 °C em 7 dias.","by":"Sistema"},{"id":"j16","at":"__HD-5+39600__","siloId":"silo-b","kind":"nota","text":"Inseto vivo em 1 de 5 amostras: expurgo marcado","by":"Helena Prado"},{"id":"j17","at":"__HD-5+21600__","siloId":"silo-d","kind":"alerta","text":"Aviso aberto: temperatura subindo no cabo Centro, 3 m","by":"Sistema"},{"id":"j18","at":"__HD-6+68400__","siloId":"silo-e","kind":"carga","text":"Carga C-1042 entregue: 29,92 t para Cooperativa Vale Verde","by":"Carlos Mendes"},{"id":"j19","at":"__HD-6+54000__","siloId":"silo-e","kind":"carga","text":"Carga C-1041 entregue: 36,92 t para Cooperativa Vale Verde","by":"Carlos Mendes"},{"id":"j20","at":"__HD-7+32400__","kind":"evento","text":"Vistoria semanal feita: sem cheiro, sem inseto na superfície","by":"Carlos Mendes"},{"id":"j21","at":"__HD-8+68760__","siloId":"silo-d","kind":"carga","text":"Carga C-1040 entregue: 13,98 t para Torrefação Serra Clara","by":"Carlos Mendes"},{"id":"j22","at":"__HD-9+53340__","siloId":"silo-b","kind":"carga","text":"Carga C-1039 entregue: 47,52 t para Moinho São Jorge","by":"Carlos Mendes"},{"id":"j23","at":"__HD-10+66720__","siloId":"silo-d","kind":"carga","text":"Carga C-1038 entregue: 29,74 t para Torrefação Serra Clara","by":"Carlos Mendes"},{"id":"j24","at":"__HD-10+46834__","siloId":"silo-f","kind":"alerta","text":"Aviso resolvido: Aerado 8 h na madrugada","by":"Você"},{"id":"j25","at":"__HD-10+14400__","siloId":"silo-f","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j26","at":"__HD-11+72000__","siloId":"silo-f","kind":"aeracao","text":"Aeração ligada: ar de fora a 18 °C","by":"Carlos Mendes"},{"id":"j27","at":"__HD-12+47700__","siloId":"silo-e","kind":"carga","text":"Carga C-1037 entregue: 36,69 t para Cooperativa Vale Verde","by":"Carlos Mendes"},{"id":"j28","at":"__HD-12+39600__","siloId":"silo-d","kind":"equipamento","text":"CO₂ calibrado","by":"Equipe do suporte"},{"id":"j29","at":"__HD-12+3634__","siloId":"silo-f","kind":"alerta","text":"Aviso aberto: grão esquentando. 27,1 °C no cabo Oeste, a 9 m, +2,6 °C em 7 dias.","by":"Sistema"},{"id":"j30","at":"__HD-13+71880__","siloId":"silo-c","kind":"carga","text":"Carga C-1036 entregue: 29,93 t para Cerealista Boa Safra","by":"Carlos Mendes"},{"id":"j31","at":"__HD-14+52860__","siloId":"silo-a","kind":"carga","text":"Carga C-1035 entregue: 13,87 t para Empacotadora Casa Cheia","by":"Carlos Mendes"},{"id":"j32","at":"__HD-14+32400__","kind":"evento","text":"Vistoria semanal feita: sem cheiro, sem inseto na superfície","by":"Carlos Mendes"},{"id":"j33","at":"__HD-14+14400__","siloId":"silo-c","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j34","at":"__HD-15+72000__","siloId":"silo-c","kind":"aeracao","text":"Aeração ligada: ar de fora a 19 °C","by":"Carlos Mendes"},{"id":"j35","at":"__HD-15+28800__","siloId":"silo-f","kind":"evento","text":"Fim da carência do expurgo: silo liberado","by":"Sistema"},{"id":"j36","at":"__HD-16+66240__","siloId":"silo-f","kind":"carga","text":"Carga C-1034 entregue: 29,92 t para Beneficiadora Rio Manso","by":"Carlos Mendes"},{"id":"j37","at":"__HD-17+57600__","siloId":"silo-e","kind":"equipamento","text":"Canaletas de ar limpas","by":"Carlos Mendes"},{"id":"j38","at":"__HD-17+47220__","siloId":"silo-b","kind":"carga","text":"Carga C-1033 entregue: 36,93 t para Moinho São Jorge","by":"Carlos Mendes"},{"id":"j39","at":"__HD-17+18000__","siloId":"silo-e","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j40","at":"__HD-17+3634__","siloId":"silo-e","kind":"alerta","text":"Aviso resolvido: Três noites de aeração com a agrônoma; voltou a 23 °C","by":"Você"},{"id":"j41","at":"__HD-18+68400__","siloId":"silo-e","kind":"aeracao","text":"Aeração ligada: ar de fora a 17 °C","by":"Carlos Mendes"},{"id":"j42","at":"__HD-18+18000__","siloId":"silo-e","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j43","at":"__HD-19+72000__","siloId":"silo-e","kind":"aeracao","text":"Aeração ligada: ar de fora a 17 °C","by":"Carlos Mendes"},{"id":"j44","at":"__HD-19+71400__","siloId":"silo-d","kind":"carga","text":"Carga C-1032 entregue: 13,82 t para Torrefação Serra Clara","by":"Carlos Mendes"},{"id":"j45","at":"__HD-19+18000__","siloId":"silo-e","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j46","at":"__HD-20+72000__","siloId":"silo-e","kind":"aeracao","text":"Aeração ligada: ar de fora a 18 °C","by":"Carlos Mendes"},{"id":"j47","at":"__HD-20+28800__","siloId":"silo-f","kind":"estado","text":"Estado: em expurgo","by":"Você"},{"id":"j48","at":"__HD-20+14400__","siloId":"silo-a","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j49","at":"__HD-20+10834__","siloId":"silo-e","kind":"alerta","text":"Aviso aberto: foco de calor. 31,4 °C no cabo Centro, a 3 m, +7,2 °C em 7 dias.","by":"Sistema"},{"id":"j50","at":"__HD-20+10834__","siloId":"silo-a","kind":"alerta","text":"Aviso resolvido: Aeração por 7 h; voltou a 23 °C","by":"Você"},{"id":"j51","at":"__HD-21+75600__","siloId":"silo-a","kind":"aeracao","text":"Aeração ligada: ar de fora a 18 °C","by":"Carlos Mendes"},{"id":"j52","at":"__HD-21+61200__","kind":"carga","text":"Carga C-1031 cancelada: chuva forte, a cooperativa pediu para remarcar","by":"Carlos Mendes"},{"id":"j53","at":"__HD-21+52380__","siloId":"silo-e","kind":"carga","text":"Carga C-1030 entregue: 29,79 t para Cooperativa Vale Verde","by":"Carlos Mendes"},{"id":"j54","at":"__HD-21+32400__","kind":"evento","text":"Vistoria semanal feita: sem cheiro, sem inseto na superfície","by":"Carlos Mendes"},{"id":"j55","at":"__HD-22+39634__","siloId":"silo-a","kind":"alerta","text":"Aviso aberto: temperatura alta. 25,8 °C no cabo Leste, a 3 m, +1,9 °C em 7 dias.","by":"Sistema"},{"id":"j56","at":"__HD-23+65760__","siloId":"silo-b","kind":"carga","text":"Carga C-1029 entregue: 29,66 t para Moinho São Jorge","by":"Carlos Mendes"},{"id":"j57","at":"__HD-24+50340__","siloId":"silo-d","kind":"carga","text":"Carga C-1028 entregue: 29,87 t para Torrefação Serra Clara","by":"Carlos Mendes"},{"id":"j58","at":"__HD-24+43200__","kind":"nota","text":"Limites de cada grão revisados na visita","by":"Helena Prado"},{"id":"j59","at":"__HD-24+21600__","siloId":"silo-d","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j60","at":"__HD-24+14434__","siloId":"silo-d","kind":"alerta","text":"Aviso resolvido: Aeração por 10 h; voltou a 24 °C","by":"Você"},{"id":"j61","at":"__HD-25+72000__","siloId":"silo-d","kind":"aeracao","text":"Aeração ligada: ar de fora a 18 °C","by":"Carlos Mendes"},{"id":"j62","at":"__HD-26+52920__","siloId":"silo-c","kind":"carga","text":"Carga C-1027 entregue: 13,76 t para Granja Santa Rita","by":"Carlos Mendes"},{"id":"j63","at":"__HD-27+75634__","siloId":"silo-d","kind":"alerta","text":"Aviso aberto: temperatura alta. 26,2 °C no cabo Oeste, a 1 m, +2,1 °C em 7 dias.","by":"Sistema"},{"id":"j64","at":"__HD-27+73500__","siloId":"silo-f","kind":"carga","text":"Carga C-1026 entregue: 29,61 t para Beneficiadora Rio Manso","by":"Carlos Mendes"},{"id":"j65","at":"__HD-28+47280__","siloId":"silo-c","kind":"carga","text":"Carga C-1025 entregue: 36,72 t para Granja Santa Rita","by":"Carlos Mendes"},{"id":"j66","at":"__HD-28+32400__","kind":"evento","text":"Vistoria semanal feita: sem cheiro, sem inseto na superfície","by":"Carlos Mendes"},{"id":"j67","at":"__HD-28+3600__","siloId":"silo-b","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j68","at":"__HD-29+68400__","siloId":"silo-b","kind":"aeracao","text":"Aeração ligada: ar de fora a 18 °C","by":"Carlos Mendes"},{"id":"j69","at":"__HD-30+71460__","siloId":"silo-a","kind":"carga","text":"Carga C-1024 entregue: 13,92 t para Empacotadora Casa Cheia","by":"Carlos Mendes"},{"id":"j70","at":"__HD-31+52440__","siloId":"silo-b","kind":"carga","text":"Carga C-1023 entregue: 36,78 t para Moinho São Jorge","by":"Carlos Mendes"},{"id":"j71","at":"__HD-31+43234__","siloId":"silo-b","kind":"alerta","text":"Aviso resolvido: Suporte refez a ligação do módulo","by":"Você"},{"id":"j72","at":"__HD-32+3634__","siloId":"silo-b","kind":"alerta","text":"Aviso aberto: um sensor parou de enviar. Sem leitura no cabo Sul, a 1 m, por 1 dia.","by":"Sistema"},{"id":"j73","at":"__HD-33+65820__","siloId":"silo-c","kind":"carga","text":"Carga C-1022 entregue: 29,84 t para Granja Santa Rita","by":"Carlos Mendes"},{"id":"j74","at":"__HD-34+46800__","siloId":"silo-c","kind":"carga","text":"Carga C-1021 entregue: 36,9 t para Granja Santa Rita","by":"Carlos Mendes"},{"id":"j75","at":"__HD-35+32400__","siloId":"silo-f","kind":"nota","text":"Goteira pequena na chapa do lado sul, vedada na hora","by":"Carlos Mendes"},{"id":"j76","at":"__HD-35+10834__","siloId":"silo-c","kind":"alerta","text":"Aviso resolvido: Suporte trocou o conector do cabo","by":"Você"},{"id":"j77","at":"__HD-36+14400__","siloId":"silo-c","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j78","at":"__HD-37+72000__","siloId":"silo-c","kind":"aeracao","text":"Aeração ligada: ar de fora a 17 °C","by":"Carlos Mendes"},{"id":"j79","at":"__HD-37+3634__","siloId":"silo-c","kind":"alerta","text":"Aviso aberto: um sensor parou de enviar. Sem leitura no cabo Norte, a 5 m, por 2 dias.","by":"Sistema"},{"id":"j80","at":"__HD-40+36000__","kind":"equipamento","text":"CO₂ calibrado nos Silos A, B e F","by":"Equipe do suporte"},{"id":"j81","at":"__HD-40+10800__","siloId":"silo-f","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j82","at":"__HD-41+75600__","siloId":"silo-f","kind":"aeracao","text":"Aeração ligada: ar de fora a 18 °C","by":"Carlos Mendes"}]$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'settings', public.seed_relative($j${"farm":{"name":"Fazenda Santa Luzia","city":"Ribeirão Preto","state":"SP"},"gasLimits":{"co2Attention":1500,"co2Critical":3000},"contacts":[{"id":"c1","name":"Você","role":"Dono","phone":"(00) 90000-0001","channels":["whatsapp","ligacao"],"hours":"sempre"},{"id":"c2","name":"Carlos Mendes","role":"Operador","phone":"(00) 90000-0002","channels":["whatsapp","sms"],"hours":"sempre"},{"id":"c3","name":"Helena Prado","role":"Agrônoma responsável","phone":"(00) 90000-0003","channels":["whatsapp","email"],"hours":"dia"}],"limits":{"Soja":{"attention":25,"critical":35},"Milho":{"attention":25,"critical":35},"Trigo":{"attention":25,"critical":35},"Feijão":{"attention":25,"critical":35},"Arroz":{"attention":25,"critical":35},"Café":{"attention":25,"critical":35}},"connection":{"network":"4G","intervalMin":60,"keepDays":30},"notify":{"dailySummary":true,"dailyAt":"07:00","attentionAtNight":false,"sound":true}}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'emailSettings', public.seed_relative($j${"alerts":true,"dailySummary":true,"dailyHour":7,"to":[]}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'silos', public.seed_relative($j${"silo-a":{"state":"armazenando","level":11,"aerating":false,"care":{}},"silo-b":{"state":"armazenando","level":13,"aerating":false,"care":{}},"silo-c":{"state":"armazenando","level":10.5,"aerating":false,"care":{"silo-c/silo-c-c1-p2":{"status":"cuidando","at":"__HD-1+54034__","note":"Técnico marcado para trocar o conector"}}},"silo-d":{"state":"armazenando","level":6,"aerating":false,"care":{}},"silo-e":{"state":"armazenando","level":14.5,"aerating":false,"care":{}},"silo-f":{"state":"armazenando","level":10,"aerating":false,"care":{}}}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'silo-specs', public.seed_relative($j${}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'stock', public.seed_relative($j${"lots":[{"siloId":"silo-a","label":"Lote A-01","season":"2025/26","origin":"Talhões 7 e 8","entryDay":"__DIA-95__","moistureIn":13.8,"impurityIn":1.4},{"siloId":"silo-b","label":"Lote B-01","season":"2025/26","origin":"Talhões 1 a 4","entryDay":"__DIA-48__","moistureIn":12.6,"impurityIn":1.1},{"siloId":"silo-c","label":"Lote C-01","season":"2025/26","origin":"Talhões 5 e 6","entryDay":"__DIA-150__","moistureIn":14.2,"impurityIn":1.6},{"siloId":"silo-d","label":"Lote D-01","season":"2025/26","origin":"Lavoura do morro","entryDay":"__DIA-120__","moistureIn":11.8,"impurityIn":0.9},{"siloId":"silo-e","label":"Lote E-01","season":"2025/26","origin":"Talhões 9 a 14","entryDay":"__DIA-280__","moistureIn":13.5,"impurityIn":1.2},{"siloId":"silo-f","label":"Lote F-01","season":"2025/26","origin":"Várzea","entryDay":"__DIA-240__","moistureIn":12.9,"impurityIn":1.3}],"movements":[{"id":"S-1053","at":"__MS-9634000__","type":"saida","siloId":"silo-d","tons":13.84,"moisture":11.7,"impurity":0.8,"ticket":"48266","loadId":"C-1053","note":"Carga C-1053"},{"id":"S-1045","at":"__HD-2+61200__","type":"saida","siloId":"silo-e","tons":13.88,"moisture":13.3,"impurity":1,"ticket":"48252","loadId":"C-1045","note":"Carga C-1045"},{"id":"S-1044","at":"__HD-2+50400__","type":"saida","siloId":"silo-c","tons":36.68,"moisture":13.9,"impurity":0.8,"ticket":"48251","loadId":"C-1044","note":"Carga C-1044"},{"id":"S-1043","at":"__HD-4+57600__","type":"saida","siloId":"silo-e","tons":47.81,"moisture":13.4,"impurity":1.2,"ticket":"48230","loadId":"C-1043","note":"Carga C-1043"},{"id":"S-1042","at":"__HD-6+68400__","type":"saida","siloId":"silo-e","tons":29.92,"moisture":13.1,"impurity":1,"ticket":"48212","loadId":"C-1042","note":"Carga C-1042"},{"id":"S-1041","at":"__HD-6+54000__","type":"saida","siloId":"silo-e","tons":36.92,"moisture":13.2,"impurity":1.1,"ticket":"48211","loadId":"C-1041","note":"Carga C-1041"},{"id":"S-1040","at":"__HD-8+68760__","type":"saida","siloId":"silo-d","tons":13.98,"moisture":11.7,"impurity":0.8,"ticket":"48182","loadId":"C-1040","note":"Carga C-1040"},{"id":"S-1039","at":"__HD-9+53340__","type":"saida","siloId":"silo-b","tons":47.52,"moisture":12.5,"impurity":0.9,"ticket":"48173","loadId":"C-1039","note":"Carga C-1039"},{"id":"S-1038","at":"__HD-10+66720__","type":"saida","siloId":"silo-d","tons":29.74,"moisture":11.6,"impurity":0.8,"ticket":"48164","loadId":"C-1038","note":"Carga C-1038"},{"id":"S-1037","at":"__HD-12+47700__","type":"saida","siloId":"silo-e","tons":36.69,"moisture":13.2,"impurity":1,"ticket":"48155","loadId":"C-1037","note":"Carga C-1037"},{"id":"S-1036","at":"__HD-13+71880__","type":"saida","siloId":"silo-c","tons":29.93,"moisture":13.8,"impurity":0.9,"ticket":"48146","loadId":"C-1036","note":"Carga C-1036"},{"id":"S-1035","at":"__HD-14+52860__","type":"saida","siloId":"silo-a","tons":13.87,"moisture":13.5,"impurity":1.2,"ticket":"48137","loadId":"C-1035","note":"Carga C-1035"},{"id":"S-1034","at":"__HD-16+66240__","type":"saida","siloId":"silo-f","tons":29.92,"moisture":12.8,"impurity":1.1,"ticket":"48128","loadId":"C-1034","note":"Carga C-1034"},{"id":"S-1033","at":"__HD-17+47220__","type":"saida","siloId":"silo-b","tons":36.93,"moisture":12.6,"impurity":1,"ticket":"48119","loadId":"C-1033","note":"Carga C-1033"},{"id":"S-1032","at":"__HD-19+71400__","type":"saida","siloId":"silo-d","tons":13.82,"moisture":11.7,"impurity":0.9,"ticket":"48110","loadId":"C-1032","note":"Carga C-1032"},{"id":"S-1030","at":"__HD-21+52380__","type":"saida","siloId":"silo-e","tons":29.79,"moisture":13.3,"impurity":1.1,"ticket":"48101","loadId":"C-1030","note":"Carga C-1030"},{"id":"S-1029","at":"__HD-23+65760__","type":"saida","siloId":"silo-b","tons":29.66,"moisture":12.5,"impurity":1,"ticket":"48092","loadId":"C-1029","note":"Carga C-1029"},{"id":"S-1028","at":"__HD-24+50340__","type":"saida","siloId":"silo-d","tons":29.87,"moisture":11.6,"impurity":0.8,"ticket":"48083","loadId":"C-1028","note":"Carga C-1028"},{"id":"S-1027","at":"__HD-26+52920__","type":"saida","siloId":"silo-c","tons":13.76,"moisture":13.8,"impurity":0.9,"ticket":"48074","loadId":"C-1027","note":"Carga C-1027"},{"id":"S-1026","at":"__HD-27+73500__","type":"saida","siloId":"silo-f","tons":29.61,"moisture":12.7,"impurity":1.2,"ticket":"48065","loadId":"C-1026","note":"Carga C-1026"},{"id":"S-1025","at":"__HD-28+47280__","type":"saida","siloId":"silo-c","tons":36.72,"moisture":13.9,"impurity":1,"ticket":"48056","loadId":"C-1025","note":"Carga C-1025"},{"id":"S-1024","at":"__HD-30+71460__","type":"saida","siloId":"silo-a","tons":13.92,"moisture":13.6,"impurity":1.3,"ticket":"48047","loadId":"C-1024","note":"Carga C-1024"},{"id":"S-1023","at":"__HD-31+52440__","type":"saida","siloId":"silo-b","tons":36.78,"moisture":12.6,"impurity":0.9,"ticket":"48038","loadId":"C-1023","note":"Carga C-1023"},{"id":"S-1022","at":"__HD-33+65820__","type":"saida","siloId":"silo-c","tons":29.84,"moisture":13.7,"impurity":1,"ticket":"48029","loadId":"C-1022","note":"Carga C-1022"},{"id":"S-1021","at":"__HD-34+46800__","type":"saida","siloId":"silo-c","tons":36.9,"moisture":13.8,"impurity":1.1,"ticket":"48020","loadId":"C-1021","note":"Carga C-1021"},{"id":"E-963","at":"__HD-40+34__","type":"entrada","siloId":"silo-b","tons":56.1,"moisture":13.2,"impurity":1.1,"plate":"PQR3S55"},{"id":"E-962","at":"__HD-41+82834__","type":"entrada","siloId":"silo-b","tons":34.2,"moisture":12.4,"impurity":0.8,"plate":"LMN9K77"},{"id":"E-961","at":"__HD-42+79234__","type":"entrada","siloId":"silo-b","tons":42.8,"moisture":12.1,"impurity":0.9,"plate":"QXD7H44"},{"id":"E-960","at":"__HD-42+75634__","type":"entrada","siloId":"silo-b","tons":39.1,"moisture":12.9,"impurity":1.3,"plate":"BRA2E19"},{"id":"E-959","at":"__HD-42+72034__","type":"entrada","siloId":"silo-b","tons":35.5,"moisture":13.1,"impurity":1.4,"plate":"PQR3S55"},{"id":"E-957","at":"__HD-42+10834__","type":"entrada","siloId":"silo-b","tons":40.3,"moisture":12.2,"impurity":0.8,"plate":"QXD7H44"},{"id":"E-956","at":"__HD-42+7234__","type":"entrada","siloId":"silo-b","tons":36.7,"moisture":13.1,"impurity":1,"plate":"BRA2E19"},{"id":"E-958","at":"__HD-43+68434__","type":"entrada","siloId":"silo-b","tons":44,"moisture":12.2,"impurity":1.1,"plate":"LMN9K77"},{"id":"E-955","at":"__HD-43+3634__","type":"entrada","siloId":"silo-b","tons":45.2,"moisture":12.8,"impurity":1.3,"plate":"PQR3S55"},{"id":"E-954","at":"__HD-43+34__","type":"entrada","siloId":"silo-b","tons":41.6,"moisture":12,"impurity":1.3,"plate":"LMN9K77"},{"id":"E-953","at":"__HD-45+82834__","type":"entrada","siloId":"silo-b","tons":37.9,"moisture":12.5,"impurity":1,"plate":"QXD7H44"},{"id":"E-952","at":"__HD-45+79234__","type":"entrada","siloId":"silo-b","tons":34.2,"moisture":13.2,"impurity":0.8,"plate":"BRA2E19"},{"id":"E-951","at":"__HD-45+75634__","type":"entrada","siloId":"silo-b","tons":42.8,"moisture":12.5,"impurity":1.1,"plate":"PQR3S55"},{"id":"E-948","at":"__HD-45+10834__","type":"entrada","siloId":"silo-b","tons":44,"moisture":13.1,"impurity":0.9,"plate":"BRA2E19"},{"id":"E-950","at":"__HD-46+72034__","type":"entrada","siloId":"silo-b","tons":39.1,"moisture":12,"impurity":1.4,"plate":"LMN9K77"},{"id":"E-949","at":"__HD-46+68434__","type":"entrada","siloId":"silo-b","tons":35.5,"moisture":12.8,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-947","at":"__HD-46+7234__","type":"entrada","siloId":"silo-b","tons":40.3,"moisture":12.2,"impurity":0.8,"plate":"PQR3S55"},{"id":"E-946","at":"__HD-46+3634__","type":"entrada","siloId":"silo-b","tons":36.7,"moisture":12.2,"impurity":1.1,"plate":"LMN9K77"},{"id":"E-945","at":"__HD-47+34__","type":"entrada","siloId":"silo-b","tons":45.2,"moisture":13.1,"impurity":1.4,"plate":"QXD7H44"},{"id":"E-944","at":"__HD-48+82834__","type":"entrada","siloId":"silo-b","tons":41.6,"moisture":12.9,"impurity":1.2,"plate":"BRA2E19"},{"id":"E-943","at":"__HD-48+79234__","type":"entrada","siloId":"silo-b","tons":37.9,"moisture":12,"impurity":0.9,"plate":"PQR3S55"},{"id":"E-942","at":"__HD-49+75634__","type":"entrada","siloId":"silo-b","tons":34.2,"moisture":12.4,"impurity":0.8,"plate":"LMN9K77"},{"id":"E-941","at":"__HD-49+72034__","type":"entrada","siloId":"silo-b","tons":42.8,"moisture":13.2,"impurity":1.2,"plate":"QXD7H44"},{"id":"E-940","at":"__HD-49+68434__","type":"entrada","siloId":"silo-b","tons":39.1,"moisture":12.6,"impurity":1.4,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-913","at":"__HD-88+82834__","type":"entrada","siloId":"silo-a","tons":44.6,"moisture":13.7,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-912","at":"__HD-89+79234__","type":"entrada","siloId":"silo-a","tons":32.7,"moisture":14.4,"impurity":1.1,"plate":"BRA2E19"},{"id":"E-911","at":"__HD-89+75634__","type":"entrada","siloId":"silo-a","tons":29.6,"moisture":13.7,"impurity":1.4,"plate":"PQR3S55"},{"id":"E-910","at":"__HD-90+72034__","type":"entrada","siloId":"silo-a","tons":37,"moisture":13.2,"impurity":1.7,"plate":"LMN9K77"},{"id":"E-908","at":"__HD-90+10834__","type":"entrada","siloId":"silo-a","tons":30.6,"moisture":14.3,"impurity":1.2,"plate":"BRA2E19"},{"id":"E-909","at":"__HD-91+68434__","type":"entrada","siloId":"silo-a","tons":33.8,"moisture":14,"impurity":1.6,"plate":"QXD7H44"},{"id":"E-907","at":"__HD-91+7234__","type":"entrada","siloId":"silo-a","tons":38,"moisture":13.4,"impurity":1.1,"plate":"PQR3S55"},{"id":"E-906","at":"__HD-92+3634__","type":"entrada","siloId":"silo-a","tons":34.9,"moisture":13.4,"impurity":1.4,"plate":"LMN9K77"},{"id":"E-905","at":"__HD-92+34__","type":"entrada","siloId":"silo-a","tons":31.7,"moisture":14.3,"impurity":1.7,"plate":"QXD7H44"},{"id":"E-904","at":"__HD-94+82834__","type":"entrada","siloId":"silo-a","tons":39.1,"moisture":14.1,"impurity":1.5,"plate":"BRA2E19"},{"id":"E-903","at":"__HD-95+79234__","type":"entrada","siloId":"silo-a","tons":35.9,"moisture":13.2,"impurity":1.2,"plate":"PQR3S55"},{"id":"E-902","at":"__HD-95+75634__","type":"entrada","siloId":"silo-a","tons":32.7,"moisture":13.6,"impurity":1.1,"plate":"LMN9K77"},{"id":"E-901","at":"__HD-96+72034__","type":"entrada","siloId":"silo-a","tons":29.6,"moisture":14.4,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-900","at":"__HD-96+68434__","type":"entrada","siloId":"silo-a","tons":37,"moisture":13.8,"impurity":1.7,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-1028","at":"__HD-112+10834__","type":"entrada","siloId":"silo-d","tons":33,"moisture":12.3,"impurity":0.7,"plate":"BRA2E19"},{"id":"E-1027","at":"__HD-113+7234__","type":"entrada","siloId":"silo-d","tons":35.2,"moisture":11.4,"impurity":0.6,"plate":"PQR3S55"},{"id":"E-1026","at":"__HD-114+3634__","type":"entrada","siloId":"silo-d","tons":32.3,"moisture":11.4,"impurity":0.9,"plate":"LMN9K77"},{"id":"E-1025","at":"__HD-115+34__","type":"entrada","siloId":"silo-d","tons":29.5,"moisture":12.3,"impurity":1.2,"plate":"QXD7H44"},{"id":"E-1024","at":"__HD-117+82834__","type":"entrada","siloId":"silo-d","tons":26.6,"moisture":12.1,"impurity":1,"plate":"BRA2E19"},{"id":"E-1023","at":"__HD-118+79234__","type":"entrada","siloId":"silo-d","tons":33.3,"moisture":11.2,"impurity":0.7,"plate":"PQR3S55"},{"id":"E-1022","at":"__HD-119+75634__","type":"entrada","siloId":"silo-d","tons":30.4,"moisture":11.6,"impurity":0.6,"plate":"LMN9K77"},{"id":"E-1021","at":"__HD-120+72034__","type":"entrada","siloId":"silo-d","tons":27.6,"moisture":12.4,"impurity":1,"plate":"QXD7H44"},{"id":"E-1020","at":"__HD-121+68434__","type":"entrada","siloId":"silo-d","tons":34.2,"moisture":11.8,"impurity":1.2,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-999","at":"__HD-143+72034__","type":"entrada","siloId":"silo-c","tons":53.5,"moisture":14.7,"impurity":1.9,"plate":"PQR3S55"},{"id":"E-998","at":"__HD-143+68434__","type":"entrada","siloId":"silo-c","tons":39.4,"moisture":13.8,"impurity":1.6,"plate":"LMN9K77"},{"id":"E-997","at":"__HD-143+10834__","type":"entrada","siloId":"silo-c","tons":35.8,"moisture":13.8,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-996","at":"__HD-143+7234__","type":"entrada","siloId":"silo-c","tons":44.1,"moisture":14.7,"impurity":1.5,"plate":"BRA2E19"},{"id":"E-995","at":"__HD-144+3634__","type":"entrada","siloId":"silo-c","tons":40.6,"moisture":14.4,"impurity":1.8,"plate":"PQR3S55"},{"id":"E-994","at":"__HD-144+34__","type":"entrada","siloId":"silo-c","tons":37,"moisture":13.6,"impurity":1.8,"plate":"LMN9K77"},{"id":"E-993","at":"__HD-146+82834__","type":"entrada","siloId":"silo-c","tons":33.4,"moisture":14.1,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-992","at":"__HD-146+79234__","type":"entrada","siloId":"silo-c","tons":41.8,"moisture":14.8,"impurity":1.3,"plate":"BRA2E19"},{"id":"E-991","at":"__HD-147+75634__","type":"entrada","siloId":"silo-c","tons":38.2,"moisture":14.1,"impurity":1.6,"plate":"PQR3S55"},{"id":"E-990","at":"__HD-147+72034__","type":"entrada","siloId":"silo-c","tons":34.6,"moisture":13.6,"impurity":1.9,"plate":"LMN9K77"},{"id":"E-989","at":"__HD-147+68434__","type":"entrada","siloId":"silo-c","tons":43,"moisture":14.4,"impurity":1.8,"plate":"QXD7H44"},{"id":"E-988","at":"__HD-147+10834__","type":"entrada","siloId":"silo-c","tons":39.4,"moisture":14.7,"impurity":1.4,"plate":"BRA2E19"},{"id":"E-987","at":"__HD-147+7234__","type":"entrada","siloId":"silo-c","tons":35.8,"moisture":13.8,"impurity":1.3,"plate":"PQR3S55"},{"id":"E-986","at":"__HD-148+3634__","type":"entrada","siloId":"silo-c","tons":44.1,"moisture":13.8,"impurity":1.6,"plate":"LMN9K77"},{"id":"E-985","at":"__HD-148+34__","type":"entrada","siloId":"silo-c","tons":40.6,"moisture":14.7,"impurity":1.9,"plate":"QXD7H44"},{"id":"E-984","at":"__HD-150+82834__","type":"entrada","siloId":"silo-c","tons":37,"moisture":14.5,"impurity":1.7,"plate":"BRA2E19"},{"id":"E-983","at":"__HD-150+79234__","type":"entrada","siloId":"silo-c","tons":33.4,"moisture":13.6,"impurity":1.4,"plate":"PQR3S55"},{"id":"E-982","at":"__HD-151+75634__","type":"entrada","siloId":"silo-c","tons":41.8,"moisture":14,"impurity":1.3,"plate":"LMN9K77"},{"id":"E-981","at":"__HD-151+72034__","type":"entrada","siloId":"silo-c","tons":38.2,"moisture":14.8,"impurity":1.7,"plate":"QXD7H44"},{"id":"E-980","at":"__HD-151+68434__","type":"entrada","siloId":"silo-c","tons":34.6,"moisture":14.2,"impurity":1.9,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-1111","at":"__HD-233+75634__","type":"entrada","siloId":"silo-f","tons":40.6,"moisture":12.8,"impurity":1.3,"plate":"PQR3S55"},{"id":"E-1110","at":"__HD-234+72034__","type":"entrada","siloId":"silo-f","tons":29.9,"moisture":12.3,"impurity":1.6,"plate":"LMN9K77"},{"id":"E-1108","at":"__HD-234+10834__","type":"entrada","siloId":"silo-f","tons":33.9,"moisture":13.4,"impurity":1.1,"plate":"BRA2E19"},{"id":"E-1109","at":"__HD-235+68434__","type":"entrada","siloId":"silo-f","tons":36.9,"moisture":13.1,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-1107","at":"__HD-235+7234__","type":"entrada","siloId":"silo-f","tons":30.9,"moisture":12.5,"impurity":1,"plate":"PQR3S55"},{"id":"E-1106","at":"__HD-236+3634__","type":"entrada","siloId":"silo-f","tons":27.9,"moisture":12.5,"impurity":1.3,"plate":"LMN9K77"},{"id":"E-1105","at":"__HD-237+34__","type":"entrada","siloId":"silo-f","tons":34.9,"moisture":13.4,"impurity":1.6,"plate":"QXD7H44"},{"id":"E-1104","at":"__HD-238+82834__","type":"entrada","siloId":"silo-f","tons":31.9,"moisture":13.2,"impurity":1.4,"plate":"BRA2E19"},{"id":"E-1103","at":"__HD-239+79234__","type":"entrada","siloId":"silo-f","tons":28.9,"moisture":12.3,"impurity":1.1,"plate":"PQR3S55"},{"id":"E-1102","at":"__HD-240+75634__","type":"entrada","siloId":"silo-f","tons":35.9,"moisture":12.7,"impurity":1,"plate":"LMN9K77"},{"id":"E-1101","at":"__HD-241+72034__","type":"entrada","siloId":"silo-f","tons":32.9,"moisture":13.5,"impurity":1.4,"plate":"QXD7H44"},{"id":"E-1100","at":"__HD-241+68434__","type":"entrada","siloId":"silo-f","tons":29.9,"moisture":12.9,"impurity":1.6,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-1091","at":"__HD-273+82834__","type":"entrada","siloId":"silo-e","tons":51.9,"moisture":13.9,"impurity":0.9,"plate":"PQR3S55"},{"id":"E-1090","at":"__HD-273+79234__","type":"entrada","siloId":"silo-e","tons":36.5,"moisture":13.9,"impurity":1.3,"plate":"LMN9K77"},{"id":"E-1089","at":"__HD-273+75634__","type":"entrada","siloId":"silo-e","tons":33.2,"moisture":13,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-1086","at":"__HD-273+10834__","type":"entrada","siloId":"silo-e","tons":34.3,"moisture":13.6,"impurity":1,"plate":"LMN9K77"},{"id":"E-1085","at":"__HD-273+7234__","type":"entrada","siloId":"silo-e","tons":31,"moisture":12.9,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-1088","at":"__HD-274+72034__","type":"entrada","siloId":"silo-e","tons":41,"moisture":13.2,"impurity":1.3,"plate":"BRA2E19"},{"id":"E-1087","at":"__HD-274+68434__","type":"entrada","siloId":"silo-e","tons":37.6,"moisture":14.1,"impurity":0.9,"plate":"PQR3S55"},{"id":"E-1084","at":"__HD-274+3634__","type":"entrada","siloId":"silo-e","tons":38.7,"moisture":13.5,"impurity":1.5,"plate":"BRA2E19"},{"id":"E-1083","at":"__HD-274+34__","type":"entrada","siloId":"silo-e","tons":35.4,"moisture":14.1,"impurity":1.2,"plate":"PQR3S55"},{"id":"E-1082","at":"__HD-275+82834__","type":"entrada","siloId":"silo-e","tons":32.1,"moisture":13.3,"impurity":0.9,"plate":"LMN9K77"},{"id":"E-1081","at":"__HD-276+79234__","type":"entrada","siloId":"silo-e","tons":39.8,"moisture":13,"impurity":1,"plate":"QXD7H44"},{"id":"E-1080","at":"__HD-276+75634__","type":"entrada","siloId":"silo-e","tons":36.5,"moisture":13.8,"impurity":1.4,"plate":"BRA2E19"},{"id":"E-1079","at":"__HD-276+72034__","type":"entrada","siloId":"silo-e","tons":33.2,"moisture":14,"impurity":1.5,"plate":"PQR3S55"},{"id":"E-1078","at":"__HD-276+68434__","type":"entrada","siloId":"silo-e","tons":41,"moisture":13.1,"impurity":1.2,"plate":"LMN9K77"},{"id":"E-1077","at":"__HD-276+10834__","type":"entrada","siloId":"silo-e","tons":37.6,"moisture":13.1,"impurity":0.9,"plate":"QXD7H44"},{"id":"E-1076","at":"__HD-276+7234__","type":"entrada","siloId":"silo-e","tons":34.3,"moisture":14,"impurity":1.1,"plate":"BRA2E19"},{"id":"E-1075","at":"__HD-276+3634__","type":"entrada","siloId":"silo-e","tons":31,"moisture":13.7,"impurity":1.4,"plate":"PQR3S55"},{"id":"E-1074","at":"__HD-277+34__","type":"entrada","siloId":"silo-e","tons":38.7,"moisture":12.9,"impurity":1.4,"plate":"LMN9K77"},{"id":"E-1073","at":"__HD-278+82834__","type":"entrada","siloId":"silo-e","tons":35.4,"moisture":13.4,"impurity":1.1,"plate":"QXD7H44"},{"id":"E-1072","at":"__HD-278+79234__","type":"entrada","siloId":"silo-e","tons":32.1,"moisture":14.1,"impurity":0.9,"plate":"BRA2E19"},{"id":"E-1071","at":"__HD-278+75634__","type":"entrada","siloId":"silo-e","tons":39.8,"moisture":13.4,"impurity":1.2,"plate":"PQR3S55"},{"id":"E-1068","at":"__HD-278+10834__","type":"entrada","siloId":"silo-e","tons":41,"moisture":14,"impurity":1,"plate":"BRA2E19"},{"id":"E-1070","at":"__HD-279+72034__","type":"entrada","siloId":"silo-e","tons":36.5,"moisture":12.9,"impurity":1.5,"plate":"LMN9K77"},{"id":"E-1069","at":"__HD-279+68434__","type":"entrada","siloId":"silo-e","tons":33.2,"moisture":13.7,"impurity":1.4,"plate":"QXD7H44"},{"id":"E-1067","at":"__HD-279+7234__","type":"entrada","siloId":"silo-e","tons":37.6,"moisture":13.1,"impurity":0.9,"plate":"PQR3S55"},{"id":"E-1066","at":"__HD-279+3634__","type":"entrada","siloId":"silo-e","tons":34.3,"moisture":13.1,"impurity":1.2,"plate":"LMN9K77"},{"id":"E-1065","at":"__HD-279+34__","type":"entrada","siloId":"silo-e","tons":31,"moisture":14,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-1064","at":"__HD-280+82834__","type":"entrada","siloId":"silo-e","tons":38.7,"moisture":13.8,"impurity":1.3,"plate":"BRA2E19"},{"id":"E-1063","at":"__HD-281+79234__","type":"entrada","siloId":"silo-e","tons":35.4,"moisture":12.9,"impurity":1,"plate":"PQR3S55"},{"id":"E-1062","at":"__HD-281+75634__","type":"entrada","siloId":"silo-e","tons":32.1,"moisture":13.3,"impurity":0.9,"plate":"LMN9K77"},{"id":"E-1061","at":"__HD-281+72034__","type":"entrada","siloId":"silo-e","tons":39.8,"moisture":14.1,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-1060","at":"__HD-281+68434__","type":"entrada","siloId":"silo-e","tons":36.5,"moisture":13.5,"impurity":1.5,"plate":"BRA2E19","note":"Primeira carga da colheita"}]}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'calendar', public.seed_relative($j$[{"id":"ev1","day":"__DIA-7__","time":"07:30","kind":"vistoria","title":"Vistoria semanal","note":"Sem cheiro, sem crosta, sem inseto na superfície","done":true},{"id":"ev2","day":"__DIA-20__","kind":"expurgo","siloId":"silo-f","title":"Expurgo do Silo F","untilDay":"__DIA-15__","note":"Fosfina, 5 dias de carência","done":true},{"id":"ev3","day":"__DIA-3__","time":"19:00","kind":"aeracao","siloId":"silo-a","title":"Aeração do Silo A","note":"8 h, ar de fora a 17 °C","done":true},{"id":"ev4","day":"__DIA+0__","time":"07:30","kind":"vistoria","title":"Vistoria semanal","note":"Todos os silos: cheiro, crosta, insetos"},{"id":"ev5","day":"__DIA+2__","time":"08:00","kind":"amostragem","siloId":"silo-e","title":"Amostragem de umidade","note":"Antes das cargas da Vale Verde"},{"id":"ev6","day":"__DIA+5__","kind":"expurgo","siloId":"silo-b","title":"Expurgo do Silo B","untilDay":"__DIA+10__","note":"Inseto na amostragem. Carência de 5 dias: não expedir nem entrar"},{"id":"ev7","day":"__DIA+8__","time":"09:00","kind":"manutencao","title":"Troca da bateria de reserva da central","note":"Técnico do suporte"},{"id":"ev8","day":"__DIA+7__","time":"07:30","kind":"vistoria","title":"Vistoria semanal"},{"id":"ev9","day":"__DIA+14__","time":"07:30","kind":"vistoria","title":"Vistoria semanal"},{"id":"ev-v14","day":"__DIA-14__","time":"07:30","kind":"vistoria","title":"Vistoria semanal","note":"Sem cheiro nem inseto","done":true},{"id":"ev-v21","day":"__DIA-21__","time":"07:30","kind":"vistoria","title":"Vistoria semanal","note":"Crosta fina no Silo B, desfeita na hora","done":true},{"id":"ev-v28","day":"__DIA-28__","time":"07:30","kind":"vistoria","title":"Vistoria semanal","note":"Tudo certo nos seis silos","done":true},{"id":"ev-v35","day":"__DIA-35__","time":"07:30","kind":"vistoria","title":"Vistoria semanal","note":"Goteira pequena no Silo F, já vedada","done":true},{"id":"ev10","day":"__DIA-1__","time":"20:00","kind":"aeracao","siloId":"silo-d","title":"Aeração do Silo D","note":"9 h, ar de fora a 18 °C","done":true},{"id":"ev11","day":"__DIA-5__","time":"09:00","kind":"amostragem","siloId":"silo-b","title":"Amostragem do Silo B","note":"12,6 % de umidade; inseto vivo em 1 de 5 amostras","done":true},{"id":"ev12","day":"__DIA-10__","time":"08:30","kind":"amostragem","siloId":"silo-c","title":"Amostragem do Silo C","note":"13,8 % de umidade, sem inseto","done":true},{"id":"ev13","day":"__DIA-12__","time":"10:00","kind":"manutencao","siloId":"silo-d","title":"Calibração do CO₂ do Silo D","note":"Equipe do suporte","done":true},{"id":"ev14","day":"__DIA-17__","time":"14:00","kind":"manutencao","siloId":"silo-e","title":"Limpeza das canaletas de ar","done":true},{"id":"ev15","day":"__DIA-18__","time":"19:30","kind":"aeracao","siloId":"silo-e","title":"Aeração do Silo E","note":"Terceira noite seguida, junto com a agrônoma","done":true},{"id":"ev16","day":"__DIA-24__","time":"10:00","kind":"outro","title":"Visita da agrônoma","note":"Helena Prado revisou os limites de cada grão","done":true},{"id":"ev17","day":"__DIA-27__","time":"08:00","kind":"amostragem","siloId":"silo-d","title":"Amostragem do Silo D","note":"11,8 % de umidade","done":true},{"id":"ev18","day":"__DIA+0__","time":"21:00","kind":"aeracao","siloId":"silo-d","title":"Aeração do Silo D","note":"Só com o ar de fora mais frio que o grão"},{"id":"ev19","day":"__DIA+1__","time":"09:30","kind":"manutencao","siloId":"silo-c","title":"Troca do conector do cabo Oeste","note":"O sensor de 3 m parou de enviar. Técnico do suporte"},{"id":"ev20","day":"__DIA+1__","time":"15:00","kind":"amostragem","siloId":"silo-d","title":"Amostragem perto do cabo Centro","note":"Umidade, cheiro e grão ardido"},{"id":"ev21","day":"__DIA+3__","time":"10:00","kind":"outro","title":"Visita da agrônoma","note":"Ver o foco do Silo D com a Helena"},{"id":"ev22","day":"__DIA+11__","time":"09:00","kind":"vistoria","siloId":"silo-b","title":"Liberar o Silo B depois do expurgo","note":"Medir o gás antes de qualquer pessoa entrar"},{"id":"ev23","day":"__DIA+13__","time":"08:00","kind":"amostragem","siloId":"silo-f","title":"Amostragem do Silo F"},{"id":"ev24","day":"__DIA+16__","time":"10:00","kind":"manutencao","siloId":"silo-c","title":"Calibração do CO₂ do Silo C","note":"Está vencida"},{"id":"ev25","day":"__DIA+18__","time":"19:30","kind":"aeracao","siloId":"silo-a","title":"Aeração do Silo A"},{"id":"ev26","day":"__DIA+21__","time":"07:30","kind":"vistoria","title":"Vistoria semanal"},{"id":"ev27","day":"__DIA+23__","time":"14:00","kind":"outro","title":"Reunião com a Cooperativa Vale Verde","note":"Próximo contrato de soja"},{"id":"ev28","day":"__DIA+28__","time":"07:30","kind":"vistoria","title":"Vistoria semanal"}]$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'logistics', public.seed_relative($j${"drivers":[{"id":"d1","name":"Marcos Lima","phone":"(00) 90000-0101","cnhUntil":"__DIA+410__","vehicle":{"plate":"BRA2E19","type":"Bitrem","capacityT":37},"tripsSeason":42,"tonsSeason":1480,"cycleHours":9},{"id":"d2","name":"Jair Souza","phone":"(00) 90000-0102","cnhUntil":"__DIA+230__","vehicle":{"plate":"QXD7H44","type":"Carreta","capacityT":30},"tripsSeason":35,"tonsSeason":1010,"cycleHours":8},{"id":"d3","name":"Edson Pereira","phone":"(00) 90000-0103","cnhUntil":"__DIA+620__","vehicle":{"plate":"RTE4J21","type":"Rodotrem","capacityT":48},"tripsSeason":28,"tonsSeason":1290,"cycleHours":11,"unavailableUntil":"__DIA+0__","note":"Em viagem longa, volta hoje à noite"},{"id":"d4","name":"Ana Paula Ramos","phone":"(00) 90000-0104","cnhUntil":"__DIA+150__","vehicle":{"plate":"LMN9K77","type":"Truck","capacityT":14},"tripsSeason":58,"tonsSeason":760,"cycleHours":4},{"id":"d5","name":"Rogério Alves","phone":"(00) 90000-0105","cnhUntil":"__DIA+18__","vehicle":{"plate":"PQR3S55","type":"Carreta","capacityT":30},"tripsSeason":21,"tonsSeason":600,"cycleHours":8},{"id":"d6","name":"Luciana Teixeira","phone":"(00) 90000-0106","cnhUntil":"__DIA+505__","vehicle":{"plate":"STU5V62","type":"Bitrem","capacityT":37},"tripsSeason":31,"tonsSeason":1105,"cycleHours":9},{"id":"d7","name":"Paulo Henrique Dias","phone":"(00) 90000-0107","cnhUntil":"__DIA+320__","vehicle":{"plate":"VWX8Y13","type":"Truck","capacityT":14},"tripsSeason":47,"tonsSeason":640,"cycleHours":5},{"id":"d8","name":"Sérgio Nogueira","phone":"(00) 90000-0108","cnhUntil":"__DIA+275__","vehicle":{"plate":"ZAB6C28","type":"Carreta","capacityT":30},"tripsSeason":26,"tonsSeason":765,"cycleHours":8,"unavailableUntil":"__DIA+4__","note":"Caminhão na oficina"}],"contracts":[{"id":"k1","buyer":"Cooperativa Vale Verde","city":"Uberaba, MG","grain":"Soja","totalT":600,"deadline":"__DIA+12__","lat":-19.7472,"lon":-47.9381,"place":"Uberaba, MG"},{"id":"k2","buyer":"Cerealista Boa Safra","city":"Araraquara, SP","grain":"Milho","totalT":400,"deadline":"__DIA+20__","lat":-21.7946,"lon":-48.1758,"place":"Araraquara, SP"},{"id":"k3","buyer":"Moinho São Jorge","city":"Franca, SP","grain":"Trigo","totalT":300,"deadline":"__DIA+25__","lat":-20.5386,"lon":-47.4006,"place":"Franca, SP"},{"id":"k4","buyer":"Empacotadora Casa Cheia","city":"São Carlos, SP","grain":"Feijão","totalT":120,"deadline":"__DIA+32__","lat":-22.0087,"lon":-47.8909,"place":"São Carlos, SP"},{"id":"k5","buyer":"Torrefação Serra Clara","city":"Poços de Caldas, MG","grain":"Café","totalT":150,"deadline":"__DIA+40__","lat":-21.7878,"lon":-46.5614,"place":"Poços de Caldas, MG"},{"id":"k6","buyer":"Beneficiadora Rio Manso","city":"São José do Rio Pardo, SP","grain":"Arroz","totalT":140,"deadline":"__DIA+28__","lat":-21.5953,"lon":-46.8886,"place":"São José do Rio Pardo, SP"},{"id":"k7","buyer":"Granja Santa Rita","city":"Batatais, SP","grain":"Milho","totalT":115,"deadline":"__DIA-9__","lat":-20.8911,"lon":-47.5853,"place":"Batatais, SP"}],"loads":[{"id":"C-1021","day":"__DIA-34__","period":"manha","siloId":"silo-c","contractId":"k7","driverId":"d1","plannedT":37,"status":"entregue","ticket":{"number":"48020","grossKg":52320,"tareKg":15420,"moisture":13.8,"impurity":1.1},"token":"ENTRE1021X","updatedAt":"__HD-34+46800__"},{"id":"C-1022","day":"__DIA-33__","period":"tarde","siloId":"silo-c","contractId":"k7","driverId":"d2","plannedT":30,"status":"entregue","ticket":{"number":"48029","grossKg":44820,"tareKg":14980,"moisture":13.7,"impurity":1},"token":"ENTRE1022X","updatedAt":"__HD-33+65820__"},{"id":"C-1023","day":"__DIA-31__","period":"manha","siloId":"silo-b","contractId":"k3","driverId":"d6","plannedT":37,"status":"entregue","ticket":{"number":"48038","grossKg":52380,"tareKg":15600,"moisture":12.6,"impurity":0.9},"token":"ENTRE1023X","updatedAt":"__HD-31+52440__"},{"id":"C-1024","day":"__DIA-30__","period":"tarde","siloId":"silo-a","contractId":"k4","driverId":"d4","plannedT":14,"status":"entregue","ticket":{"number":"48047","grossKg":22820,"tareKg":8900,"moisture":13.6,"impurity":1.3},"token":"ENTRE1024X","updatedAt":"__HD-30+71460__"},{"id":"C-1025","day":"__DIA-28__","period":"manha","siloId":"silo-c","contractId":"k7","driverId":"d6","plannedT":37,"status":"entregue","ticket":{"number":"48056","grossKg":52320,"tareKg":15600,"moisture":13.9,"impurity":1},"token":"ENTRE1025X","updatedAt":"__HD-28+47280__"},{"id":"C-1026","day":"__DIA-27__","period":"tarde","siloId":"silo-f","contractId":"k6","driverId":"d5","plannedT":30,"status":"entregue","ticket":{"number":"48065","grossKg":44710,"tareKg":15100,"moisture":12.7,"impurity":1.2},"token":"ENTRE1026X","updatedAt":"__HD-27+73500__"},{"id":"C-1027","day":"__DIA-26__","period":"manha","siloId":"silo-c","contractId":"k7","driverId":"d4","plannedT":14,"status":"entregue","ticket":{"number":"48074","grossKg":22660,"tareKg":8900,"moisture":13.8,"impurity":0.9},"token":"ENTRE1027X","updatedAt":"__HD-26+52920__"},{"id":"C-1028","day":"__DIA-24__","period":"manha","siloId":"silo-d","contractId":"k5","driverId":"d2","plannedT":30,"status":"entregue","ticket":{"number":"48083","grossKg":44850,"tareKg":14980,"moisture":11.6,"impurity":0.8},"token":"ENTRE1028X","updatedAt":"__HD-24+50340__"},{"id":"C-1029","day":"__DIA-23__","period":"tarde","siloId":"silo-b","contractId":"k3","driverId":"d5","plannedT":30,"status":"entregue","ticket":{"number":"48092","grossKg":44760,"tareKg":15100,"moisture":12.5,"impurity":1},"token":"ENTRE1029X","updatedAt":"__HD-23+65760__"},{"id":"C-1030","day":"__DIA-21__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d8","plannedT":30,"status":"entregue","ticket":{"number":"48101","grossKg":44840,"tareKg":15050,"moisture":13.3,"impurity":1.1},"token":"ENTRE1030X","updatedAt":"__HD-21+52380__"},{"id":"C-1032","day":"__DIA-19__","period":"tarde","siloId":"silo-d","contractId":"k5","driverId":"d7","plannedT":14,"status":"entregue","ticket":{"number":"48110","grossKg":22570,"tareKg":8750,"moisture":11.7,"impurity":0.9},"token":"ENTRE1032X","updatedAt":"__HD-19+71400__"},{"id":"C-1033","day":"__DIA-17__","period":"manha","siloId":"silo-b","contractId":"k3","driverId":"d1","plannedT":37,"status":"entregue","ticket":{"number":"48119","grossKg":52350,"tareKg":15420,"moisture":12.6,"impurity":1},"token":"ENTRE1033X","updatedAt":"__HD-17+47220__"},{"id":"C-1034","day":"__DIA-16__","period":"tarde","siloId":"silo-f","contractId":"k6","driverId":"d8","plannedT":30,"status":"entregue","ticket":{"number":"48128","grossKg":44970,"tareKg":15050,"moisture":12.8,"impurity":1.1},"token":"ENTRE1034X","updatedAt":"__HD-16+66240__"},{"id":"C-1035","day":"__DIA-14__","period":"manha","siloId":"silo-a","contractId":"k4","driverId":"d7","plannedT":14,"status":"entregue","ticket":{"number":"48137","grossKg":22620,"tareKg":8750,"moisture":13.5,"impurity":1.2},"token":"ENTRE1035X","updatedAt":"__HD-14+52860__"},{"id":"C-1036","day":"__DIA-13__","period":"tarde","siloId":"silo-c","contractId":"k2","driverId":"d2","plannedT":30,"status":"entregue","ticket":{"number":"48146","grossKg":44910,"tareKg":14980,"moisture":13.8,"impurity":0.9},"token":"ENTRE1036X","updatedAt":"__HD-13+71880__"},{"id":"C-1037","day":"__DIA-12__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d6","plannedT":37,"status":"entregue","ticket":{"number":"48155","grossKg":52290,"tareKg":15600,"moisture":13.2,"impurity":1},"token":"ENTRE1037X","updatedAt":"__HD-12+47700__"},{"id":"C-1038","day":"__DIA-10__","period":"tarde","siloId":"silo-d","contractId":"k5","driverId":"d5","plannedT":30,"status":"entregue","ticket":{"number":"48164","grossKg":44840,"tareKg":15100,"moisture":11.6,"impurity":0.8},"token":"ENTRE1038X","updatedAt":"__HD-10+66720__"},{"id":"C-1039","day":"__DIA-9__","period":"manha","siloId":"silo-b","contractId":"k3","driverId":"d3","plannedT":48,"status":"entregue","ticket":{"number":"48173","grossKg":61820,"tareKg":14300,"moisture":12.5,"impurity":0.9},"token":"ENTRE1039X","updatedAt":"__HD-9+53340__"},{"id":"C-1040","day":"__DIA-8__","period":"tarde","siloId":"silo-d","contractId":"k5","driverId":"d4","plannedT":14,"status":"entregue","ticket":{"number":"48182","grossKg":22880,"tareKg":8900,"moisture":11.7,"impurity":0.8},"token":"ENTRE1040X","updatedAt":"__HD-8+68760__"},{"id":"C-1031","day":"__DIA-20__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d3","plannedT":48,"status":"cancelada","note":"Chuva forte: a cooperativa pediu para remarcar","token":"CANCE1031X","updatedAt":"__HD-21+61200__"},{"id":"C-1041","day":"__DIA-6__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d1","plannedT":37,"status":"entregue","ticket":{"number":"48211","grossKg":52340,"tareKg":15420,"moisture":13.2,"impurity":1.1},"token":"MLIMA1041X","updatedAt":"__HD-6+54000__"},{"id":"C-1042","day":"__DIA-6__","period":"tarde","siloId":"silo-e","contractId":"k1","driverId":"d2","plannedT":30,"status":"entregue","ticket":{"number":"48212","grossKg":44900,"tareKg":14980,"moisture":13.1,"impurity":1},"token":"JSOUZ1042X","updatedAt":"__HD-6+68400__"},{"id":"C-1043","day":"__DIA-4__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d3","plannedT":48,"status":"entregue","ticket":{"number":"48230","grossKg":62110,"tareKg":14300,"moisture":13.4,"impurity":1.2},"token":"EPERE1043X","updatedAt":"__HD-4+57600__"},{"id":"C-1044","day":"__DIA-2__","period":"manha","siloId":"silo-c","contractId":"k2","driverId":"d1","plannedT":37,"status":"entregue","ticket":{"number":"48251","grossKg":52100,"tareKg":15420,"moisture":13.9,"impurity":0.8},"token":"MLIMA1044X","updatedAt":"__HD-2+50400__"},{"id":"C-1045","day":"__DIA-2__","period":"tarde","siloId":"silo-e","contractId":"k1","driverId":"d4","plannedT":14,"status":"entregue","ticket":{"number":"48252","grossKg":22780,"tareKg":8900,"moisture":13.3,"impurity":1},"token":"ARAMO1045X","updatedAt":"__HD-2+61200__"},{"id":"C-1046","day":"__DIA+0__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d1","plannedT":37,"status":"saiu","note":"Saiu às 06:40","token":"MLIMA1046X","updatedAt":"__MS-21634000__"},{"id":"C-1047","day":"__DIA+0__","period":"tarde","siloId":"silo-c","contractId":"k2","driverId":"d2","plannedT":30,"status":"carregando","token":"JSOUZ1047X","updatedAt":"__MS-300000__"},{"id":"C-1048","day":"__DIA+0__","period":"tarde","siloId":"silo-e","contractId":"k1","driverId":"d5","plannedT":30,"status":"aguardando","token":"RALVE1048X","updatedAt":"__MS-7234000__"},{"id":"C-1049","day":"__DIA+1__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d3","plannedT":48,"status":"planejada","token":"EPERE1049X","updatedAt":"__HD-1+32400__"},{"id":"C-1050","day":"__DIA+1__","period":"tarde","siloId":"silo-c","contractId":"k2","driverId":"d4","plannedT":14,"status":"planejada","token":"ARAMO1050X","updatedAt":"__HD-1+32400__"},{"id":"C-1051","day":"__DIA+3__","period":"manha","siloId":"silo-e","contractId":"k1","plannedT":37,"status":"planejada","note":"Falta definir o motorista","token":"SEMMT1051X","updatedAt":"__HD-1+32400__"},{"id":"C-1052","day":"__DIA+6__","period":"manha","siloId":"silo-b","contractId":"k3","driverId":"d1","plannedT":37,"status":"planejada","token":"MLIMA1052X","updatedAt":"__HD-1+32400__"},{"id":"C-1053","day":"__DIA+0__","period":"manha","siloId":"silo-d","contractId":"k5","driverId":"d7","plannedT":14,"status":"entregue","ticket":{"number":"48266","grossKg":22590,"tareKg":8750,"moisture":11.7,"impurity":0.8},"token":"PDIAS1053X","updatedAt":"__MS-9634000__"},{"id":"C-1054","day":"__DIA+2__","period":"manha","siloId":"silo-c","contractId":"k2","driverId":"d2","plannedT":30,"status":"planejada","token":"JSOUZ1054X","updatedAt":"__HD-1+36000__"},{"id":"C-1055","day":"__DIA+2__","period":"tarde","siloId":"silo-e","contractId":"k1","driverId":"d6","plannedT":37,"status":"planejada","token":"LTEIX1055X","updatedAt":"__HD-1+36000__"},{"id":"C-1056","day":"__DIA+4__","period":"manha","siloId":"silo-f","contractId":"k6","driverId":"d2","plannedT":30,"status":"planejada","token":"JSOUZ1056X","updatedAt":"__HD-1+36000__"},{"id":"C-1057","day":"__DIA+4__","period":"tarde","siloId":"silo-a","contractId":"k4","driverId":"d7","plannedT":14,"status":"planejada","token":"PDIAS1057X","updatedAt":"__HD-1+36000__"},{"id":"C-1058","day":"__DIA+5__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d3","plannedT":48,"status":"planejada","token":"EPERE1058X","updatedAt":"__HD-1+36000__"},{"id":"C-1059","day":"__DIA+7__","period":"manha","siloId":"silo-d","contractId":"k5","driverId":"d8","plannedT":30,"status":"planejada","token":"SNOGU1059X","updatedAt":"__HD-1+39600__"},{"id":"C-1060","day":"__DIA+8__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d1","plannedT":37,"status":"planejada","token":"MLIMA1060X","updatedAt":"__HD-1+39600__"},{"id":"C-1061","day":"__DIA+9__","period":"tarde","siloId":"silo-c","contractId":"k2","driverId":"d6","plannedT":37,"status":"planejada","token":"LTEIX1061X","updatedAt":"__HD-1+39600__"},{"id":"C-1062","day":"__DIA+12__","period":"manha","siloId":"silo-b","contractId":"k3","driverId":"d1","plannedT":37,"status":"planejada","note":"Só depois da carência do expurgo","token":"MLIMA1062X","updatedAt":"__HD-1+39600__"},{"id":"C-1063","day":"__DIA+15__","period":"tarde","siloId":"silo-b","contractId":"k3","plannedT":30,"status":"planejada","note":"Falta definir o motorista","token":"SEMMT1063X","updatedAt":"__HD-1+39600__"},{"id":"C-1064","day":"__DIA+17__","period":"manha","siloId":"silo-f","contractId":"k6","driverId":"d7","plannedT":14,"status":"planejada","token":"PDIAS1064X","updatedAt":"__HD-1+39600__"}]}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'past-alerts', public.seed_relative($j$[{"key":"silo-a/silo-a-c2-p4","siloId":"silo-a","pointId":"silo-a-c2-p4","level":"atencao","title":"Grão esquentando","detail":"26,4 °C no cabo Centro, a 7 m, +2,3 °C em 7 dias.","openedAt":"__HD-4+46834__","resolvedAt":"__HD-2+61234__","note":"Aeração por 8 h; voltou a 24 °C"},{"key":"silo-f/silo-f-c1-p5","siloId":"silo-f","pointId":"silo-f-c1-p5","level":"atencao","title":"Grão esquentando","detail":"27,1 °C no cabo Oeste, a 9 m, +2,6 °C em 7 dias.","openedAt":"__HD-12+3634__","resolvedAt":"__HD-10+46834__","note":"Aerado 8 h na madrugada"},{"key":"silo-c/silo-c-c2-p3","siloId":"silo-c","pointId":"silo-c-c2-p3","level":"atencao","title":"Um sensor parou de enviar","detail":"Sem leitura no cabo Norte, a 5 m, por 2 dias.","openedAt":"__HD-37+3634__","resolvedAt":"__HD-35+10834__","note":"Suporte trocou o conector do cabo"},{"key":"silo-e/silo-e-c3-p2","siloId":"silo-e","pointId":"silo-e-c3-p2","level":"critico","title":"Foco de calor","detail":"31,4 °C no cabo Centro, a 3 m, +7,2 °C em 7 dias.","openedAt":"__HD-20+10834__","resolvedAt":"__HD-17+3634__","note":"Três noites de aeração com a agrônoma; voltou a 23 °C"},{"key":"silo-a/silo-a-c3-p2","siloId":"silo-a","pointId":"silo-a-c3-p2","level":"atencao","title":"Temperatura alta","detail":"25,8 °C no cabo Leste, a 3 m, +1,9 °C em 7 dias.","openedAt":"__HD-22+39634__","resolvedAt":"__HD-20+10834__","note":"Aeração por 7 h; voltou a 23 °C"},{"key":"silo-d/silo-d-c1-p1","siloId":"silo-d","pointId":"silo-d-c1-p1","level":"atencao","title":"Temperatura alta","detail":"26,2 °C no cabo Oeste, a 1 m, +2,1 °C em 7 dias.","openedAt":"__HD-27+75634__","resolvedAt":"__HD-24+14434__","note":"Aeração por 10 h; voltou a 24 °C"},{"key":"silo-b/silo-b-c4-p1","siloId":"silo-b","pointId":"silo-b-c4-p1","level":"atencao","title":"Um sensor parou de enviar","detail":"Sem leitura no cabo Sul, a 1 m, por 1 dia.","openedAt":"__HD-32+3634__","resolvedAt":"__HD-31+43234__","note":"Suporte refez a ligação do módulo"}]$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'equipment', public.seed_relative($j${"co2":{"N-021":{"rawPpm":424,"offset":-4,"at":"__HD-40+46834__","by":"Equipe de instalação"},"N-022":{"rawPpm":431,"offset":-11,"at":"__HD-40+46834__","by":"Equipe de instalação"},"N-023":{"rawPpm":417,"offset":3,"at":"__HD-215+46834__","by":"Equipe de instalação"},"N-024":{"rawPpm":427,"offset":-7,"at":"__HD-12+46834__","by":"Equipe de instalação"},"N-025":{"rawPpm":422,"offset":-2,"at":"__HD-95+46834__","by":"Equipe de instalação"},"N-026":{"rawPpm":414,"offset":6,"at":"__HD-40+46834__","by":"Equipe de instalação"}}}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  if v_sfx <> '' then
    update public.farm_state set data = jsonb_set(data, '{loads}', (
      select jsonb_agg(case when l ? 'token' then jsonb_set(l, '{token}', to_jsonb((l->>'token') || v_sfx)) else l end order by n)
        from jsonb_array_elements(data->'loads') with ordinality x(l, n)))
     where farm_id = v_farm and key = 'logistics';
  end if;

  -- ---------- área do motorista: link de cada carga aberta, etapas e posições do caminhão ----------
  delete from public.load_events where farm_id = v_farm and load_id in ('C-1046', 'C-1047', 'C-1048', 'C-1049', 'C-1050', 'C-1051', 'C-1052', 'C-1054', 'C-1055', 'C-1056', 'C-1057', 'C-1058', 'C-1059', 'C-1060', 'C-1061', 'C-1062', 'C-1063', 'C-1064');
  delete from public.load_positions where farm_id = v_farm and load_id in ('C-1046', 'C-1047', 'C-1048', 'C-1049', 'C-1050', 'C-1051', 'C-1052', 'C-1054', 'C-1055', 'C-1056', 'C-1057', 'C-1058', 'C-1059', 'C-1060', 'C-1061', 'C-1062', 'C-1063', 'C-1064');
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('MLIMA1046X' || v_sfx, v_farm, 'C-1046', public.seed_relative($j${"loadId":"C-1046","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo E","grain":"Soja","buyer":"Cooperativa Vale Verde","place":"Uberaba, MG","lat":-19.7472,"lon":-47.9381,"plannedT":37,"day":"__DIA+0__","period":"manha","driverName":"Marcos Lima","vehicle":"Bitrem BRA2E19","status":"saiu","note":"Saiu às 06:40"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 8) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('JSOUZ1047X' || v_sfx, v_farm, 'C-1047', public.seed_relative($j${"loadId":"C-1047","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo C","grain":"Milho","buyer":"Cerealista Boa Safra","place":"Araraquara, SP","lat":-21.7946,"lon":-48.1758,"plannedT":30,"day":"__DIA+0__","period":"tarde","driverName":"Jair Souza","vehicle":"Carreta QXD7H44","status":"carregando"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 8) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('RALVE1048X' || v_sfx, v_farm, 'C-1048', public.seed_relative($j${"loadId":"C-1048","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo E","grain":"Soja","buyer":"Cooperativa Vale Verde","place":"Uberaba, MG","lat":-19.7472,"lon":-47.9381,"plannedT":30,"day":"__DIA+0__","period":"tarde","driverName":"Rogério Alves","vehicle":"Carreta PQR3S55","status":"aguardando"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 8) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('EPERE1049X' || v_sfx, v_farm, 'C-1049', public.seed_relative($j${"loadId":"C-1049","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo E","grain":"Soja","buyer":"Cooperativa Vale Verde","place":"Uberaba, MG","lat":-19.7472,"lon":-47.9381,"plannedT":48,"day":"__DIA+1__","period":"manha","driverName":"Edson Pereira","vehicle":"Rodotrem RTE4J21","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 9) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('ARAMO1050X' || v_sfx, v_farm, 'C-1050', public.seed_relative($j${"loadId":"C-1050","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo C","grain":"Milho","buyer":"Cerealista Boa Safra","place":"Araraquara, SP","lat":-21.7946,"lon":-48.1758,"plannedT":14,"day":"__DIA+1__","period":"tarde","driverName":"Ana Paula Ramos","vehicle":"Truck LMN9K77","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 9) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('SEMMT1051X' || v_sfx, v_farm, 'C-1051', public.seed_relative($j${"loadId":"C-1051","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo E","grain":"Soja","buyer":"Cooperativa Vale Verde","place":"Uberaba, MG","lat":-19.7472,"lon":-47.9381,"plannedT":37,"day":"__DIA+3__","period":"manha","status":"planejada","note":"Falta definir o motorista"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 11) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('MLIMA1052X' || v_sfx, v_farm, 'C-1052', public.seed_relative($j${"loadId":"C-1052","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo B","grain":"Trigo","buyer":"Moinho São Jorge","place":"Franca, SP","lat":-20.5386,"lon":-47.4006,"plannedT":37,"day":"__DIA+6__","period":"manha","driverName":"Marcos Lima","vehicle":"Bitrem BRA2E19","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 14) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('JSOUZ1054X' || v_sfx, v_farm, 'C-1054', public.seed_relative($j${"loadId":"C-1054","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo C","grain":"Milho","buyer":"Cerealista Boa Safra","place":"Araraquara, SP","lat":-21.7946,"lon":-48.1758,"plannedT":30,"day":"__DIA+2__","period":"manha","driverName":"Jair Souza","vehicle":"Carreta QXD7H44","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 10) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('LTEIX1055X' || v_sfx, v_farm, 'C-1055', public.seed_relative($j${"loadId":"C-1055","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo E","grain":"Soja","buyer":"Cooperativa Vale Verde","place":"Uberaba, MG","lat":-19.7472,"lon":-47.9381,"plannedT":37,"day":"__DIA+2__","period":"tarde","driverName":"Luciana Teixeira","vehicle":"Bitrem STU5V62","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 10) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('JSOUZ1056X' || v_sfx, v_farm, 'C-1056', public.seed_relative($j${"loadId":"C-1056","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo F","grain":"Arroz","buyer":"Beneficiadora Rio Manso","place":"São José do Rio Pardo, SP","lat":-21.5953,"lon":-46.8886,"plannedT":30,"day":"__DIA+4__","period":"manha","driverName":"Jair Souza","vehicle":"Carreta QXD7H44","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 12) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('PDIAS1057X' || v_sfx, v_farm, 'C-1057', public.seed_relative($j${"loadId":"C-1057","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo A","grain":"Feijão","buyer":"Empacotadora Casa Cheia","place":"São Carlos, SP","lat":-22.0087,"lon":-47.8909,"plannedT":14,"day":"__DIA+4__","period":"tarde","driverName":"Paulo Henrique Dias","vehicle":"Truck VWX8Y13","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 12) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('EPERE1058X' || v_sfx, v_farm, 'C-1058', public.seed_relative($j${"loadId":"C-1058","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo E","grain":"Soja","buyer":"Cooperativa Vale Verde","place":"Uberaba, MG","lat":-19.7472,"lon":-47.9381,"plannedT":48,"day":"__DIA+5__","period":"manha","driverName":"Edson Pereira","vehicle":"Rodotrem RTE4J21","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 13) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('SNOGU1059X' || v_sfx, v_farm, 'C-1059', public.seed_relative($j${"loadId":"C-1059","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo D","grain":"Café","buyer":"Torrefação Serra Clara","place":"Poços de Caldas, MG","lat":-21.7878,"lon":-46.5614,"plannedT":30,"day":"__DIA+7__","period":"manha","driverName":"Sérgio Nogueira","vehicle":"Carreta ZAB6C28","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 15) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('MLIMA1060X' || v_sfx, v_farm, 'C-1060', public.seed_relative($j${"loadId":"C-1060","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo E","grain":"Soja","buyer":"Cooperativa Vale Verde","place":"Uberaba, MG","lat":-19.7472,"lon":-47.9381,"plannedT":37,"day":"__DIA+8__","period":"manha","driverName":"Marcos Lima","vehicle":"Bitrem BRA2E19","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 16) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('LTEIX1061X' || v_sfx, v_farm, 'C-1061', public.seed_relative($j${"loadId":"C-1061","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo C","grain":"Milho","buyer":"Cerealista Boa Safra","place":"Araraquara, SP","lat":-21.7946,"lon":-48.1758,"plannedT":37,"day":"__DIA+9__","period":"tarde","driverName":"Luciana Teixeira","vehicle":"Bitrem STU5V62","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 17) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('MLIMA1062X' || v_sfx, v_farm, 'C-1062', public.seed_relative($j${"loadId":"C-1062","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo B","grain":"Trigo","buyer":"Moinho São Jorge","place":"Franca, SP","lat":-20.5386,"lon":-47.4006,"plannedT":37,"day":"__DIA+12__","period":"manha","driverName":"Marcos Lima","vehicle":"Bitrem BRA2E19","status":"planejada","note":"Só depois da carência do expurgo"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 20) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('SEMMT1063X' || v_sfx, v_farm, 'C-1063', public.seed_relative($j${"loadId":"C-1063","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo B","grain":"Trigo","buyer":"Moinho São Jorge","place":"Franca, SP","lat":-20.5386,"lon":-47.4006,"plannedT":30,"day":"__DIA+15__","period":"tarde","status":"planejada","note":"Falta definir o motorista"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 23) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_links (token, farm_id, load_id, summary, expires_at)
  values ('PDIAS1064X' || v_sfx, v_farm, 'C-1064', public.seed_relative($j${"loadId":"C-1064","farmName":"Fazenda Santa Luzia","farmPhone":"(00) 90000-0001","siloName":"Silo F","grain":"Arroz","buyer":"Beneficiadora Rio Manso","place":"São José do Rio Pardo, SP","lat":-21.5953,"lon":-46.8886,"plannedT":14,"day":"__DIA+17__","period":"manha","driverName":"Paulo Henrique Dias","vehicle":"Truck VWX8Y13","status":"planejada"}$j$::jsonb), date_trunc('day', v_base at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' + make_interval(days => 25) - interval '1 second')
  on conflict (token) do update set farm_id = excluded.farm_id, load_id = excluded.load_id, summary = excluded.summary, expires_at = excluded.expires_at;
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1046', 'a_caminho', v_base + make_interval(secs => -9670), -21.220000000000002, -47.78, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1046', 'carregando', v_base + make_interval(secs => -8770), -21.17, -47.81, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1046', 'saiu', v_base + make_interval(secs => -7270), -21.17, -47.81, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1046', 'na_estrada', v_base + make_interval(secs => -6550), null, null, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1047', 'a_caminho', v_base + make_interval(secs => -3000), -21.25, -47.760000000000005, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1047', 'carregando', v_base + make_interval(secs => -1200), -21.17, -47.81, null, null, null);
  insert into public.load_positions (farm_id, load_id, at, lat, lon, speed, accuracy) values
    (v_farm, 'C-1046', v_base + make_interval(secs => -7270), -21.17, -47.81, 0, 12),
    (v_farm, 'C-1046', v_base + make_interval(secs => -6615), -21.05718, -47.84209, 70, 17),
    (v_farm, 'C-1046', v_base + make_interval(secs => -5959), -20.9449, -47.87235, 64, 22),
    (v_farm, 'C-1046', v_base + make_interval(secs => -5304), -20.83367, -47.89911, 50, 27),
    (v_farm, 'C-1046', v_base + make_interval(secs => -4648), -20.72392, -47.92097, 47, 12),
    (v_farm, 'C-1046', v_base + make_interval(secs => -3993), -20.61593, -47.93693, 61, 17),
    (v_farm, 'C-1046', v_base + make_interval(secs => -3337), -20.50986, -47.94648, 70, 22),
    (v_farm, 'C-1046', v_base + make_interval(secs => -2682), -20.40573, -47.94962, 62, 27),
    (v_farm, 'C-1046', v_base + make_interval(secs => -2026), -20.30336, -47.94685, 48, 12),
    (v_farm, 'C-1046', v_base + make_interval(secs => -1371), -20.20246, -47.93919, 49, 17),
    (v_farm, 'C-1046', v_base + make_interval(secs => -715), -20.10261, -47.92803, 63, 22),
    (v_farm, 'C-1046', v_base + make_interval(secs => -60), -20.0033, -47.91504, 70, 27);

  -- ---------- e-mails de exemplo (marcados com provider_id = 'exemplo' para poder rodar de novo) ----------
  delete from public.email_log where farm_id = v_farm and provider_id = 'exemplo';
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1024 entregue · 13,9 t para Empacotadora Casa Cheia', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -30, secs => 71460)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1025 entregue · 36,7 t para Granja Santa Rita', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -28, secs => 47280)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1026 entregue · 29,6 t para Beneficiadora Rio Manso', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -27, secs => 73500)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'aviso-alerta', 'Atenção: Temperatura alta · Silo D', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -27, secs => 75634)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1027 entregue · 13,8 t para Granja Santa Rita', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -26, secs => 52920)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1028 entregue · 29,9 t para Torrefação Serra Clara', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -24, secs => 50340)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1029 entregue · 29,7 t para Moinho São Jorge', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -23, secs => 65760)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'aviso-alerta', 'Atenção: Temperatura alta · Silo A', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -22, secs => 39634)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1030 entregue · 29,8 t para Cooperativa Vale Verde', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -21, secs => 52380)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'aviso-alerta', 'Crítico: Foco de calor · Silo E', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -20, secs => 10834)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1032 entregue · 13,8 t para Torrefação Serra Clara', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -19, secs => 71400)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1033 entregue · 36,9 t para Moinho São Jorge', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -17, secs => 47220)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1034 entregue · 29,9 t para Beneficiadora Rio Manso', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -16, secs => 66240)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1035 entregue · 13,9 t para Empacotadora Casa Cheia', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -14, secs => 52860)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1036 entregue · 29,9 t para Cerealista Boa Safra', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -13, secs => 71880)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'aviso-alerta', 'Atenção: Grão esquentando · Silo F', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -12, secs => 3634)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1037 entregue · 36,7 t para Cooperativa Vale Verde', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -12, secs => 47700)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1038 entregue · 29,7 t para Torrefação Serra Clara', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -10, secs => 66720)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1039 entregue · 47,5 t para Moinho São Jorge', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -9, secs => 53340)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1040 entregue · 14 t para Torrefação Serra Clara', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -8, secs => 68760)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1041 entregue · 36,9 t para Cooperativa Vale Verde', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -6, secs => 54000)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1042 entregue · 29,9 t para Cooperativa Vale Verde', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -6, secs => 68400)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'aviso-alerta', 'Atenção: Grão esquentando · Silo D', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -5, secs => 46834)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'aviso-alerta', 'Atenção: Grão esquentando · Silo A', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -4, secs => 46834)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1043 entregue · 47,8 t para Cooperativa Vale Verde', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -4, secs => 57600)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'carlos.mendes@fazenda.com.br', 'convite-equipe', 'demo@exemplo.com convidou você para a fazenda Fazenda Santa Luzia', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -3, secs => 46834)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1044 entregue · 36,7 t para Cerealista Boa Safra', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -2, secs => 50400)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1045 entregue · 13,9 t para Cooperativa Vale Verde', 'simulado', 'exemplo', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -2, secs => 61200)) at time zone 'America/Sao_Paulo');
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  select v_farm, 'demo@exemplo.com', 'resumo-diario',
         'Resumo de ' || (array['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'])[extract(dow from d)::int + 1] || ', ' || extract(day from d)::int || ' de '
           || (array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'])[extract(month from d)::int] || ' · Fazenda Santa Luzia',
         'simulado', 'exemplo', (d + interval '7 hours') at time zone 'America/Sao_Paulo'
    from (select date_trunc('day', v_base at time zone 'America/Sao_Paulo') - make_interval(days => n) as d from generate_series(1, 7) n) dias;
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1053 entregue · 13,8 t para Torrefação Serra Clara', 'simulado', 'exemplo', v_base + make_interval(secs => -9634));
  -- o aviso do Silo D já foi avisado por e-mail: o relógio (notify) não manda de novo no mesmo nível
  insert into public.alert_notices (farm_id, key, level, notified_at) values (v_farm, 'silo-d/geral', 'atencao', (date_trunc('day', v_base at time zone 'America/Sao_Paulo') + make_interval(days => -5, secs => 46834)) at time zone 'America/Sao_Paulo')
  on conflict (farm_id, key) do update set level = excluded.level, notified_at = excluded.notified_at;

  -- 30 dias de leituras combinando com os avisos (a função mora no 06_simulacao.sql, que roda depois na primeira vez)
  if to_regprocedure('public.seed_demo_history(uuid)') is not null then
    perform public.seed_demo_history(v_farm);
  end if;

  return v_farm;
end $fn$;

-- por nome: acha a fazenda e chama a de cima
create or replace function public.seed_demo_state(p_farm_name text default 'Fazenda Santa Luzia') returns uuid
language plpgsql security definer set search_path = public as $fn$
declare
  v_farm uuid;
begin
  select id into v_farm from public.farms where name = p_farm_name order by created_at limit 1;
  if v_farm is null then
    raise exception 'Fazenda "%" não encontrada: rode antes supabase/02_dados_de_exemplo.sql', p_farm_name;
  end if;
  return public.seed_demo_state_farm(v_farm);
end $fn$;

-- só o servidor (o Supabase dá execute a anon e authenticated por padrão em toda função nova)
revoke all on function public.seed_demo_state(text) from public, anon, authenticated;
revoke all on function public.seed_demo_state_farm(uuid) from public, anon, authenticated;
revoke all on function public.seed_relative(jsonb, timestamptz) from public, anon, authenticated;

-- aplica agora na fazenda de exemplo
select public.seed_demo_state('Fazenda Santa Luzia');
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
