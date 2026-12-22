-- Ficha materna (SCRUM-98): campos aditivos e referências independentes.
-- A migration não interpreta o campo legado unidade_equipe_pre_natal.

ALTER TABLE pacientes
  ADD COLUMN data_nascimento DATE NULL,
  ADD COLUMN nome_mae VARCHAR(150) NULL,
  ADD COLUMN raca_cor VARCHAR(30) NULL,
  ADD COLUMN escolaridade VARCHAR(60) NULL,
  ADD COLUMN bairro VARCHAR(120) NULL,
  ADD COLUMN logradouro VARCHAR(150) NULL,
  ADD COLUMN numero VARCHAR(20) NULL,
  ADD COLUMN complemento VARCHAR(100) NULL,
  ADD COLUMN zona VARCHAR(20) NULL;

ALTER TABLE casos
  ADD COLUMN numero_notificacao VARCHAR(40) NULL,
  ADD COLUMN unidade_notificadora_id BIGINT UNSIGNED NULL,
  ADD COLUMN equipe_notificadora VARCHAR(150) NULL,
  ADD COLUMN data_diagnostico DATE NULL,
  ADD COLUMN data_notificacao DATE NULL,
  ADD KEY idx_casos_unidade_notificadora (unidade_notificadora_id),
  ADD CONSTRAINT fk_casos_unidade_notificadora
    FOREIGN KEY (unidade_notificadora_id) REFERENCES unidades_saude (id);

ALTER TABLE acompanhamentos
  ADD COLUMN unidade_pre_natal_id BIGINT UNSIGNED NULL,
  ADD COLUMN equipe_pre_natal VARCHAR(150) NULL,
  ADD KEY idx_acompanhamentos_unidade_pre_natal (unidade_pre_natal_id),
  ADD CONSTRAINT fk_acompanhamentos_unidade_pre_natal
    FOREIGN KEY (unidade_pre_natal_id) REFERENCES unidades_saude (id);

-- Regulariza apenas casos antigos sem ficha/acompanhamento.
INSERT INTO acompanhamentos (caso_id)
SELECT c.id
FROM casos c
LEFT JOIN acompanhamentos a ON a.caso_id = c.id
WHERE a.id IS NULL;
