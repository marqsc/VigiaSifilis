-- ============================================================
-- Migration 003: Acompanhamento de Sífilis Gestacional e VDRL
-- ============================================================

-- -------------------------------------------------------------
-- 1. PACIENTES — dados cadastrais da gestante
-- -------------------------------------------------------------
CREATE TABLE pacientes (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome       VARCHAR(150)    NOT NULL,
  cpf        VARCHAR(14)     NOT NULL,
  contato    VARCHAR(30)     NULL,
  criado_em     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pacientes_cpf (cpf)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- 2. CASOS — cada episódio de sífilis de uma paciente
-- -------------------------------------------------------------
CREATE TABLE casos (
  id                      BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  codigo                  VARCHAR(20)      NOT NULL,
  paciente_id             BIGINT UNSIGNED  NOT NULL,
  semanas_gestacionais    SMALLINT UNSIGNED NULL,
  status_acompanhamento   VARCHAR(60)      NOT NULL DEFAULT 'Acompanhamento ativo',
  criado_em               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_casos_codigo (codigo),
  CONSTRAINT fk_casos_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- 3. ACOMPANHAMENTOS — dados clínicos consolidados (1:1 com caso)
-- -------------------------------------------------------------
CREATE TABLE acompanhamentos (
  id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  caso_id  BIGINT UNSIGNED NOT NULL,

  -- Pré-natal
  realizou_pre_natal              BOOLEAN NOT NULL DEFAULT FALSE,
  unidade_equipe_pre_natal        VARCHAR(150) NULL,
  idade_gestacional_diagnostico   ENUM('1_TRIMESTRE','2_TRIMESTRE','3_TRIMESTRE','NO_PARTO') NULL,

  -- Teste treponêmico
  resultado_teste_treponemico     ENUM('REAGENTE','NAO_REAGENTE','NAO_REALIZADO') NULL,
  tipo_teste_treponemico          VARCHAR(100) NULL,
  data_teste_treponemico          DATE NULL,

  -- Teste não treponêmico
  resultado_teste_nao_treponemico ENUM('REAGENTE','NAO_REAGENTE','NAO_REALIZADO') NULL,
  titulacao_teste_nao_treponemico VARCHAR(20)  NULL,
  data_teste_nao_treponemico      DATE NULL,

  -- Classificação clínica
  classificacao_clinica           ENUM('PRIMARIA','SECUNDARIA','TERCIARIA','LATENTE_RECENTE','LATENTE_TARDIA','IGNORADO') NULL,

  -- Tratamento da gestante
  esquema_prescrito_gestante      ENUM('DOSE_UNICA','03_DOSES') NULL,
  medicamento                     VARCHAR(150) NULL,
  justificativa_lesao_dose_unica  BOOLEAN NULL,
  tratamento_reiniciado           BOOLEAN NOT NULL DEFAULT FALSE,
  justificativa_reinicio          TEXT NULL,

  -- Parceiro sexual
  parceiro_convocado              BOOLEAN NOT NULL DEFAULT FALSE,
  parceiro_tratado                BOOLEAN NOT NULL DEFAULT FALSE,
  parceiro_tratado_concomitante   BOOLEAN NOT NULL DEFAULT FALSE,
  esquema_tratamento_parceiro     ENUM('DOSE_UNICA','03_DOSES') NULL,
  motivo_nao_tratar_parceiro      TEXT NULL,

  -- Busca ativa
  necessidade_busca_ativa         BOOLEAN NOT NULL DEFAULT FALSE,
  pendencia_descricao             VARCHAR(255) NULL,
  prazo_pendencia                 VARCHAR(100) NULL,

  -- Classificação final do tratamento
  classificacao_tratamento        ENUM('ADEQUADO','INADEQUADO','NAO_REALIZADO') NULL,

  criado_em     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_acompanhamentos_caso (caso_id),
  CONSTRAINT fk_acompanhamentos_caso FOREIGN KEY (caso_id) REFERENCES casos (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- 4. DOSES_GESTANTE — doses do tratamento (1:N com acompanhamento)
-- -------------------------------------------------------------
CREATE TABLE doses_gestante (
  id                  BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  acompanhamento_id   BIGINT UNSIGNED  NOT NULL,
  numero_dose         TINYINT UNSIGNED NOT NULL,
  data_prevista       DATE             NULL,
  data_aplicada       DATE             NULL,
  status              ENUM('PENDENTE','APLICADA','ATRASADA') NOT NULL DEFAULT 'PENDENTE',
  unidade_aplicacao   VARCHAR(150)     NULL,
  responsavel         VARCHAR(150)     NULL,
  registrado_por      BIGINT UNSIGNED  NULL,
  criado_em           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_doses_acomp_numero (acompanhamento_id, numero_dose),
  CONSTRAINT fk_doses_acompanhamento FOREIGN KEY (acompanhamento_id) REFERENCES acompanhamentos (id),
  CONSTRAINT fk_doses_registrado_por FOREIGN KEY (registrado_por)    REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- 5. VDRL_SEGUIMENTO — VDRL mensal de controle (1:N)
-- -------------------------------------------------------------
CREATE TABLE vdrl_seguimento (
  id                  BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  acompanhamento_id   BIGINT UNSIGNED  NOT NULL,
  numero_sequencial   TINYINT UNSIGNED NOT NULL,
  data_exame          DATE             NOT NULL,
  titulacao           VARCHAR(20)      NOT NULL,
  criado_em           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_vdrl_acomp_seq (acompanhamento_id, numero_sequencial),
  CONSTRAINT fk_vdrl_acompanhamento FOREIGN KEY (acompanhamento_id) REFERENCES acompanhamentos (id),
  INDEX idx_vdrl_data_exame (data_exame)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- 6. BUSCA_ATIVA_CONTATOS — histórico de tentativas (1:N)
-- -------------------------------------------------------------
CREATE TABLE busca_ativa_contatos (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  acompanhamento_id     BIGINT UNSIGNED NOT NULL,
  data_contato          DATE            NOT NULL,
  tipo_contato          ENUM('VISITA_DOMICILIAR','LIGACAO_TELEFONICA','MENSAGEM_WHATSAPP','BUSCA_ACS','OUTRO') NOT NULL,
  profissional          VARCHAR(150)    NOT NULL,
  resultado             TEXT            NOT NULL,
  necessidade_continuar BOOLEAN         NOT NULL DEFAULT TRUE,
  registrado_por        BIGINT UNSIGNED NULL,
  criado_em             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  CONSTRAINT fk_busca_acompanhamento  FOREIGN KEY (acompanhamento_id) REFERENCES acompanhamentos (id),
  CONSTRAINT fk_busca_registrado_por  FOREIGN KEY (registrado_por)    REFERENCES usuarios (id),
  INDEX idx_busca_data (data_contato),
  INDEX idx_busca_acomp (acompanhamento_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
