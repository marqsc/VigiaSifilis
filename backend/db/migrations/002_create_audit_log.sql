CREATE TABLE IF NOT EXISTS auditoria (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id      BIGINT UNSIGNED NULL,
  entidade        VARCHAR(60)     NOT NULL,
  entidade_id     BIGINT UNSIGNED NULL,
  acao            VARCHAR(60)     NOT NULL,
  detalhes        JSON            NULL,
  ip_origem       VARCHAR(45)     NULL,
  ocorrido_em     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_auditoria_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    ON DELETE SET NULL,

  INDEX idx_auditoria_entidade (entidade, entidade_id),
  INDEX idx_auditoria_usuario (usuario_id),
  INDEX idx_auditoria_ocorrido_em (ocorrido_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;