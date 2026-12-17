-- Vínculos da ficha materna com o catálogo de unidades de saúde (SCRUM-97).
ALTER TABLE casos
  ADD COLUMN unidade_notificadora_id BIGINT UNSIGNED NULL AFTER unidade_notificadora,
  ADD KEY idx_casos_unidade_notificadora (unidade_notificadora_id),
  ADD CONSTRAINT fk_casos_unidade_notificadora
    FOREIGN KEY (unidade_notificadora_id) REFERENCES unidades_saude (id);

ALTER TABLE acompanhamentos
  ADD COLUMN unidade_pre_natal_id BIGINT UNSIGNED NULL AFTER realizou_pre_natal,
  ADD KEY idx_acompanhamentos_unidade_pre_natal (unidade_pre_natal_id),
  ADD CONSTRAINT fk_acompanhamentos_unidade_pre_natal
    FOREIGN KEY (unidade_pre_natal_id) REFERENCES unidades_saude (id);

UPDATE casos c
JOIN unidades_saude u ON LOWER(TRIM(u.nome)) = LOWER(TRIM(c.unidade_notificadora))
SET c.unidade_notificadora_id = u.id
WHERE c.unidade_notificadora_id IS NULL AND c.unidade_notificadora IS NOT NULL;

UPDATE acompanhamentos a
JOIN unidades_saude u ON LOWER(TRIM(u.nome)) = LOWER(TRIM(a.unidade_equipe_pre_natal))
SET a.unidade_pre_natal_id = u.id
WHERE a.unidade_pre_natal_id IS NULL AND a.unidade_equipe_pre_natal IS NOT NULL;

INSERT INTO acompanhamentos (caso_id)
SELECT c.id FROM casos c
LEFT JOIN acompanhamentos a ON a.caso_id = c.id
WHERE a.id IS NULL;
