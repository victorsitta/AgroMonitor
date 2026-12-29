-- GERADO por scripts/db.mjs a partir de supabase/01_schema.sql. Edite o original e rode `npm run db:migrations`.

-- AgroMonitor: banco da fazenda (Supabase / Postgres)
-- Rode inteiro no SQL Editor do projeto. Pode rodar de novo: apaga e recria tudo o que é nosso.
--
-- Desenho: uma fazenda tem membros (dono, funcionário, nosso técnico), silos com cabos e pontos
-- de temperatura, leituras que a central manda (só o servidor grava), o ar de cada silo, a central
-- (gateway) e um documento JSON por tela do produtor (farm_state), que é o que hoje fica no navegador.

-- ---------- extensões ----------
-- gen_random_uuid() é nativo do Postgres 13+; pgcrypto dá crypt()/gen_salt() para a conta de exemplo do seed
create extension if not exists pgcrypto with schema extensions;

-- ---------- limpeza (ordem inversa das dependências) ----------
drop function if exists public.readings_history(uuid, int, int);
drop function if exists public.last_readings(uuid);
drop function if exists public.last_air(uuid);
drop function if exists public.claim_invites();
drop function if exists public.create_farm(text);
drop function if exists public.can_edit(uuid);
drop function if exists public.my_role(uuid);
drop function if exists public.my_farm_ids();
drop table if exists public.farm_state cascade;
drop table if exists public.gateways cascade;
drop table if exists public.air_readings cascade;
drop table if exists public.readings cascade;
drop table if exists public.points cascade;
drop table if exists public.cables cascade;
drop table if exists public.silos cascade;
drop table if exists public.farm_members cascade;
drop table if exists public.farms cascade;
-- esquema antigo (sensors/alerts), se ainda existir
drop table if exists public.alerts cascade;
drop table if exists public.sensors cascade;
drop function if exists public.on_reading();

-- ---------- tabelas ----------

-- a fazenda: a unidade de tudo (silos, equipe, configurações)
create table public.farms (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  city        text,
  state       text,
  -- fazenda de demonstração: a simulação da central (06_simulacao.sql) só roda nestas
  demo        boolean not null default false,
  created_at  timestamptz not null default now()
);

-- quem entra na fazenda e com que papel; convite fica com user_id vazio até a pessoa criar a conta
create table public.farm_members (
  id             uuid primary key default gen_random_uuid(),
  farm_id        uuid not null references public.farms(id) on delete cascade,
  user_id        uuid references auth.users(id) on delete cascade,
  role           text not null default 'funcionario' check (role in ('dono', 'funcionario', 'tecnico')),
  -- e-mail do convite; para quem já entrou, guarda o e-mail da conta (a lista da equipe mostra)
  invited_email  text,
  status         text not null default 'ativo' check (status in ('ativo', 'convidado')),
  created_at     timestamptz not null default now(),
  check (user_id is not null or invited_email is not null)
);
create unique index farm_members_user on public.farm_members (farm_id, user_id) where user_id is not null;
create unique index farm_members_email on public.farm_members (farm_id, lower(invited_email)) where invited_email is not null;
create index farm_members_by_user on public.farm_members (user_id);

-- um silo; `code` é o id que a plataforma usa ("silo-a"); `device_key` é a chave que a central manda
create table public.silos (
  id          uuid primary key default gen_random_uuid(),
  farm_id     uuid not null references public.farms(id) on delete cascade,
  code        text not null,
  name        text not null,
  grain       text not null,
  capacity_t  numeric not null check (capacity_t > 0),
  height_m    numeric not null check (height_m > 0),
  diameter_m  numeric not null check (diameter_m > 0),
  device_key  uuid not null unique default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  unique (farm_id, code)
);

-- cabo de sensores dentro do silo; `position` é a ordem no corte (0 = primeiro)
create table public.cables (
  id        uuid primary key default gen_random_uuid(),
  silo_id   uuid not null references public.silos(id) on delete cascade,
  label     text not null,
  position  int not null check (position >= 0),
  unique (silo_id, position)
);

-- ponto de medida no cabo; `code` é o que a central envia ("A-C1-P3"), único por silo
create table public.points (
  id        uuid primary key default gen_random_uuid(),
  silo_id   uuid not null references public.silos(id) on delete cascade,
  cable_id  uuid not null references public.cables(id) on delete cascade,
  height_m  numeric not null check (height_m >= 0),
  code      text not null,
  unique (silo_id, code),
  unique (cable_id, height_m)
);
create index points_by_cable on public.points (cable_id, height_m);

-- leituras do grão: só o servidor (função ingest) grava
create table public.readings (
  id        bigint generated always as identity primary key,
  point_id  uuid not null references public.points(id) on delete cascade,
  at        timestamptz not null default now(),
  temp      numeric not null,
  co2       numeric,
  moisture  numeric
);
create index readings_by_point on public.readings (point_id, at desc);

-- ar do silo (CO2 e clima dentro e fora)
create table public.air_readings (
  id           bigint generated always as identity primary key,
  silo_id      uuid not null references public.silos(id) on delete cascade,
  at           timestamptz not null default now(),
  co2          numeric,
  temp_in      numeric,
  humidity_in  numeric,
  temp_out     numeric
);
create index air_by_silo on public.air_readings (silo_id, at desc);

-- a central da fazenda: quando falou por último, bateria de reserva, sinal e firmware
create table public.gateways (
  id            uuid primary key default gen_random_uuid(),
  farm_id       uuid not null references public.farms(id) on delete cascade,
  name          text not null default 'Central',
  last_seen_at  timestamptz,
  battery       int check (battery between 0 and 100),
  signal        int,
  firmware      text,
  created_at    timestamptz not null default now()
);
create index gateways_by_farm on public.gateways (farm_id);

-- um documento JSON por tela do produtor (settings, silos, silo-specs, stock, logistics, calendar, journal)
-- `version` sobe a cada gravação; o cliente só grava em cima da versão que conhece
create table public.farm_state (
  farm_id     uuid not null references public.farms(id) on delete cascade,
  key         text not null,
  data        jsonb not null default '{}'::jsonb,
  version     int not null default 1,
  updated_at  timestamptz not null default now(),
  primary key (farm_id, key)
);

-- ---------- funções de apoio (quem sou eu nesta fazenda) ----------

-- fazendas em que o usuário logado é membro ativo (security definer evita RLS recursiva em farm_members)
create function public.my_farm_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select farm_id from public.farm_members where user_id = auth.uid() and status = 'ativo';
$$;

create function public.my_role(p_farm uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from public.farm_members where farm_id = p_farm and user_id = auth.uid() and status = 'ativo' limit 1;
$$;

-- dono e funcionário mexem em tudo; técnico só lê (e cuida da central)
create function public.can_edit(p_farm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role(p_farm) in ('dono', 'funcionario'), false);
$$;

-- cria a fazenda e já põe quem chamou como dono
create function public.create_farm(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'precisa estar logado';
  end if;
  insert into public.farms (name) values (coalesce(nullif(trim(p_name), ''), 'Minha fazenda')) returning id into v_id;
  insert into public.farm_members (farm_id, user_id, role, invited_email, status)
  values (v_id, auth.uid(), 'dono', auth.jwt() ->> 'email', 'ativo');
  return v_id;
end $$;

-- liga os convites feitos para o e-mail de quem acabou de entrar
create function public.claim_invites() returns int
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_count int;
begin
  if auth.uid() is null or v_email = '' then
    return 0;
  end if;
  update public.farm_members
     set user_id = auth.uid(), status = 'ativo'
   where user_id is null and lower(invited_email) = v_email;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- ---------- consultas prontas para a plataforma ----------

-- última leitura de cada ponto da fazenda, já com silo, cabo e altura para montar o desenho
create function public.last_readings(p_farm uuid)
returns table (
  point_id uuid, silo_code text, cable_position int, height_m numeric, point_code text,
  at timestamptz, temp numeric, co2 numeric, moisture numeric
)
language sql stable set search_path = public as $$
  select distinct on (r.point_id)
         r.point_id, s.code, c.position, p.height_m, p.code, r.at, r.temp, r.co2, r.moisture
    from public.readings r
    join public.points p on p.id = r.point_id
    join public.cables c on c.id = p.cable_id
    join public.silos s on s.id = p.silo_id
   where s.farm_id = p_farm
   order by r.point_id, r.at desc;
$$;

-- histórico por ponto, agregado em blocos de `p_step_hours` horas, como lista [[epoch_ms, temp], …]
-- (uma linha por ponto, para não estourar o limite de linhas da API)
create function public.readings_history(p_farm uuid, p_days int default 30, p_step_hours int default 6)
returns table (point_id uuid, samples jsonb)
language sql stable set search_path = public as $$
  with b as (
    select r.point_id,
           to_timestamp(floor(extract(epoch from r.at) / (p_step_hours * 3600)) * (p_step_hours * 3600)) as bucket,
           avg(r.temp) as temp
      from public.readings r
      join public.points p on p.id = r.point_id
      join public.silos s on s.id = p.silo_id
     where s.farm_id = p_farm
       and r.at >= now() - make_interval(days => greatest(p_days, 1))
     group by r.point_id, bucket
  )
  select point_id,
         jsonb_agg(jsonb_build_array((extract(epoch from bucket) * 1000)::bigint, round(temp::numeric, 1)) order by bucket)
    from b
   group by point_id;
$$;

-- último ar medido em cada silo
create function public.last_air(p_farm uuid)
returns table (silo_code text, at timestamptz, co2 numeric, temp_in numeric, humidity_in numeric, temp_out numeric)
language sql stable set search_path = public as $$
  select distinct on (a.silo_id) s.code, a.at, a.co2, a.temp_in, a.humidity_in, a.temp_out
    from public.air_readings a
    join public.silos s on s.id = a.silo_id
   where s.farm_id = p_farm
   order by a.silo_id, a.at desc;
$$;

-- ---------- permissões ----------
alter table public.farms        enable row level security;
alter table public.farm_members enable row level security;
alter table public.silos        enable row level security;
alter table public.cables       enable row level security;
alter table public.points       enable row level security;
alter table public.readings     enable row level security;
alter table public.air_readings enable row level security;
alter table public.gateways     enable row level security;
alter table public.farm_state   enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select, update, delete on public.farms to authenticated;
grant select, insert, update, delete on public.farm_members, public.silos, public.cables, public.points, public.gateways, public.farm_state to authenticated;
grant select on public.readings, public.air_readings to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.my_farm_ids, public.my_role, public.can_edit, public.create_farm, public.claim_invites,
  public.last_readings, public.readings_history, public.last_air to authenticated;

-- fazendas: membro lê; dono/funcionário editam; dono apaga; criar só pela função create_farm
drop policy if exists "fazenda: membro lê" on public.farms;
create policy "fazenda: membro lê" on public.farms for select to authenticated
  using (id in (select public.my_farm_ids()));
drop policy if exists "fazenda: edita" on public.farms;
create policy "fazenda: edita" on public.farms for update to authenticated
  using (public.can_edit(id)) with check (public.can_edit(id));
drop policy if exists "fazenda: dono apaga" on public.farms;
create policy "fazenda: dono apaga" on public.farms for delete to authenticated
  using (public.my_role(id) = 'dono');

-- equipe: membro vê a equipe; só o dono convida, troca papel e remove
drop policy if exists "equipe: membro lê" on public.farm_members;
create policy "equipe: membro lê" on public.farm_members for select to authenticated
  using (farm_id in (select public.my_farm_ids()));
drop policy if exists "equipe: dono convida" on public.farm_members;
create policy "equipe: dono convida" on public.farm_members for insert to authenticated
  with check (public.my_role(farm_id) = 'dono');
drop policy if exists "equipe: dono edita" on public.farm_members;
create policy "equipe: dono edita" on public.farm_members for update to authenticated
  using (public.my_role(farm_id) = 'dono') with check (public.my_role(farm_id) = 'dono');
drop policy if exists "equipe: dono remove" on public.farm_members;
create policy "equipe: dono remove" on public.farm_members for delete to authenticated
  using (public.my_role(farm_id) = 'dono');

-- silos, cabos e pontos: membro lê; dono/funcionário editam
drop policy if exists "silos: membro lê" on public.silos;
create policy "silos: membro lê" on public.silos for select to authenticated
  using (farm_id in (select public.my_farm_ids()));
drop policy if exists "silos: edita" on public.silos;
create policy "silos: edita" on public.silos for all to authenticated
  using (public.can_edit(farm_id)) with check (public.can_edit(farm_id));

drop policy if exists "cabos: membro lê" on public.cables;
create policy "cabos: membro lê" on public.cables for select to authenticated
  using (exists (select 1 from public.silos s where s.id = silo_id and s.farm_id in (select public.my_farm_ids())));
drop policy if exists "cabos: edita" on public.cables;
create policy "cabos: edita" on public.cables for all to authenticated
  using (exists (select 1 from public.silos s where s.id = silo_id and public.can_edit(s.farm_id)))
  with check (exists (select 1 from public.silos s where s.id = silo_id and public.can_edit(s.farm_id)));

drop policy if exists "pontos: membro lê" on public.points;
create policy "pontos: membro lê" on public.points for select to authenticated
  using (exists (select 1 from public.silos s where s.id = silo_id and s.farm_id in (select public.my_farm_ids())));
drop policy if exists "pontos: edita" on public.points;
create policy "pontos: edita" on public.points for all to authenticated
  using (exists (select 1 from public.silos s where s.id = silo_id and public.can_edit(s.farm_id)))
  with check (exists (select 1 from public.silos s where s.id = silo_id and public.can_edit(s.farm_id)));

-- leituras: membro lê; ninguém grava pelo app (só a função ingest, com a chave de serviço)
drop policy if exists "leituras: membro lê" on public.readings;
create policy "leituras: membro lê" on public.readings for select to authenticated
  using (exists (select 1 from public.points p join public.silos s on s.id = p.silo_id
                  where p.id = point_id and s.farm_id in (select public.my_farm_ids())));
drop policy if exists "ar: membro lê" on public.air_readings;
create policy "ar: membro lê" on public.air_readings for select to authenticated
  using (exists (select 1 from public.silos s where s.id = silo_id and s.farm_id in (select public.my_farm_ids())));

-- central: membro lê; qualquer membro ativo (inclusive o técnico) edita
drop policy if exists "central: membro lê" on public.gateways;
create policy "central: membro lê" on public.gateways for select to authenticated
  using (farm_id in (select public.my_farm_ids()));
drop policy if exists "central: membro edita" on public.gateways;
create policy "central: membro edita" on public.gateways for all to authenticated
  using (public.my_role(farm_id) is not null) with check (public.my_role(farm_id) is not null);

-- configurações da fazenda: membro lê; dono/funcionário gravam; dono apaga
drop policy if exists "estado: membro lê" on public.farm_state;
create policy "estado: membro lê" on public.farm_state for select to authenticated
  using (farm_id in (select public.my_farm_ids()));
drop policy if exists "estado: grava" on public.farm_state;
create policy "estado: grava" on public.farm_state for insert to authenticated
  with check (public.can_edit(farm_id));
drop policy if exists "estado: atualiza" on public.farm_state;
create policy "estado: atualiza" on public.farm_state for update to authenticated
  using (public.can_edit(farm_id)) with check (public.can_edit(farm_id));
drop policy if exists "estado: dono apaga" on public.farm_state;
create policy "estado: dono apaga" on public.farm_state for delete to authenticated
  using (public.my_role(farm_id) = 'dono');

-- ---------- realtime: a plataforma recebe o que outra pessoa gravou e as leituras novas ----------
-- (a publicação supabase_realtime já existe em todo projeto Supabase; adicionar duas vezes dá erro)
do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['farm_state', 'gateways', 'farm_members', 'silos'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
