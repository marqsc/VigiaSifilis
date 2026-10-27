# SCRUM-17 - Matriz RBAC e Eventos de Auditoria

**Projeto:** VigiaSífilis

**Versão:** 1.1

**Data:** 18/10/2026

## Objetivo

Definir regras de acesso por perfil e unidade para proteger dados sensíveis. A política base é a de privilégio mínimo.

## Matriz de permissões

*Legenda: C = Criar | L = Ler | A = Atualizar | E = Excluir/Desativar*

| Recurso | Administrador | Vigilância Epidemiológica | Profissional de Unidade |
| --- | --- | --- | --- |
| Usuários | C L A E (Todas) | L (Todas) | Sem acesso |
| Vínculo usuário unidade/equipe | C L A E (Todas) | L (Todas) | Sem acesso |
| Unidades de saúde / equipes | C L A E (Todas) | L (Todas) | L (Própria) |
| Cadastros de apoio | C L A E (Todas) | L A (Todas) | L (Própria) |
| Caso de gestante (paciente + caso) | C L A (Todas) | C L A (Todas) | Sem acesso nesta versão |
| Status/encerramento do caso | A (Todas) | A (Todas) | Sem acesso |
| Tratamento, Doses, Exames, Parceria, Pendências, Pós-parto | C L A (Todas) | C L A (Todas) | Sem acesso |
| Relatórios e indicadores | L (Todas - agregados) | L (Todas) | Sem acesso nesta versão |
| Exportação de relatório com dado sensível | Sem acesso | C (Todas) | Sem acesso |
| Log de auditoria | L (Todas) | L (Todas) | Sem acesso |

## Eventos de auditoria

Toda tentativa de acesso fora desta matriz retorna 403 e gera o evento `ACCESS DENIED`.

| Código do evento | Disparado quando |
| --- | --- |
| LOGIN_SUCCESS / LOGIN_FAILURE | Login bem-sucedido ou tentativa de login com credencial inválida |
| LOGOUT | Encerramento de sessão |
| USER_CREATED / USER_UPDATED | Cadastro ou edição de usuário |
| USER_ACTIVATED / USER_DEACTIVATED | Ativação/desativação de usuário |
| USER_UNIT_LINKED / USER_UNIT_UNLINKED | Vínculo de usuário a unidade/equipe alterado |
| ACCESS_DENIED | Requisição bloqueada por perfil/unidade sem permissão (403) |
| CASE_CREATED / CASE_UPDATED | Criação/edição de caso de gestação |
| TREATMENT_DOSE_REGISTERED | Registro de dose prevista/aplicada |
| EXAM_REGISTERED | Registro/edição de exame |
| PARTNER_UPDATED | Atualização de situação da parceria |
| PENDENCY_ACTIVE_SEARCH_REGISTERED | Registro de ação de busca ativa |
| POSTPARTUM_REGISTERED | Registro de desfecho da gestação/recém-nascido |
| REPORT_EXPORTED | Exportação de relatório com dado sensível |

## Segurança e rastreabilidade

- A checagem de permissão é feita sempre no backend, nunca apenas escondendo botão na tela.
- Toda ação sobre dado sensível é auditada, independentemente do perfil.
- O acesso do Administrador a dados clínicos é uma exceção deliberada da versão inicial e deve ser compensada pela auditoria de toda ação.
- Retenção do log: proposta inicial de manter o log de auditoria por, no mínimo, o tempo de vida do projeto acadêmico, sem expurgo automático na v1.0.

## Critérios de aceite atendidos

- Administrador consegue visualizar a matriz de permissões vigente por perfil e unidade.
- Tentativa de acesso fora do escopo é bloqueada com 403 e gera evento `ACCESS DENIED`.
- Toda ação sobre caso, tratamento, exame, parceria, pendência e pós-parto gera evento de auditoria com usuário, ação e timestamp.
- Log de auditoria é consultável somente por Administrador e Vigilância.