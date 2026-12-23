-- =====================================================================
-- seed_demo.sql | Massa ficticia integrada para demonstracao
-- =====================================================================
-- Use somente em banco de desenvolvimento/demonstracao, nunca em producao.
-- Requer migrations 001 a 009 aplicadas. Nao cria usuarios, senhas ou hashes.
--
-- Campos clinicos dos acompanhamentos permanecem NULL. O seguimento usa
-- somente o marcador textual FICTICIO, nao um resultado clinico. Eventos,
-- datas, contatos e pendencias sao sinteticos, sem dados reais ou decisoes.
--
-- O seed nao e idempotente: execute cleanup_demo.sql antes de reaplica-lo.
-- =====================================================================

-- 1. Unidades ficticias para demonstracao.
INSERT INTO unidades_saude (nome, cnes, tipo, ativa) VALUES
  ('UBS Demonstracao Centro', 'DEMO001', 'UBS', TRUE),
  ('UBS Demonstracao Norte',  'DEMO002', 'UBS', TRUE);

-- 2. Pacientes e casos tecnicos ficticios, sem dados clinicos preenchidos.
INSERT INTO pacientes (nome, cpf, contato) VALUES
  ('Ana Pessoa Ficticia',     '00000000191', NULL),
  ('Beatriz Pessoa Ficticia', '00000000272', NULL),
  ('Carla Pessoa Ficticia',   '00000000353', NULL),
  ('Debora Pessoa Ficticia',  '00000000434', NULL);

INSERT INTO casos (codigo, paciente_id, semanas_gestacionais) VALUES
  ('DEMO-0001', (SELECT id FROM pacientes WHERE cpf = '00000000191'), NULL),
  ('DEMO-0002', (SELECT id FROM pacientes WHERE cpf = '00000000272'), NULL),
  ('DEMO-0003', (SELECT id FROM pacientes WHERE cpf = '00000000353'), NULL),
  ('DEMO-0004', (SELECT id FROM pacientes WHERE cpf = '00000000434'), NULL);

-- Acompanhamentos vazios mantem informacoes clinicas como desconhecidas.
INSERT INTO acompanhamentos (caso_id)
SELECT id FROM casos WHERE codigo BETWEEN 'DEMO-0001' AND 'DEMO-0004';

SET @acomp_prevista = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0001');
SET @acomp_aplicada = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0002');
SET @acomp_busca = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0003');
SET @acomp_pendencia = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0004');

-- 3. Eventos de dose operacionais, nao uma sequencia ou esquema terapeutico.
INSERT INTO doses_gestante
  (acompanhamento_id, situacao, data_prevista, data_aplicada, data_interrupcao, origem_informacao, observacao)
VALUES
  (@acomp_prevista, 'PREVISTA', '2026-11-02', NULL, NULL, 'ATENDIMENTO_UNIDADE', 'Evento ficticio para demonstracao'),
  (@acomp_aplicada, 'APLICADA', NULL, '2026-11-03', NULL, 'PEC', 'Evento ficticio para demonstracao'),
  (@acomp_busca, 'INTERROMPIDA', NULL, NULL, '2026-11-04', 'PLANILHA_VIEP', 'Evento ficticio para demonstracao'),
  (@acomp_pendencia, 'APLICADA', NULL, '2026-11-05', NULL, 'OUTRA_FONTE', 'Evento ficticio para demonstracao');

-- 4. Seguimento demonstrativo. FICTICIO nao e resultado ou titulacao clinica.
INSERT INTO vdrl_seguimento (acompanhamento_id, numero_sequencial, data_exame, titulacao) VALUES
  (@acomp_aplicada, 1, '2026-11-06', 'FICTICIO'),
  (@acomp_aplicada, 2, '2026-11-20', 'FICTICIO');

-- 5. Historico de busca ativa com dados operacionais sem contato real.
INSERT INTO busca_ativa_contatos
  (acompanhamento_id, data_contato, tipo_contato, profissional, resultado, necessidade_continuar)
VALUES
  (@acomp_busca, '2026-11-07', 'LIGACAO_TELEFONICA', 'Equipe demonstracao ficticia', 'Tentativa sintetica sem contato real.', TRUE),
  (@acomp_busca, '2026-11-10', 'VISITA_DOMICILIAR', 'Equipe demonstracao ficticia', 'Registro de encerramento do cenario demonstrativo.', FALSE),
  (@acomp_pendencia, '2026-11-11', 'BUSCA_ACS', 'Equipe demonstracao ficticia', 'Tentativa sintetica sem contato real.', TRUE);

-- 6. Pendencias operacionais aberta e resolvida, sem associar usuarios reais.
INSERT INTO pendencias
  (caso_id, categoria, descricao, situacao, criado_em, resolvido_em, evidencia_resolucao)
VALUES
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0003'), 'DEMONSTRACAO',
   'Registro operacional ficticio para demonstracao; sem informacao clinica.',
   'ABERTA', '2026-11-12 09:00:00', NULL, NULL),
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0004'), 'DEMONSTRACAO',
   'Registro operacional ficticio para demonstracao; sem informacao clinica.',
   'RESOLVIDA', '2026-11-12 10:00:00', '2026-11-12 11:00:00',
   'Resolucao sintetica de demonstracao; sem informacao clinica.');

-- 7. Pos-parto operacional ficticio, sem diagnostico ou decisao clinica.
INSERT INTO acompanhamentos_pos_parto
  (caso_id, data_evento, situacao, destino_encaminhamento, observacao, criado_por)
VALUES
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0004'), '2026-11-13',
   'ENCAMINHADO', 'Referencia operacional ficticia',
   'Registro sintetico de demonstracao.', NULL);

SET @pos_parto = (SELECT id FROM acompanhamentos_pos_parto
  WHERE caso_id = (SELECT id FROM casos WHERE codigo = 'DEMO-0004'));

INSERT INTO historico_acompanhamento_pos_parto
  (acompanhamento_pos_parto_id, acao, situacao_anterior, situacao_nova,
   destino_encaminhamento, justificativa, executado_por)
VALUES
  (@pos_parto, 'POS_PARTO_CRIADO', NULL, 'ENCAMINHADO',
   'Referencia operacional ficticia',
   'Inclusao retrospectiva ficticia para demonstracao.', NULL);

-- Conferencia rapida: os valores retornados devem corresponder aos nomes.
SELECT
  (SELECT COUNT(*) FROM unidades_saude WHERE cnes LIKE 'DEMO%') AS unidades_esperado_2,
  (SELECT COUNT(*) FROM casos WHERE codigo BETWEEN 'DEMO-0001' AND 'DEMO-0004') AS casos_esperado_4,
  (SELECT COUNT(*) FROM doses_gestante WHERE acompanhamento_id IN (
    @acomp_prevista, @acomp_aplicada, @acomp_busca, @acomp_pendencia
  )) AS eventos_dose_esperado_4,
  (SELECT COUNT(*) FROM doses_gestante WHERE acompanhamento_id IN (
    @acomp_prevista, @acomp_aplicada, @acomp_busca, @acomp_pendencia
  ) AND situacao = 'PREVISTA') AS previstas_esperado_1,
  (SELECT COUNT(*) FROM doses_gestante WHERE acompanhamento_id IN (
    @acomp_prevista, @acomp_aplicada, @acomp_busca, @acomp_pendencia
  ) AND situacao = 'APLICADA') AS aplicadas_esperado_2,
  (SELECT COUNT(*) FROM doses_gestante WHERE acompanhamento_id IN (
    @acomp_prevista, @acomp_aplicada, @acomp_busca, @acomp_pendencia
  ) AND situacao = 'INTERROMPIDA') AS interrompidas_esperado_1,
  (SELECT COUNT(*) FROM vdrl_seguimento WHERE acompanhamento_id = @acomp_aplicada) AS registros_seguimento_esperado_2,
  (SELECT COUNT(*) FROM busca_ativa_contatos WHERE acompanhamento_id IN (@acomp_busca, @acomp_pendencia)) AS contatos_busca_esperado_3,
  (SELECT COUNT(*) FROM pendencias p JOIN casos c ON c.id = p.caso_id WHERE c.codigo BETWEEN 'DEMO-0001' AND 'DEMO-0004') AS pendencias_esperado_2,
  (SELECT COUNT(*) FROM pendencias p JOIN casos c ON c.id = p.caso_id WHERE c.codigo BETWEEN 'DEMO-0001' AND 'DEMO-0004' AND p.situacao = 'ABERTA') AS abertas_esperado_1,
  (SELECT COUNT(*) FROM pendencias p JOIN casos c ON c.id = p.caso_id WHERE c.codigo BETWEEN 'DEMO-0001' AND 'DEMO-0004' AND p.situacao = 'RESOLVIDA') AS resolvidas_esperado_1,
  (SELECT COUNT(*) FROM acompanhamentos_pos_parto a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0004') AS pos_parto_esperado_1,
  (SELECT COUNT(*) FROM historico_acompanhamento_pos_parto WHERE acompanhamento_pos_parto_id = @pos_parto) AS historico_pos_parto_esperado_1;
