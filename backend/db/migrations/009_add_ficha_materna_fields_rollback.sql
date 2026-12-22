-- Rollback estrutural da migration 009. Não remove acompanhamentos para não
-- descartar possíveis atualizações realizadas após a aplicação da migration.

ALTER TABLE acompanhamentos
  DROP FOREIGN KEY fk_acompanhamentos_unidade_pre_natal,
  DROP INDEX idx_acompanhamentos_unidade_pre_natal,
  DROP COLUMN equipe_pre_natal,
  DROP COLUMN unidade_pre_natal_id;

ALTER TABLE casos
  DROP FOREIGN KEY fk_casos_unidade_notificadora,
  DROP INDEX idx_casos_unidade_notificadora,
  DROP COLUMN data_notificacao,
  DROP COLUMN data_diagnostico,
  DROP COLUMN equipe_notificadora,
  DROP COLUMN unidade_notificadora_id,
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
