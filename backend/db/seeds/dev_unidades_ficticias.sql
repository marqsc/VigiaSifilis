
-- Dados exclusivamente fictícios para desenvolvimento e demonstração.
-- Pode ser executado novamente sem duplicar as unidades por CNES.

INSERT INTO unidades_saude (nome, cnes, tipo) VALUES
  ('UBS Jardim das Flores (fictícia)', '9000001', 'UBS'),
  ('UBS Vila Nova (fictícia)', '9000002', 'UBS'),
  ('CTA Centro (fictício)', '9000003', 'CTA'),
  ('Maternidade Central (fictícia)', '9000004', 'Maternidade')
AS nova_unidade
ON DUPLICATE KEY UPDATE
  nome = nova_unidade.nome,
  tipo = nova_unidade.tipo;
