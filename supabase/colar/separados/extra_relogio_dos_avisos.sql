-- Pode rodar quantas vezes quiser: só agenda (ou reagenda) o relógio dos avisos. Não apaga nada.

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
