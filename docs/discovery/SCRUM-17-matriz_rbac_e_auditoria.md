# SCRUM-17 - Matriz RBAC e eventos de auditoria

**Projeto:** VigiaSifilis

**Data:** 25/09/2026

## Objetivo

Definir regras de acesso por perfil (RBAC) e mapear os eventos de auditoria para proteger dados sensíveis. A política base é a de privilégio mínimo.

## Matriz de permissoes

*Legenda: C = Criar | L = Ler | A = Atualizar | E = Excluir*

| Recurso | Administrador | Vigilancia | Profissional de Unidade |
| --- | --- | --- | --- |
| Usuários | C L A E (Todas) | L (Própria) | Sem acesso |
| Unidades e Equipes | C L A E (Todas) | L (Todas) | L (Própria) |
| Caso de gestante | Sem acesso | C L A (Todas) | C L A (Própria) |
| Dados Clínicos (Exames/Tratamento) | Sem acesso | C L A (Todas) | C L A (Própria) |
| Relatórios e indicadores | L (Todas - Gestão) | L (Todas) | L (Própria) |
| Exportação com dados sensíveis | Sem acesso | C (Todas) | C (Própria) |
| Log de auditoria | L (Todas) | L (Todas) | Sem acesso |

## Eventos de auditoria

| Codigo do evento | Disparado quando |
| --- | --- |
| LOGIN_SUCCESS / FAILURE | Tentativa de início de sessão |
| LOGOUT | Encerramento de sessão |
| USER_CREATED / UPDATED | Cadastro ou edição de utilizador |
| ACCESS_DENIED | Requisição bloqueada (403) |
| CASE_CREATED / UPDATED | Criação ou edição de caso |
| TREATMENT_DOSE_REGISTERED | Registo de dose prevista ou aplicada |
| EXAM_REGISTERED | Registo ou edição de exame |
| POSTPARTUM_REGISTERED | Registo de desfecho da gestação |

## Seguranca e rastreabilidade

- Dados clínicos de gestantes são visíveis apenas para Vigilância e Profissionais vinculados à unidade.
- Administradores não visualizam dados clínicos por defeito.
- A verificação de permissões é sempre feita no backend (middleware) e nunca apenas na interface (frontend).
- Ações sobre dados sensíveis são sempre auditadas, independentemente do perfil.
- Na versão 1.0, nenhum dado clínico é apagado; o status é alterado para manter o histórico.

## Criterios de aceite atendidos

- Administrador consegue visualizar a matriz de permissões vigente.
- Acesso fora do escopo ou perfil é bloqueado (403) e gera `ACCESS_DENIED`.
- Toda a ação clínica gera um evento de auditoria com utilizador, ação e timestamp.
- Log de auditoria é consultável unicamente pelo Administrador e Vigilância.