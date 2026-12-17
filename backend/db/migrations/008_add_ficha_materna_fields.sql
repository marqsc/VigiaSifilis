-- ============================================================
-- Migration 008: Campos da ficha materna (SCRUM-96)
-- Aplicação manual em bancos que já executaram as migrations 001-007.
-- ============================================================

ALTER TABLE pacientes
  ADD COLUMN data_nascimento DATE NULL AFTER contato,
  ADD COLUMN nome_mae VARCHAR(150) NULL AFTER data_nascimento,
  ADD COLUMN raca_cor VARCHAR(30) NULL AFTER nome_mae,
  ADD COLUMN escolaridade VARCHAR(60) NULL AFTER raca_cor,
  ADD COLUMN bairro VARCHAR(120) NULL AFTER escolaridade,
  ADD COLUMN logradouro VARCHAR(150) NULL AFTER bairro,
  ADD COLUMN numero VARCHAR(20) NULL AFTER logradouro,
  ADD COLUMN complemento VARCHAR(100) NULL AFTER numero,
  ADD COLUMN zona VARCHAR(20) NULL AFTER complemento;

ALTER TABLE casos
  ADD COLUMN numero_notificacao VARCHAR(40) NULL AFTER status_acompanhamento,
  ADD COLUMN unidade_notificadora VARCHAR(150) NULL AFTER numero_notificacao,
  ADD COLUMN equipe_notificadora VARCHAR(150) NULL AFTER unidade_notificadora,
  ADD COLUMN data_diagnostico DATE NULL AFTER equipe_notificadora,
  ADD COLUMN data_notificacao DATE NULL AFTER data_diagnostico;
