# Modelo conceitual de continuidade materno-infantil — SCRUM-92

**Status:** aprovado como modelo conceitual para evolução futura.  
**Data:** 28/11/2026.  
**Escopo:** representar, em nível conceitual, a continuidade entre caso materno, parto ou desfecho e criança exposta. Este documento não cria banco de dados, API, interface, regras clínicas, alertas, cálculos, agenda automática ou integração externa.

## Finalidade

Preparar uma evolução rastreável do VigiaSífilis para o período após o parto, permitindo compreender os dados mínimos de parto ou desfecho, criança exposta, acompanhamentos repetidos e encaminhamentos. O modelo organiza informações do roteiro da Secretaria sem transformar seus marcos em protocolo clínico automatizado.

## Fronteira com o escopo já aprovado

A [SCRUM-83 — Contrato operacional de acompanhamento pós-parto](../contratos/SCRUM-83-contrato-operacional-pos-parto.md) permanece restrita ao acompanhamento operacional da mãe. Este modelo não amplia aquele contrato nem altera sua API.

O seguimento clínico pós-parto materno aparece como **evolução futura**, a ser validada pela Vigilância Epidemiológica. Nenhuma interpretação de VDRL, cura, reinfecção, falha de tratamento ou conduta assistencial é definida aqui.

## Visão de relações

```text
CasoMaterno
  1 └── 1 PartoOuDesfecho
                1 └── N CriancaExposta
                              1 ├── N RegistroAcompanhamentoInfantil
                              1 ├── N EncaminhamentoInfantil
                              1 └── N HistoricoOperacionalInfantil
```

- Um `CasoMaterno` representa uma gestação e possui um único `PartoOuDesfecho`.
- Um `PartoOuDesfecho` pode ter uma ou mais `CriancaExposta`.
- Correções e complementos do parto ou desfecho devem preservar o mesmo evento, com histórico; não criam uma segunda gestação no mesmo caso.
- A criança exposta é uma entidade própria para permitir acompanhamento individual quando houver mais de uma criança vinculada ao mesmo evento.

## Entidades conceituais

### CasoMaterno

Referência à gestação já acompanhada no sistema. É a origem do vínculo materno e não recebe, nesta tarefa, novos campos, estados ou regras clínicas.

### PartoOuDesfecho

Representa o evento informado ao término da gestação.

| Grupo de informação | Campos conceituais |
| --- | --- |
| Identificação do evento | tipo de desfecho, data do evento e origem da informação |
| Contexto operacional | prematuridade informada, local de ocorrência e unidade ou maternidade de referência |
| Registros iniciais | observações operacionais e referências a exames maternos ou do recém-nascido, quando futuramente autorizados |

O modelo admite nascimento vivo, aborto, óbito fetal, óbito materno ou outro desfecho informado, sem definir regras de classificação clínica.

### CriancaExposta

Representa cada criança vinculada ao parto ou desfecho.

| Grupo de informação | Regra conceitual |
| --- | --- |
| Nome | Identificação inicial da criança |
| Data de nascimento | Identificação inicial e vínculo temporal ao evento |
| Caso materno e parto/desfecho | Vínculos obrigatórios no modelo |
| CPF | Opcional, utilizado somente quando disponível; sua ausência não impede o registro |
| Situação operacional | `EM_ACOMPANHAMENTO`, `ENCAMINHADA` ou `ENCERRADA` |

Dados de identificação são sensíveis e devem ser minimizados na futura implementação. O modelo não autoriza o uso de dados reais em testes, demonstrações ou documentação.

### RegistroAcompanhamentoInfantil

É um evento genérico, repetível e vinculado a uma criança exposta.

| Campo conceitual | Finalidade |
| --- | --- |
| Tipo do evento | Diferencia exame, consulta, avaliação ou outro registro operacional |
| Data do evento | Data informada do fato registrado |
| Resultado ou informação registrada | Texto operacional sem interpretação automática |
| Origem | Fonte da informação, quando conhecida |
| Responsável pelo registro | Usuário ou papel que efetuou o lançamento |

Os pontos de acompanhamento indicados no roteiro da Secretaria servem apenas como referência documental. Eles não geram calendário, cobrança, alerta, prazo, diagnóstico ou decisão clínica.

### EncaminhamentoInfantil

Representa a necessidade e o destino informado de um encaminhamento. O destino permanece texto livre padronizado até que a Vigilância defina eventual catálogo oficial. Internação, alta e outras informações operacionais podem ser registradas como eventos, quando houver escopo aprovado.

### HistoricoOperacionalInfantil

Preserva as mudanças administrativas relevantes: criação, alteração de situação, reabertura, invalidação e registro corretivo. Deve manter data/hora, executor, justificativa e referências ao estado ou evento afetado.

## Estados e transições operacionais

Os estados não equivalem a diagnóstico, prognóstico ou conduta clínica.

| Estado | Significado operacional |
| --- | --- |
| `EM_ACOMPANHAMENTO` | A criança possui acompanhamento operacional em curso. |
| `ENCAMINHADA` | Existe encaminhamento operacional informado. |
| `ENCERRADA` | O acompanhamento operacional foi encerrado manualmente. |

A reabertura controlada de `ENCERRADA` para `EM_ACOMPANHAMENTO` é permitida somente para Administrador ou Vigilância Epidemiológica, exige justificativa e preserva o histórico anterior.

## Correção e preservação de histórico

Não haverá exclusão física de eventos infantis. Quando um evento estiver incorreto:

1. o evento é invalidado com justificativa;
2. a invalidação é registrada no histórico;
3. um novo evento corretivo pode ser vinculado ao evento invalidado.

Essa abordagem evita a perda de rastreabilidade de dados sensíveis.

## Acesso e proteção de dados

A matriz conceitual segue a referência do pós-parto:

| Operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade |
| --- | --- | --- | --- |
| Consultar dados visíveis | Sim | Sim | Sim, conforme recorte autorizado |
| Registrar ou alterar | Sim | Sim | Não |
| Reabrir acompanhamento | Sim | Sim | Não |
| Invalidar evento | Sim | Sim | Não |

**LACUNA DE IMPLEMENTAÇÃO:** o contrato da SCRUM-83 informa que o recorte de leitura por unidade/equipe ainda não existe no modelo de casos e, temporariamente, não é aplicado. O futuro módulo infantil não deve assumir que esse recorte já está garantido. A definição e implementação efetiva devem ocorrer antes de ampliar a visualização dos dados infantis.

Toda ação futura de escrita, mudança de estado, reabertura e invalidação deverá ser auditável. Justificativas e observações não devem ser copiadas para logs de aplicação.

## Aderência ao roteiro da Secretaria

O modelo contempla conceitualmente:

- identificação e vínculo da criança exposta;
- parto ou desfecho e seu contexto operacional;
- exames, consultas e avaliações como eventos repetíveis;
- encaminhamentos e desfecho operacional;
- necessidade de evolução futura para o percurso de suspeita ou confirmação de sífilis congênita.

## DECISION_REQUIRED — Vigilância Epidemiológica

1. Confirmar os campos obrigatórios e valores padronizados de cada tipo de evento infantil.
2. Definir se haverá catálogo oficial para destinos de encaminhamento.
3. Definir o fluxo clínico de criança com suspeita ou confirmação de sífilis congênita, incluindo dados, regras e responsáveis.
4. Definir o modelo clínico do seguimento pós-parto materno, sem reaproveitar automaticamente o acompanhamento operacional da SCRUM-83.
5. Validar a política definitiva de visibilidade por unidade/equipe para dados maternos e infantis.
6. Validar retenção, correção, anonimização e uso de dados de demonstração conforme as regras institucionais aplicáveis.

## Fora do escopo

- migrations, tabelas, endpoints, componentes ou telas;
- interpretação de exames, protocolo, medicamento, dose, intervalo, alerta ou decisão assistencial;
- agendamento automático ou cálculo de pendências;
- anexos e documentos clínicos;
- integrações automáticas com sistemas externos;
- uso de dados pessoais reais em testes ou demonstrações.

## Critérios de aceite

1. O modelo explicita a relação de um caso materno para um parto ou desfecho e deste para uma ou mais crianças expostas.
2. Eventos repetidos são genéricos, rastreáveis e não dependem de regra clínica.
3. Os estados, reabertura e invalidação preservam histórico e justificativa.
4. O CPF é opcional e não bloqueia o registro inicial.
5. A matriz de acesso e a limitação atual de recorte por unidade estão documentadas.
6. As lacunas clínicas e de governança permanecem identificadas como `DECISION_REQUIRED`.
