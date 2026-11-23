# SCRUM-43 - Contrato do módulo de casos

**Projeto:** VigiaSifilis

**Versão:** 1.2

**Data:** 16/11/2026


## Objetivo

Definir endpoints, campos, respostas, erros e permissões do módulo de casos. O cadastro cria a gestante (paciente) e o caso de gestação numa única operação transacional.

## Vigência e permissões

Esta seção é harmonizada pela [matriz de acesso da SCRUM-78](../contratos/SCRUM-78-matriz-de-acesso-casos.md), que substitui a regra anterior de ausência total de acesso do profissional ao módulo.

| Perfil | Consultar casos | Consultar doses | Registrar dose |
| --- | --- | --- | --- |
| Administrador | Permitido | Permitido | Permitido |
| Vigilância Epidemiológica | Permitido | Permitido | Permitido |
| Profissional de Unidade de Saúde | Permitido, sem recorte por unidade na implementação atual | Permitido | Negado (`403`) |

O comportamento atual de cadastro/atualização de casos, busca ativa e seguimento pelo profissional não representa política definitiva; permanece como **DECISION_REQUIRED** na SCRUM-78. Nenhuma funcionalidade nova deve reutilizar essa permissão sem contrato específico.

## Endpoints

### POST /api/casos — Cadastrar paciente + caso

| Campo | Tipo | Obrigatório | Regra |
| --- | --- | --- | --- |
| codigo | string | Sim | Informado pelo usuário. Único (uq_casos_codigo) |
| paciente.nome | string | Sim | Nome completo |
| paciente.cpf | string | Sim | Formato 000.000.000-00. Único (uq_pacientes_cpf) |
| paciente.contato | string | Não | Telefone/contato |
| semanasGestacionais | inteiro | Não | Se informado, de 0 a 42 |

*O campo status não é informado pelo usuário: o sistema grava o valor padrão "Acompanhamento ativo".*

### Demais Endpoints
- **GET /api/casos:** Pesquisar/listar casos por nome, codigo, status, dataInicio/dataFim, pagina e tamanhoPagina. Filtros por bairro e por unidade não fazem parte desta versão.
- **GET /api/casos/:id:** Retorna o caso, a paciente e, quando existir, o acompanhamento.
- **PUT /api/casos/:id:** Atualizar semanasGestacionais e status. Não permite alterar o codigo nem a paciente vinculada.

## Segurança e integridade

- `codigo` e `cpf` têm índice único no banco.
- Toda requisição sem token válido retorna 401.
- Toda requisição de um perfil não listado como permitido retorna 403 e deve gerar o evento de auditoria `ACCESS DENIED`.
- Criar paciente + caso é uma transação única (BEGIN/COMMIT/ROLLBACK).
- Toda criação e atualização de caso gera evento de auditoria (`CASE CREATED` / `CASE UPDATED`).

## Pendências para validação com a Vigilância

- Confirmar a decisão sobre CPF já cadastrado: recusar (409) ou reaproveitar a paciente e criar um novo caso.
- Confirmar os status possíveis do caso e as transições válidas.
- Confirmar se dados ausentes do banco, como bairro, data de nascimento e unidade notificadora, entram em uma próxima migration.
- Confirmar se o acesso do Administrador aos casos continua depois do MVP.
- Definir o vínculo de cada caso com uma unidade e o recorte de leitura por unidade.
- Definir a política final de escrita de casos, busca ativa e seguimento pelo Profissional de Unidade.
