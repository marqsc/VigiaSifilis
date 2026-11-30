# SCRUM-93 — Segurança e matriz de acesso materno-infantil

**Status:** proposta preliminar — `DECISION_REQUIRED` para aprovação do Tech Lead e da Vigilância Epidemiológica.  
**Data:** 29/11/2026.  
**Escopo:** revisar os perfis atuais e propor acesso inicial de leitura, registro, correção e auditoria para dados maternos, de parto/desfecho e infantis, considerando a expansão conceitual da SCRUM-92.  
**Fora do escopo:** alterar autenticação, autorização, banco de dados ou interface; implementar acesso por unidade/equipe, anexos ou novas permissões; definir regras clínicas.

## 1. Finalidade e regra de segurança

Antecipar controles para a futura expansão materno-infantil sem conceder autorização por este documento. A matriz abaixo é uma recomendação para decisão. Até aprovação formal, permanecem válidas as permissões implementadas e os contratos vigentes; nenhuma permissão nova deve ser implementada com base apenas nesta proposta.

Dados de parto e de criança exposta ampliam a sensibilidade do acompanhamento: a associação entre pessoa, gestação, infecção, resultados de exames e criança pode revelar informações de saúde de mais de uma pessoa. A consulta deve seguir necessidade funcional, finalidade explícita e minimização de dados.

## 2. Referências e linha de base

- [SCRUM-78 — Matriz de acesso do módulo de casos](SCRUM-78-matriz-de-acesso-casos.md): Administrador, Vigilância Epidemiológica e Profissional da Unidade consultam casos; os três podem cadastrar/atualizar casos e registrar busca ativa/seguimento; somente Administrador e Vigilância registram doses. A implementação não aplica recorte de casos por unidade.
- [SCRUM-83 — Contrato operacional pós-parto](SCRUM-83-contrato-operacional-pos-parto.md): os três perfis consultam o registro e histórico pós-parto; Administrador e Vigilância criam, alteram e reabrem; Profissional da Unidade não escreve. O recorte de leitura por unidade/equipe não existe e a leitura é temporariamente ampla.
- [SCRUM-92 — Modelo conceitual de continuidade materno-infantil](../discovery/SCRUM-92-modelo-conceitual-continuidade-materno-infantil.md): prevê parto/desfecho, uma ou mais crianças expostas, eventos infantis repetidos e encaminhamentos. É conceitual e não aprova acesso nem define regras clínicas.
- A configuração atual de papéis está em `backend/src/config/permissoes.js`; ela centraliza perfis, mas não constitui aprovação da matriz materno-infantil.

**Implicação:** a permissão existente de leitura ampla do Profissional da Unidade não comprova que esse acesso seja adequado à nova granularidade infantil. A ausência de recorte territorial é uma lacuna material, não um controle existente.

## 3. Classes de dados e minimização

| Domínio | Dados que podem surgir na expansão | Sensibilidade / risco | Minimização recomendada |
| --- | --- | --- | --- |
| Materno | Identificação, vínculo ao caso, gestação, datas e situação operacional; resultados de exames e informações clínicas já existentes | Dados pessoais e de saúde; associação pode revelar condição infecciosa e histórico reprodutivo | Exibir identificadores apenas quando necessários para localizar e evitar duplicidade; limitar campos em listagens; não replicar resultado clínico em logs ou justificativas |
| Parto/desfecho | Data, tipo de desfecho, maternidade/unidade, quantidade de crianças e dados operacionais do evento | Pode revelar contexto obstétrico e permitir reidentificação | Coletar somente atributos necessários ao acompanhamento; restringir exportação e visualização agregada; preservar histórico de correções |
| Infantil | Identificador/nome quando necessário, data de nascimento, vínculo materno, situação operacional, eventos, exames/resultados e encaminhamentos | Dados de saúde de criança e ligação direta a dados sensíveis maternos; risco elevado de exposição longitudinal | CPF permanece opcional conforme SCRUM-92; preferir identificador interno; evitar duplicar dados da mãe; apresentar histórico apenas a perfis com finalidade autorizada |
| Anexos | Possíveis laudos, imagens e documentos de atendimento | Podem conter dados além do necessário, identificadores de terceiros e metadados; cópia, download e compartilhamento ampliam exposição | Não habilitar antes de definir tipos, necessidade, limites, armazenamento, retenção, acesso, download, varredura e auditoria; preferir registrar metadados mínimos quando suficiente |
| Auditoria | Quem consultou, registrou, alterou, corrigiu ou exportou; quando e qual objeto | Logs também podem revelar dados sensíveis se registrarem conteúdo | Auditar ação e referência do objeto; não copiar resultados, anexos, justificativas ou conteúdo clínico para logs técnicos |

## 4. Matriz preliminar proposta

Legenda: **Atual** descreve o contrato em vigor; **Proposta** depende de decisão e não concede acesso. “Auditoria” significa registrar metadados da ação, sem armazenar conteúdo sensível no log.

| Domínio / operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade | Recomendação para a expansão |
| --- | --- | --- | --- | --- |
| Casos maternos — consultar | Atual: permitido | Atual: permitido | Atual: permitido, sem recorte | Preservar estado atual até decisão específica; antes de ampliar campos sensíveis, aprovar finalidade e recorte territorial |
| Casos maternos — cadastrar/atualizar | Atual: permitido | Atual: permitido | Atual: permitido | Não inferir permissão futura a partir do estado atual; decidir se escrita exige autorização por unidade/equipe |
| Pós-parto materno — consultar e histórico | Atual: permitido | Atual: permitido | Atual: permitido, sem recorte | Revisar junto da política materno-infantil; aplicar recorte antes de expor dados adicionais |
| Pós-parto materno — criar/alterar/reabrir | Atual: permitido | Atual: permitido | Atual: negado | Manter restrição da SCRUM-83 como referência até decisão formal |
| Parto/desfecho — consultar | Não definido | Não definido | Não definido | Proposta: Administrador e Vigilância; Profissional somente se houver finalidade aprovada e recorte aplicável |
| Parto/desfecho — registrar/corrigir | Não definido | Não definido | Não definido | Proposta: Administrador e Vigilância; exigir justificativa e histórico para correções |
| Dados da criança — consultar | Não definido | Não definido | Não definido | Proposta: Administrador e Vigilância; acesso profissional depende de unidade/equipe responsável e necessidade funcional aprovadas |
| Dados da criança — registrar/corrigir/encerrar/reabrir | Não definido | Não definido | Não definido | Proposta: Administrador e Vigilância; negar por padrão ao Profissional até definição de escopo e delegação |
| Exames e anexos infantis — consultar/baixar | Não definido | Não definido | Não definido | Não habilitar sem decisão de necessidade, granularidade e controles específicos |
| Auditoria das ações materno-infantis | Administrador: acesso administrativo conforme política a aprovar | Vigilância: consulta conforme finalidade a aprovar | Profissional: somente ações próprias ou sem acesso, a decidir | Restringir leitura dos logs; registrar ator, ação, objeto, data/hora, resultado e contexto mínimo |

Esta proposta conservadora não substitui as regras já implementadas para casos, doses ou pós-parto. Qualquer alteração das permissões atuais exige aprovação e tarefa de implementação separada.

## 5. Recorte por unidade/equipe

O recorte por unidade não está aplicado à consulta dos casos na linha de base da SCRUM-78; a SCRUM-83 também registra leitura pós-parto sem recorte. A expansão para criança cria vínculos adicionais e acompanhamento longitudinal, portanto não se deve presumir que o vínculo atual do usuário ou a unidade de pré-natal determinam automaticamente a autorização sobre todos os eventos.

Antes de permitir acesso profissional aos novos domínios, definir:

1. se o escopo decorre da unidade notificadora, unidade de pré-natal, unidade de referência infantil, unidade atual do usuário ou de mais de um vínculo;
2. se equipe (INE) restringe acesso além do estabelecimento (CNES);
3. como tratar transferências, múltiplas unidades, atendimento externo, mudança de equipe e usuários sem vínculo ativo;
4. se a restrição vale para listagem, detalhe, histórico, pesquisa, exportação e anexos, sem revelar pela busca a existência de registros fora do escopo;
5. quem concede, revisa e revoga vínculos e como auditar essas mudanças.

## 6. Auditoria mínima recomendada

Eventos a considerar para qualquer implementação futura:

- consulta de detalhe e de histórico de parto/criança, quando aprovada como evento auditável;
- criação, alteração e correção de dados maternos, do parto/desfecho e infantis;
- mudança de situação, encerramento, reabertura e invalidação de evento;
- consulta, inclusão, alteração, download e remoção lógica de anexo, se anexos forem aprovados;
- consulta, inclusão e correção de resultado de exame;
- exportação ou geração de relatório contendo dados identificáveis;
- criação, alteração e revogação de vínculos de unidade/equipe e concessão excepcional de acesso, se houver.

Cada registro deve conter, no mínimo, ator autenticado, perfil e vínculo de escopo relevantes, data/hora, ação, tipo e identificador do objeto, resultado (permitido/negado) e motivo/correlação técnica quando aplicável. Não registrar o valor do exame, conteúdo do arquivo, justificativa textual ou campos pessoais completos no log. Definir prazo de retenção e acesso aos logs institucionalmente antes da implementação.

## 7. Riscos registrados

| Risco | Consequência possível | Controle / decisão necessária |
| --- | --- | --- |
| Leitura profissional ampla sem recorte | Usuário consulta casos e vínculos materno-infantis fora de sua responsabilidade territorial | Decidir o modelo de unidade/equipe e implementar autorização no servidor antes de liberar o novo escopo |
| Vínculo longitudinal da criança | Exposição continuada de histórico, exames e encaminhamentos após transferência ou encerramento | Definir validade do vínculo, transferência, revogação, retenção e acesso histórico |
| Anexos | Exposição por URL previsível, download não autorizado, metadados, arquivo malicioso, cópia local ou compartilhamento | Não implementar até aprovar controles de armazenamento privado, autorização por objeto, validação/varredura, retenção e auditoria de acesso/download |
| Resultados de exames | Divulgação excessiva de resultado identificável, em listagens, exportações, notificações ou logs | Definir necessidade por perfil e finalidade; limitar campos e auditar consulta/exportação; nenhuma interpretação clínica nesta tarefa |
| Associação mãe-criança | Reidentificação de mãe ou criança por vínculo e combinação de datas/eventos | Minimizar atributos e restringir leitura conjunta; definir quando vínculo é necessário e como corrigir associação |
| Correções e registros retrospectivos | Perda de contexto, alteração indevida ou divergência entre histórico e estado atual | Preservar eventos anteriores, registrar autor/data/hora e justificativa em trilha protegida |
| Auditoria excessivamente detalhada | O próprio log passa a conter conteúdo sensível e cria uma cópia de alto risco | Guardar metadados de ação e referência, sem conteúdo clínico, anexo ou justificativa |
| Acesso excepcional / suporte | Privilégio administrativo usado sem necessidade ou sem rastreabilidade | Decidir se haverá acesso excepcional, escopo, justificativa, alerta e revisão posterior |

## 8. DECISION_REQUIRED — Tech Lead e Vigilância Epidemiológica

| ID | Pergunta com opções de decisão | Efeito da escolha |
| --- | --- | --- |
| `DECISION_REQUIRED-01` | **Leitura de novos dados:** (A) somente Administrador e Vigilância; (B) três perfis, condicionando Profissional ao recorte por unidade/equipe; (C) Profissional consulta dados maternos, mas dados de parto/infantis ficam restritos. | Define exposição inicial e dependência do recorte territorial. Recomendação documental: B ou C; decisão conjunta pendente. |
| `DECISION_REQUIRED-02` | **Escrita e correção:** (A) somente Administrador/Vigilância; (B) Profissional registra dados maternos no escopo autorizado, sem escrever dados infantis; (C) permissões diferentes por entidade e operação. | Define menor privilégio, delegação operacional e controles de correção. |
| `DECISION_REQUIRED-03` | **Unidade/equipe:** (A) bloquear novo acesso profissional até implementar recorte; (B) manter provisoriamente a leitura ampla existente e reavaliar; (C) exigir simultaneamente unidade e equipe. | A opção B mantém o comportamento atual, mas não reduz o risco territorial identificado. |
| `DECISION_REQUIRED-04` | **Exames:** (A) guardar apenas referência/status operacional, sem resultado detalhado; (B) permitir resultado estruturado com leitura diferenciada por perfil; (C) resultado e documento anexado, com controles específicos. | Determina minimização, superfície de acesso e auditoria. Não autoriza regra clínica. |
| `DECISION_REQUIRED-05` | **Anexos:** (A) fora da primeira versão, apenas metadados mínimos; (B) permitir anexos após aprovação de arquitetura e controles; (C) não coletar anexos no módulo. | Define tratamento de arquivos e requisitos antes de qualquer upload/download. Recomendação preliminar: A ou C. |
| `DECISION_REQUIRED-06` | **Auditoria de leitura:** (A) auditar toda consulta de detalhe/histórico; (B) auditar consultas a exames/anexos e exportações, além de escritas; (C) registrar apenas escritas e acessos negados. | Define volume, capacidade de investigação e visibilidade de uso indevido. Recomenda-se ao menos B. |
| `DECISION_REQUIRED-07` | **Acesso administrativo excepcional:** (A) sem mecanismo excepcional; (B) acesso justificado, temporário e auditado; (C) somente Vigilância pode autorizar exceção com revisão posterior. | Define suporte emergencial e governança de privilégios. |
| `DECISION_REQUIRED-08` | **Retenção e encerramento:** (A) manter dados e histórico conforme política institucional geral; (B) prazos distintos por domínio; (C) definir antes de modelar armazenamento. | Afeta retenção de dados infantis, anexos e logs. Requer validação institucional. |

## 9. Critérios de aceite

- [x] Perfis atuais e limitações de recorte descritos com referência às SCRUM-78 e SCRUM-83.
- [x] Matriz preliminar distingue comportamento atual de proposta ainda não aprovada.
- [x] Dados sensíveis, minimização, unidade/equipe e auditoria tratados.
- [x] Riscos de anexos, resultados de exames e seguimento infantil longitudinal registrados.
- [x] Decisões pendentes apresentadas com opções para aprovação do Tech Lead e da Vigilância.
- [x] Nenhuma permissão, autenticação, banco de dados ou interface alterada por esta entrega.

## 10. Próximo passo

Resolver os `DECISION_REQUIRED` com Tech Lead e Vigilância. Após aprovação, registrar a decisão e criar tarefas de implementação separadas, incluindo autorização no servidor, recorte territorial, auditoria e revisão dos contratos dependentes. Até lá, esta matriz não concede permissões novas.
