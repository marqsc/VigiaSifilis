-- ============================================================
-- Migration 005: Adequação de doses_gestante ao contrato SCRUM-50
-- ============================================================
-- Altera a tabela doses_gestante para refletir o modelo de eventos
-- operacionais independentes (append-only) conforme contrato aprovado.
-- ============================================================

-- 1. Remover a chave única (acompanhamento_id, numero_dose)
--    O contrato exige que múltiplos eventos sejam permitidos por caso;
--    não há mais identificação por número de dose.
ALTER TABLE doses_gestante
  DROP INDEX uq_doses_acomp_numero;

-- 2. Tornar numero_dose nullable (pode conter NULL para eventos novos)
--    ou remover — mantemos nullable para compatibilidade com dados existentes.
ALTER TABLE doses_gestante
  MODIFY COLUMN numero_dose TINYINT UNSIGNED NULL;

-- 3. Alterar o ENUM de status para as situações do contrato.
--    Valores anteriores: PENDENTE, APLICADA, ATRASADA
--    Valores novos:      PREVISTA, APLICADA, INTERROMPIDA
ALTER TABLE doses_gestante
  MODIFY COLUMN status ENUM('PREVISTA','APLICADA','INTERROMPIDA') NOT NULL;

-- 4. Adicionar coluna data_interrupcao (obrigatória quando situacao=INTERROMPIDA)
ALTER TABLE doses_gestante
  ADD COLUMN data_interrupcao DATE NULL
  AFTER data_aplicada;

-- 5. Adicionar coluna origem_informacao (obrigatória em todo evento)
ALTER TABLE doses_gestante
  ADD COLUMN origem_informacao ENUM(
    'ATENDIMENTO_UNIDADE',
    'PEC',
    'PLANILHA_VIEP',
    'OUTRA_FONTE'
  ) NOT NULL
  AFTER data_interrupcao;

-- 6. Adicionar coluna observacao (texto livre, opcional)
ALTER TABLE doses_gestante
  ADD COLUMN observacao TEXT NULL
  AFTER origem_informacao;

-- 7. Renomear status -> situacao para alinhar com a nomenclatura do contrato.
--    (Feito por último para evitar conflito com o ALTER COLUMN acima.)
ALTER TABLE doses_gestante
  CHANGE COLUMN status situacao ENUM('PREVISTA','APLICADA','INTERROMPIDA') NOT NULL;
