-- GERADO por scripts/db.mjs a partir de supabase/02_dados_de_exemplo.sql, supabase/05_estado_de_exemplo.sql, supabase/08_admin_local_de_exemplo.sql. Edite o original e rode `npm run db:migrations`.
-- Roda depois das migrações em `supabase db reset` (config.toml › [db.seed]).

-- Dados de exemplo (a "Fazenda Santa Luzia"). No banco local vira o seed: `npm run db:start` ou
-- `npm run db:reset` já rodam isto depois do esquema. Na nuvem, rode no SQL Editor DEPOIS do 01_schema.sql.
--
-- O que cria:
--   • a conta de exemplo demo@exemplo.com / agromonitor123 (se não existir), já confirmada, para entrar
--     sem cadastro. Troque v_email pelo seu e-mail para pôr a fazenda na SUA conta (se a conta já existe,
--     ela é só reaproveitada e a senha não muda). NA NUVEM, não deixe a conta demo com esta senha.
--   • a fazenda com os 6 silos do exemplo (silo-a … silo-f, os mesmos ids da plataforma), cabos, pontos
--     a cada 2 m desde 1 m, a central e 3 dias de leituras de hora em hora + 24 h de ar.
--   • chaves da central (device_key) fixas por silo, para o simulador (npm run db:simular:central) e para testes:
--     silo-a = a0000000-0000-4000-8000-00000000000a … silo-f = …00f.
--   • a fazenda fica marcada demo = true: a simulação dentro do banco (06_simulacao.sql) só roda nela.
-- O resto do exemplo (configurações, estoque, cargas, agenda, diário…) vem no 05_estado_de_exemplo.sql.
-- Pode rodar de novo: se a fazenda já existe para essa conta, não faz nada.
do $$
declare
  v_email     text := 'demo@exemplo.com';
  v_password  text := 'agromonitor123';
  v_farm_name text := 'Fazenda Santa Luzia';
  v_user   uuid;
  v_farm   uuid;
  v_silo   uuid;
  v_cable  uuid;
  v_point  uuid;
  s        record;
  c        int;
  h        numeric;
  g        int;
  v_labels text[];
begin
  -- 1) a conta: reaproveita se existe; senão cria já confirmada (como o Supabase cria pela API)
  select id into v_user from auth.users where lower(email) = lower(v_email);
  if v_user is null then
    v_user := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, is_super_admin,
      created_at, updated_at, last_sign_in_at,
      confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
      phone_change, phone_change_token, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated', lower(v_email),
      extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, false,
      now(), now(), null,
      '', '', '', '', '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_user, v_user::text, 'email',
            jsonb_build_object('sub', v_user::text, 'email', lower(v_email), 'email_verified', true, 'phone_verified', false),
            null, now(), now());
    raise notice 'Conta de exemplo criada: % (senha: %)', v_email, v_password;
  end if;

  -- 2) a fazenda, uma vez só
  select f.id into v_farm
    from public.farms f
    join public.farm_members m on m.farm_id = f.id
   where f.name = v_farm_name and m.user_id = v_user
   limit 1;
  if v_farm is not null then
    raise notice 'A fazenda "%" já existe para %: nada a fazer.', v_farm_name, v_email;
    return;
  end if;

  insert into public.farms (name, city, state, demo) values (v_farm_name, 'Ribeirão Preto', 'SP', true) returning id into v_farm;
  insert into public.farm_members (farm_id, user_id, role, invited_email, status) values (v_farm, v_user, 'dono', lower(v_email), 'ativo');
  -- convites de exemplo (viram membros quando essas pessoas criarem conta com o mesmo e-mail)
  insert into public.farm_members (farm_id, role, invited_email, status) values
    (v_farm, 'funcionario', 'carlos.mendes@fazenda.com.br', 'convidado'),
    (v_farm, 'tecnico', 'tecnico@agromonitor.com.br', 'convidado');
  insert into public.gateways (farm_id, name, last_seen_at, battery, signal, firmware)
  values (v_farm, 'Central', now() - interval '12 minutes', 88, -72, '1.4.2');

  for s in
    select * from (values
      ('silo-a', 'Silo A', 'Feijão', 500,  12, 8,  3, 24.5, 'a0000000-0000-4000-8000-00000000000a'::uuid),
      ('silo-b', 'Silo B', 'Trigo',  1000, 16, 10, 5, 22.8, 'a0000000-0000-4000-8000-00000000000b'::uuid),
      ('silo-c', 'Silo C', 'Milho',  800,  14, 10, 5, 26.3, 'a0000000-0000-4000-8000-00000000000c'::uuid),
      ('silo-d', 'Silo D', 'Café',   300,  10, 7,  3, 32.1, 'a0000000-0000-4000-8000-00000000000d'::uuid),
      ('silo-e', 'Silo E', 'Soja',   1200, 18, 12, 5, 23.1, 'a0000000-0000-4000-8000-00000000000e'::uuid),
      ('silo-f', 'Silo F', 'Arroz',  400,  12, 8,  3, 25.0, 'a0000000-0000-4000-8000-00000000000f'::uuid)
    ) as v(code, name, grain, capacity_t, height_m, diameter_m, cables, peak, device_key)
  loop
    insert into public.silos (farm_id, code, name, grain, capacity_t, height_m, diameter_m, device_key)
    values (v_farm, s.code, s.name, s.grain, s.capacity_t, s.height_m, s.diameter_m, s.device_key) returning id into v_silo;

    v_labels := case s.cables when 1 then array['Centro'] when 3 then array['Oeste', 'Centro', 'Leste']
                else array['Oeste', 'Norte', 'Centro', 'Sul', 'Leste'] end;

    for c in 1 .. s.cables loop
      insert into public.cables (silo_id, label, position) values (v_silo, v_labels[c], c - 1) returning id into v_cable;
      h := 1;
      while h < s.height_m loop
        -- código que a central envia: letra do silo, cabo e ponto ("A-C1-P3")
        insert into public.points (silo_id, cable_id, height_m, code)
        values (v_silo, v_cable, h, upper(right(s.code, 1)) || '-C' || c || '-P' || ((h - 1) / 2 + 1)::int)
        returning id into v_point;

        -- 3 dias de leituras de hora em hora, perto do pico do silo com um pouco de ruído
        for g in reverse 71 .. 0 loop
          insert into public.readings (point_id, at, temp, co2, moisture)
          values (v_point, now() - (g * interval '1 hour') - interval '12 minutes',
                  round((s.peak - 1.5 - random() * 1.2 + (case when c = 2 and h = 7 then 1.5 else 0 end))::numeric, 1),
                  round((430 + random() * 80)::numeric),
                  round((12.5 + random() * 1.5)::numeric, 1));
        end loop;
        h := h + 2;
      end loop;
    end loop;

    -- ar do silo nas últimas 24 h
    for g in reverse 23 .. 0 loop
      insert into public.air_readings (silo_id, at, co2, temp_in, humidity_in, temp_out)
      values (v_silo, now() - (g * interval '1 hour') - interval '12 minutes',
              round((450 + random() * 60)::numeric), round((24 + random() * 3)::numeric, 1),
              round((58 + random() * 8)::numeric), round((21 + random() * 8)::numeric, 1));
    end loop;
  end loop;

  raise notice 'Fazenda "%" criada (%). Entre com % e veja em Configurações › Conexão a chave de cada silo.', v_farm_name, v_farm, v_email;
end $$;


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
  if exists (select 1 from public.load_links where farm_id <> v_farm and token in ('MLIMA1046X', 'JSOUZ1047X', 'RALVE1048X', 'EPERE1049X', 'ARAMO1050X', 'SEMMT1051X', 'MLIMA1052X')) then
    v_sfx := upper(left(replace(v_farm::text, '-', ''), 6));
  end if;
  update public.farms set demo = true where id = v_farm;

  -- ---------- um documento por tela (o que o navegador guardava) ----------
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'journal', public.seed_relative($j$[{"id":"j1","at":"__MS-93599000__","siloId":"silo-c","kind":"equipamento","text":"Sensor do cabo Oeste, 3 m, parou de enviar","by":"Sistema"},{"id":"j2","at":"__MS-107999000__","siloId":"silo-e","kind":"carga","text":"Carga C-1045 entregue: 13,88 t para Cooperativa Vale Verde","by":"Carlos Mendes"},{"id":"j3","at":"__MS-122399000__","siloId":"silo-c","kind":"carga","text":"Carga C-1044 entregue: 36,68 t para Cerealista Boa Safra","by":"Carlos Mendes"},{"id":"j4","at":"__MS-158399000__","siloId":"silo-a","kind":"alerta","text":"Aviso \"Grão esquentando\" resolvido: voltou a 24 °C depois da aeração","by":"Você"},{"id":"j5","at":"__MS-230399000__","siloId":"silo-a","kind":"aeracao","text":"Aeração desligada","by":"Carlos Mendes"},{"id":"j6","at":"__MS-259199000__","siloId":"silo-a","kind":"aeracao","text":"Aeração ligada: ar de fora a 17 °C","by":"Carlos Mendes"},{"id":"j7","at":"__MS-345599000__","siloId":"silo-a","kind":"alerta","text":"Aviso aberto: grão esquentando no cabo Centro, 7 m","by":"Sistema"},{"id":"j8","at":"__MS-431999000__","siloId":"silo-d","kind":"alerta","text":"Aviso aberto: temperatura subindo no cabo Centro, 3 m","by":"Sistema"},{"id":"j9","at":"__MS-604799000__","kind":"evento","text":"Vistoria semanal feita: sem cheiro, sem crosta","by":"Carlos Mendes"},{"id":"j10","at":"__MS-863999000__","siloId":"silo-f","kind":"alerta","text":"Aviso \"Grão esquentando\" resolvido depois de 8 h de aeração","by":"Você"},{"id":"j11","at":"__MS-1295999000__","siloId":"silo-f","kind":"evento","text":"Fim da carência do expurgo: silo liberado","by":"Sistema"}]$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'settings', public.seed_relative($j${"farm":{"name":"Fazenda Santa Luzia","city":"Ribeirão Preto","state":"SP"},"gasLimits":{"co2Attention":1500,"co2Critical":3000},"contacts":[{"id":"c1","name":"Você","role":"Dono","phone":"(00) 90000-0001","channels":["whatsapp","ligacao"],"hours":"sempre"},{"id":"c2","name":"Carlos Mendes","role":"Operador","phone":"(00) 90000-0002","channels":["whatsapp","sms"],"hours":"sempre"},{"id":"c3","name":"Helena Prado","role":"Agrônoma responsável","phone":"(00) 90000-0003","channels":["whatsapp","email"],"hours":"dia"}],"limits":{"Soja":{"attention":25,"critical":35},"Milho":{"attention":25,"critical":35},"Trigo":{"attention":25,"critical":35},"Feijão":{"attention":25,"critical":35},"Arroz":{"attention":25,"critical":35},"Café":{"attention":25,"critical":35}},"connection":{"network":"4G","intervalMin":60,"keepDays":30},"notify":{"dailySummary":true,"dailyAt":"07:00","attentionAtNight":false,"sound":true}}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'emailSettings', public.seed_relative($j${"alerts":true,"dailySummary":true,"dailyHour":7,"to":[]}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'silos', public.seed_relative($j${"silo-a":{"state":"armazenando","level":11,"aerating":false,"care":{}},"silo-b":{"state":"armazenando","level":13,"aerating":false,"care":{}},"silo-c":{"state":"armazenando","level":10.5,"aerating":false,"care":{}},"silo-d":{"state":"armazenando","level":6,"aerating":false,"care":{}},"silo-e":{"state":"armazenando","level":14.5,"aerating":false,"care":{}},"silo-f":{"state":"armazenando","level":10,"aerating":false,"care":{}}}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'silo-specs', public.seed_relative($j${}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'stock', public.seed_relative($j${"lots":[{"siloId":"silo-a","label":"Lote A-01","season":"2025/26","origin":"Talhões 7 e 8","entryDay":"__DIA-95__","moistureIn":13.8,"impurityIn":1.4},{"siloId":"silo-b","label":"Lote B-01","season":"2025/26","origin":"Talhões 1 a 4","entryDay":"__DIA-48__","moistureIn":12.6,"impurityIn":1.1},{"siloId":"silo-c","label":"Lote C-01","season":"2025/26","origin":"Talhões 5 e 6","entryDay":"__DIA-150__","moistureIn":14.2,"impurityIn":1.6},{"siloId":"silo-d","label":"Lote D-01","season":"2025/26","origin":"Lavoura do morro","entryDay":"__DIA-120__","moistureIn":11.8,"impurityIn":0.9},{"siloId":"silo-e","label":"Lote E-01","season":"2025/26","origin":"Talhões 9 a 14","entryDay":"__DIA-280__","moistureIn":13.5,"impurityIn":1.2},{"siloId":"silo-f","label":"Lote F-01","season":"2025/26","origin":"Várzea","entryDay":"__DIA-240__","moistureIn":12.9,"impurityIn":1.3}],"movements":[{"id":"S-1045","at":"__MS-154799000__","type":"saida","siloId":"silo-e","tons":13.88,"moisture":13.3,"impurity":1,"ticket":"48252","loadId":"C-1045","note":"Carga C-1045"},{"id":"S-1044","at":"__MS-165599000__","type":"saida","siloId":"silo-c","tons":36.68,"moisture":13.9,"impurity":0.8,"ticket":"48251","loadId":"C-1044","note":"Carga C-1044"},{"id":"S-1043","at":"__MS-331199000__","type":"saida","siloId":"silo-e","tons":47.81,"moisture":13.4,"impurity":1.2,"ticket":"48230","loadId":"C-1043","note":"Carga C-1043"},{"id":"S-1042","at":"__MS-493199000__","type":"saida","siloId":"silo-e","tons":29.92,"moisture":13.1,"impurity":1,"ticket":"48212","loadId":"C-1042","note":"Carga C-1042"},{"id":"S-1041","at":"__MS-507599000__","type":"saida","siloId":"silo-e","tons":36.92,"moisture":13.2,"impurity":1.1,"ticket":"48211","loadId":"C-1041","note":"Carga C-1041"},{"id":"E-963","at":"__MS-3502799000__","type":"entrada","siloId":"silo-b","tons":47.3,"moisture":13.2,"impurity":1.1,"plate":"PQR3S55"},{"id":"E-962","at":"__MS-3506399000__","type":"entrada","siloId":"silo-b","tons":28.9,"moisture":12.4,"impurity":0.8,"plate":"LMN9K77"},{"id":"E-961","at":"__MS-3596399000__","type":"entrada","siloId":"silo-b","tons":36.1,"moisture":12.1,"impurity":0.9,"plate":"QXD7H44"},{"id":"E-960","at":"__MS-3599999000__","type":"entrada","siloId":"silo-b","tons":33,"moisture":12.9,"impurity":1.3,"plate":"BRA2E19"},{"id":"E-959","at":"__MS-3603599000__","type":"entrada","siloId":"silo-b","tons":29.9,"moisture":13.1,"impurity":1.4,"plate":"PQR3S55"},{"id":"E-957","at":"__MS-3664799000__","type":"entrada","siloId":"silo-b","tons":34,"moisture":12.2,"impurity":0.8,"plate":"QXD7H44"},{"id":"E-956","at":"__MS-3668399000__","type":"entrada","siloId":"silo-b","tons":31,"moisture":13.1,"impurity":1,"plate":"BRA2E19"},{"id":"E-958","at":"__MS-3693599000__","type":"entrada","siloId":"silo-b","tons":37.1,"moisture":12.2,"impurity":1.1,"plate":"LMN9K77"},{"id":"E-955","at":"__MS-3758399000__","type":"entrada","siloId":"silo-b","tons":38.2,"moisture":12.8,"impurity":1.3,"plate":"PQR3S55"},{"id":"E-954","at":"__MS-3761999000__","type":"entrada","siloId":"silo-b","tons":35.1,"moisture":12,"impurity":1.3,"plate":"LMN9K77"},{"id":"E-953","at":"__MS-3851999000__","type":"entrada","siloId":"silo-b","tons":32,"moisture":12.5,"impurity":1,"plate":"QXD7H44"},{"id":"E-952","at":"__MS-3855599000__","type":"entrada","siloId":"silo-b","tons":28.9,"moisture":13.2,"impurity":0.8,"plate":"BRA2E19"},{"id":"E-951","at":"__MS-3859199000__","type":"entrada","siloId":"silo-b","tons":36.1,"moisture":12.5,"impurity":1.1,"plate":"PQR3S55"},{"id":"E-948","at":"__MS-3923999000__","type":"entrada","siloId":"silo-b","tons":37.1,"moisture":13.1,"impurity":0.9,"plate":"BRA2E19"},{"id":"E-950","at":"__MS-3949199000__","type":"entrada","siloId":"silo-b","tons":33,"moisture":12,"impurity":1.4,"plate":"LMN9K77"},{"id":"E-949","at":"__MS-3952799000__","type":"entrada","siloId":"silo-b","tons":29.9,"moisture":12.8,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-947","at":"__MS-4013999000__","type":"entrada","siloId":"silo-b","tons":34,"moisture":12.2,"impurity":0.8,"plate":"PQR3S55"},{"id":"E-946","at":"__MS-4017599000__","type":"entrada","siloId":"silo-b","tons":31,"moisture":12.2,"impurity":1.1,"plate":"LMN9K77"},{"id":"E-945","at":"__MS-4107599000__","type":"entrada","siloId":"silo-b","tons":38.2,"moisture":13.1,"impurity":1.4,"plate":"QXD7H44"},{"id":"E-944","at":"__MS-4111199000__","type":"entrada","siloId":"silo-b","tons":35.1,"moisture":12.9,"impurity":1.2,"plate":"BRA2E19"},{"id":"E-943","at":"__MS-4114799000__","type":"entrada","siloId":"silo-b","tons":32,"moisture":12,"impurity":0.9,"plate":"PQR3S55"},{"id":"E-942","at":"__MS-4204799000__","type":"entrada","siloId":"silo-b","tons":28.9,"moisture":12.4,"impurity":0.8,"plate":"LMN9K77"},{"id":"E-941","at":"__MS-4208399000__","type":"entrada","siloId":"silo-b","tons":36.1,"moisture":13.2,"impurity":1.2,"plate":"QXD7H44"},{"id":"E-940","at":"__MS-4211999000__","type":"entrada","siloId":"silo-b","tons":33,"moisture":12.6,"impurity":1.4,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-913","at":"__MS-7567199000__","type":"entrada","siloId":"silo-a","tons":41.9,"moisture":13.7,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-912","at":"__MS-7657199000__","type":"entrada","siloId":"silo-a","tons":30.9,"moisture":14.4,"impurity":1.1,"plate":"BRA2E19"},{"id":"E-911","at":"__MS-7660799000__","type":"entrada","siloId":"silo-a","tons":27.9,"moisture":13.7,"impurity":1.4,"plate":"PQR3S55"},{"id":"E-910","at":"__MS-7750799000__","type":"entrada","siloId":"silo-a","tons":34.9,"moisture":13.2,"impurity":1.7,"plate":"LMN9K77"},{"id":"E-908","at":"__MS-7811999000__","type":"entrada","siloId":"silo-a","tons":28.9,"moisture":14.3,"impurity":1.2,"plate":"BRA2E19"},{"id":"E-909","at":"__MS-7840799000__","type":"entrada","siloId":"silo-a","tons":31.9,"moisture":14,"impurity":1.6,"plate":"QXD7H44"},{"id":"E-907","at":"__MS-7901999000__","type":"entrada","siloId":"silo-a","tons":35.8,"moisture":13.4,"impurity":1.1,"plate":"PQR3S55"},{"id":"E-906","at":"__MS-7991999000__","type":"entrada","siloId":"silo-a","tons":32.9,"moisture":13.4,"impurity":1.4,"plate":"LMN9K77"},{"id":"E-905","at":"__MS-7995599000__","type":"entrada","siloId":"silo-a","tons":29.9,"moisture":14.3,"impurity":1.7,"plate":"QXD7H44"},{"id":"E-904","at":"__MS-8085599000__","type":"entrada","siloId":"silo-a","tons":36.8,"moisture":14.1,"impurity":1.5,"plate":"BRA2E19"},{"id":"E-903","at":"__MS-8175599000__","type":"entrada","siloId":"silo-a","tons":33.9,"moisture":13.2,"impurity":1.2,"plate":"PQR3S55"},{"id":"E-902","at":"__MS-8179199000__","type":"entrada","siloId":"silo-a","tons":30.9,"moisture":13.6,"impurity":1.1,"plate":"LMN9K77"},{"id":"E-901","at":"__MS-8269199000__","type":"entrada","siloId":"silo-a","tons":27.9,"moisture":14.4,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-900","at":"__MS-8272799000__","type":"entrada","siloId":"silo-a","tons":34.9,"moisture":13.8,"impurity":1.7,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-1028","at":"__MS-9712799000__","type":"entrada","siloId":"silo-d","tons":21.1,"moisture":12.3,"impurity":0.7,"plate":"BRA2E19"},{"id":"E-1027","at":"__MS-9802799000__","type":"entrada","siloId":"silo-d","tons":22.6,"moisture":11.4,"impurity":0.6,"plate":"PQR3S55"},{"id":"E-1026","at":"__MS-9892799000__","type":"entrada","siloId":"silo-d","tons":20.7,"moisture":11.4,"impurity":0.9,"plate":"LMN9K77"},{"id":"E-1025","at":"__MS-9982799000__","type":"entrada","siloId":"silo-d","tons":18.9,"moisture":12.3,"impurity":1.2,"plate":"QXD7H44"},{"id":"E-1024","at":"__MS-10072799000__","type":"entrada","siloId":"silo-d","tons":17.1,"moisture":12.1,"impurity":1,"plate":"BRA2E19"},{"id":"E-1023","at":"__MS-10162799000__","type":"entrada","siloId":"silo-d","tons":21.3,"moisture":11.2,"impurity":0.7,"plate":"PQR3S55"},{"id":"E-1022","at":"__MS-10252799000__","type":"entrada","siloId":"silo-d","tons":19.5,"moisture":11.6,"impurity":0.6,"plate":"LMN9K77"},{"id":"E-1021","at":"__MS-10342799000__","type":"entrada","siloId":"silo-d","tons":17.7,"moisture":12.4,"impurity":1,"plate":"QXD7H44"},{"id":"E-1020","at":"__MS-10432799000__","type":"entrada","siloId":"silo-d","tons":22,"moisture":11.8,"impurity":1.2,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-999","at":"__MS-12329999000__","type":"entrada","siloId":"silo-c","tons":43.7,"moisture":14.7,"impurity":1.9,"plate":"PQR3S55"},{"id":"E-998","at":"__MS-12333599000__","type":"entrada","siloId":"silo-c","tons":32,"moisture":13.8,"impurity":1.6,"plate":"LMN9K77"},{"id":"E-997","at":"__MS-12391199000__","type":"entrada","siloId":"silo-c","tons":29.1,"moisture":13.8,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-996","at":"__MS-12394799000__","type":"entrada","siloId":"silo-c","tons":35.9,"moisture":14.7,"impurity":1.5,"plate":"BRA2E19"},{"id":"E-995","at":"__MS-12484799000__","type":"entrada","siloId":"silo-c","tons":33,"moisture":14.4,"impurity":1.8,"plate":"PQR3S55"},{"id":"E-994","at":"__MS-12488399000__","type":"entrada","siloId":"silo-c","tons":30.1,"moisture":13.6,"impurity":1.8,"plate":"LMN9K77"},{"id":"E-993","at":"__MS-12578399000__","type":"entrada","siloId":"silo-c","tons":27.2,"moisture":14.1,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-992","at":"__MS-12581999000__","type":"entrada","siloId":"silo-c","tons":33.9,"moisture":14.8,"impurity":1.3,"plate":"BRA2E19"},{"id":"E-991","at":"__MS-12671999000__","type":"entrada","siloId":"silo-c","tons":31,"moisture":14.1,"impurity":1.6,"plate":"PQR3S55"},{"id":"E-990","at":"__MS-12675599000__","type":"entrada","siloId":"silo-c","tons":28.1,"moisture":13.6,"impurity":1.9,"plate":"LMN9K77"},{"id":"E-989","at":"__MS-12679199000__","type":"entrada","siloId":"silo-c","tons":34.9,"moisture":14.4,"impurity":1.8,"plate":"QXD7H44"},{"id":"E-988","at":"__MS-12736799000__","type":"entrada","siloId":"silo-c","tons":32,"moisture":14.7,"impurity":1.4,"plate":"BRA2E19"},{"id":"E-987","at":"__MS-12740399000__","type":"entrada","siloId":"silo-c","tons":29.1,"moisture":13.8,"impurity":1.3,"plate":"PQR3S55"},{"id":"E-986","at":"__MS-12830399000__","type":"entrada","siloId":"silo-c","tons":35.9,"moisture":13.8,"impurity":1.6,"plate":"LMN9K77"},{"id":"E-985","at":"__MS-12833999000__","type":"entrada","siloId":"silo-c","tons":33,"moisture":14.7,"impurity":1.9,"plate":"QXD7H44"},{"id":"E-984","at":"__MS-12923999000__","type":"entrada","siloId":"silo-c","tons":30.1,"moisture":14.5,"impurity":1.7,"plate":"BRA2E19"},{"id":"E-983","at":"__MS-12927599000__","type":"entrada","siloId":"silo-c","tons":27.2,"moisture":13.6,"impurity":1.4,"plate":"PQR3S55"},{"id":"E-982","at":"__MS-13017599000__","type":"entrada","siloId":"silo-c","tons":33.9,"moisture":14,"impurity":1.3,"plate":"LMN9K77"},{"id":"E-981","at":"__MS-13021199000__","type":"entrada","siloId":"silo-c","tons":31,"moisture":14.8,"impurity":1.7,"plate":"QXD7H44"},{"id":"E-980","at":"__MS-13024799000__","type":"entrada","siloId":"silo-c","tons":28.1,"moisture":14.2,"impurity":1.9,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-1111","at":"__MS-20102399000__","type":"entrada","siloId":"silo-f","tons":34.2,"moisture":12.8,"impurity":1.3,"plate":"PQR3S55"},{"id":"E-1110","at":"__MS-20192399000__","type":"entrada","siloId":"silo-f","tons":25.4,"moisture":12.3,"impurity":1.6,"plate":"LMN9K77"},{"id":"E-1108","at":"__MS-20253599000__","type":"entrada","siloId":"silo-f","tons":28.8,"moisture":13.4,"impurity":1.1,"plate":"BRA2E19"},{"id":"E-1109","at":"__MS-20282399000__","type":"entrada","siloId":"silo-f","tons":31.3,"moisture":13.1,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-1107","at":"__MS-20343599000__","type":"entrada","siloId":"silo-f","tons":26.3,"moisture":12.5,"impurity":1,"plate":"PQR3S55"},{"id":"E-1106","at":"__MS-20433599000__","type":"entrada","siloId":"silo-f","tons":23.7,"moisture":12.5,"impurity":1.3,"plate":"LMN9K77"},{"id":"E-1105","at":"__MS-20523599000__","type":"entrada","siloId":"silo-f","tons":29.7,"moisture":13.4,"impurity":1.6,"plate":"QXD7H44"},{"id":"E-1104","at":"__MS-20527199000__","type":"entrada","siloId":"silo-f","tons":27.1,"moisture":13.2,"impurity":1.4,"plate":"BRA2E19"},{"id":"E-1103","at":"__MS-20617199000__","type":"entrada","siloId":"silo-f","tons":24.6,"moisture":12.3,"impurity":1.1,"plate":"PQR3S55"},{"id":"E-1102","at":"__MS-20707199000__","type":"entrada","siloId":"silo-f","tons":30.5,"moisture":12.7,"impurity":1,"plate":"LMN9K77"},{"id":"E-1101","at":"__MS-20797199000__","type":"entrada","siloId":"silo-f","tons":28,"moisture":13.5,"impurity":1.4,"plate":"QXD7H44"},{"id":"E-1100","at":"__MS-20800799000__","type":"entrada","siloId":"silo-f","tons":25.4,"moisture":12.9,"impurity":1.6,"plate":"BRA2E19","note":"Primeira carga da colheita"},{"id":"E-1091","at":"__MS-23551199000__","type":"entrada","siloId":"silo-e","tons":48.7,"moisture":13.9,"impurity":0.9,"plate":"PQR3S55"},{"id":"E-1090","at":"__MS-23554799000__","type":"entrada","siloId":"silo-e","tons":34.4,"moisture":13.9,"impurity":1.3,"plate":"LMN9K77"},{"id":"E-1089","at":"__MS-23558399000__","type":"entrada","siloId":"silo-e","tons":31.3,"moisture":13,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-1086","at":"__MS-23623199000__","type":"entrada","siloId":"silo-e","tons":32.4,"moisture":13.6,"impurity":1,"plate":"LMN9K77"},{"id":"E-1085","at":"__MS-23626799000__","type":"entrada","siloId":"silo-e","tons":29.2,"moisture":12.9,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-1088","at":"__MS-23648399000__","type":"entrada","siloId":"silo-e","tons":38.6,"moisture":13.2,"impurity":1.3,"plate":"BRA2E19"},{"id":"E-1087","at":"__MS-23651999000__","type":"entrada","siloId":"silo-e","tons":35.5,"moisture":14.1,"impurity":0.9,"plate":"PQR3S55"},{"id":"E-1084","at":"__MS-23716799000__","type":"entrada","siloId":"silo-e","tons":36.5,"moisture":13.5,"impurity":1.5,"plate":"BRA2E19"},{"id":"E-1083","at":"__MS-23720399000__","type":"entrada","siloId":"silo-e","tons":33.4,"moisture":14.1,"impurity":1.2,"plate":"PQR3S55"},{"id":"E-1082","at":"__MS-23723999000__","type":"entrada","siloId":"silo-e","tons":30.3,"moisture":13.3,"impurity":0.9,"plate":"LMN9K77"},{"id":"E-1081","at":"__MS-23813999000__","type":"entrada","siloId":"silo-e","tons":37.6,"moisture":13,"impurity":1,"plate":"QXD7H44"},{"id":"E-1080","at":"__MS-23817599000__","type":"entrada","siloId":"silo-e","tons":34.4,"moisture":13.8,"impurity":1.4,"plate":"BRA2E19"},{"id":"E-1079","at":"__MS-23821199000__","type":"entrada","siloId":"silo-e","tons":31.3,"moisture":14,"impurity":1.5,"plate":"PQR3S55"},{"id":"E-1078","at":"__MS-23824799000__","type":"entrada","siloId":"silo-e","tons":38.6,"moisture":13.1,"impurity":1.2,"plate":"LMN9K77"},{"id":"E-1077","at":"__MS-23882399000__","type":"entrada","siloId":"silo-e","tons":35.5,"moisture":13.1,"impurity":0.9,"plate":"QXD7H44"},{"id":"E-1076","at":"__MS-23885999000__","type":"entrada","siloId":"silo-e","tons":32.4,"moisture":14,"impurity":1.1,"plate":"BRA2E19"},{"id":"E-1075","at":"__MS-23889599000__","type":"entrada","siloId":"silo-e","tons":29.2,"moisture":13.7,"impurity":1.4,"plate":"PQR3S55"},{"id":"E-1074","at":"__MS-23979599000__","type":"entrada","siloId":"silo-e","tons":36.5,"moisture":12.9,"impurity":1.4,"plate":"LMN9K77"},{"id":"E-1073","at":"__MS-23983199000__","type":"entrada","siloId":"silo-e","tons":33.4,"moisture":13.4,"impurity":1.1,"plate":"QXD7H44"},{"id":"E-1072","at":"__MS-23986799000__","type":"entrada","siloId":"silo-e","tons":30.3,"moisture":14.1,"impurity":0.9,"plate":"BRA2E19"},{"id":"E-1071","at":"__MS-23990399000__","type":"entrada","siloId":"silo-e","tons":37.6,"moisture":13.4,"impurity":1.2,"plate":"PQR3S55"},{"id":"E-1068","at":"__MS-24055199000__","type":"entrada","siloId":"silo-e","tons":38.6,"moisture":14,"impurity":1,"plate":"BRA2E19"},{"id":"E-1070","at":"__MS-24080399000__","type":"entrada","siloId":"silo-e","tons":34.4,"moisture":12.9,"impurity":1.5,"plate":"LMN9K77"},{"id":"E-1069","at":"__MS-24083999000__","type":"entrada","siloId":"silo-e","tons":31.3,"moisture":13.7,"impurity":1.4,"plate":"QXD7H44"},{"id":"E-1067","at":"__MS-24145199000__","type":"entrada","siloId":"silo-e","tons":35.5,"moisture":13.1,"impurity":0.9,"plate":"PQR3S55"},{"id":"E-1066","at":"__MS-24148799000__","type":"entrada","siloId":"silo-e","tons":32.4,"moisture":13.1,"impurity":1.2,"plate":"LMN9K77"},{"id":"E-1065","at":"__MS-24152399000__","type":"entrada","siloId":"silo-e","tons":29.2,"moisture":14,"impurity":1.5,"plate":"QXD7H44"},{"id":"E-1064","at":"__MS-24155999000__","type":"entrada","siloId":"silo-e","tons":36.5,"moisture":13.8,"impurity":1.3,"plate":"BRA2E19"},{"id":"E-1063","at":"__MS-24245999000__","type":"entrada","siloId":"silo-e","tons":33.4,"moisture":12.9,"impurity":1,"plate":"PQR3S55"},{"id":"E-1062","at":"__MS-24249599000__","type":"entrada","siloId":"silo-e","tons":30.3,"moisture":13.3,"impurity":0.9,"plate":"LMN9K77"},{"id":"E-1061","at":"__MS-24253199000__","type":"entrada","siloId":"silo-e","tons":37.6,"moisture":14.1,"impurity":1.3,"plate":"QXD7H44"},{"id":"E-1060","at":"__MS-24256799000__","type":"entrada","siloId":"silo-e","tons":34.4,"moisture":13.5,"impurity":1.5,"plate":"BRA2E19","note":"Primeira carga da colheita"}]}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'calendar', public.seed_relative($j$[{"id":"ev1","day":"__DIA-7__","time":"07:30","kind":"vistoria","title":"Vistoria semanal","note":"Sem cheiro, sem crosta, sem inseto na superfície","done":true},{"id":"ev2","day":"__DIA-20__","kind":"expurgo","siloId":"silo-f","title":"Expurgo do Silo F","untilDay":"__DIA-15__","note":"Fosfina, 5 dias de carência","done":true},{"id":"ev3","day":"__DIA-3__","time":"19:00","kind":"aeracao","siloId":"silo-a","title":"Aeração do Silo A","note":"8 h, ar de fora a 17 °C","done":true},{"id":"ev4","day":"__DIA+0__","time":"07:30","kind":"vistoria","title":"Vistoria semanal","note":"Todos os silos: cheiro, crosta, insetos"},{"id":"ev5","day":"__DIA+2__","time":"08:00","kind":"amostragem","siloId":"silo-e","title":"Amostragem de umidade","note":"Antes das cargas da Vale Verde"},{"id":"ev6","day":"__DIA+5__","kind":"expurgo","siloId":"silo-b","title":"Expurgo do Silo B","untilDay":"__DIA+10__","note":"Inseto na amostragem. Carência de 5 dias: não expedir nem entrar"},{"id":"ev7","day":"__DIA+8__","time":"09:00","kind":"manutencao","title":"Troca da bateria de reserva da central","note":"Técnico do suporte"},{"id":"ev8","day":"__DIA+7__","time":"07:30","kind":"vistoria","title":"Vistoria semanal"},{"id":"ev9","day":"__DIA+14__","time":"07:30","kind":"vistoria","title":"Vistoria semanal"}]$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'logistics', public.seed_relative($j${"drivers":[{"id":"d1","name":"Marcos Lima","phone":"(00) 90000-0101","cnhUntil":"__DIA+410__","vehicle":{"plate":"BRA2E19","type":"Bitrem","capacityT":37},"tripsSeason":42,"tonsSeason":1480,"cycleHours":9},{"id":"d2","name":"Jair Souza","phone":"(00) 90000-0102","cnhUntil":"__DIA+230__","vehicle":{"plate":"QXD7H44","type":"Carreta","capacityT":30},"tripsSeason":35,"tonsSeason":1010,"cycleHours":8},{"id":"d3","name":"Edson Pereira","phone":"(00) 90000-0103","cnhUntil":"__DIA+620__","vehicle":{"plate":"RTE4J21","type":"Rodotrem","capacityT":48},"tripsSeason":28,"tonsSeason":1290,"cycleHours":11,"unavailableUntil":"__DIA+0__","note":"Em viagem longa, volta hoje à noite"},{"id":"d4","name":"Ana Paula Ramos","phone":"(00) 90000-0104","cnhUntil":"__DIA+150__","vehicle":{"plate":"LMN9K77","type":"Truck","capacityT":14},"tripsSeason":58,"tonsSeason":760,"cycleHours":4},{"id":"d5","name":"Rogério Alves","phone":"(00) 90000-0105","cnhUntil":"__DIA+18__","vehicle":{"plate":"PQR3S55","type":"Carreta","capacityT":30},"tripsSeason":21,"tonsSeason":600,"cycleHours":8}],"contracts":[{"id":"k1","buyer":"Cooperativa Vale Verde","city":"Uberaba, MG","grain":"Soja","totalT":600,"deadline":"__DIA+12__","lat":-19.7472,"lon":-47.9381,"place":"Uberaba, MG"},{"id":"k2","buyer":"Cerealista Boa Safra","city":"Araraquara, SP","grain":"Milho","totalT":400,"deadline":"__DIA+20__","lat":-21.7946,"lon":-48.1758,"place":"Araraquara, SP"},{"id":"k3","buyer":"Moinho São Jorge","city":"Franca, SP","grain":"Trigo","totalT":300,"deadline":"__DIA+25__","lat":-20.5386,"lon":-47.4006,"place":"Franca, SP"}],"loads":[{"id":"C-1041","day":"__DIA-6__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d1","plannedT":37,"status":"entregue","ticket":{"number":"48211","grossKg":52340,"tareKg":15420,"moisture":13.2,"impurity":1.1},"token":"MLIMA1041X","updatedAt":"__MS-507599000__"},{"id":"C-1042","day":"__DIA-6__","period":"tarde","siloId":"silo-e","contractId":"k1","driverId":"d2","plannedT":30,"status":"entregue","ticket":{"number":"48212","grossKg":44900,"tareKg":14980,"moisture":13.1,"impurity":1},"token":"JSOUZ1042X","updatedAt":"__MS-493199000__"},{"id":"C-1043","day":"__DIA-4__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d3","plannedT":48,"status":"entregue","ticket":{"number":"48230","grossKg":62110,"tareKg":14300,"moisture":13.4,"impurity":1.2},"token":"EPERE1043X","updatedAt":"__MS-331199000__"},{"id":"C-1044","day":"__DIA-2__","period":"manha","siloId":"silo-c","contractId":"k2","driverId":"d1","plannedT":37,"status":"entregue","ticket":{"number":"48251","grossKg":52100,"tareKg":15420,"moisture":13.9,"impurity":0.8},"token":"MLIMA1044X","updatedAt":"__MS-165599000__"},{"id":"C-1045","day":"__DIA-2__","period":"tarde","siloId":"silo-e","contractId":"k1","driverId":"d4","plannedT":14,"status":"entregue","ticket":{"number":"48252","grossKg":22780,"tareKg":8900,"moisture":13.3,"impurity":1},"token":"ARAMO1045X","updatedAt":"__MS-154799000__"},{"id":"C-1046","day":"__DIA+0__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d1","plannedT":37,"status":"saiu","note":"Saiu às 06:40","token":"MLIMA1046X","updatedAt":"__MS-17999000__"},{"id":"C-1047","day":"__DIA+0__","period":"tarde","siloId":"silo-c","contractId":"k2","driverId":"d2","plannedT":30,"status":"carregando","token":"JSOUZ1047X","updatedAt":"__MS+3601000__"},{"id":"C-1048","day":"__DIA+0__","period":"tarde","siloId":"silo-e","contractId":"k1","driverId":"d5","plannedT":30,"status":"aguardando","token":"RALVE1048X","updatedAt":"__MS-3599000__"},{"id":"C-1049","day":"__DIA+1__","period":"manha","siloId":"silo-e","contractId":"k1","driverId":"d3","plannedT":48,"status":"planejada","token":"EPERE1049X","updatedAt":"__MS-97199000__"},{"id":"C-1050","day":"__DIA+1__","period":"tarde","siloId":"silo-c","contractId":"k2","driverId":"d4","plannedT":14,"status":"planejada","token":"ARAMO1050X","updatedAt":"__MS-97199000__"},{"id":"C-1051","day":"__DIA+3__","period":"manha","siloId":"silo-e","contractId":"k1","plannedT":37,"status":"planejada","note":"Falta definir o motorista","token":"SEMMT1051X","updatedAt":"__MS-97199000__"},{"id":"C-1052","day":"__DIA+6__","period":"manha","siloId":"silo-b","contractId":"k3","driverId":"d1","plannedT":37,"status":"planejada","token":"MLIMA1052X","updatedAt":"__MS-97199000__"}]}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  insert into public.farm_state (farm_id, key, data, version) values (v_farm, 'equipment', public.seed_relative($j${"co2":{"N-021":{"rawPpm":424,"offset":-4,"at":"__MS-3455999000__","by":"Equipe de instalação"},"N-022":{"rawPpm":431,"offset":-11,"at":"__MS-3455999000__","by":"Equipe de instalação"},"N-023":{"rawPpm":417,"offset":3,"at":"__MS-18575999000__","by":"Equipe de instalação"},"N-024":{"rawPpm":427,"offset":-7,"at":"__MS-1036799000__","by":"Equipe de instalação"},"N-025":{"rawPpm":422,"offset":-2,"at":"__MS-8207999000__","by":"Equipe de instalação"},"N-026":{"rawPpm":414,"offset":6,"at":"__MS-3455999000__","by":"Equipe de instalação"}}}$j$::jsonb), 1)
  on conflict (farm_id, key) do update set data = excluded.data, version = public.farm_state.version + 1, updated_at = now();
  if v_sfx <> '' then
    update public.farm_state set data = jsonb_set(data, '{loads}', (
      select jsonb_agg(case when l ? 'token' then jsonb_set(l, '{token}', to_jsonb((l->>'token') || v_sfx)) else l end order by n)
        from jsonb_array_elements(data->'loads') with ordinality x(l, n)))
     where farm_id = v_farm and key = 'logistics';
  end if;

  -- ---------- área do motorista: link de cada carga aberta, etapas e posições do caminhão ----------
  delete from public.load_events where farm_id = v_farm and load_id in ('C-1046', 'C-1047', 'C-1048', 'C-1049', 'C-1050', 'C-1051', 'C-1052');
  delete from public.load_positions where farm_id = v_farm and load_id in ('C-1046', 'C-1047', 'C-1048', 'C-1049', 'C-1050', 'C-1051', 'C-1052');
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
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1046', 'a_caminho', v_base + make_interval(secs => -9669), -21.220000000000002, -47.78, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1046', 'carregando', v_base + make_interval(secs => -8769), -21.17, -47.81, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1046', 'saiu', v_base + make_interval(secs => -7269), -21.17, -47.81, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1046', 'na_estrada', v_base + make_interval(secs => -6549), null, null, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1047', 'a_caminho', v_base + make_interval(secs => -2999), -21.25, -47.760000000000005, null, null, null);
  insert into public.load_events (farm_id, load_id, stage, at, lat, lon, note, ticket_no, net_t)
  values (v_farm, 'C-1047', 'carregando', v_base + make_interval(secs => -1199), -21.17, -47.81, null, null, null);
  insert into public.load_positions (farm_id, load_id, at, lat, lon, speed, accuracy) values
    (v_farm, 'C-1046', v_base + make_interval(secs => -7269), -21.17, -47.81, 0, 12),
    (v_farm, 'C-1046', v_base + make_interval(secs => -6614), -21.05718, -47.84209, 70, 17),
    (v_farm, 'C-1046', v_base + make_interval(secs => -5958), -20.9449, -47.87235, 64, 22),
    (v_farm, 'C-1046', v_base + make_interval(secs => -5303), -20.83367, -47.89911, 50, 27),
    (v_farm, 'C-1046', v_base + make_interval(secs => -4647), -20.72392, -47.92097, 47, 12),
    (v_farm, 'C-1046', v_base + make_interval(secs => -3992), -20.61593, -47.93693, 61, 17),
    (v_farm, 'C-1046', v_base + make_interval(secs => -3336), -20.50986, -47.94648, 70, 22),
    (v_farm, 'C-1046', v_base + make_interval(secs => -2681), -20.40573, -47.94962, 62, 27),
    (v_farm, 'C-1046', v_base + make_interval(secs => -2025), -20.30336, -47.94685, 48, 12),
    (v_farm, 'C-1046', v_base + make_interval(secs => -1370), -20.20246, -47.93919, 49, 17),
    (v_farm, 'C-1046', v_base + make_interval(secs => -714), -20.10261, -47.92803, 63, 22),
    (v_farm, 'C-1046', v_base + make_interval(secs => -59), -20.0033, -47.91504, 70, 27);

  -- ---------- e-mails de exemplo (marcados com provider_id = 'exemplo' para poder rodar de novo) ----------
  delete from public.email_log where farm_id = v_farm and provider_id = 'exemplo';
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'aviso-alerta', 'Atenção: Grão esquentando · Silo D', 'simulado', 'exemplo', v_base + make_interval(secs => -432000));
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'carlos.mendes@fazenda.com.br', 'convite-equipe', 'demo@exemplo.com convidou você para a fazenda Fazenda Santa Luzia', 'simulado', 'exemplo', v_base + make_interval(secs => -259200));
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'carga-entregue', 'Carga C-1045 entregue · 13,9 t para Cooperativa Vale Verde', 'simulado', 'exemplo', v_base + make_interval(secs => -154799));
  insert into public.email_log (farm_id, to_email, template, subject, status, provider_id, created_at)
  values (v_farm, 'demo@exemplo.com', 'resumo-diario', 'Resumo de segunda-feira, 28 de dezembro · Fazenda Santa Luzia', 'simulado', 'exemplo', v_base + make_interval(secs => -104731));
  -- o aviso do Silo D já foi avisado por e-mail: o relógio (notify) não manda de novo no mesmo nível
  insert into public.alert_notices (farm_id, key, level, notified_at) values (v_farm, 'silo-d/geral', 'atencao', v_base + make_interval(secs => -432000))
  on conflict (farm_id, key) do update set level = excluded.level, notified_at = excluded.notified_at;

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


-- SÓ NO BANCO LOCAL (Docker). A senha está escrita aqui, então este arquivo NÃO entra em supabase/colar/.
-- No Supabase real, crie o seu com: select public.admin_bootstrap('seu@email.com.br', 'sua-senha-forte');
select public.admin_bootstrap('admin@agromonitor.com.br', 'agromonitor123');
