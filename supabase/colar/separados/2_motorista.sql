-- PASSO 2 de 7 · copiado de supabase/03_motorista.sql por scripts/colar.mjs em 2026-12-29. Edite o original.

do $$ begin
  if to_regclass('public.load_links') is not null then
    raise exception 'Este projeto já tem as tabelas do AgroMonitor (load_links). Nada foi mudado. Veja o LEIA-ME antes de rodar de novo.';
  end if;
end $$;

-- AgroMonitor: área do motorista (link da carga, etapas e posição do caminhão)
-- Rode depois do 01_schema.sql, no SQL Editor. Pode rodar de novo: apaga e recria só o que é daqui.
--
-- Desenho: cada carga ganha um link público (/carga/:token). O motorista não tem conta: a página
-- dele chama só funções `security definer` com o token, que valem como a senha da carga.
-- A equipe da fazenda lê tudo pela RLS normal (my_farm_ids) e recebe as novidades por realtime.

-- ---------- limpeza ----------
drop function if exists public.driver_position(text, double precision, double precision, double precision, double precision);
drop function if exists public.driver_event(text, text, double precision, double precision, text, text, numeric);
drop function if exists public.driver_undo(text);
drop function if exists public.driver_load(text);

-- ---------- tabelas ----------

-- o link de uma carga: `summary` é o que o motorista vê (fazenda, silo, destino, toneladas, veículo…)
-- gravado pela plataforma sempre que a carga muda, para a página do motorista não precisar ler farm_state
create table public.load_links (
  token       text primary key check (token ~ '^[A-Z0-9]{8,16}$'),
  farm_id     uuid not null references public.farms(id) on delete cascade,
  load_id     text not null,
  summary     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '14 days',
  unique (farm_id, load_id)
);
create index load_links_by_farm on public.load_links (farm_id, load_id);

-- cada etapa que o motorista (ou a fazenda) marcou
create table public.load_events (
  id         uuid primary key default gen_random_uuid(),
  farm_id    uuid not null references public.farms(id) on delete cascade,
  load_id    text not null,
  stage      text not null check (stage in ('a_caminho', 'carregando', 'saiu', 'na_estrada', 'chegando', 'entregue')),
  at         timestamptz not null default now(),
  lat        double precision,
  lon        double precision,
  note       text,
  ticket_no  text,
  net_t      numeric check (net_t is null or net_t > 0),
  created_at timestamptz not null default now()
);
create index load_events_by_load on public.load_events (farm_id, load_id, at);
-- o realtime manda a linha inteira ao apagar (desfazer), para a Expedição saber qual etapa saiu
alter table public.load_events replica identity full;

-- posição do caminhão enquanto a página do motorista está aberta (a cada ~30 s ou 200 m)
create table public.load_positions (
  id        bigserial primary key,
  farm_id   uuid not null references public.farms(id) on delete cascade,
  load_id   text not null,
  at        timestamptz not null default now(),
  lat       double precision not null,
  lon       double precision not null,
  speed     double precision,
  accuracy  double precision
);
create index load_positions_by_load on public.load_positions (farm_id, load_id, at);

-- ---------- funções do motorista (anon, só com o token) ----------

-- tudo o que a página do motorista precisa: resumo da carga, etapas e última posição; null se não existe ou venceu
create function public.driver_load(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_link public.load_links%rowtype;
begin
  select * into v_link from public.load_links where token = upper(trim(p_token));
  if not found or v_link.expires_at < now() then
    return null;
  end if;
  return jsonb_build_object(
    'token', v_link.token,
    'loadId', v_link.load_id,
    'summary', v_link.summary,
    'expiresAt', v_link.expires_at,
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', e.id, 'stage', e.stage, 'at', (extract(epoch from e.at) * 1000)::bigint,
               'lat', e.lat, 'lon', e.lon, 'note', e.note, 'ticketNo', e.ticket_no, 'netT', e.net_t) order by e.at)
        from public.load_events e
       where e.farm_id = v_link.farm_id and e.load_id = v_link.load_id), '[]'::jsonb),
    'position', (
      select jsonb_build_object('at', (extract(epoch from p.at) * 1000)::bigint, 'lat', p.lat, 'lon', p.lon, 'speed', p.speed, 'accuracy', p.accuracy)
        from public.load_positions p
       where p.farm_id = v_link.farm_id and p.load_id = v_link.load_id
       order by p.at desc limit 1)
  );
end $$;

-- o motorista marcou uma etapa; devolve a carga atualizada (o mesmo que driver_load)
create function public.driver_event(
  p_token text, p_stage text,
  p_lat double precision default null, p_lon double precision default null,
  p_note text default null, p_ticket_no text default null, p_net_t numeric default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_link public.load_links%rowtype;
begin
  select * into v_link from public.load_links where token = upper(trim(p_token));
  if not found or v_link.expires_at < now() then
    raise exception 'link não encontrado ou vencido';
  end if;
  if p_stage not in ('a_caminho', 'carregando', 'saiu', 'na_estrada', 'chegando', 'entregue') then
    raise exception 'etapa desconhecida';
  end if;
  if p_stage = 'entregue' and exists (select 1 from public.load_events e where e.farm_id = v_link.farm_id and e.load_id = v_link.load_id and e.stage = 'entregue') then
    raise exception 'entrega já confirmada';
  end if;
  insert into public.load_events (farm_id, load_id, stage, lat, lon, note, ticket_no, net_t)
  values (v_link.farm_id, v_link.load_id, p_stage, p_lat, p_lon, nullif(trim(coalesce(p_note, '')), ''), nullif(trim(coalesce(p_ticket_no, '')), ''), p_net_t);
  -- a entrega fecha o link em 2 dias: o motorista ainda consulta, mas não dura para sempre
  if p_stage = 'entregue' then
    update public.load_links set expires_at = least(expires_at, now() + interval '2 days') where token = v_link.token;
  end if;
  return public.driver_load(v_link.token);
end $$;

-- o motorista desfez a última etapa (a entrega confirmada não se desfaz por aqui)
create function public.driver_undo(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_link public.load_links%rowtype;
  v_last public.load_events%rowtype;
begin
  select * into v_link from public.load_links where token = upper(trim(p_token));
  if not found or v_link.expires_at < now() then
    raise exception 'link não encontrado ou vencido';
  end if;
  select * into v_last from public.load_events e
   where e.farm_id = v_link.farm_id and e.load_id = v_link.load_id
   order by e.at desc limit 1;
  if found and v_last.stage <> 'entregue' then
    delete from public.load_events where id = v_last.id;
  end if;
  return public.driver_load(v_link.token);
end $$;

-- posição do caminhão; ignora posições a menos de 15 s da anterior
create function public.driver_position(
  p_token text, p_lat double precision, p_lon double precision,
  p_speed double precision default null, p_accuracy double precision default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_link public.load_links%rowtype;
  v_last timestamptz;
begin
  select * into v_link from public.load_links where token = upper(trim(p_token));
  if not found or v_link.expires_at < now() then
    raise exception 'link não encontrado ou vencido';
  end if;
  if p_lat is null or p_lon is null or p_lat not between -90 and 90 or p_lon not between -180 and 180 then
    raise exception 'posição inválida';
  end if;
  select max(at) into v_last from public.load_positions where farm_id = v_link.farm_id and load_id = v_link.load_id;
  if v_last is not null and v_last > now() - interval '15 seconds' then
    return;
  end if;
  insert into public.load_positions (farm_id, load_id, lat, lon, speed, accuracy)
  values (v_link.farm_id, v_link.load_id, p_lat, p_lon, p_speed, p_accuracy);
end $$;

-- ---------- permissões ----------
alter table public.load_links     enable row level security;
alter table public.load_events    enable row level security;
alter table public.load_positions enable row level security;

grant select, insert, update, delete on public.load_links, public.load_events, public.load_positions to authenticated;
grant usage, select on sequence public.load_positions_id_seq to authenticated;
grant all on public.load_links, public.load_events, public.load_positions to service_role;
grant usage, select on sequence public.load_positions_id_seq to service_role;
-- o motorista (sem conta) só passa pelas funções
grant execute on function public.driver_load(text) to anon, authenticated;
grant execute on function public.driver_event(text, text, double precision, double precision, text, text, numeric) to anon, authenticated;
grant execute on function public.driver_undo(text) to anon, authenticated;
grant execute on function public.driver_position(text, double precision, double precision, double precision, double precision) to anon, authenticated;

-- links: membro lê; dono/funcionário criam, trocam e apagam
create policy "link: membro lê" on public.load_links for select to authenticated
  using (farm_id in (select public.my_farm_ids()));
create policy "link: edita" on public.load_links for all to authenticated
  using (public.can_edit(farm_id)) with check (public.can_edit(farm_id));

-- etapas: membro lê; dono/funcionário gravam e apagam (desfazer)
create policy "etapas: membro lê" on public.load_events for select to authenticated
  using (farm_id in (select public.my_farm_ids()));
create policy "etapas: edita" on public.load_events for all to authenticated
  using (public.can_edit(farm_id)) with check (public.can_edit(farm_id));

-- posições: membro lê; dono/funcionário apagam (limpar trajeto); gravar é só pelo motorista
create policy "posições: membro lê" on public.load_positions for select to authenticated
  using (farm_id in (select public.my_farm_ids()));
create policy "posições: edita" on public.load_positions for all to authenticated
  using (public.can_edit(farm_id)) with check (public.can_edit(farm_id));

-- ---------- realtime: a Expedição vê o caminhão andar sem recarregar ----------
alter publication supabase_realtime add table public.load_events, public.load_positions;
