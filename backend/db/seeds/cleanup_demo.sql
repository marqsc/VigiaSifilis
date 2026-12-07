-- =====================================================================
-- cleanup_demo.sql | SCRUM-60 - Remove a massa ficticia de demonstracao
-- =====================================================================
-- Remove somente identificadores DEMO-*, CNES DEMO% e, se criadas
-- localmente, contas no dominio @demo.vigiasifilis.test.
-- Use apenas em banco de desenvolvimento/demonstracao.
-- =====================================================================

SET SQL_SAFE_UPDATES = 0;

-- Guarda as pacientes dos casos DEMO antes de remover os filhos.
DROP TEMPORARY TABLE IF EXISTS tmp_demo_pacientes;
CREATE TEMPORARY TABLE tmp_demo_pacientes AS
  SELECT DISTINCT paciente_id AS id FROM casos WHERE codigo LIKE 'DEMO-%';

-- Filhos dos acompanhamentos dos casos DEMO.
DELETE FROM pendencias
WHERE caso_id IN (SELECT id FROM casos WHERE codigo LIKE 'DEMO-%');
DELETE FROM busca_ativa_contatos
WHERE acompanhamento_id IN (
  SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo LIKE 'DEMO-%'
);
DELETE FROM vdrl_seguimento
WHERE acompanhamento_id IN (
  SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo LIKE 'DEMO-%'
);
DELETE FROM doses_gestante
WHERE acompanhamento_id IN (
  SELECT a.id FROM acompanhamentos a JOIN casos c ON c.id = a.caso_id WHERE c.codigo LIKE 'DEMO-%'
);
DELETE FROM acompanhamentos
WHERE caso_id IN (SELECT id FROM casos WHERE codigo LIKE 'DEMO-%');
DELETE FROM casos WHERE codigo LIKE 'DEMO-%';

-- Remove pacientes somente se nao houver outro caso vinculado a elas.
DELETE FROM pacientes
WHERE id IN (SELECT id FROM tmp_demo_pacientes)
  AND NOT EXISTS (SELECT 1 FROM casos WHERE casos.paciente_id = pacientes.id);
DROP TEMPORARY TABLE IF EXISTS tmp_demo_pacientes;

-- Limpa auditoria e contas de demonstracao criadas localmente, por identificador restrito.
DELETE FROM auditoria
WHERE usuario_id IN (SELECT id FROM usuarios WHERE email LIKE '%@demo.vigiasifilis.test')
   OR JSON_UNQUOTE(JSON_EXTRACT(detalhes, '$.email')) LIKE '%@demo.vigiasifilis.test';
DELETE FROM usuarios WHERE email LIKE '%@demo.vigiasifilis.test';
DELETE FROM usuario_unidades
WHERE unidade_id IN (SELECT id FROM unidades_saude WHERE cnes LIKE 'DEMO%');
DELETE FROM unidades_saude WHERE cnes LIKE 'DEMO%';

SET SQL_SAFE_UPDATES = 1;

-- Conferencia: todas as colunas devem retornar 0.
SELECT
  (SELECT COUNT(*) FROM casos WHERE codigo LIKE 'DEMO-%') AS casos_demo,
  (SELECT COUNT(*) FROM pacientes
   WHERE cpf IN ('00000000191', '00000000272', '00000000353', '00000000434')
      OR cpf BETWEEN '90000001001' AND '90000001060') AS pacientes_demo,
  (SELECT COUNT(*) FROM doses_gestante d JOIN acompanhamentos a ON a.id = d.acompanhamento_id
   JOIN casos c ON c.id = a.caso_id WHERE c.codigo LIKE 'DEMO-%') AS doses_demo,
  (SELECT COUNT(*) FROM vdrl_seguimento v JOIN acompanhamentos a ON a.id = v.acompanhamento_id
   JOIN casos c ON c.id = a.caso_id WHERE c.codigo LIKE 'DEMO-%') AS seguimentos_demo,
  (SELECT COUNT(*) FROM busca_ativa_contatos b JOIN acompanhamentos a ON a.id = b.acompanhamento_id
   JOIN casos c ON c.id = a.caso_id WHERE c.codigo LIKE 'DEMO-%') AS contatos_demo,
  (SELECT COUNT(*) FROM pendencias p JOIN casos c ON c.id = p.caso_id WHERE c.codigo LIKE 'DEMO-%') AS pendencias_demo,
  (SELECT COUNT(*) FROM unidades_saude WHERE cnes LIKE 'DEMO%') AS unidades_demo;
