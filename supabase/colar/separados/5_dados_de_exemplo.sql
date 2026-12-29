-- PASSO 5 de 7 · copiado de supabase/02_dados_de_exemplo.sql por scripts/colar.mjs em 2026-12-29. Edite o original.

-- Dados de exemplo (a "Fazenda Santa Luzia"). No banco local vira o seed: `npm run db:start` ou
-- `npm run db:reset` já rodam isto depois do esquema. Na nuvem, rode no SQL Editor DEPOIS do 01_schema.sql.
--
-- O que cria:
--   • a conta de exemplo demo@exemplo.com com senha sorteada (se não existir), já confirmada, para entrar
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
  v_password  text := encode(extensions.gen_random_bytes(24), 'hex');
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
    raise notice 'Conta de exemplo criada: % (senha sorteada: veja a fazenda pela central de admin)', v_email;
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
