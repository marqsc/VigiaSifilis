-- =====================================================================
-- cleanup_demo.sql  |  SCRUM-60 - Remove a massa ficticia de demonstracao
-- =====================================================================
-- Remove SOMENTE o que pertence aos casos com codigo DEMO-% (e as pacientes
-- ligadas a eles, inclusive as criadas pela API durante o aceite), os
-- usuarios @demo.vigiasifilis.test e as unidades com CNES DEMO%.
-- Use apenas em banco de desenvolvimento/demonstracao.
-- =====================================================================

SET SQL_SAFE_UPDATES = 0;

-- 0. Guarda as pacientes dos casos DEMO antes de apagar os casos
DROP TEMPORARY TABLE IF EXISTS tmp_demo_pacientes;
CREATE TEMPORARY TABLE tmp_demo_pacientes AS
  SELECT DISTINCT paciente_id AS id FROM casos WHERE codigo LIKE 'DEMO-%';

-- 1. Filhos dos acompanhamentos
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

-- 2. Acompanhamentos, casos e pacientes
DELETE FROM acompanhamentos
WHERE caso_id IN (SELECT id FROM casos WHERE codigo LIKE 'DEMO-%');
DELETE FROM casos WHERE codigo LIKE 'DEMO-%';
DELETE FROM pacientes WHERE id IN (SELECT id FROM tmp_demo_pacientes);
DROP TEMPORARY TABLE IF EXISTS tmp_demo_pacientes;

-- 3. Auditoria gerada pelos usuarios demo (inclui tentativas de login com e-mail demo)
DELETE FROM auditoria
WHERE usuario_id IN (SELECT id FROM usuarios WHERE email LIKE '%@demo.vigiasifilis.test')
   OR JSON_UNQUOTE(JSON_EXTRACT(detalhes, '$.email')) LIKE '%@demo.vigiasifilis.test';

-- 4. Usuarios demo (usuario_unidades some por ON DELETE CASCADE) e unidades demo
DELETE FROM usuarios WHERE email LIKE '%@demo.vigiasifilis.test';
DELETE FROM unidades_saude WHERE cnes LIKE 'DEMO%';

SET SQL_SAFE_UPDATES = 1;

-- Conferencia: todas as colunas devem retornar 0
SELECT
  (SELECT COUNT(*) FROM casos WHERE codigo LIKE 'DEMO-%')                     AS casos_demo,
  (SELECT COUNT(*) FROM pacientes WHERE cpf IN ('00000000191','00000000272','00000000353',
      '00000000434','00000000515','00000009903','00000009814','00000009733')) AS pacientes_demo,
  (SELECT COUNT(*) FROM usuarios WHERE email LIKE '%@demo.vigiasifilis.test') AS usuarios_demo,
  (SELECT COUNT(*) FROM unidades_saude WHERE cnes LIKE 'DEMO%')               AS unidades_demo;
