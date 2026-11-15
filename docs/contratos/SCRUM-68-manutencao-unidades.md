# SCRUM-68 — Manutenção administrativa de unidades

## Recurso

As rotas usam `/api/unidades` e exigem JWT no cabeçalho `Authorization: Bearer <token>`.

| Operação | Rota | Permissão |
| --- | --- | --- |
| Listar | `GET /api/unidades` | Usuário autenticado; Administrador e Vigilância veem a rede, Profissional vê somente unidades vinculadas. |
| Consultar | `GET /api/unidades/:unidadeId` | Usuário autenticado; Profissional somente se vinculado. |
| Cadastrar | `POST /api/unidades` | `ADMINISTRADOR` |
| Editar | `PATCH /api/unidades/:unidadeId` | `ADMINISTRADOR` |
| Alterar situação | `PATCH /api/unidades/:unidadeId/status` | `ADMINISTRADOR` |

### Filtro de situação na listagem

`GET /api/unidades` aceita o parâmetro opcional `ativas`:

| Consulta | Resultado |
| --- | --- |
| Sem `ativas` | Todas as unidades permitidas ao perfil. |
| `?ativas=true` | Somente unidades ativas permitidas ao perfil. |
| `?ativas=false` | Somente unidades inativas permitidas ao perfil. |

Somente os valores textuais `true` e `false` são aceitos; outro valor retorna `400 Bad Request`. O filtro não altera a visibilidade: Administrador e Vigilância veem a rede, enquanto Profissional visualiza apenas as unidades às quais está vinculado.

## Carga de criação e edição

`POST` aceita `nome`, `cnes` e `tipo`; `PATCH` aceita qualquer subconjunto não vazio desses campos.

```json
{
  "nome": "Unidade fictícia",
  "cnes": "9000004",
  "tipo": "UBS"
}
```

- `nome` é obrigatório na criação, não pode conter apenas espaços e possui até 150 caracteres.
- `cnes` é opcional; quando informado, contém exatamente sete caracteres alfanuméricos.
- `tipo` é opcional e aceita somente os valores deste catálogo:

| Valor enviado à API | Tipo da unidade |
| --- | --- |
| `UBS` | Unidade Básica de Saúde |
| `CTA` | Centro de Testagem e Aconselhamento |
| `MATERNIDADE` | Maternidade |

Novos tipos dependem de decisão futura do Tech Lead.
- CNES duplicado retorna `409 Conflict` com mensagem segura.

## Situação

```json
{ "ativa": false }
```

`ativa` deve ser booleano. A alteração é lógica: nenhuma rota exclui registros físicos. Unidades inativas permanecem consultáveis conforme as permissões de leitura vigentes.

## Respostas e erros

Criação retorna `201` e as demais operações bem-sucedidas retornam `200`, no formato:

```json
{
  "unidade": {
    "id": 4,
    "nome": "Unidade fictícia",
    "cnes": "9000004",
    "tipo": "UBS",
    "ativa": true
  }
}
```

Dados inválidos retornam `400` com `erro` e, quando aplicável, `campos`; unidade inexistente retorna `404`; falta de autenticação retorna `401`; perfil não autorizado retorna `403`. Respostas não incluem SQL ou detalhes internos.
