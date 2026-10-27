-- ============================================================
-- Migration 005: Adequação de doses_gestante ao contrato SCRUM-50
-- ============================================================
-- Altera a tabela doses_gestante para refletir o modelo de eventos
-- operacionais independentes (append-only) conforme contrato aprovado.
-- ============================================================

-- 1. Criar índice explícito em acompanhamento_id antes de remover a unique key,
--    pois o MySQL exige um índice para manter a foreign key fk_doses_acompanhamento.
ALTER TABLE doses_gestante
  ADD INDEX idx_doses_acompanhamento (acompanhamento_id);

-- 2. Remover a chave única (acompanhamento_id, numero_dose)
--    O contrato exige que múltiplos eventos sejam permitidos por caso;
--    não há mais identificação por número de dose.
ALTER TABLE doses_gestante
  DROP INDEX uq_doses_acomp_numero;

-- 3. Tornar numero_dose nullable (pode conter NULL para eventos novos)
--    para compatibilidade com dados legados existentes.
ALTER TABLE doses_gestante
  MODIFY COLUMN numero_dose TINYINT UNSIGNED NULL;

-- 4. Adicionar colunas novas com defaults transitórios para acomodar registros legados
ALTER TABLE doses_gestante
  ADD COLUMN data_interrupcao DATE NULL AFTER data_aplicada,
  ADD COLUMN origem_informacao ENUM(
    'ATENDIMENTO_UNIDADE',
    'PEC',
    'PLANILHA_VIEP',
    'OUTRA_FONTE'
  ) NOT NULL DEFAULT 'ATENDIMENTO_UNIDADE' AFTER data_interrupcao,
  ADD COLUMN observacao TEXT NULL AFTER origem_informacao;

-- 5. Expandir o ENUM temporariamente para permitir normalizar status legados
ALTER TABLE doses_gestante
  MODIFY COLUMN status ENUM('PENDENTE','APLICADA','ATRASADA','PREVISTA','INTERROMPIDA') NOT NULL DEFAULT 'PREVISTA';

UPDATE doses_gestante
  SET status = 'PREVISTA'
  WHERE status = 'PENDENTE';

UPDATE doses_gestante
  SET status = 'INTERROMPIDA'
  WHERE status = 'ATRASADA';

-- 6. Renomear status -> situacao e aplicar os valores finais do contrato
ALTER TABLE doses_gestante
  CHANGE COLUMN status situacao ENUM('PREVISTA','APLICADA','INTERROMPIDA') NOT NULL;
