# Contrato operacional de pendências — SCRUM-79

**Status:** aprovado para implementação na Sprint 6.
**Data:** 18/11/2026 (atualizado em 23/11/2026 com extensão SCRUM-74).
**Escopo:** pendências operacionais vinculadas a um caso. Este contrato não
define protocolo clínico, prazo automático, alerta ou conduta assistencial.

## Finalidade

Registrar pendências operacionais e acompanhá-las até a resolução manual,
preservando a rastreabilidade do que foi informado e de quem realizou a ação.

## Autorização

| Operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade |
| --- | --- | --- | --- |
| Consultar pendências do caso | Sim | Sim | Não |
| Consultar fila geral de pendências | Sim | Sim | Não |
| Criar pendência | Sim | Sim | Não |
| Resolver pendência | Sim | Sim | Não |

Todas as operações exigem autenticação. A API é responsável pelo bloqueio de
perfis não autorizados; a interface apenas reflete essa permissão. Esta matriz
segue a [SCRUM-78 — Matriz de acesso do módulo de casos](SCRUM-78-matriz-de-acesso-casos.md).

## Estados e comportamento

| Estado | Significado | Transição permitida |
| --- | --- | --- |
| `ABERTA` | Pendência operacional registrada e ainda não concluída. | Estado inicial na criação. |
| `RESOLVIDA` | Pendência concluída manualmente por perfil autorizado. | `ABERTA` → `RESOLVIDA`. |

Na Sprint 6 não há edição, exclusão física ou reabertura. Resolver uma
pendência não altera automaticamente o estado do caso, não inicia busca ativa
e não gera alerta clínico.

## Contrato HTTP

### Consultar pendências de um caso

`GET /api/casos/:codigo/pendencias`

Filtro opcional: `?situacao=ABERTA` (ou `?situacao=RESOLVIDA`).

Retorna `200 OK`, inclusive quando não houver registros.

```json
{
  "pendencias": [
    {
      "id": 1,
      "categoria": "DOCUMENTACAO",
      "descricao": "Aguardando confirmação de informação operacional.",
      "situacao": "ABERTA",
      "criadoEm": "2026-11-18T10:00:00.000Z",
      "criadoPor": { "id": 5, "nome": "Usuário autorizado" },
      "resolvidoEm": null,
      "resolvidoPor": null,
      "evidenciaResolucao": null
    }
  ]
}
```

### Consultar fila geral de pendências (extensão SCRUM-74)

`GET /api/pendencias`

Filtros opcionais via query parameters:
- `situacao`: `ABERTA` ou `RESOLVIDA` (opcional).
- `limite`: inteiro entre 1 e 100 (padrão: 50).
- `offset`: inteiro maior ou igual a 0 (padrão: 0).

Retorna `200 OK` com a lista paginada de pendências de todos os casos aos quais o perfil tem acesso, ordenadas de forma decrescente pela data de criação.

```json
{
  "pendencias": [
    {
      "id": 1,
      "caso": { "codigo": "VS-2026-0001" },
      "categoria": "DOCUMENTACAO",
      "descricao": "Aguardando confirmação de informação operacional.",
      "situacao": "ABERTA",
      "criadoEm": "2026-11-18T10:00:00.000Z",
      "criadoPor": { "id": 5, "nome": "Usuário autorizado" },
      "resolvidoEm": null,
      "resolvidoPor": null,
      "evidenciaResolucao": null
    }
  ]
}
```

### Criar pendência

`POST /api/casos/:codigo/pendencias`

```json
{
  "categoria": "DOCUMENTACAO",
  "descricao": "Aguardando confirmação de informação operacional."
}
```

| Campo | Regra |
| --- | --- |
| `categoria` | Obrigatório; texto operacional de até 60 caracteres. Não representa classificação clínica. |
| `descricao` | Obrigatória; de 3 a 500 caracteres. |
| `situacao` | Definida pela API como `ABERTA`. |
| `criadoPor` e `criadoEm` | Definidos pela API. |

Retorna `201 Created` com a pendência criada:

```json
{
  "pendencia": {
    "id": 1,
    "categoria": "DOCUMENTACAO",
    "descricao": "Aguardando confirmação de informação operacional.",
    "situacao": "ABERTA",
    "criadoEm": "2026-11-18T10:00:00.000Z",
    "criadoPor": { "id": 5, "nome": "Usuário autorizado" },
    "resolvidoEm": null,
    "resolvidoPor": null,
    "evidenciaResolucao": null
  }
}
```

### Resolver pendência

`PATCH /api/casos/:codigo/pendencias/:pendenciaId/resolver`

A pendência obrigatoriamente deve pertencer ao caso indicado por `:codigo`.

```json
{
  "evidenciaResolucao": "Informação conferida manualmente na fonte operacional."
}
```

| Campo | Regra |
| --- | --- |
| `evidenciaResolucao` | Obrigatória; de 3 a 500 caracteres. Não aceita anexos nesta sprint. |
| `situacao` | Alterada pela API para `RESOLVIDA`. |
| `resolvidoPor` e `resolvidoEm` | Definidos pela API. |

Retorna `200 OK` com a pendência resolvida:

```json
{
  "pendencia": {
    "id": 1,
    "categoria": "DOCUMENTACAO",
    "descricao": "Aguardando confirmação de informação operacional.",
    "situacao": "RESOLVIDA",
    "criadoEm": "2026-11-18T10:00:00.000Z",
    "criadoPor": { "id": 5, "nome": "Usuário autorizado" },
    "resolvidoEm": "2026-11-18T11:00:00.000Z",
    "resolvidoPor": { "id": 5, "nome": "Usuário autorizado" },
    "evidenciaResolucao": "Informação conferida manualmente na fonte operacional."
  }
}
```

## Erros

| Situação | Resposta |
| --- | --- |
| Corpo, filtro ou campo inválido | `400 Bad Request` |
| Token ausente, inválido ou expirado | `401 Unauthorized` |
| Perfil sem permissão | `403 Forbidden` |
| Caso ou pendência inexistente (ou pendência não pertencente ao caso) | `404 Not Found` |
| Tentativa de resolver pendência já resolvida | `409 Conflict` |

As respostas não devem expor SQL, detalhes internos, dados clínicos ou dados
pessoais além do necessário ao recurso solicitado.

## Auditoria

As ações abaixo devem gerar auditoria contendo o identificador do caso, o
identificador da pendência, o usuário executor e o instante da ação. O conteúdo
da descrição e da evidência não deve ser copiado para logs de aplicação.

- `PENDENCIA_CRIADA`
- `PENDENCIA_RESOLVIDA`

## Fora do escopo

- edição, exclusão física e reabertura;
- anexos, incluindo PDF e imagens;
- alertas, notificações ou cálculo automático de prazos;
- integrações externas;
- protocolos, doses, intervalos, interpretação de exames ou qualquer regra
  clínica.

## DECISION_REQUIRED

- catálogo oficial e significado das categorias;
- eventual uso de anexos como evidência;
- política de reabertura, caso seja necessária em sprint posterior;
- acesso do Profissional da Unidade após existir recorte de dados por unidade.
