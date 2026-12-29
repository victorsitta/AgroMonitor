-- AgroMonitor: tabelas, permissões, RLS e alertas automáticos
create table public.silos (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null,
  grain       text not null check (grain in ('feijao','trigo','milho','soja','arroz','cafe')),
  capacity    numeric not null check (capacity > 0),
  filled      numeric not null default 0 check (filled >= 0),
  device_key  uuid not null default gen_random_uuid(), -- chave que o ESP32 envia
  created_at  timestamptz not null default now(),
  unique (owner_id, name)
);

create table public.sensors (
  id          uuid primary key default gen_random_uuid(),
  silo_id     uuid not null references public.silos(id) on delete cascade,
  code        text not null,
  name        text not null,
  type        text not null check (type in ('temperature','humidity','quality')),
  location    text,
  status      text not null default 'inactive' check (status in ('active','inactive','alert')),
  battery     int check (battery between 0 and 100),
  last_value  numeric,
  last_update timestamptz,
  unique (silo_id, code)
);

create table public.readings (
  id          bigint generated always as identity primary key,
  sensor_id   uuid not null references public.sensors(id) on delete cascade,
  value       numeric not null,
  created_at  timestamptz not null default now()
);
create index on public.readings (sensor_id, created_at desc);

create table public.alerts (
  id          uuid primary key default gen_random_uuid(),
  sensor_id   uuid not null references public.sensors(id) on delete cascade,
  title       text not null,
  description text not null,
  severity    text not null check (severity in ('critical','warning','info')),
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);
create index on public.alerts (sensor_id, created_at desc);

alter table public.silos    enable row level security;
alter table public.sensors  enable row level security;
alter table public.readings enable row level security;
alter table public.alerts   enable row level security;

revoke all on public.silos, public.sensors, public.readings, public.alerts from anon, authenticated;
grant select, insert, update, delete on public.silos, public.sensors to authenticated;
grant select on public.readings, public.alerts to authenticated;
grant update (read) on public.alerts to authenticated;
grant all on public.silos, public.sensors, public.readings, public.alerts to service_role;

create policy "dono do silo" on public.silos for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "sensores do dono" on public.sensors for all to authenticated
  using (exists (select 1 from public.silos s where s.id = silo_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.silos s where s.id = silo_id and s.owner_id = auth.uid()));

-- A RLS de sensors já filtra pelo dono
create policy "leituras do dono" on public.readings for select to authenticated
  using (exists (select 1 from public.sensors s where s.id = sensor_id));
create policy "alertas do dono" on public.alerts for select to authenticated
  using (exists (select 1 from public.sensors s where s.id = sensor_id));
create policy "marcar alerta lido" on public.alerts for update to authenticated
  using (exists (select 1 from public.sensors s where s.id = sensor_id))
  with check (exists (select 1 from public.sensors s where s.id = sensor_id));

-- A cada leitura: atualiza o sensor e abre alerta se passar do limite
create function public.on_reading() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  s public.sensors;
  v_title text;
  v_desc text;
  v_sev text;
begin
  select * into s from public.sensors where id = new.sensor_id;

  if s.type = 'temperature' and new.value > 30 then
    v_title := 'Temperatura Elevada'; v_sev := 'critical';
    v_desc := s.name || ' registrou ' || new.value || ' °C (limite 30 °C).';
  elsif s.type = 'humidity' and new.value > 15 then
    v_title := 'Umidade Alta'; v_sev := 'warning';
    v_desc := s.name || ' registrou ' || new.value || '% (limite 15%).';
  elsif s.type = 'quality' and new.value < 90 then
    v_title := 'Qualidade em Declínio'; v_sev := 'warning';
    v_desc := s.name || ' registrou ' || new.value || '% (mínimo 90%).';
  end if;

  update public.sensors
     set last_value = new.value,
         last_update = new.created_at,
         status = case when v_title is null then 'active' else 'alert' end
   where id = s.id;

  -- não repete o alerta enquanto houver um igual sem ler
  if v_title is not null and not exists (
       select 1 from public.alerts a where a.sensor_id = s.id and a.title = v_title and not a.read) then
    insert into public.alerts (sensor_id, title, description, severity)
    values (s.id, v_title, v_desc, v_sev);
  end if;
  return new;
end $$;

create trigger readings_after_insert after insert on public.readings
  for each row execute function public.on_reading();
