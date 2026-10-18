-- =====================================================================
-- seed_demo.sql  |  SCRUM-60 - Massa de dados ficticia para demonstracao
-- =====================================================================
-- ATENCAO
--  * Dados 100% FICTICIOS: nomes inventados, contatos (00) 9000-000X, CNES com
--    prefixo DEMO (nao numerico) e e-mails no dominio reservado .test.
--    CPFs: sequencia obvia (000.000.001 a 005) com digitos verificadores VALIDOS,
--    porque a API valida o CPF; ficam gravados so com digitos, como a API grava.
--    Nada aqui esta associado a pessoa ou unidade reais.
-- =====================================================================

-- ---------------------------------------------------------------
-- 1. Unidades de saude ficticias
-- ---------------------------------------------------------------
INSERT INTO unidades_saude (nome, cnes, tipo, ativa) VALUES
  ('UBS Demonstração Centro',  'DEMO001', 'UBS',         TRUE),
  ('UBS Demonstração Norte',   'DEMO002', 'UBS',         TRUE),
  ('Maternidade Demonstração', 'DEMO003', 'Maternidade', TRUE);

-- ---------------------------------------------------------------
-- 2. Usuarios de demonstracao (hash bcrypt, custo 12)
-- ---------------------------------------------------------------
INSERT INTO usuarios (nome, email, senha_hash, perfil_id, ativo) VALUES
  ('Administrador Demo',
   'admin.demo@demo.vigiasifilis.test',
   '$2b$12$oUlifR4sCtQPTMnEuVj2euwyxchYuo25HEhXgOZk92jB7FqwbHeza',
   (SELECT id FROM perfis WHERE nome = 'ADMINISTRADOR'), TRUE),
  ('Vigilância Demo',
   'vigilancia.demo@demo.vigiasifilis.test',
   '$2b$12$eTVRebB/1D1ZlhcRV/3sXOqW/sqXUPH7wPAryAZm7thZkfjf19UkK',
   (SELECT id FROM perfis WHERE nome = 'VIGILANCIA_EPIDEMIOLOGICA'), TRUE),
  ('Profissional Demo Centro',
   'profissional.centro.demo@demo.vigiasifilis.test',
   '$2b$12$tw6TIoLAyPC9TagKSZi8se5qc2f85/Y4HTIZ3V6apS.pk/CdH5MKa',
   (SELECT id FROM perfis WHERE nome = 'PROFISSIONAL_UNIDADE'), TRUE),
  ('Profissional Demo Norte',
   'profissional.norte.demo@demo.vigiasifilis.test',
   '$2b$12$CdIOyH.Ftc4W0eczvzCL6OgNCigRZY48/qY3PBRsns/G.HoljRpS2',
   (SELECT id FROM perfis WHERE nome = 'PROFISSIONAL_UNIDADE'), TRUE),
  ('Usuário Inativo Demo',
   'inativo.demo@demo.vigiasifilis.test',
   '$2b$12$brtDS9TZyrlYSk3lRO.XIufn4A/7HMaVDhsozSua3wzKDLpgtIvXm',
   (SELECT id FROM perfis WHERE nome = 'PROFISSIONAL_UNIDADE'), FALSE);

-- ---------------------------------------------------------------
-- 3. Vinculo usuario <-> unidade
-- ---------------------------------------------------------------
INSERT INTO usuario_unidades (usuario_id, unidade_id)
SELECT u.id, s.id
FROM (
  SELECT 'profissional.centro.demo@demo.vigiasifilis.test' AS email, 'DEMO001' AS cnes
  UNION ALL SELECT 'profissional.norte.demo@demo.vigiasifilis.test', 'DEMO002'
  UNION ALL SELECT 'inativo.demo@demo.vigiasifilis.test',            'DEMO001'
) m
JOIN usuarios u       ON u.email = m.email
JOIN unidades_saude s ON s.cnes  = m.cnes;

-- Atalhos usados nas insercoes abaixo (variaveis de sessao)
SET @u_centro = (SELECT id FROM usuarios WHERE email = 'profissional.centro.demo@demo.vigiasifilis.test');
SET @u_norte  = (SELECT id FROM usuarios WHERE email = 'profissional.norte.demo@demo.vigiasifilis.test');
SET @u_vig    = (SELECT id FROM usuarios WHERE email = 'vigilancia.demo@demo.vigiasifilis.test');

-- ---------------------------------------------------------------
-- 4. Pacientes (gestantes ficticias)
-- ---------------------------------------------------------------
INSERT INTO pacientes (nome, cpf, contato) VALUES
  ('Ana Paula Exemplo',        '00000000191', '(00) 90000-0001'),
  ('Beatriz Modelo Santos',    '00000000272', '(00) 90000-0002'),
  ('Carla Fictícia Lima',      '00000000353', '(00) 90000-0003'),
  ('Débora Teste Oliveira',    '00000000434', '(00) 90000-0004'),
  ('Elisa Demonstração Rocha', '00000000515', NULL);   -- sem contato: cenario "dados incompletos"

-- ---------------------------------------------------------------
-- 5. Casos (status_acompanhamento usa o padrao da tabela)
-- ---------------------------------------------------------------
INSERT INTO casos (codigo, paciente_id, semanas_gestacionais) VALUES
  ('DEMO-0001', (SELECT id FROM pacientes WHERE cpf = '00000000191'), 24),
  ('DEMO-0002', (SELECT id FROM pacientes WHERE cpf = '00000000272'), 32),
  ('DEMO-0003', (SELECT id FROM pacientes WHERE cpf = '00000000353'), 38),
  ('DEMO-0004', (SELECT id FROM pacientes WHERE cpf = '00000000434'), 18),
  ('DEMO-0005', (SELECT id FROM pacientes WHERE cpf = '00000000515'), 12);

-- ---------------------------------------------------------------
-- 6. Acompanhamentos (1 por caso)
--    Os valores sao ilustrativos para demonstracao; NAO representam
--    regra clinica aprovada pela Vigilancia.
-- ---------------------------------------------------------------

-- DEMO-0001: tratamento em andamento, dose atrasada, VDRL pendente, parceiro nao tratado
INSERT INTO acompanhamentos (
  caso_id, realizou_pre_natal, unidade_equipe_pre_natal, idade_gestacional_diagnostico,
  resultado_teste_treponemico, tipo_teste_treponemico, data_teste_treponemico,
  resultado_teste_nao_treponemico, titulacao_teste_nao_treponemico, data_teste_nao_treponemico,
  classificacao_clinica, esquema_prescrito_gestante, medicamento,
  parceiro_convocado, parceiro_tratado, parceiro_tratado_concomitante,
  necessidade_busca_ativa, pendencia_descricao, prazo_pendencia
) VALUES (
  (SELECT id FROM casos WHERE codigo = 'DEMO-0001'), TRUE, 'UBS Demonstração Centro', '2_TRIMESTRE',
  'REAGENTE', 'Teste rápido', CURDATE() - INTERVAL 20 DAY,
  'REAGENTE', '1:16', CURDATE() - INTERVAL 20 DAY,
  'LATENTE_TARDIA', '03_DOSES', 'Penicilina G benzatina',
  TRUE, FALSE, FALSE,
  TRUE, 'Dose 2 atrasada; VDRL de controle pendente; parceiro não tratado', 'Até 7 dias'
);

-- DEMO-0002: tratamento adequado, VDRL em dia, parceiro tratado
INSERT INTO acompanhamentos (
  caso_id, realizou_pre_natal, unidade_equipe_pre_natal, idade_gestacional_diagnostico,
  resultado_teste_treponemico, tipo_teste_treponemico, data_teste_treponemico,
  resultado_teste_nao_treponemico, titulacao_teste_nao_treponemico, data_teste_nao_treponemico,
  classificacao_clinica, esquema_prescrito_gestante, medicamento,
  parceiro_convocado, parceiro_tratado, parceiro_tratado_concomitante, esquema_tratamento_parceiro,
  necessidade_busca_ativa, classificacao_tratamento
) VALUES (
  (SELECT id FROM casos WHERE codigo = 'DEMO-0002'), TRUE, 'UBS Demonstração Norte', '1_TRIMESTRE',
  'REAGENTE', 'Teste rápido', CURDATE() - INTERVAL 40 DAY,
  'REAGENTE', '1:16', CURDATE() - INTERVAL 40 DAY,
  'LATENTE_RECENTE', '03_DOSES', 'Penicilina G benzatina',
  TRUE, TRUE, TRUE, '03_DOSES',
  FALSE, 'ADEQUADO'
);

-- DEMO-0003: dose unica aplicada, parceiro nao compareceu, busca ativa em curso
INSERT INTO acompanhamentos (
  caso_id, realizou_pre_natal, unidade_equipe_pre_natal, idade_gestacional_diagnostico,
  resultado_teste_treponemico, tipo_teste_treponemico, data_teste_treponemico,
  resultado_teste_nao_treponemico, titulacao_teste_nao_treponemico, data_teste_nao_treponemico,
  classificacao_clinica, esquema_prescrito_gestante, justificativa_lesao_dose_unica, medicamento,
  parceiro_convocado, parceiro_tratado, parceiro_tratado_concomitante, motivo_nao_tratar_parceiro,
  necessidade_busca_ativa, pendencia_descricao, prazo_pendencia, classificacao_tratamento
) VALUES (
  (SELECT id FROM casos WHERE codigo = 'DEMO-0003'), TRUE, 'UBS Demonstração Centro', '3_TRIMESTRE',
  'REAGENTE', 'Teste rápido', CURDATE() - INTERVAL 12 DAY,
  'REAGENTE', '1:4', CURDATE() - INTERVAL 12 DAY,
  'PRIMARIA', 'DOSE_UNICA', TRUE, 'Penicilina G benzatina',
  TRUE, FALSE, FALSE, 'Parceiro não compareceu à unidade (cenário fictício)',
  TRUE, 'Parceiro não tratado', 'Até 15 dias', 'ADEQUADO'
);

-- DEMO-0004: tratamento reiniciado com justificativa; busca ativa ja resolvida
INSERT INTO acompanhamentos (
  caso_id, realizou_pre_natal, unidade_equipe_pre_natal, idade_gestacional_diagnostico,
  resultado_teste_treponemico, tipo_teste_treponemico, data_teste_treponemico,
  resultado_teste_nao_treponemico, titulacao_teste_nao_treponemico, data_teste_nao_treponemico,
  classificacao_clinica, esquema_prescrito_gestante, medicamento,
  tratamento_reiniciado, justificativa_reinicio,
  parceiro_convocado, parceiro_tratado, parceiro_tratado_concomitante,
  necessidade_busca_ativa, classificacao_tratamento
) VALUES (
  (SELECT id FROM casos WHERE codigo = 'DEMO-0004'), TRUE, 'UBS Demonstração Norte', '2_TRIMESTRE',
  'REAGENTE', 'Teste rápido', CURDATE() - INTERVAL 50 DAY,
  'REAGENTE', '1:32', CURDATE() - INTERVAL 45 DAY,
  'SECUNDARIA', '03_DOSES', 'Penicilina G benzatina',
  TRUE, 'Intervalo entre doses excedido; esquema reiniciado (cenário fictício)',
  TRUE, TRUE, FALSE,
  FALSE, 'INADEQUADO'
);

-- DEMO-0005: caso recem-notificado, tudo previsto.
-- Todos os campos clinicos sao preenchidos de forma explicita porque o
-- serializador da API completa campos vazios com valores padrao (REAGENTE,
-- LATENTE RECENTE etc.); sem isso, a tela mostraria dados que ninguem informou.
INSERT INTO acompanhamentos (
  caso_id, realizou_pre_natal, idade_gestacional_diagnostico,
  resultado_teste_treponemico, tipo_teste_treponemico, data_teste_treponemico,
  resultado_teste_nao_treponemico, titulacao_teste_nao_treponemico, data_teste_nao_treponemico,
  classificacao_clinica, esquema_prescrito_gestante, medicamento,
  necessidade_busca_ativa, pendencia_descricao, prazo_pendencia
) VALUES (
  (SELECT id FROM casos WHERE codigo = 'DEMO-0005'), FALSE, '1_TRIMESTRE',
  'REAGENTE', 'Teste rápido', CURDATE() - INTERVAL 1 DAY,
  'REAGENTE', '1:8', CURDATE() - INTERVAL 1 DAY,
  'LATENTE_RECENTE', '03_DOSES', 'Penicilina G benzatina',
  TRUE, 'Dados incompletos (sem contato); iniciar tratamento', 'Até 3 dias'
);

-- Atalhos para os acompanhamentos
SET @a1 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0001');
SET @a2 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0002');
SET @a3 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0003');
SET @a4 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0004');
SET @a5 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0005');

-- ---------------------------------------------------------------
-- 7. Doses (modelo de eventos da migration 005)
--    situacao: PREVISTA | APLICADA | INTERROMPIDA. "Atrasada" nao e mais um
--    estado gravado: e uma dose PREVISTA com data_prevista ja vencida.
--    registrado_por = quem lancou no sistema (Administrador/Vigilancia; o
--    Profissional nao escreve doses). "responsavel" = quem aplicou (texto livre).
--    Intervalos ilustrativos; NAO sao regra clinica.
-- ---------------------------------------------------------------
INSERT INTO doses_gestante
  (acompanhamento_id, numero_dose, data_prevista, data_aplicada, data_interrupcao,
   origem_informacao, observacao, situacao, unidade_aplicacao, responsavel, registrado_por)
VALUES
  -- DEMO-0001: 1 aplicada, 1 prevista com data vencida (atrasada), 1 prevista futura
  (@a1, 1, CURDATE() - INTERVAL 10 DAY, CURDATE() - INTERVAL 10 DAY, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'APLICADA', 'UBS Demonstração Centro', 'Profissional Demo Centro', @u_vig),
  (@a1, 2, CURDATE() - INTERVAL 3 DAY,  NULL, NULL, 'ATENDIMENTO_UNIDADE', 'Dose vencida (cenário fictício)',
        'PREVISTA', NULL, NULL, NULL),
  (@a1, 3, CURDATE() + INTERVAL 4 DAY,  NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'PREVISTA', NULL, NULL, NULL),
  -- DEMO-0002: 3 aplicadas (a primeira informada via PEC)
  (@a2, 1, CURDATE() - INTERVAL 28 DAY, CURDATE() - INTERVAL 28 DAY, NULL, 'PEC', NULL,
        'APLICADA', 'UBS Demonstração Norte', 'Profissional Demo Norte', @u_vig),
  (@a2, 2, CURDATE() - INTERVAL 21 DAY, CURDATE() - INTERVAL 21 DAY, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'APLICADA', 'UBS Demonstração Norte', 'Profissional Demo Norte', @u_vig),
  (@a2, 3, CURDATE() - INTERVAL 14 DAY, CURDATE() - INTERVAL 14 DAY, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'APLICADA', 'UBS Demonstração Norte', 'Profissional Demo Norte', @u_vig),
  -- DEMO-0003: dose unica aplicada
  (@a3, 1, CURDATE() - INTERVAL 12 DAY, CURDATE() - INTERVAL 12 DAY, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'APLICADA', 'UBS Demonstração Centro', 'Profissional Demo Centro', @u_vig),
  -- DEMO-0004: serie interrompida e reiniciada (eventos independentes, sem chave unica por numero)
  (@a4, 1, CURDATE() - INTERVAL 40 DAY, CURDATE() - INTERVAL 40 DAY, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'APLICADA', 'UBS Demonstração Norte', 'Profissional Demo Norte', @u_vig),
  (@a4, 2, CURDATE() - INTERVAL 33 DAY, NULL, CURDATE() - INTERVAL 30 DAY, 'ATENDIMENTO_UNIDADE',
        'Intervalo excedido; tratamento reiniciado (cenário fictício)',
        'INTERROMPIDA', NULL, NULL, @u_vig),
  (@a4, 1, CURDATE() - INTERVAL 5 DAY,  CURDATE() - INTERVAL 5 DAY,  NULL, 'ATENDIMENTO_UNIDADE', 'Reinício do esquema (cenário fictício)',
        'APLICADA', 'UBS Demonstração Norte', 'Profissional Demo Norte', @u_vig),
  (@a4, 2, CURDATE() + INTERVAL 2 DAY,  NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'PREVISTA', NULL, NULL, NULL),
  (@a4, 3, CURDATE() + INTERVAL 9 DAY,  NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'PREVISTA', NULL, NULL, NULL),
  -- DEMO-0005: tudo previsto (a primeira para hoje)
  (@a5, 1, CURDATE(),                   NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL, 'PREVISTA', NULL, NULL, NULL),
  (@a5, 2, CURDATE() + INTERVAL 7 DAY,  NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL, 'PREVISTA', NULL, NULL, NULL),
  (@a5, 3, CURDATE() + INTERVAL 14 DAY, NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL, 'PREVISTA', NULL, NULL, NULL);

-- ---------------------------------------------------------------
-- 8. VDRL de seguimento
--    (DEMO-0001 e DEMO-0005 ficam sem VDRL de controle = "VDRL pendente")
-- ---------------------------------------------------------------
INSERT INTO vdrl_seguimento (acompanhamento_id, numero_sequencial, data_exame, titulacao) VALUES
  (@a2, 1, CURDATE() - INTERVAL 20 DAY, '1:16'),
  (@a2, 2, CURDATE() - INTERVAL 2 DAY,  '1:8'),
  (@a3, 1, CURDATE() - INTERVAL 5 DAY,  '1:4'),
  (@a4, 1, CURDATE() - INTERVAL 45 DAY, '1:32');

-- ---------------------------------------------------------------
-- 9. Busca ativa
-- ---------------------------------------------------------------
INSERT INTO busca_ativa_contatos
  (acompanhamento_id, data_contato, tipo_contato, profissional, resultado, necessidade_continuar, registrado_por)
VALUES
  (@a1, CURDATE() - INTERVAL 1 DAY,  'LIGACAO_TELEFONICA', 'Profissional Demo Centro',
        'Sem resposta; nova tentativa agendada (cenário fictício)', TRUE,  @u_centro),
  (@a3, CURDATE() - INTERVAL 3 DAY,  'VISITA_DOMICILIAR',  'Profissional Demo Centro',
        'Parceiro não localizado em casa; deixado recado (cenário fictício)', TRUE, @u_centro),
  (@a4, CURDATE() - INTERVAL 14 DAY, 'LIGACAO_TELEFONICA', 'Profissional Demo Norte',
        'Paciente atendeu e informou dificuldade de transporte (cenário fictício)', TRUE, @u_norte),
  (@a4, CURDATE() - INTERVAL 6 DAY,  'BUSCA_ACS',          'Profissional Demo Norte',
        'Paciente localizada e retomou o tratamento (cenário fictício)', FALSE, @u_norte);

-- ---------------------------------------------------------------
-- 10. Conferencia rapida (o valor esperado esta no nome de cada coluna)
-- ---------------------------------------------------------------
SELECT
  (SELECT COUNT(*) FROM unidades_saude WHERE cnes LIKE 'DEMO%')               AS unidades_esperado_3,
  (SELECT COUNT(*) FROM usuarios WHERE email LIKE '%@demo.vigiasifilis.test') AS usuarios_esperado_5,
  (SELECT COUNT(*) FROM casos WHERE codigo LIKE 'DEMO-%')                     AS casos_esperado_5,
  (SELECT COUNT(*) FROM doses_gestante WHERE acompanhamento_id IN (@a1,@a2,@a3,@a4,@a5)) AS doses_esperado_15,
  (SELECT COUNT(*) FROM vdrl_seguimento WHERE acompanhamento_id IN (@a1,@a2,@a3,@a4,@a5)) AS vdrl_esperado_4,
  (SELECT COUNT(*) FROM busca_ativa_contatos WHERE acompanhamento_id IN (@a1,@a2,@a3,@a4,@a5)) AS buscas_esperado_4;
