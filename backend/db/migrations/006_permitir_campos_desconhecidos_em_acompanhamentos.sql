-- Permite registrar ausência de informação clínica sem inferir valores negativos.
ALTER TABLE acompanhamentos
  MODIFY realizou_pre_natal BOOLEAN NULL DEFAULT NULL,
  MODIFY tratamento_reiniciado BOOLEAN NULL DEFAULT NULL,
  MODIFY parceiro_convocado BOOLEAN NULL DEFAULT NULL,
  MODIFY parceiro_tratado BOOLEAN NULL DEFAULT NULL,
  MODIFY parceiro_tratado_concomitante BOOLEAN NULL DEFAULT NULL,
  MODIFY necessidade_busca_ativa BOOLEAN NULL DEFAULT NULL;
