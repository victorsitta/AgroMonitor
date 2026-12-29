-- GERADO por scripts/db.mjs a partir de supabase/07_admin.sql. Edite o original e rode `npm run db:migrations`.

-- AgroMonitor · 07 · central de admin
-- Quem é admin é a gente (a AgroMonitor), por cima de todas as fazendas. Não é papel de fazenda:
-- é da plataforma. Roda depois do 01/03/04. Não cria nenhuma conta: o seu login sai do admin_bootstrap, no fim.
--
-- O que tem aqui:
--   • tabela admins + is_admin()
--   • a regra "admin_tudo" em cada tabela: o admin lê e mexe em tudo, mesmo sem ser membro
--   • as funções admin_* que a central de admin chama (visão geral, fazendas, centrais, e-mails, usuários…)
--   • admin_bootstrap(email, senha): cria (ou acha) a conta e faz dela admin. Só pelo SQL Editor.
-- Pode rodar de novo: tudo é "create or replace" / "if not exists".

-- ---------- quem é admin ----------
create table if not exists public.admins (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  created_at  timestamptz not null default now()
);
alter table public.admins enable row level security;
grant select on public.admins to authenticated;
grant all on public.admins to service_role;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- o admin passa por todas as regras ----------
-- (as tabelas continuam com as regras de membro; esta entra em paralelo, só para quem é admin)
do $$
declare
  t text;
begin
  foreach t in array array['farms','farm_members','silos','cables','points','readings','air_readings','gateways',
                           'farm_state','load_links','load_events','load_positions','email_log','alert_notices','admins']
  loop
    execute format('drop policy if exists admin_tudo on public.%I', t);
    execute format('create policy admin_tudo on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
-- avisos não abriam para o app: agora abrem, e a regra acima deixa passar só o admin.
-- leituras seguem só leitura até para o admin: quem grava é a central
grant select, delete on public.alert_notices to authenticated;

-- ---------- ajudantes ----------
create or replace function public.admin_check() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Só a central de admin da AgroMonitor pode fazer isso.' using errcode = '42501';
  end if;
end $$;

-- central em contato = falou nas últimas 2 horas
create or replace function public.gateway_online(p_last timestamptz) returns boolean
language sql stable as $$ select p_last is not null and p_last > now() - interval '2 hours' $$;

-- ---------- visão geral ----------
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v jsonb;
  v_cron boolean := false;
begin
  perform public.admin_check();
  if to_regclass('cron.job') is not null then
    execute 'select exists (select 1 from cron.job where active and jobname in (''agromonitor-simulacao'',''agromonitor-avisos-hora''))' into v_cron;
  end if;
  select jsonb_build_object(
    'farms',            (select count(*) from public.farms),
    'farms_demo',       (select count(*) from public.farms where demo),
    'users',            (select count(*) from auth.users),
    'admins',           (select count(*) from public.admins),
    'gateways_online',  (select count(*) from public.gateways where public.gateway_online(last_seen_at)),
    'gateways_offline', (select count(*) from public.gateways where not public.gateway_online(last_seen_at)),
    'alerts_open',      (select count(*) from public.alert_notices),
    'emails_24h',       (select count(*) from public.email_log where created_at > now() - interval '24 hours'),
    'emails_failed_7d', (select count(*) from public.email_log where status = 'erro' and created_at > now() - interval '7 days'),
    'readings_24h',     (select count(*) from public.readings where at > now() - interval '24 hours'),
    'loads_open',       (select count(*) from public.load_links where expires_at > now()),
    'cron_ok',          v_cron
  ) into v;
  return v;
end $$;

-- ---------- fazendas ----------
create or replace function public.admin_farms() returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', f.id, 'name', f.name, 'demo', f.demo, 'created_at', f.created_at,
    'owner_email', (select coalesce(u.email, m.invited_email) from public.farm_members m left join auth.users u on u.id = m.user_id
                     where m.farm_id = f.id and m.role = 'dono' order by m.created_at limit 1),
    'members',  (select count(*) from public.farm_members m where m.farm_id = f.id),
    'silos',    (select count(*) from public.silos s where s.farm_id = f.id),
    'gateway_name',      g.name,
    'gateway_last_seen', g.last_seen_at,
    'gateway_online',    public.gateway_online(g.last_seen_at),
    'alerts_open', (select count(*) from public.alert_notices a where a.farm_id = f.id),
    'emails_7d',   (select count(*) from public.email_log e where e.farm_id = f.id and e.created_at > now() - interval '7 days'),
    'readings_24h', (select count(*) from public.readings r join public.points p on p.id = r.point_id join public.silos s on s.id = p.silo_id
                      where s.farm_id = f.id and r.at > now() - interval '24 hours'),
    'last_reading_at', (select max(r.at) from public.readings r join public.points p on p.id = r.point_id join public.silos s on s.id = p.silo_id
                         where s.farm_id = f.id),
    'loads_open', (select count(*) from public.load_links l where l.farm_id = f.id and l.expires_at > now()),
    'state_updated_at', (select max(updated_at) from public.farm_state st where st.farm_id = f.id)
  )
  from public.farms f
  left join lateral (select * from public.gateways g where g.farm_id = f.id order by g.last_seen_at desc nulls last limit 1) g on true
  where public.is_admin()
  order by f.name;
$$;

create or replace function public.admin_farm(p_farm uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v jsonb;
begin
  perform public.admin_check();
  select jsonb_build_object(
    'farm', (select jsonb_build_object('id', f.id, 'name', f.name, 'city', f.city, 'state', f.state, 'demo', f.demo, 'created_at', f.created_at)
               from public.farms f where f.id = p_farm),
    'members', coalesce((select jsonb_agg(jsonb_build_object(
                  'id', m.id, 'user_id', m.user_id, 'email', coalesce(u.email, m.invited_email),
                  'name', coalesce(u.raw_user_meta_data->>'name', u.raw_user_meta_data->>'full_name'),
                  'role', m.role, 'status', m.status, 'created_at', m.created_at,
                  'last_sign_in_at', u.last_sign_in_at) order by m.role, m.created_at)
                 from public.farm_members m left join auth.users u on u.id = m.user_id where m.farm_id = p_farm), '[]'::jsonb),
    'silos', coalesce((select jsonb_agg(jsonb_build_object(
                  'id', s.id, 'code', s.code, 'name', s.name, 'grain', s.grain, 'capacity_t', s.capacity_t,
                  'height_m', s.height_m, 'diameter_m', s.diameter_m, 'device_key', s.device_key,
                  'cables', (select count(*) from public.cables c where c.silo_id = s.id),
                  'points', (select count(*) from public.points p where p.silo_id = s.id),
                  'last_reading_at', (select max(r.at) from public.readings r join public.points p on p.id = r.point_id where p.silo_id = s.id),
                  'max_temp', (select max(r.temp) from public.readings r join public.points p on p.id = r.point_id
                                where p.silo_id = s.id and r.at > now() - interval '3 hours')) order by s.code)
                 from public.silos s where s.farm_id = p_farm), '[]'::jsonb),
    'gateways', coalesce((select jsonb_agg(jsonb_build_object(
                  'id', g.id, 'name', g.name, 'last_seen_at', g.last_seen_at, 'battery', g.battery, 'signal', g.signal,
                  'firmware', g.firmware, 'online', public.gateway_online(g.last_seen_at)) order by g.created_at)
                 from public.gateways g where g.farm_id = p_farm), '[]'::jsonb),
    'alerts', coalesce((select jsonb_agg(jsonb_build_object('key', a.key, 'level', a.level, 'notified_at', a.notified_at) order by a.notified_at desc)
                 from public.alert_notices a where a.farm_id = p_farm), '[]'::jsonb),
    'emails', coalesce((select jsonb_agg(e order by (e->>'created_at') desc) from (
                 select jsonb_build_object('id', e.id, 'to', e.to_email, 'kind', e.template, 'subject', e.subject, 'status', e.status,
                                           'error', e.error, 'created_at', e.created_at) as e
                   from public.email_log e where e.farm_id = p_farm order by e.created_at desc limit 50) x), '[]'::jsonb),
    'links', coalesce((select jsonb_agg(jsonb_build_object('token', l.token, 'load_id', l.load_id, 'summary', concat_ws(' → ', l.summary->>'siloName', l.summary->>'buyer'),
                                                           'created_at', l.created_at, 'expires_at', l.expires_at) order by l.created_at desc)
                 from public.load_links l where l.farm_id = p_farm and l.expires_at > now()), '[]'::jsonb),
    'state', coalesce((select jsonb_agg(jsonb_build_object('key', st.key, 'version', st.version, 'updated_at', st.updated_at,
                                                           'size', length(st.data::text)) order by st.key)
                 from public.farm_state st where st.farm_id = p_farm), '[]'::jsonb)
  ) into v;
  if jsonb_typeof(v->'farm') is distinct from 'object' then
    raise exception 'Fazenda não encontrada.';
  end if;
  return v;
end $$;

-- ---------- centrais, e-mails, avisos ----------
create or replace function public.admin_gateways() returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', g.id, 'farm_id', g.farm_id, 'farm_name', f.name, 'name', g.name, 'last_seen_at', g.last_seen_at,
    'online', public.gateway_online(g.last_seen_at), 'battery', g.battery, 'signal', g.signal, 'firmware', g.firmware,
    'readings_24h', (select count(*) from public.readings r join public.points p on p.id = r.point_id join public.silos s on s.id = p.silo_id
                      where s.farm_id = g.farm_id and r.at > now() - interval '24 hours'))
  from public.gateways g join public.farms f on f.id = g.farm_id
  where public.is_admin()
  order by g.last_seen_at desc nulls last;
$$;

create or replace function public.admin_emails(p_limit int default 100) returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', e.id, 'farm_id', e.farm_id, 'farm_name', f.name, 'to', e.to_email, 'kind', e.template, 'subject', e.subject,
    'status', e.status, 'provider_id', e.provider_id, 'error', e.error, 'created_at', e.created_at)
  from public.email_log e left join public.farms f on f.id = e.farm_id
  where public.is_admin()
  order by e.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 1000));
$$;

create or replace function public.admin_alerts() returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('farm_id', a.farm_id, 'farm_name', f.name, 'key', a.key, 'level', a.level, 'notified_at', a.notified_at)
  from public.alert_notices a join public.farms f on f.id = a.farm_id
  where public.is_admin()
  order by a.notified_at desc;
$$;

-- ---------- usuários e admins ----------
create or replace function public.admin_users() returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', u.id, 'email', u.email, 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
    'confirmed', u.email_confirmed_at is not null,
    'name', coalesce(u.raw_user_meta_data->>'name', u.raw_user_meta_data->>'full_name'),
    'is_admin', exists (select 1 from public.admins a where a.user_id = u.id),
    'farms', coalesce((select jsonb_agg(jsonb_build_object('farm_id', m.farm_id, 'farm_name', f.name, 'role', m.role, 'status', m.status) order by f.name)
                        from public.farm_members m join public.farms f on f.id = m.farm_id where m.user_id = u.id), '[]'::jsonb))
  from auth.users u
  where public.is_admin()
  order by u.created_at desc;
$$;

create or replace function public.admin_admins() returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('user_id', a.user_id, 'email', a.email, 'created_at', a.created_at)
  from public.admins a where public.is_admin() order by a.created_at;
$$;

create or replace function public.admin_add(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
begin
  perform public.admin_check();
  select id into v_user from auth.users where lower(email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'Não existe conta com o e-mail %. A pessoa precisa criar a conta primeiro.', p_email;
  end if;
  insert into public.admins (user_id, email) values (v_user, lower(trim(p_email))) on conflict (user_id) do nothing;
end $$;

create or replace function public.admin_remove(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_check();
  if p_user = auth.uid() then
    raise exception 'Você não pode tirar o seu próprio acesso de admin.';
  end if;
  if (select count(*) from public.admins) <= 1 then
    raise exception 'Tem que sobrar pelo menos um admin.';
  end if;
  delete from public.admins where user_id = p_user;
end $$;

-- ---------- equipe de uma fazenda ----------
create or replace function public.admin_set_member(p_farm uuid, p_email text, p_role text, p_status text default 'ativo') returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
  v_email text := lower(trim(p_email));
begin
  perform public.admin_check();
  if p_role not in ('dono', 'funcionario', 'tecnico') then
    raise exception 'Papel inválido: use dono, funcionario ou tecnico.';
  end if;
  if not exists (select 1 from public.farms where id = p_farm) then
    raise exception 'Fazenda não encontrada.';
  end if;
  select id into v_user from auth.users where lower(email) = v_email;
  if v_user is not null and exists (select 1 from public.farm_members where farm_id = p_farm and user_id = v_user) then
    update public.farm_members set role = p_role, status = coalesce(p_status, 'ativo'), invited_email = v_email where farm_id = p_farm and user_id = v_user;
  elsif exists (select 1 from public.farm_members where farm_id = p_farm and user_id is null and lower(invited_email) = v_email) then
    update public.farm_members set role = p_role, status = case when v_user is null then 'convidado' else coalesce(p_status, 'ativo') end, user_id = v_user
     where farm_id = p_farm and user_id is null and lower(invited_email) = v_email;
  else
    insert into public.farm_members (farm_id, user_id, role, invited_email, status)
    values (p_farm, v_user, p_role, v_email, case when v_user is null then 'convidado' else coalesce(p_status, 'ativo') end);
  end if;
end $$;

create or replace function public.admin_remove_member(p_farm uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_check();
  delete from public.farm_members where farm_id = p_farm and (user_id = p_user or id = p_user);  -- convite ainda não tem conta: vai pelo id da linha
end $$;

-- ---------- fazendas: criar, renomear, exemplo, apagar ----------
create or replace function public.admin_create_farm(p_name text, p_owner_email text default null, p_demo boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_farm uuid;
begin
  perform public.admin_check();
  if coalesce(trim(p_name), '') = '' then
    raise exception 'Dê um nome para a fazenda.';
  end if;
  insert into public.farms (name, demo) values (trim(p_name), coalesce(p_demo, false)) returning id into v_farm;
  if coalesce(trim(p_owner_email), '') <> '' then
    perform public.admin_set_member(v_farm, p_owner_email, 'dono', 'ativo');
  end if;
  return v_farm;
end $$;

create or replace function public.admin_rename_farm(p_farm uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_check();
  if coalesce(trim(p_name), '') = '' then
    raise exception 'Dê um nome para a fazenda.';
  end if;
  update public.farms set name = trim(p_name) where id = p_farm;
end $$;

create or replace function public.admin_set_demo(p_farm uuid, p_demo boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_check();
  update public.farms set demo = coalesce(p_demo, false) where id = p_farm;
end $$;

create or replace function public.admin_delete_farm(p_farm uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_check();
  delete from public.farms where id = p_farm;   -- cascade leva silos, leituras, estado, links, e-mails…
end $$;

-- põe a Fazenda Santa Luzia de exemplo (silos, cargas, agenda…) NESSA fazenda; precisa do 02 e do 05 já rodados
create or replace function public.admin_seed_demo(p_farm uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_check();
  if to_regprocedure('public.seed_demo_state_farm(uuid)') is null then
    raise exception 'Os dados de exemplo (05_estado_de_exemplo.sql) ainda não foram colados.';
  end if;
  -- nunca por cima do trabalho de um cliente de verdade
  if exists (select 1 from public.farms where id = p_farm and not demo)
     and (exists (select 1 from public.silos where farm_id = p_farm) or exists (select 1 from public.farm_state where farm_id = p_farm)) then
    raise exception 'Esta fazenda já tem dados de verdade. O exemplo só entra em fazenda vazia ou de exemplo.';
  end if;
  -- a fazenda precisa dos silos de exemplo para o estado fazer sentido: copia da fazenda demo mais antiga se não tiver nenhum
  if not exists (select 1 from public.silos where farm_id = p_farm) then
    perform public.admin_copy_demo_silos(p_farm);
  end if;
  perform public.seed_demo_state_farm(p_farm);
  -- o nome que aparece é o da fazenda, não o do exemplo
  update public.farm_state st set data = jsonb_set(st.data, '{farm,name}', to_jsonb(f.name))
    from public.farms f where f.id = p_farm and st.farm_id = p_farm and st.key = 'settings';
  update public.load_links l set summary = jsonb_set(l.summary, '{farmName}', to_jsonb(f.name))
    from public.farms f where f.id = p_farm and l.farm_id = p_farm;
end $$;

-- copia silos, cabos, pontos e central da fazenda de exemplo mais antiga (sem leituras)
create or replace function public.admin_copy_demo_silos(p_farm uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_src uuid;
  s record;
  c record;
  v_silo uuid;
  v_cable uuid;
begin
  perform public.admin_check();
  select id into v_src from public.farms where demo and id <> p_farm and exists (select 1 from public.silos where farm_id = farms.id) order by created_at limit 1;
  if v_src is null then
    raise exception 'Não há fazenda de exemplo para copiar os silos.';
  end if;
  for s in select * from public.silos where farm_id = v_src order by code loop
    insert into public.silos (farm_id, code, name, grain, capacity_t, height_m, diameter_m)
    values (p_farm, s.code, s.name, s.grain, s.capacity_t, s.height_m, s.diameter_m) returning id into v_silo;
    for c in select * from public.cables where silo_id = s.id order by position loop
      insert into public.cables (silo_id, label, position) values (v_silo, c.label, c.position) returning id into v_cable;
      insert into public.points (silo_id, cable_id, height_m, code)
      select v_silo, v_cable, p.height_m, p.code from public.points p where p.cable_id = c.id order by p.height_m;
    end loop;
  end loop;
  if not exists (select 1 from public.gateways where farm_id = p_farm) then
    insert into public.gateways (farm_id, name, last_seen_at, battery, signal, firmware) values (p_farm, 'Central', now(), 90, -70, '1.4.2');
  end if;
end $$;

-- ---------- sistema ----------
create or replace function public.admin_simulate_tick() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_check();
  if to_regprocedure('public.simulate_tick()') is null then
    raise exception 'A simulação (06_simulacao.sql) ainda não foi colada.';
  end if;
  return public.simulate_tick();
end $$;

create or replace function public.admin_cron() returns setof jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_check();
  if to_regclass('cron.job') is null then
    return;
  end if;
  return query execute $q$
    select jsonb_build_object('jobid', j.jobid, 'jobname', j.jobname, 'schedule', j.schedule, 'active', j.active, 'command', j.command,
      'last_run_at', r.start_time, 'last_status', r.status, 'last_message', r.return_message)
    from cron.job j
    left join lateral (select * from cron.job_run_details d where d.jobid = j.jobid order by d.start_time desc limit 1) r on true
    order by j.jobname
  $q$;
end $$;

-- ---------- o seu login de admin (só pelo SQL Editor) ----------
-- Cria a conta já confirmada (ou acha a que existe e TROCA a senha) e faz dela admin.
-- No Supabase real: select public.admin_bootstrap('seu@email.com.br', 'sua-senha-forte');
create or replace function public.admin_bootstrap(p_email text, p_password text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(p_email));
  v_user  uuid;
begin
  if v_email !~ '^\S+@\S+\.\S+$' then
    raise exception 'E-mail inválido: %', p_email;
  end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'A senha precisa ter pelo menos 8 caracteres.';
  end if;
  select id into v_user from auth.users where lower(email) = v_email;
  if v_user is null then
    v_user := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, is_super_admin,
      created_at, updated_at, last_sign_in_at,
      confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
      phone_change, phone_change_token, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated', v_email,
      extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, false,
      now(), now(), null,
      '', '', '', '', '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_user, v_user::text, 'email',
            jsonb_build_object('sub', v_user::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
            null, now(), now());
    raise notice 'Conta de admin criada: %', v_email;
  else
    update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
                          email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now()
     where id = v_user;
    raise notice 'Conta % já existia: senha trocada.', v_email;
  end if;
  insert into public.admins (user_id, email) values (v_user, v_email) on conflict (user_id) do nothing;
  return v_user;
end $$;

-- ---------- permissões ----------
-- o Supabase dá execute a anon/authenticated em toda função nova; aqui cada uma recebe só o que deve
revoke all on function public.admin_check() from public, anon, authenticated;
revoke all on function public.admin_bootstrap(text, text) from public, anon, authenticated;
revoke all on function public.admin_copy_demo_silos(uuid) from public, anon, authenticated;
grant execute on function
  public.admin_overview(), public.admin_farms(), public.admin_farm(uuid), public.admin_gateways(), public.admin_emails(int),
  public.admin_alerts(), public.admin_users(), public.admin_admins(), public.admin_add(text), public.admin_remove(uuid),
  public.admin_set_member(uuid, text, text, text), public.admin_remove_member(uuid, uuid), public.admin_create_farm(text, text, boolean),
  public.admin_rename_farm(uuid, text), public.admin_set_demo(uuid, boolean), public.admin_delete_farm(uuid), public.admin_seed_demo(uuid),
  public.admin_simulate_tick(), public.admin_cron(), public.gateway_online(timestamptz)
  to authenticated;
revoke all on function
  public.admin_overview(), public.admin_farms(), public.admin_farm(uuid), public.admin_gateways(), public.admin_emails(int),
  public.admin_alerts(), public.admin_users(), public.admin_admins(), public.admin_add(text), public.admin_remove(uuid),
  public.admin_set_member(uuid, text, text, text), public.admin_remove_member(uuid, uuid), public.admin_create_farm(text, text, boolean),
  public.admin_rename_farm(uuid, text), public.admin_set_demo(uuid, boolean), public.admin_delete_farm(uuid), public.admin_seed_demo(uuid),
  public.admin_simulate_tick(), public.admin_cron()
  from public, anon;
