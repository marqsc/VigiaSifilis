CREATE TABLE IF NOT EXISTS acompanhamentos_pos_parto (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  caso_id BIGINT UNSIGNED NOT NULL,
  data_evento DATE NOT NULL,
  situacao ENUM('EM_ACOMPANHAMENTO', 'ENCAMINHADO', 'ENCERRADO') NOT NULL,
  destino_encaminhamento VARCHAR(150) NULL,
  observacao VARCHAR(500) NULL,
  criado_por BIGINT UNSIGNED NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pos_parto_caso (caso_id),
  CONSTRAINT fk_pos_parto_caso FOREIGN KEY (caso_id) REFERENCES casos (id),
  CONSTRAINT fk_pos_parto_criado_por FOREIGN KEY (criado_por) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS historico_acompanhamento_pos_parto (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  acompanhamento_pos_parto_id BIGINT UNSIGNED NOT NULL,
  acao ENUM('POS_PARTO_CRIADO', 'POS_PARTO_SITUACAO_ALTERADA', 'POS_PARTO_REABERTO') NOT NULL,
  situacao_anterior ENUM('EM_ACOMPANHAMENTO', 'ENCAMINHADO', 'ENCERRADO') NULL,
  situacao_nova ENUM('EM_ACOMPANHAMENTO', 'ENCAMINHADO', 'ENCERRADO') NOT NULL,
  destino_encaminhamento VARCHAR(150) NULL,
  justificativa VARCHAR(500) NULL,
  ocorrido_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  executado_por BIGINT UNSIGNED NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_hist_pos_parto_acompanhamento FOREIGN KEY (acompanhamento_pos_parto_id) REFERENCES acompanhamentos_pos_parto (id),
  CONSTRAINT fk_hist_pos_parto_executado_por FOREIGN KEY (executado_por) REFERENCES usuarios (id) ON DELETE SET NULL,
  INDEX idx_hist_pos_parto_data (acompanhamento_pos_parto_id, ocorrido_em, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
