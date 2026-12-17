-- ============================================================
-- Rollback da Migration 008: Campos da ficha materna (SCRUM-96)
-- Reversão manual caso seja necessário desfazer a migration 008.
-- ============================================================

ALTER TABLE casos
  DROP COLUMN data_notificacao,
  DROP COLUMN data_diagnostico,
  DROP COLUMN equipe_notificadora,
  DROP COLUMN unidade_notificadora,
  DROP COLUMN numero_notificacao;

ALTER TABLE pacientes
  DROP COLUMN zona,
  DROP COLUMN complemento,
  DROP COLUMN numero,
  DROP COLUMN logradouro,
  DROP COLUMN bairro,
  DROP COLUMN escolaridade,
  DROP COLUMN raca_cor,
  DROP COLUMN nome_mae,
  DROP COLUMN data_nascimento;
