# Contrato operacional de parto ou desfecho da gestação — SCRUM-99

**Status:** pendente.  
**Data:** 17/12/2026.  
**Origem:** história SCRUM-99 e modelo conceitual de continuidade materno-infantil da [SCRUM-92](../discovery/SCRUM-92-modelo-conceitual-continuidade-materno-infantil.md).  
**Escopo:** registrar manualmente, em um caso materno, o tipo e a data do parto ou desfecho informado, prematuridade informada, local/unidade de referência e observação operacional; permitir correção justificada com histórico; integrar consulta e edição ao detalhe do caso.  
**Fora do escopo:** diagnóstico, conduta clínica, interpretação ou classificação clínica, registro ou identificação de criança exposta, acompanhamento infantil, regras automatizadas, alertas, cálculos, integração externa e alteração do acompanhamento pós-parto da SCRUM-83.

---

## 1. Finalidade e princípios

Registrar o evento de parto ou desfecho informado para manter a continuidade operacional do caso materno e preparar uma evolução futura do sistema. O registro não confirma por si só diagnóstico, condição clínica ou desfecho assistencial.

- **Registro manual:** valores representam informações fornecidas e registradas por pessoa autorizada. O sistema não calcula nem deduz dados ausentes.
- **Um evento por caso:** cada caso materno possui no máximo um registro vigente de parto ou desfecho. Correções atualizam esse mesmo registro e preservam as versões anteriores no histórico.
- **Preenchimento incremental:** informação ainda não disponível permanece `null`; ausência de informação não é convertida em “não”.
- **Rastreabilidade:** criação e correção registram usuário executor e data/hora. Toda correção exige justificativa.
- **Sem dados infantis:** este contrato não cria nem identifica registros de crianças expostas.

## 2. Autorização

Todas as operações exigem autenticação. A API aplica a autorização; a interface reflete as permissões recebidas e não substitui a validação do servidor.

| Operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade |
| --- | --- | --- | --- |
| Consultar registro e histórico | Sim | Sim | Sim, conforme acesso atual ao caso |
| Criar registro | Sim | Sim | Não (`403`) |
| Corrigir registro | Sim | Sim | Não (`403`) |

A matriz segue o menor privilégio adotado para escrita em dados materno-infantis no modelo conceitual da SCRUM-92. O Profissional da Unidade terá leitura conforme a autorização atual do módulo de casos. Como ainda não existe recorte territorial por unidade/equipe, essa leitura não é limitada territorialmente nesta versão; a lacuna permanece registrada na [SCRUM-78](SCRUM-78-matriz-de-acesso-casos.md) e na SCRUM-83. A API deve negar criação e correção para `PROFISSIONAL_UNIDADE`, mesmo que a interface esconda essas ações.

## 3. Registro vigente e histórico

Um caso pode ter um único registro vigente. A primeira inclusão cria o registro e o primeiro evento histórico. Cada correção substitui os valores vigentes, mantém os valores anteriores no histórico e registra a justificativa, o usuário e a data/hora da correção.

Não há exclusão física no MVP. Uma correção não cria um segundo parto ou desfecho nem altera o caso materno de origem. O histórico deve permitir identificar os valores anteriores e os valores corrigidos.

## 4. Tipos de desfecho

O campo `tipoDesfecho` aceita os valores abaixo, conforme o modelo conceitual da SCRUM-92. Eles são categorias operacionais informadas e não representam classificação ou conclusão clínica do sistema.

| Valor | Rótulo |
| --- | --- |
| `NASCIMENTO_VIVO` | Nascimento vivo |
| `ABORTO` | Aborto |
| `OBITO_FETAL` | Óbito fetal |
| `OBITO_MATERNO` | Óbito materno |
| `OUTRO` | Outro desfecho informado |

Quando `tipoDesfecho` for `OUTRO`, `descricaoOutro` é obrigatória para registrar o desfecho informado em texto. Nos demais tipos, `descricaoOutro` deve ser `null` ou omitida.

## 5. Campos e validações

| Campo | Regra |
| --- | --- |
| `tipoDesfecho` | Obrigatório na criação e correção; um dos valores da seção 4. |
| `descricaoOutro` | Obrigatória quando `tipoDesfecho = OUTRO`; texto de 3 a 150 caracteres. Para os demais tipos, nula ou omitida. |
| `dataEvento` | Obrigatória; data válida no formato `YYYY-MM-DD`, informada manualmente. Não representa a data de inclusão no sistema. |
| `prematuridadeInformada` | Booleano (`true` ou `false`) ou `null` se não informado. O sistema não calcula prematuridade nem infere o valor a partir da idade gestacional. |
| `localReferencia` | Opcional; texto livre de até 150 caracteres para o local/unidade de referência informado. É um único campo e não depende de catálogo. |
| `observacao` | Opcional; até 500 caracteres, restrita a informação operacional necessária. Não deve conter diagnóstico, conduta ou dados de identificação de criança. |
| `justificativa` | Obrigatória somente na correção; texto de 3 a 500 caracteres explicando a alteração. |

Campos opcionais não informados são persistidos e retornados como `null`. Espaços em branco nas extremidades são removidos antes da validação; valores compostos apenas por espaços são inválidos quando o campo é obrigatório.

## 6. Contrato HTTP

Todas as rotas usam o prefixo `/api` e exigem token Bearer válido.

### Consultar parto ou desfecho e histórico

`GET /api/casos/:codigo/parto-desfecho`

Retorna `200 OK`. Quando não houver registro, retorna `partoDesfecho: null` e `historico: []`.

```json
{
  "partoDesfecho": {
    "id": 24,
    "casoCodigo": "DEMO-0001",
    "tipoDesfecho": "NASCIMENTO_VIVO",
    "descricaoOutro": null,
    "dataEvento": "2026-11-20",
    "prematuridadeInformada": null,
    "localReferencia": "Maternidade de referência informada",
    "observacao": null,
    "criadoEm": "2026-12-17T13:00:00.000Z",
    "criadoPor": { "id": 5, "nome": "Usuário autorizado" },
    "atualizadoEm": "2026-12-17T13:00:00.000Z",
    "atualizadoPor": { "id": 5, "nome": "Usuário autorizado" }
  },
  "historico": [
    {
      "id": 45,
      "acao": "PARTO_DESFECHO_CRIADO",
      "valoresAnteriores": null,
      "valoresNovos": {
        "tipoDesfecho": "NASCIMENTO_VIVO",
        "descricaoOutro": null,
        "dataEvento": "2026-11-20",
        "prematuridadeInformada": null,
        "localReferencia": "Maternidade de referência informada",
        "observacao": null
      },
      "justificativa": null,
      "ocorridoEm": "2026-12-17T13:00:00.000Z",
      "executadoPor": { "id": 5, "nome": "Usuário autorizado" }
    }
  ]
}
```

O histórico é apresentado em ordem cronológica, do evento mais antigo ao mais recente. Não deve incluir dados clínicos ou identificadores de criança.

### Criar registro

`POST /api/casos/:codigo/parto-desfecho`

```json
{
  "tipoDesfecho": "NASCIMENTO_VIVO",
  "dataEvento": "2026-11-20",
  "prematuridadeInformada": null,
  "localReferencia": "Maternidade de referência informada",
  "observacao": null
}
```

Para `tipoDesfecho: "OUTRO"`, o corpo também deve conter `descricaoOutro`.
Retorna `201 Created` com o registro e o primeiro evento de histórico. Retorna
`409 Conflict` se já existir um registro para o caso.

### Corrigir registro

`PATCH /api/casos/:codigo/parto-desfecho`

O corpo contém os valores completos após a correção e uma justificativa. A correção não aceita atualização parcial de campos, para que o histórico represente uma versão completa e consistente.

```json
{
  "tipoDesfecho": "NASCIMENTO_VIVO",
  "dataEvento": "2026-11-21",
  "prematuridadeInformada": false,
  "localReferencia": "Unidade de referência informada",
  "observacao": null,
  "justificativa": "Data conferida com a fonte operacional."
}
```

Quando o tipo corrigido for `OUTRO`, `descricaoOutro` também é obrigatória. A API valida os campos, grava uma nova versão do histórico e retorna `200 OK` com o registro vigente atualizado. Se não houver registro para corrigir, retorna `404 Not Found`.

## 7. Erros

| Situação | Resposta |
| --- | --- |
| Campo, tipo, data, tamanho ou combinação de valores inválidos | `400 Bad Request` |
| Token ausente, inválido ou expirado | `401 Unauthorized` |
| Perfil sem permissão para a operação | `403 Forbidden` |
| Caso inexistente ou registro inexistente na correção | `404 Not Found` |
| Tentativa de criar registro duplicado para o caso | `409 Conflict` |

As respostas não devem expor SQL, detalhes internos, dados clínicos ou dados pessoais além do necessário para a operação.

## 8. Auditoria e segurança

Criar e corrigir o registro gera auditoria com identificador do caso, identificador do registro, usuário executor, data/hora e ação realizada (`PARTO_DESFECHO_CRIADO` ou `PARTO_DESFECHO_CORRIGIDO`). A justificativa e a observação operacional permanecem no histórico funcional autorizado; não devem ser copiadas para logs técnicos da aplicação.

A leitura do histórico segue as mesmas permissões de leitura do registro. A API deve impedir que um perfil sem permissão de escrita contorne a interface e envie diretamente uma criação ou correção.

## 9. Interface integrada ao detalhe do caso

Adicionar uma aba **Parto ou desfecho** ao detalhe do caso, sem duplicar os campos na ficha materna ou na aba de acompanhamento pós-parto.

- Exibir estado de carregamento, erro, ausência de registro e registro existente.
- Permitir criação quando ainda não houver registro e o perfil tiver permissão.
- Permitir correção somente para Administrador e Vigilância Epidemiológica; exigir justificativa antes de salvar.
- Apresentar o histórico em ordem cronológica, com ação, valores alterados, justificativa, executor e data/hora.
- Para `PROFISSIONAL_UNIDADE`, exibir somente consulta conforme o acesso vigente ao caso.
- Consumir a API real; não usar dados simulados para o fluxo.
- Não apresentar inferências, alertas clínicos, diagnóstico ou campos de criança exposta.

## 10. Critérios de aceite

1. É possível consultar um registro existente e uma resposta vazia quando ainda não houver registro.
2. Um caso aceita somente um registro vigente de parto ou desfecho.
3. A criação valida tipo, data, campos opcionais e a descrição condicional de `OUTRO`.
4. Prematuridade é armazenada como `true`, `false` ou `null`, sem cálculo ou inferência.
5. Correção exige justificativa e preserva a versão anterior, o executor e a data/hora no histórico.
6. Administrador e Vigilância Epidemiológica podem criar e corrigir; Profissional da Unidade pode consultar, mas não escrever.
7. A interface integrada ao detalhe do caso consome a API real e reflete as permissões do contrato.
8. Não há diagnóstico, conduta clínica, registro infantil ou automação neste fluxo.

## 11. Dependências e decisões pendentes

- **SCRUM-92:** modelo conceitual de continuidade materno-infantil, usado como referência para o evento, categorias e correção histórica.
- **SCRUM-78 / SCRUM-83:** referência de autorização e lacuna atual de recorte territorial por unidade/equipe.
- A consulta do `PROFISSIONAL_UNIDADE` permanece sem recorte territorial enquanto o vínculo de caso com unidade não existir. A política definitiva de visibilidade deve ser revista antes de ampliar o acesso a dados materno-infantis.
- A implementação da interface depende da disponibilidade da API definida neste contrato.

### Fora do escopo

- registro, identificação ou acompanhamento de criança exposta;
- idade gestacional, cálculo de prematuridade ou interpretação de exames;
- diagnóstico, tratamento, conduta clínica ou classificação automatizada;
- alertas, transições automáticas ou integração com sistemas externos;
- anexos e documentos comprobatórios.
