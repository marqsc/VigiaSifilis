CREATE TABLE IF NOT EXISTS pendencias (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  caso_id BIGINT UNSIGNED NOT NULL,
  categoria VARCHAR(60) NOT NULL,
  descricao VARCHAR(2000) NOT NULL,
  situacao ENUM('ABERTA', 'RESOLVIDA') NOT NULL DEFAULT 'ABERTA',
  registrado_por BIGINT UNSIGNED NULL,
  registrado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolvido_por BIGINT UNSIGNED NULL,
  resolvido_em TIMESTAMP NULL,
  justificativa_resolucao VARCHAR(2000) NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_pendencias_caso FOREIGN KEY (caso_id) REFERENCES casos (id),
  CONSTRAINT fk_pendencias_registrado_por FOREIGN KEY (registrado_por) REFERENCES usuarios (id) ON DELETE SET NULL,
  CONSTRAINT fk_pendencias_resolvido_por FOREIGN KEY (resolvido_por) REFERENCES usuarios (id) ON DELETE SET NULL,
  INDEX idx_pendencias_caso_data (caso_id, registrado_em),
  INDEX idx_pendencias_situacao_data (situacao, registrado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
