# Contrato funcional e técnico da ficha materna — SCRUM-97

**Status:** aprovado para implementação derivada.
**Data:** 13/12/2026.
**Escopo:** consolidar o registro da ficha materna de uma gestante vinculada a
um caso, conforme o roteiro da Secretaria de Epidemiologia. Este contrato não
define protocolo, dose, intervalo, alerta, conduta clínica ou integração
externa.

## Finalidade

Permitir que os perfis autorizados consultem e atualizem, de forma parcial e
rastreável, as informações maternas, gestacionais e operacionais necessárias ao
acompanhamento do caso. A ficha não substitui a avaliação profissional nem
interpreta resultados clínicos.

## Fatos e decisões de arquitetura

- **FATO:** a tabela `acompanhamentos` já possui relação 1:1 com `casos` e
  armazena parte dos dados de pré-natal, testes, classificação e parceiro.
- **DECISÃO:** “ficha materna” é o recurso funcional exposto sobre esse
  acompanhamento. Não será criada uma tabela paralela.
- **DECISÃO:** cada caso terá exatamente uma ficha. O cadastro de novo caso
  criará um acompanhamento vazio na mesma transação; uma migration criará um
  acompanhamento vazio apenas para cada caso antigo que ainda não o possuir.
- **DECISÃO:** campos indisponíveis podem permanecer ausentes (`null`). A
  interface os exibirá como “Não informado”, sem inferir condição, resultado ou
  conduta.
- **DECISÃO:** doses, VDRL, busca ativa, pós-parto e criança exposta continuam
  nos módulos próprios. A ficha pode mostrar apenas referência ou resumo e não
  duplicará seus registros.

## Autorização

Todas as operações exigem autenticação.

| Operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade |
| --- | --- | --- | --- |
| Consultar ficha materna | Sim | Sim | Não |
| Atualizar ficha materna | Sim | Sim | Não |

A API deve responder `403 Forbidden` ao `PROFISSIONAL_UNIDADE`, mesmo que o
perfil possua acesso genérico a casos na implementação atual. A interface não
deve renderizar a aba ou ação de ficha para esse perfil.

Esta regra de menor privilégio é específica da ficha e complementa a
[SCRUM-78 — Matriz de acesso do módulo de casos](SCRUM-78-matriz-de-acesso-casos.md).
O recorte territorial de casos ainda é uma lacuna e não é criado por esta
entrega.

## Responsabilidade dos dados

| Grupo do roteiro | Recurso responsável | Regra de integração |
| --- | --- | --- |
| Identificação, contato e endereço da gestante | Paciente | Evoluir o cadastro da paciente; não duplicar na ficha. |
| Notificação e diagnóstico | Caso e ficha | Persistir número, datas e o conjunto de notificação. |
| Pré-natal e gestação | Ficha materna | Persistir realização, unidade/equipe e idade gestacional informada. |
| Testes e classificação | Ficha materna | Persistir informação declarada; não inferir protocolo ou conduta. |
| Situação do parceiro | Ficha materna | Persistir as informações operacionais informadas. |
| Doses, VDRL e busca ativa | Módulos existentes | Exibir só referência ou resumo; manter a fonte de verdade atual. |
| Parto, pós-parto e criança exposta | Módulos próprios | Fora da ficha; manter vínculo pelo caso quando aplicável. |

## Grupos e campos da ficha

Todos os campos abaixo são opcionais no MVP, salvo identificadores de rota e
referências de unidade quando efetivamente informadas. A obrigatoriedade clínica
de campos, resultados ou combinações depende de validação futura da Vigilância
Epidemiológica.

### Dados da paciente

O recurso `pacientes` deverá comportar, além dos dados já existentes, data de
nascimento, nome da mãe, contato, raça/cor, escolaridade, bairro, endereço e
zona/localidade quando informados. CPF continua sendo identificador sensível e
não deve ser reproduzido em logs ou auditoria.

### Notificação e diagnóstico

- número de notificação;
- data de notificação;
- data de diagnóstico informada;
- `unidadeNotificadoraId`, referência opcional a `unidades_saude`;
- `equipeNotificadora`, texto livre opcional.

### Pré-natal e gestação

- realização de pré-natal, quando informada;
- `unidadePreNatalId`, referência opcional a `unidades_saude`;
- `equipePreNatal`, texto livre opcional;
- idade gestacional no diagnóstico informada.

Unidade notificadora e unidade de pré-natal são conjuntos independentes. Uma
unidade ativa pode ser selecionada para cada contexto. Se posteriormente ficar
inativa, sua referência histórica será preservada, mas ela não será oferecida em
novos preenchimentos.

### Testes, classificação e parceiro

A ficha manterá os campos já aprovados para resultado, tipo e data de testes,
titulação quando informada, classificação clínica registrada e situação do
parceiro. Os valores permitidos já existentes devem ser preservados até
validação explícita da Vigilância para qualquer ampliação ou alteração.

Os campos de tratamento existentes na ficha apenas registram informação
operacional declarada. Não devem gerar cálculo de doses, sugestão terapêutica,
alerta ou interpretação automática.

## Contrato HTTP

### Consultar ficha materna

`GET /api/casos/:codigo/ficha-materna`

Retorna `200 OK` com o caso, dados não sensíveis estritamente necessários da
paciente, a ficha e referências aos módulos externos. A ficha deverá existir
para todos os casos após a migration; em cenário de inconsistência prévia, a API
deve retornar uma ficha vazia associada ao caso em vez de criar duplicidade.

```json
{
  "ficha": {
    "casoCodigo": "DEMO-0001",
    "notificacao": {
      "numero": null,
      "dataNotificacao": null,
      "dataDiagnostico": null,
      "unidade": null,
      "equipe": null
    },
    "preNatal": {
      "realizou": null,
      "unidade": null,
      "equipe": null,
      "idadeGestacionalDiagnostico": null
    },
    "testes": {},
    "classificacaoClinica": null,
    "parceiro": {},
    "referencias": {
      "doses": "/api/casos/DEMO-0001/doses",
      "vdrl": "/api/casos/DEMO-0001",
      "buscaAtiva": "/api/casos/DEMO-0001"
    },
    "atualizadoEm": "2026-12-13T12:00:00.000Z"
  }
}
```

O exemplo contém dados fictícios. A resposta real não deve expor dados além do
necessário para a tela autorizada.

### Atualizar ficha materna

`PATCH /api/casos/:codigo/ficha-materna`

Aceita somente os grupos diretamente pertencentes à ficha e à paciente. A
atualização é parcial: campos omitidos permanecem inalterados; campos enviados
como `null` removem a informação quando isso for permitido pelo campo.

```json
{
  "paciente": {
    "dataNascimento": "1995-04-20",
    "bairro": "Bairro fictício"
  },
  "notificacao": {
    "numero": "NOTIF-FICTICIA-001",
    "dataNotificacao": "2026-12-01",
    "unidadeNotificadoraId": 3,
    "equipeNotificadora": "Equipe fictícia"
  },
  "preNatal": {
    "realizou": true,
    "unidadePreNatalId": 2,
    "equipePreNatal": "Equipe de referência"
  }
}
```

Retorna `200 OK` com a ficha atualizada. Não haverá `POST` público para ficha:
sua criação é interna ao cadastro transacional de caso.

## Validações e erros

| Situação | Resposta |
| --- | --- |
| Corpo, tipo, data, campo ou referência de unidade inválidos | `400 Bad Request` |
| Token ausente, inválido ou expirado | `401 Unauthorized` |
| Perfil sem acesso à ficha | `403 Forbidden` |
| Caso inexistente | `404 Not Found` |
| Violação de unicidade ou inconsistência de criação da ficha | `409 Conflict` |

Uma unidade informada deve existir e estar ativa no momento da seleção. A API
deve aceitar a referência já armazenada de uma unidade posteriormente inativada
para fins de leitura histórica. As mensagens não devem expor SQL, detalhes
internos, CPF, endereço, resultado clínico ou dados de outros casos.

## Auditoria e segurança

Cada alteração bem-sucedida deverá registrar, no mínimo:

- ação `FICHA_MATERNA_ATUALIZADA`;
- identificador do usuário executor;
- código ou identificador interno do caso;
- data e hora da ação.

Valores clínicos, CPF, endereço, contato, justificativas ou conteúdo anterior e
posterior dos campos não devem ser gravados no log de auditoria ou no log de
aplicação. Dados de teste, seed e documentação devem ser fictícios ou
anonimizados.

## Critérios de aceite

1. Há no máximo um acompanhamento/ficha por caso; novos casos e casos antigos
   ficam com ficha disponível.
2. Todos os grupos do roteiro possuem recurso responsável e tratamento para
   ausência de informação.
3. As duas referências de unidade e equipe são independentes e utilizam o
   catálogo de unidades existente, sem criar catálogo de equipes.
4. Administrador e Vigilância consultam e alteram; Profissional da Unidade é
   bloqueado pela API e pela interface.
5. Atualização parcial preserva campos não enviados, valida unidades e não
   duplica dados de módulos próprios.
6. Alterações geram auditoria mínima sem expor dados sensíveis.
7. Não são incluídos protocolo clínico, dose, intervalo, alerta automático,
   anexo, integração externa ou recorte territorial novo.

## Dependências e próximos passos

- **Backend:** migration aditiva para os campos faltantes, regularização de
  acompanhamentos ausentes, criação atômica junto ao caso, rotas MVC,
  autorização, auditoria e testes automatizados.
- **Frontend:** aba de ficha materna no detalhe do caso, grupos de formulário,
  seleção de unidades ativas, edição permitida pela matriz e estados de
  carregamento, sucesso e erro.
- **Integração:** validar criação automática, consulta, alteração parcial,
  preenchimento incompleto, autorização e preservação dos módulos existentes.

## DECISION_REQUIRED — Vigilância Epidemiológica

1. Confirmar obrigatoriedade clínica definitiva de campos e combinações.
2. Confirmar valores adicionais de classificações e resultados antes de alterar
   enumerações atuais.
3. Definir política final de acesso territorial do Profissional da Unidade antes
   de lhe conceder visibilidade da ficha materna.

## Fora do escopo

- protocolo, medicamento, dose, intervalo, cálculo ou alerta clínico;
- anexos, incluindo PDF e imagens;
- integração automática com sistemas externos;
- cadastro estruturado de equipes;
- alteração dos módulos de doses, VDRL, busca ativa, pós-parto ou criança
  exposta;
- uso de dados pessoais reais em testes, demonstrações ou documentação.
