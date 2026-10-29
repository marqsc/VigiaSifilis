-- =====================================================================
-- seed_demo.sql | SCRUM-60 - Massa tecnica ficticia para demonstracao
-- =====================================================================
-- Use somente em banco de desenvolvimento/demonstracao, nunca em producao.
-- Esta massa nao cria usuarios, senhas ou hashes. As contas de demonstracao
-- devem ser provisionadas localmente pelo responsavel, fora do Git.
--
-- Os eventos de dose abaixo sao independentes: nao representam esquema,
-- sequencia, intervalo, atraso, reinicio ou qualquer regra clinica.
-- =====================================================================

-- 1. Unidades ficticias para vinculos locais de usuarios de demonstracao.
INSERT INTO unidades_saude (nome, cnes, tipo, ativa) VALUES
  ('UBS Demonstração Centro', 'DEMO001', 'UBS', TRUE),
  ('UBS Demonstração Norte',  'DEMO002', 'UBS', TRUE);

-- 2. Pacientes e casos tecnicos ficticios, sem dados clinicos preenchidos.
INSERT INTO pacientes (nome, cpf, contato) VALUES
  ('Ana Pessoa Fictícia',     '00000000191', NULL),
  ('Beatriz Pessoa Fictícia', '00000000272', NULL),
  ('Carla Pessoa Fictícia',   '00000000353', NULL),
  ('Débora Pessoa Fictícia',  '00000000434', NULL);

INSERT INTO casos (codigo, paciente_id, semanas_gestacionais) VALUES
  ('DEMO-0001', (SELECT id FROM pacientes WHERE cpf = '00000000191'), NULL),
  ('DEMO-0002', (SELECT id FROM pacientes WHERE cpf = '00000000272'), NULL),
  ('DEMO-0003', (SELECT id FROM pacientes WHERE cpf = '00000000353'), NULL),
  ('DEMO-0004', (SELECT id FROM pacientes WHERE cpf = '00000000434'), NULL);

-- 3. Acompanhamentos vazios: sao necessarios apenas como vinculo dos eventos.
INSERT INTO acompanhamentos (caso_id) VALUES
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0001')),
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0002')),
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0003')),
  ((SELECT id FROM casos WHERE codigo = 'DEMO-0004'));

SET @acomp_prevista = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0001');
SET @acomp_aplicada_pec = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0002');
SET @acomp_interrompida = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0003');
SET @acomp_aplicada_outra = (SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo = 'DEMO-0004');

-- 4. Eventos independentes de dose conforme a migration 005/SCRUM-50.
-- Nao usar numero_dose, unidade_aplicacao, responsavel ou registrado_por.
INSERT INTO doses_gestante
  (acompanhamento_id, situacao, data_prevista, data_aplicada, data_interrupcao, origem_informacao, observacao)
VALUES
  (@acomp_prevista, 'PREVISTA', CURDATE(), NULL, NULL, 'ATENDIMENTO_UNIDADE', 'Evento técnico fictício'),
  (@acomp_aplicada_pec, 'APLICADA', NULL, CURDATE(), NULL, 'PEC', 'Evento técnico fictício'),
  (@acomp_interrompida, 'INTERROMPIDA', NULL, NULL, CURDATE(), 'PLANILHA_VIEP', 'Evento técnico fictício'),
  (@acomp_aplicada_outra, 'APLICADA', NULL, CURDATE(), NULL, 'OUTRA_FONTE', 'Evento técnico fictício');

-- Conferencia rapida: cada coluna deve retornar o valor indicado no nome.
SELECT
  (SELECT COUNT(*) FROM unidades_saude WHERE cnes LIKE 'DEMO%') AS unidades_esperado_2,
  (SELECT COUNT(*) FROM casos WHERE codigo LIKE 'DEMO-%') AS casos_esperado_4,
  (SELECT COUNT(*) FROM doses_gestante WHERE acompanhamento_id IN (
    @acomp_prevista, @acomp_aplicada_pec, @acomp_interrompida, @acomp_aplicada_outra
  )) AS eventos_dose_esperado_4,
  (SELECT COUNT(*) FROM doses_gestante WHERE situacao = 'PREVISTA' AND acompanhamento_id = @acomp_prevista) AS prevista_esperado_1,
  (SELECT COUNT(*) FROM doses_gestante WHERE situacao = 'APLICADA' AND acompanhamento_id IN (@acomp_aplicada_pec, @acomp_aplicada_outra)) AS aplicada_esperado_2,
  (SELECT COUNT(*) FROM doses_gestante WHERE situacao = 'INTERROMPIDA' AND acompanhamento_id = @acomp_interrompida) AS interrompida_esperado_1;
