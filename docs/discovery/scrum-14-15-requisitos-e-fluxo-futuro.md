# SCRUM-14 e SCRUM-15 - Requisitos consolidados e fluxo futuro

**Projeto:** VigiaSifilis  
**Versao do documento:** 1.0  
**Data:** 02/10/2026  
**Responsavel pela analise:** Tech Lead  
**Origem:** Documento de Escopo 1.0, Diagrama de Atividades AS-IS e Reuniao de 14/08.

## 1. Resultado das subtarefas

Este documento encerra a analise de requisitos e estabelece uma proposta de fluxo futuro para a versao 1.0. Ele separa o que esta confirmado no escopo das decisoes que ainda dependem de validacao da Vigilancia Epidemiologica ou do responsavel pelo negocio.

O VigiaSifilis sera uma camada web de acompanhamento centralizado. Ele nao substitui o SINAN, PEC, prontuarios, sistemas laboratoriais ou decisoes clinicas.

## 2. SCRUM-14 - Requisitos consolidados

### 2.1 Fatos confirmados

| Area | Requisito consolidado |
| --- | --- |
| Publico e finalidade | A versao 1.0 acompanha casos de sifilis em gestantes, do registro manual ao desfecho gestacional e encaminhamento pos-parto. |
| Problema | Informacoes estao distribuidas entre notificacao, planilhas, prontuarios, PEC e fontes laboratoriais, dificultando visibilidade e continuidade. |
| Acesso | Ha perfis iniciais de Administrador, Vigilancia Epidemiologica e Profissional de Unidade de Saude. Usuarios podem ser cadastrados, ativados, desativados e vinculados a unidades. |
| Cadastros | Unidades, equipes e dominios de classificacao, exames, tratamento, parceiro e pendencias. |
| Caso | Cadastro manual, consulta, atualizacao, filtros e alerta de possivel duplicidade. |
| Acompanhamento | Registro de tratamento, doses, exames, parceiro, pendencias, busca ativa e pos-parto. |
| Saidas | Listas filtradas, pendencias, acompanhamento por unidade e indicadores basicos. |
| Demonstracao | Dados de demonstracao e testes devem ser ficticios ou anonimizados. |

### 2.2 Limites de escopo confirmados

- Nenhuma integracao automatica com SINAN, PEC, GAL, Compilab, LACEN, CAAV ou outros sistemas externos na versao 1.0.
- Nenhuma importacao automatica de planilhas ou migracao de historico.
- Nenhum envio automatico por e-mail, WhatsApp, SMS ou outro canal externo.
- Nenhuma prescricao, receita, decisao clinica automatizada ou substituicao de protocolo clinico.
- Nenhum escopo completo para sifilis adquirida, sifilis congenita ou crianca exposta alem do registro e encaminhamento pos-parto previsto para a gestante.

### 2.3 Divergencias e lacunas registradas

| ID | Tipo | Registro | Encaminhamento |
| --- | --- | --- | --- |
| L01 | Divergencia de escopo | A reuniao cita acompanhamento de sifilis gestante, congenita e adquirida; o documento de escopo 1.0 restringe a entrega ao caso em gestante. | **DECISAO:** adotar o documento de escopo 1.0. Os demais tipos ficam fora do cadastro de casos da versao atual. |
| L02 | Regra clinica | Doses, intervalos, VDRL, classificacao e criterios de pendencia clinica nao possuem parametros aprovados nas fontes. | **DECISION_REQUIRED:** Vigilancia deve aprovar parametros, fonte, vigencia e responsavel antes da implementacao de alertas clinicos. |
| L03 | Matriz de acesso | O escopo define perfis e vinculo a unidade, mas nao especifica operacoes permitidas por perfil/unidade. | Detalhar na SCRUM-5/SCRUM-17 antes de implementar autorizacao por unidade. |
| L04 | Dados obrigatorios | Existe dicionario de dados entregue na SCRUM-16, mas cada campo deve ser associado a etapa e regra de validacao do fluxo. | Usar a matriz de obrigatoriedade como entrada para os contratos de API e telas. |
| L05 | Retencao e privacidade | Prazo de retencao, anonimização e procedimento de descarte nao foram definidos. | Resolver na SCRUM-8 antes de uso fora de demonstracao. |
| L06 | Integracoes e alertas externos | A reuniao menciona sistemas laboratoriais e possibilidade de e-mail/WhatsApp; o escopo os exclui. | Manter consulta e registro manual; qualquer integracao futura exige nova decisao de escopo. |
| L07 | Encerramento | As fontes nao definem quem pode encerrar ou reabrir um acompanhamento nem as evidencias minimas. | Validar com Vigilancia antes de implementar transicao definitiva de encerramento. |

### 2.4 Decisoes de escopo para a implementacao

1. A entidade principal da versao 1.0 e o **caso de gestante em monitoramento**. Classificacao clinica, notificacao, tratamento, exames, parceiro e pos-parto sao registros relacionados; nao sao estados mutuamente exclusivos do caso.
2. O sistema registra manualmente as informacoes obtidas em fontes existentes. O registro no VigiaSifilis nao confirma nem substitui notificacao oficial.
3. Pendencias administrativas por ausencia de registro podem ser apresentadas. Pendencias baseadas em dose, intervalo ou exame somente podem ser automatizadas depois da validacao dos parametros clinicos.
4. Todo dado de demonstracao, teste e captura de tela deve ser ficticio ou anonimizado. Nenhuma credencial ou dado de saude deve ser incluido no repositorio.

## 3. SCRUM-15 - Fluxo futuro proposto

### 3.1 Objetivo do fluxo

Dar visibilidade ao acompanhamento longitudinal da gestante sem automatizar decisao clinica e sem integrar sistemas externos. O fluxo controla a situacao de monitoramento; os eventos clinicos e administrativos permanecem registrados em modulos proprios.

### 3.2 Estados de monitoramento

| Estado | Significado | Entrada permitida | Saida esperada |
| --- | --- | --- | --- |
| Em cadastro | Caso iniciado, ainda sem os dados minimos definidos no dicionario. | Criacao manual do rascunho. | Completar dados minimos ou descartar rascunho sem uso. |
| Em acompanhamento | Caso ativo, com acompanhamento pela unidade e/ou Vigilancia. | Dados minimos completos e responsavel/unidade definidos. | Registrar eventos; pode gerar pendencia, seguir para pos-parto ou ser encerrado conforme regra aprovada. |
| Com pendencia | Ha item aberto que requer acompanhamento. Pode ser pendencia de dado, exame, tratamento, parceiro ou outra categoria aprovada. | Registro ou identificacao manual de pendencia; automacao clinica somente com parametros aprovados. | Resolver, justificar ou iniciar busca ativa. |
| Em busca ativa | Ha acao de contato ou localizacao registrada para tratar uma pendencia. | Acao de busca ativa criada e responsavel definido. | Registrar resultado; retornar a Em acompanhamento ou permanecer Com pendencia. |
| Pos-parto em acompanhamento | Houve desfecho registrado e existe encaminhamento ou acompanhamento pos-parto pendente. | Registro de parto ou aborto e necessidade de continuidade. | Registrar encaminhamento/resultado ou encerrar conforme regra aprovada. |
| Encerrado | Monitoramento encerrado com justificativa e evidencia definida pela Vigilancia. | Acao explicita de usuario autorizado. | Reabertura somente por usuario autorizado, com motivo auditavel. |

### 3.3 Transicoes autorizadas

| De | Evento | Para | Registro obrigatorio | Regra pendente |
| --- | --- | --- | --- | --- |
| Em cadastro | Dados minimos completos | Em acompanhamento | Unidade, responsavel, identificacao do caso e campos definidos no dicionario. | Quais campos sao minimos por etapa. |
| Em acompanhamento | Pendencia identificada | Com pendencia | Categoria, descricao, data e responsavel. | Criterios clinicos automatizaveis. |
| Com pendencia | Acao de busca ativa iniciada | Em busca ativa | Acao, responsavel e data. | Prazo de inicio e canais permitidos. |
| Em busca ativa | Resultado registrado sem resolucao | Com pendencia | Resultado do contato e proxima acao. | Prazo para nova tentativa. |
| Em busca ativa | Pendencia resolvida | Em acompanhamento | Evidencia ou justificativa da resolucao. | Criterio de resolucao por tipo. |
| Em acompanhamento ou Com pendencia | Desfecho gestacional com continuidade necessaria | Pos-parto em acompanhamento | Tipo de desfecho, local e encaminhamento quando aplicavel. | Criterios de continuidade e responsabilidade. |
| Em acompanhamento ou Pos-parto em acompanhamento | Encerramento autorizado | Encerrado | Motivo, data, usuario e evidencias minimas. | Autoridade e criterios de encerramento. |
| Encerrado | Reabertura autorizada | Em acompanhamento ou Com pendencia | Motivo, usuario e data. | Perfis autorizados e prazo de reabertura. |

### 3.4 Fluxo operacional futuro

```text
Criar caso manualmente
    -> validar dados minimos e vincular unidade/responsavel
    -> Em acompanhamento
        -> registrar tratamento, doses, exames e parceiro quando houver informacao
        -> registrar pendencia quando houver necessidade de acompanhamento
            -> Com pendencia
                -> registrar busca ativa, se necessaria
                    -> Em busca ativa
                    -> registrar resultado
                    -> Em acompanhamento ou Com pendencia
        -> registrar desfecho gestacional, quando ocorrer
            -> Pos-parto em acompanhamento, se houver continuidade/encaminhamento
        -> encerrar somente com justificativa e permissao aprovada
            -> Encerrado
```

### 3.5 Regras de seguranca e rastreabilidade

- A visibilidade do caso deve respeitar perfil e unidade quando a matriz RBAC for aprovada.
- Criacao, alteracao de estado, resolucao de pendencia, busca ativa, encerramento e reabertura devem gerar evento de auditoria.
- Mensagens de erro, logs e dados de demonstracao nao podem expor dados clinicos ou de contato desnecessariamente.
- A exclusao fisica de casos nao e prevista por este fluxo; qualquer necessidade de exclusao depende da politica de retencao e anonimização.

## 4. Handoff para as proximas tarefas

| Tarefa | Responsavel | Dependencia | Resultado esperado |
| --- | --- | --- | --- |
| SCRUM-18 | Vigilancia Epidemiologica com apoio do Tech Lead | L02 | Parametros clinicos aprovados, versionados e com vigencia. |
| SCRUM-5/SCRUM-17 | Tech Lead e responsavel de seguranca | L03 | Matriz perfil x unidade x operacao e eventos auditaveis. |
| SCRUM-8 | Responsavel de privacidade/negocio | L05 | Politica de retencao, anonimização e auditoria. |
| Contrato de casos e pendencias | Tech Lead | Este documento e SCRUM-16 | Campos, validacoes, permissoes, erros e transicoes para Backend e Frontend. |
| Implementacao de casos | Backend Engineer e Frontend Engineer | Contrato aprovado | API, telas, testes e auditoria aderentes ao fluxo. |

## 5. Criterios de aceite das subtarefas

### SCRUM-14

- Requisitos das tres fontes foram consolidados.
- Itens dentro e fora do escopo foram separados.
- Divergencias, lacunas e encaminhamentos foram registrados.

### SCRUM-15

- Estados de monitoramento foram definidos sem confundir classificacao clinica com fluxo.
- Transicoes, registros minimos e dependencias de validacao foram identificados.
- O fluxo proposto respeita a entrada manual de dados e a ausencia de integracoes automaticas na versao 1.0.

