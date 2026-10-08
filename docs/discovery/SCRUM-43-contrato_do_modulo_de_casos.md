# SCRUM-43 - Contrato do módulo de casos

**Projeto:** VigiaSifilis

**Data:** 07/10/2026


## Objetivo

Definir endpoints, campos, respostas, erros e permissões do módulo de casos. O cadastro cria a gestante (paciente) e o caso de gestação numa única operação transacional.

## Permissoes

| Perfil | Acesso ao módulo de casos |
| --- | --- |
| Administrador | Acesso total (todas as unidades) |
| Vigilância Epidemiológica | Acesso total (todas as unidades) |
| Profissional de Unidade de Saúde | Sem acesso nesta versão |

## Endpoints

### POST /api/casos — Cadastrar gestante + caso
| Campo | Tipo | Obrigatorio | Descricao |
| --- | --- | --- | --- |
| codigoCaso | string | Sim | Único em toda a base |
| gestante.nome | string | Sim | Nome completo |
| gestante.dataNascimento | string | Sim | Usada para calcular idade |
| gestante.bairro | string | Sim | Usado em filtros e duplicidade |
| caso.unidadeNotificadoraId | integer | Sim | Deve existir e estar ativa |
| caso.semanasGestacao | integer | Sim | Entre 0 a 42 |
| caso.classificacaoClinica | string | Sim | Enum do cadastro de apoio |

### Demais Endpoints
- **GET /api/casos:** Pesquisar e listar casos.
- **GET /api/casos/:id:** Detalhe completo do caso.
- **PUT /api/casos/:id:** Atualizar dados do caso (não permite alterar código ou vínculo).

## Seguranca e rastreabilidade

- O `codigoCaso` tem índice único na base de dados.
- Toda a requisição sem token válido retorna 401.
- Um perfil sem permissão retorna 403 e gera evento `ACCESS_DENIED`.
- Toda a criação e atualização gera eventos de auditoria (`CASE_CREATED` / `CASE_UPDATED`).
- A criação é uma transação única (COMMIT/ROLLBACK) para evitar registos órfãos.

## Pendencias para validacao

- Confirmar se o Profissional de Unidade deve ter acesso nesta versão.
- Confirmar o critério exato de “nome semelhante” para o alerta de duplicidade.
- Confirmar os status possíveis e as transições válidas.
- Confirmar a obrigatoriedade do identificador (CPF/CNS) em ambiente académico.