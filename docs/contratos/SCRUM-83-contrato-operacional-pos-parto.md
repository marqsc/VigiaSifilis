# Contrato operacional de acompanhamento pós-parto e encaminhamento — SCRUM-83

**Status:** aprovado para implementação na Sprint 7.  
**Data:** 26/11/2026.  
**Escopo:** registrar manualmente o acompanhamento pós-parto e encaminhamentos
vinculados a um caso, com rastreabilidade operacional. Este contrato não define
protocolo, dose, intervalo, alerta, conduta clínica, diagnóstico do recém-nascido
ou integração externa.

## Finalidade

Permitir que a equipe registre a situação operacional pós-parto de um caso, seus
encaminhamentos e alterações posteriores, preservando um histórico auditável sem
sobrescrever os eventos anteriores.

## Autorização

| Operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade |
| --- | --- | --- | --- |
| Consultar registro e histórico | Sim | Sim | Sim |
| Criar acompanhamento | Sim | Sim | Não |
| Alterar situação | Sim | Sim | Não |
| Reabrir registro encerrado | Sim | Sim | Não |

Todas as operações exigem autenticação. A API é responsável por negar a escrita
a perfis sem permissão; a interface somente reflete a autorização recebida.

A consulta pelo `PROFISSIONAL_UNIDADE` é temporária e não possui recorte por
unidade/equipe enquanto esse vínculo não existir no modelo de casos. Esta decisão
deve ser revisada antes de ampliar o módulo.

Esta matriz complementa a
[SCRUM-78 — Matriz de acesso do módulo de casos](SCRUM-78-matriz-de-acesso-casos.md).

## Registro vigente e histórico

Cada caso pode ter somente um acompanhamento pós-parto vigente. O registro
armazena a situação atual e não pode ser duplicado para o mesmo caso.

A criação, cada mudança de situação e a reabertura criam um evento em histórico.
Eventos anteriores não são excluídos nem sobrescritos. A situação atual é a
situação registrada pelo último evento válido.

## Estados operacionais

Os estados representam o acompanhamento de trabalho da rede. Eles não significam
cura, falha terapêutica, reinfecção, conclusão clínica ou decisão assistencial.

| Estado | Significado operacional |
| --- | --- |
| `EM_ACOMPANHAMENTO` | Caso pós-parto sob acompanhamento operacional. |
| `ENCAMINHADO` | Caso encaminhado manualmente a um destino informado. |
| `ENCERRADO` | Acompanhamento operacional encerrado manualmente. |

## Inclusão inicial e registros históricos

A criação recebe a data do evento e a situação atual informada pela pessoa
autorizada. Isso permite cadastrar retrospectivamente casos já encaminhados ou
encerrados, sem criar um histórico artificial.

- A data do evento é obrigatória e deve representar o fato registrado.
- O estado inicial pode ser `EM_ACOMPANHAMENTO`, `ENCAMINHADO` ou
  `ENCERRADO`.
- Se o estado inicial for `ENCAMINHADO`, destino e justificativa de inclusão
  retrospectiva são obrigatórios.
- Se o estado inicial for `ENCERRADO`, a justificativa de inclusão
  retrospectiva é obrigatória.
- Para `EM_ACOMPANHAMENTO`, somente a data do evento é obrigatória.
- A API registra o usuário e a data/hora da inclusão, independentemente da data
  original do evento.

## Transições permitidas

| Situação atual | Nova situação | Condição |
| --- | --- | --- |
| `EM_ACOMPANHAMENTO` | `ENCAMINHADO` | Destino e justificativa obrigatórios. |
| `EM_ACOMPANHAMENTO` | `ENCERRADO` | Justificativa obrigatória. |
| `ENCAMINHADO` | `EM_ACOMPANHAMENTO` | Justificativa obrigatória. |
| `ENCAMINHADO` | `ENCERRADO` | Justificativa obrigatória. |
| `ENCERRADO` | `EM_ACOMPANHAMENTO` | Reabertura controlada e justificativa obrigatória. |

Não há exclusão física no MVP. A reabertura só pode ocorrer de
`ENCERRADO` para `EM_ACOMPANHAMENTO` e deve preservar o histórico anterior.

## Campos e validações

| Campo | Regra |
| --- | --- |
| `dataEvento` | Obrigatório na criação; data do evento pós-parto informado. |
| `situacao` | Obrigatório; um dos três estados operacionais definidos neste contrato. |
| `destinoEncaminhamento` | Obrigatório somente quando a situação for `ENCAMINHADO`; texto livre padronizado de 3 a 150 caracteres. |
| `justificativa` | Obrigatória em inclusão retrospectiva como `ENCAMINHADO` ou `ENCERRADO`, e em toda transição; de 3 a 500 caracteres. |
| `observacao` | Opcional; até 500 caracteres. Deve registrar somente informação operacional necessária. |

Anexos, incluindo PDF e imagens, não fazem parte do MVP. A evidência mínima das
mudanças é a justificativa textual, vinculada ao usuário executor e à data/hora
do evento.

## Contrato HTTP

### Consultar acompanhamento pós-parto

`GET /api/casos/:codigo/pos-parto`

Retorna `200 OK` mesmo quando o caso ainda não possui acompanhamento
pós-parto, com `acompanhamento: null` e `historico: []`.

```json
{
  "acompanhamento": {
    "id": 12,
    "casoCodigo": "DEMO-0001",
    "dataEvento": "2026-11-20",
    "situacao": "ENCAMINHADO",
    "destinoEncaminhamento": "Unidade de referência informada",
    "observacao": null,
    "criadoEm": "2026-11-26T13:00:00.000Z",
    "criadoPor": { "id": 5, "nome": "Usuário autorizado" }
  },
  "historico": [
    {
      "id": 31,
      "acao": "POS_PARTO_CRIADO",
      "situacaoAnterior": null,
      "situacaoNova": "ENCAMINHADO",
      "justificativa": "Inclusão retrospectiva a partir de registro operacional.",
      "destinoEncaminhamento": "Unidade de referência informada",
      "ocorridoEm": "2026-11-26T13:00:00.000Z",
      "executadoPor": { "id": 5, "nome": "Usuário autorizado" }
    }
  ]
}
```

### Criar acompanhamento

`POST /api/casos/:codigo/pos-parto`

```json
{
  "dataEvento": "2026-11-20",
  "situacao": "ENCAMINHADO",
  "destinoEncaminhamento": "Unidade de referência informada",
  "justificativa": "Inclusão retrospectiva a partir de registro operacional.",
  "observacao": "Informação manual conferida."
}
```

Retorna `201 Created` com o acompanhamento e seu primeiro evento de histórico.
Retorna `409 Conflict` se o caso já possuir acompanhamento pós-parto vigente.

### Alterar situação

`PATCH /api/casos/:codigo/pos-parto/situacao`

```json
{
  "situacao": "ENCERRADO",
  "justificativa": "Acompanhamento operacional encerrado após registro manual.",
  "observacao": "Sem dados clínicos adicionais."
}
```

Quando `situacao` for `ENCAMINHADO`, `destinoEncaminhamento` também é
obrigatório. A API valida a transição, cria um evento de histórico e retorna
`200 OK` com o registro atualizado.

## Erros

| Situação | Resposta |
| --- | --- |
| Corpo, campo, data ou situação inválidos | `400 Bad Request` |
| Token ausente, inválido ou expirado | `401 Unauthorized` |
| Perfil sem permissão | `403 Forbidden` |
| Caso ou acompanhamento inexistente, quando exigido pela operação | `404 Not Found` |
| Tentativa de criar duplicidade, alterar a partir de estado incompatível ou reabrir fora da regra | `409 Conflict` |

As respostas não devem expor SQL, detalhes internos, informações clínicas ou
dados pessoais além do necessário para a operação solicitada.

## Auditoria e segurança

As ações abaixo devem gerar auditoria contendo identificador do caso,
identificador do acompanhamento quando existente, usuário executor, data/hora e
mudança de estado. Justificativas e observações não devem ser replicadas em logs
de aplicação.

- `POS_PARTO_CRIADO`
- `POS_PARTO_SITUACAO_ALTERADA`
- `POS_PARTO_REABERTO`

Dados de teste e demonstração devem ser estritamente fictícios ou anonimizados.
Nenhuma credencial, anexo real ou dado clínico sensível deve ser incluído em
testes, seeds, logs ou documentação.

## Critérios de aceite

1. Um caso possui no máximo um acompanhamento pós-parto vigente.
2. Inclusões retrospectivas suportam a situação real informada, com validações
   condicionais de destino e justificativa.
3. Todas as transições permitidas criam eventos de histórico auditáveis; as
   transições proibidas retornam erro previsível.
4. Administrador e Vigilância Epidemiológica podem criar, alterar e reabrir;
   Profissional da Unidade somente consulta.
5. A interface não oferece ações sem permissão e consome a API sem dados
   simulados para esse fluxo.
6. Não há regra clínica, anexo, alerta automático ou integração externa.

## Dependências e evolução

- **SCRUM-82:** migration, persistência, API MVC, autorização, auditoria e testes
  de Backend conforme este contrato.
- **SCRUM-87:** tela de situação, histórico e formulários de transição, conforme
  as permissões e validações deste contrato.
- **SCRUM-84:** roteiro de QA para inclusão, transições, reabertura, duplicidade,
  validações e perfis sem permissão.

### DECISION_REQUIRED

- Definir, com a Vigilância Epidemiológica, se o campo de destino deverá migrar
  para catálogo oficial e quais categorias serão aceitas.
- Definir recorte de leitura por unidade/equipe antes de ampliar a visibilidade
  do Profissional da Unidade.

### Fora do escopo

- VDRL, titulação, cura, reinfecção, falha de tratamento ou novo tratamento;
- protocolo, dose, intervalo ou alerta clínico;
- anexos, incluindo PDF e imagens;
- integrações com sistemas externos;
- diagnóstico ou acompanhamento clínico do recém-nascido.
