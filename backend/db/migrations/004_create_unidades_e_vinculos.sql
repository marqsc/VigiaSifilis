-- Base mínima de unidades para o vínculo com usuários (US08).
-- O CRUD completo de unidades/equipes pertence à US09.
CREATE TABLE IF NOT EXISTS unidades_saude (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome          VARCHAR(150) NOT NULL,
  cnes          CHAR(7) NULL,
  tipo          VARCHAR(50) NULL,
  ativa         BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_unidades_cnes (cnes)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS usuario_unidades (
  usuario_id BIGINT UNSIGNED NOT NULL,
  unidade_id BIGINT UNSIGNED NOT NULL,
  criado_em  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (usuario_id, unidade_id),
  CONSTRAINT fk_uu_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_uu_unidade FOREIGN KEY (unidade_id) REFERENCES unidades_saude (id),
  INDEX idx_uu_unidade (unidade_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
