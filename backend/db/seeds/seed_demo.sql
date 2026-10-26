-- =====================================================================
-- seed_demo.sql  |  SCRUM-60 - Massa de dados ficticia para demonstracao
-- =====================================================================
-- ATENCAO
--  * Dados 100% FICTICIOS: nomes inventados, contatos (00) 90000-000X, CNES com
--    prefixo DEMO (nao numerico) e e-mails no dominio reservado .test.
--    CPFs: sequencia obvia (000.000.001 a 005) com digitos verificadores
--    VALIDOS, porque a API valida o CPF; gravados so com digitos, como a API grava.
--    Nada aqui esta associado a pessoa, unidade ou credencial reais.
--  * NEUTRALIDADE CLINICA: esta massa NAO define nem sugere regra clinica.
--    Nao ha medicamento, classificacao de tratamento (adequado/inadequado),
--    prazo de pendencia, dose atrasada nem reinicio de esquema. Campos clinicos
--    usam apenas valores neutros ou texto fixo "ficticio". Qualquer regra
--    clinica depende de validacao formal da Vigilancia Epidemiologica.
--  * NAO E REAPLICAVEL SOZINHO: uma segunda execucao falha por registros
--    duplicados. Antes de reaplicar, execute MANUALMENTE o cleanup_demo.sql.
--    Veja docs/roteiro-demonstracao.md.
--  * Senhas de demonstracao: apenas no roteiro (docs/roteiro-demonstracao.md);
--    aqui ficam somente os hashes bcrypt (custo 12).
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
   '$2b$12$YVU2l4PgwEQLve8XDzwoYejb1HUPhHEP2zsyrXZv/3aRR4LHVpo36',
   (SELECT id FROM perfis WHERE nome = 'ADMINISTRADOR'), TRUE),
  ('Vigilância Demo',
   'vigilancia.demo@demo.vigiasifilis.test',
   '$2b$12$VjDdP65HJTpGolgqjfBpxeJPboIVL76oVbJ4xY4E.qLoCopj8buRS',
   (SELECT id FROM perfis WHERE nome = 'VIGILANCIA_EPIDEMIOLOGICA'), TRUE),
  ('Profissional Demo Centro',
   'profissional.centro.demo@demo.vigiasifilis.test',
   '$2b$12$6zbcPoOGKCM7VvfZZiCBwe0xJhXkBc85zUGn4z84SVmbwFQKgdfRu',
   (SELECT id FROM perfis WHERE nome = 'PROFISSIONAL_UNIDADE'), TRUE),
  ('Profissional Demo Norte',
   'profissional.norte.demo@demo.vigiasifilis.test',
   '$2b$12$XOQB7VFEGDMj9o9npz9rweXJxAeapa/dVhjZiPV6VCt6/p9tdQaN2',
   (SELECT id FROM perfis WHERE nome = 'PROFISSIONAL_UNIDADE'), TRUE),
  ('Usuário Inativo Demo',
   'inativo.demo@demo.vigiasifilis.test',
   '$2b$12$AlMPUpQwI40DQjVrdEKES.tvAXzaLRKJyGvTVlyxTFxxclWYPiZr2',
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
--    Valores NEUTROS, so para exercitar as telas. Nao ha medicamento,
--    classificacao de tratamento, prazo nem justificativa clinica.
--    O casoSerializer preenche campos vazios com padroes clinicos (medicamento
--    real, '03 DOSES', 'LATENTE RECENTE', 'NAO REALIZADO' etc.). Por isso os
--    campos que o serializador completaria sao gravados de forma explicita e
--    neutra: classificacao_clinica = 'IGNORADO'; tipo de teste e medicamento =
--    texto ficticio. Titulacao do teste nao treponemico fica NULL (o
--    serializador devolve vazio).
--    PENDENTE NO CODIGO (nao resolvivel por seed): esquema_prescrito_gestante e
--    classificacao_tratamento so aceitam valores clinicos no enum; ficam NULL e
--    o serializador exibe '03 DOSES' e 'NAO REALIZADO' como padrao.
-- ---------------------------------------------------------------
INSERT INTO acompanhamentos (
  caso_id, realizou_pre_natal, unidade_equipe_pre_natal, idade_gestacional_diagnostico,
  resultado_teste_treponemico, tipo_teste_treponemico, data_teste_treponemico,
  resultado_teste_nao_treponemico, data_teste_nao_treponemico,
  classificacao_clinica, medicamento,
  parceiro_convocado, necessidade_busca_ativa, pendencia_descricao
) VALUES
  -- DEMO-0001: pre-natal informado, busca ativa em curso
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0001'), TRUE, 'UBS Demonstração Centro', '2_TRIMESTRE',
   'REAGENTE', 'Teste fictício', CURDATE() - INTERVAL 20 DAY,
   'REAGENTE', CURDATE() - INTERVAL 20 DAY,
   'IGNORADO', 'Medicamento fictício (demonstração)',
   TRUE, TRUE, 'Pendência fictícia para demonstração'),
  -- DEMO-0002: sem pendencias
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0002'), TRUE, 'UBS Demonstração Norte', '1_TRIMESTRE',
   'REAGENTE', 'Teste fictício', CURDATE() - INTERVAL 40 DAY,
   'REAGENTE', CURDATE() - INTERVAL 40 DAY,
   'IGNORADO', 'Medicamento fictício (demonstração)',
   TRUE, FALSE, NULL),
  -- DEMO-0003: busca ativa em curso
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0003'), TRUE, 'UBS Demonstração Centro', '3_TRIMESTRE',
   'REAGENTE', 'Teste fictício', CURDATE() - INTERVAL 12 DAY,
   'REAGENTE', CURDATE() - INTERVAL 12 DAY,
   'IGNORADO', 'Medicamento fictício (demonstração)',
   TRUE, TRUE, 'Pendência fictícia para demonstração'),
  -- DEMO-0004: busca ativa ja encerrada
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0004'), TRUE, 'UBS Demonstração Norte', '2_TRIMESTRE',
   'REAGENTE', 'Teste fictício', CURDATE() - INTERVAL 50 DAY,
   'REAGENTE', CURDATE() - INTERVAL 45 DAY,
   'IGNORADO', 'Medicamento fictício (demonstração)',
   FALSE, FALSE, NULL),
  -- DEMO-0005: cadastro recente e incompleto (sem pre-natal informado, sem contato da paciente)
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0005'), FALSE, NULL, '1_TRIMESTRE',
   'REAGENTE', 'Teste fictício', CURDATE() - INTERVAL 1 DAY,
   'REAGENTE', CURDATE() - INTERVAL 1 DAY,
   'IGNORADO', 'Medicamento fictício (demonstração)',
   FALSE, TRUE, 'Dados incompletos (cenário fictício)');

-- Atalhos para os acompanhamentos
SET @a1 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0001');
SET @a2 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0002');
SET @a3 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0003');
SET @a4 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0004');
SET @a5 = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0005');

-- ---------------------------------------------------------------
-- 7. Doses (modelo de eventos da migration 005)
--    Cobre as tres situacoes do contrato (PREVISTA, APLICADA, INTERROMPIDA) e
--    as quatro origens de informacao. Datas e quantidades sao ILUSTRATIVAS:
--    nao representam esquema, intervalo ou prazo clinico, e nenhum evento
--    simula atraso ou reinicio.
--    registrado_por = quem lancou no sistema (Administrador/Vigilancia; o
--    Profissional nao escreve doses). "responsavel" = quem aplicou (texto livre,
--    nome ficticio).
-- ---------------------------------------------------------------
INSERT INTO doses_gestante
  (acompanhamento_id, numero_dose, data_prevista, data_aplicada, data_interrupcao,
   origem_informacao, observacao, situacao, unidade_aplicacao, responsavel, registrado_por)
VALUES
  -- DEMO-0001: 1 aplicada, 2 previstas futuras
  (@a1, 1, CURDATE() - INTERVAL 10 DAY, CURDATE() - INTERVAL 10 DAY, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'APLICADA', 'UBS Demonstração Centro', 'Aplicador Fictício A', @u_vig),
  (@a1, 2, CURDATE() + INTERVAL 3 DAY,  NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'PREVISTA', NULL, NULL, NULL),
  (@a1, 3, CURDATE() + INTERVAL 10 DAY, NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'PREVISTA', NULL, NULL, NULL),
  -- DEMO-0002: 3 aplicadas, com origens de informacao diferentes
  (@a2, 1, CURDATE() - INTERVAL 30 DAY, CURDATE() - INTERVAL 30 DAY, NULL, 'PEC', 'Registro fictício',
        'APLICADA', 'UBS Demonstração Norte', 'Aplicador Fictício B', @u_vig),
  (@a2, 2, CURDATE() - INTERVAL 22 DAY, CURDATE() - INTERVAL 22 DAY, NULL, 'PLANILHA_VIEP', 'Registro fictício',
        'APLICADA', 'UBS Demonstração Norte', 'Aplicador Fictício B', @u_vig),
  (@a2, 3, CURDATE() - INTERVAL 15 DAY, CURDATE() - INTERVAL 15 DAY, NULL, 'OUTRA_FONTE', 'Registro fictício',
        'APLICADA', 'UBS Demonstração Norte', 'Aplicador Fictício B', @u_vig),
  -- DEMO-0003: 1 aplicada
  (@a3, 1, CURDATE() - INTERVAL 12 DAY, CURDATE() - INTERVAL 12 DAY, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'APLICADA', 'UBS Demonstração Centro', 'Aplicador Fictício A', @u_vig),
  -- DEMO-0004: 1 aplicada e 1 interrompida (evento de interrupcao, sem reinicio)
  (@a4, 1, CURDATE() - INTERVAL 40 DAY, CURDATE() - INTERVAL 40 DAY, NULL, 'ATENDIMENTO_UNIDADE', NULL,
        'APLICADA', 'UBS Demonstração Norte', 'Aplicador Fictício B', @u_vig),
  (@a4, 2, CURDATE() - INTERVAL 33 DAY, NULL, CURDATE() - INTERVAL 30 DAY, 'ATENDIMENTO_UNIDADE',
        'Interrupção fictícia para demonstração',
        'INTERROMPIDA', NULL, NULL, @u_vig),
  -- DEMO-0005: 3 previstas futuras (a primeira para hoje)
  (@a5, 1, CURDATE(),                   NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL, 'PREVISTA', NULL, NULL, NULL),
  (@a5, 2, CURDATE() + INTERVAL 8 DAY,  NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL, 'PREVISTA', NULL, NULL, NULL),
  (@a5, 3, CURDATE() + INTERVAL 15 DAY, NULL, NULL, 'ATENDIMENTO_UNIDADE', NULL, 'PREVISTA', NULL, NULL, NULL);

-- ---------------------------------------------------------------
-- 8. VDRL de seguimento
--    Titulacao '1:1' em todos os registros: valor PLACEHOLDER, sem
--    significado clinico (a coluna e NOT NULL). DEMO-0001, 0004 e 0005
--    ficam sem VDRL de seguimento.
-- ---------------------------------------------------------------
INSERT INTO vdrl_seguimento (acompanhamento_id, numero_sequencial, data_exame, titulacao) VALUES
  (@a2, 1, CURDATE() - INTERVAL 20 DAY, '1:1'),
  (@a2, 2, CURDATE() - INTERVAL 2 DAY,  '1:1'),
  (@a3, 1, CURDATE() - INTERVAL 5 DAY,  '1:1');

-- ---------------------------------------------------------------
-- 9. Busca ativa (textos neutros)
-- ---------------------------------------------------------------
INSERT INTO busca_ativa_contatos
  (acompanhamento_id, data_contato, tipo_contato, profissional, resultado, necessidade_continuar, registrado_por)
VALUES
  (@a1, CURDATE() - INTERVAL 1 DAY,  'LIGACAO_TELEFONICA', 'Vigilância Demo',
        'Tentativa sem retorno (registro fictício)', TRUE,  @u_vig),
  (@a3, CURDATE() - INTERVAL 3 DAY,  'VISITA_DOMICILIAR',  'Vigilância Demo',
        'Contato não realizado; recado deixado (registro fictício)', TRUE, @u_vig),
  (@a4, CURDATE() - INTERVAL 6 DAY,  'BUSCA_ACS',          'Vigilância Demo',
        'Contato realizado; busca encerrada (registro fictício)', FALSE, @u_vig);

-- ---------------------------------------------------------------
-- 10. Conferencia rapida (o valor esperado esta no nome de cada coluna)
-- ---------------------------------------------------------------
SELECT
  (SELECT COUNT(*) FROM unidades_saude WHERE cnes LIKE 'DEMO%')               AS unidades_esperado_3,
  (SELECT COUNT(*) FROM usuarios WHERE email LIKE '%@demo.vigiasifilis.test') AS usuarios_esperado_5,
  (SELECT COUNT(*) FROM casos WHERE codigo LIKE 'DEMO-%')                     AS casos_esperado_5,
  (SELECT COUNT(*) FROM doses_gestante WHERE acompanhamento_id IN (@a1,@a2,@a3,@a4,@a5)) AS doses_esperado_12,
  (SELECT COUNT(*) FROM vdrl_seguimento WHERE acompanhamento_id IN (@a1,@a2,@a3,@a4,@a5)) AS vdrl_esperado_3,
  (SELECT COUNT(*) FROM busca_ativa_contatos WHERE acompanhamento_id IN (@a1,@a2,@a3,@a4,@a5)) AS buscas_esperado_3;