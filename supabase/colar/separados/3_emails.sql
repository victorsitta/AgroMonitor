-- PASSO 3 de 8 · copiado de supabase/04_emails.sql por scripts/colar.mjs em 2026-12-29. Edite o original.

do $$ begin
  if to_regclass('public.email_log') is not null then
    raise exception 'Este projeto já tem as tabelas do AgroMonitor (email_log). Nada foi mudado. Veja o LEIA-ME antes de rodar de novo.';
  end if;
end $$;

-- AgroMonitor: e-mails da plataforma (registro dos envios e o relógio dos avisos)
-- Rode depois do 01_schema.sql. Pode rodar de novo: apaga e recria só o que é daqui.
--
-- Desenho: cada e-mail que a plataforma manda (ou simula, sem RESEND_API_KEY) vira uma linha em
-- email_log; a tela Configurações › E-mails lê daqui. alert_notices guarda quais avisos já foram
-- avisados por e-mail, para o relógio (função notify) não repetir. O relógio roda de hora em hora
-- pelo pg_cron + pg_net e chama a função edge `notify`, que manda os avisos novos e, na hora
-- configurada pela fazenda, o resumo diário.

-- ---------- limpeza ----------

-- ---------- tabelas ----------

-- um e-mail mandado (ou simulado) em nome da fazenda
create table public.email_log (
  id           uuid primary key default gen_random_uuid(),
  farm_id      uuid references public.farms(id) on delete cascade,
  to_email     text,
  template     text,
  subject      text,
  status       text check (status in ('enviado', 'simulado', 'erro')),
  -- id devolvido pelo provedor (Resend), para rastrear
  provider_id  text,
  error        text,
  created_at   timestamptz default now()
);
create index email_log_by_farm on public.email_log (farm_id, created_at desc);

-- avisos já mandados por e-mail pelo relógio: a chave é a do aviso no app ("silo-d/geral")
create table public.alert_notices (
  farm_id      uuid not null references public.farms(id) on delete cascade,
  key          text not null,
  level        text not null check (level in ('atencao', 'critico')),
  notified_at  timestamptz not null default now(),
  primary key (farm_id, key)
);

-- ---------- permissões ----------
alter table public.email_log     enable row level security;
alter table public.alert_notices enable row level security;

-- membro lê o que a fazenda mandou; só o servidor (chave de serviço) grava
grant select on public.email_log to authenticated;
grant all on public.email_log, public.alert_notices to service_role;

create policy "e-mails: membro lê" on public.email_log for select to authenticated
  using (farm_id in (select public.my_farm_ids()));

-- alert_notices: só o servidor; nenhuma política para authenticated = ninguém do app lê ou grava

-- ---------- o relógio: pg_cron + pg_net chamam a função edge `notify` de hora em hora ----------
-- Só roda se as extensões existirem (no Supabase hospedado: Database › Extensions, ligue pg_cron e
-- pg_net) e se os segredos estiverem no Vault (Project Settings › Vault):
--   project_url       = https://<ref>.supabase.co
--   service_role_key  = a chave de serviço do projeto
-- No banco local (supabase start) nada disso existe e o bloco só avisa; os e-mails continuam
-- funcionando pela função send-email, chamada pela plataforma.
do $$
declare
  v_url  text;
  v_key  text;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') or not exists (select 1 from pg_extension where extname = 'pg_net') then
    raise notice 'pg_cron/pg_net não estão ligados: o relógio dos avisos não foi agendado (ligue as extensões e rode este arquivo de novo).';
    return;
  end if;

  begin
    select decrypted_secret into v_url from vault.decrypted_secrets where name = 'project_url' limit 1;
    select decrypted_secret into v_key from vault.decrypted_secrets where name = 'service_role_key' limit 1;
  exception when others then
    v_url := null;
    v_key := null;
  end;

  if v_url is null or v_key is null then
    raise notice 'Faltam os segredos project_url e service_role_key no Vault: o relógio dos avisos não foi agendado.';
    return;
  end if;

  -- apaga o agendamento antigo, se houver, e cria de novo
  perform cron.unschedule(jobid) from cron.job where jobname = 'agromonitor-avisos-hora';
  perform cron.schedule(
    'agromonitor-avisos-hora',
    '5 * * * *',  -- todo começo de hora (5 min depois, para as leituras da hora cheia já terem chegado)
    format(
      $job$
        select net.http_post(
          url     := %L,
          headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || %L),
          body    := '{"job":"hora"}'::jsonb,
          timeout_milliseconds := 60000
        );
      $job$,
      rtrim(v_url, '/') || '/functions/v1/notify',
      v_key
    )
  );
  raise notice 'Relógio dos avisos agendado: a função notify roda de hora em hora.';
end $$;
