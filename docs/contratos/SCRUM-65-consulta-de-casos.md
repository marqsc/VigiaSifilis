# SCRUM-65 — Contrato de consulta de casos

## Endpoint

`GET /api/casos`

Lista casos para identificação e abertura da visualização detalhada. A listagem não substitui a consulta detalhada de um caso.

## Autorização

O cabeçalho `Authorization: Bearer <token>` é obrigatório.

| Perfil | Comportamento atual |
| --- | --- |
| `ADMINISTRADOR` | Permitido |
| `VIGILANCIA_EPIDEMIOLOGICA` | Permitido |
| `PROFISSIONAL_UNIDADE` | Permitido para consulta, sem recorte por unidade na implementação atual; ver decisão SCRUM-78 |
| Sem token ou token inválido | `401 Unauthorized` |
| Perfil fora da regra atual | `403 Forbidden` |

## Parâmetros de consulta

| Parâmetro | Tipo | Regra |
| --- | --- | --- |
| `codigo` | string | Opcional. Código completo do caso; comparação sem diferença entre maiúsculas e minúsculas. |
| `nome` | string | Opcional. Trecho do nome da paciente; busca parcial sem diferença entre maiúsculas e minúsculas. Máximo de 150 caracteres. |
| `limite` | inteiro | Opcional. De 1 a 100; padrão `50`. |
| `offset` | inteiro | Opcional. Maior ou igual a `0`; padrão `0`. |

`codigo` e `nome` podem ser usados juntos. Parâmetros não documentados ou valores inválidos retornam `400 Bad Request`.

## Resposta de sucesso

Retorna `200 OK`, inclusive quando não há correspondência. A coleção será vazia nesse caso.

```json
{
  "casos": [
    {
      "codigo": "VS-0001",
      "paciente": { "nome": "Paciente fictícia" },
      "semanasGestacionais": 24,
      "statusAcompanhamento": "Acompanhamento ativo"
    }
  ]
}
```

A ordenação é por atualização mais recente. A paginação é baseada em `limite` e `offset`; a resposta não informa total de registros.

## Dados retornados e dados protegidos

Cada item contém somente `codigo`, `paciente.nome`, `semanasGestacionais` e `statusAcompanhamento`. O código é o identificador usado para navegação interna.

A lista não retorna CPF, contato, identificadores internos, dados clínicos, exames, medicamentos, dados de parceiro, histórico de doses, busca ativa ou auditoria.

## Erros

| Situação | Resposta |
| --- | --- |
| Parâmetro inválido | `400` com `{ "erro": "Parâmetros de consulta inválidos." }` |
| Sem autenticação ou token inválido | `401` |
| Perfil não autorizado | `403` |

Nenhuma mensagem de erro da consulta inclui detalhes internos, SQL ou dados da paciente.

## Referência de acesso

A matriz consolidada, incluindo a restrição de escrita de doses e as lacunas de escopo territorial, está em [SCRUM-78 — Matriz de acesso do módulo de casos](SCRUM-78-matriz-de-acesso-casos.md).
