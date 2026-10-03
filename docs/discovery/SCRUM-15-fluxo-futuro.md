# SCRUM-15 - Fluxo futuro e estados de monitoramento

**Projeto:** VigiaSifilis  
**Data:** 02/10/2026  
**Responsavel:** Tech Lead

## Objetivo

Definir o fluxo de monitoramento da versao 1.0 para acompanhar longitudinalmente a gestante, sem automatizar decisoes clinicas e sem pressupor integracoes externas. A situacao de monitoramento e separada da classificacao clinica.

## Estados de monitoramento

| Estado | Significado | Entrada | Saida |
| --- | --- | --- | --- |
| Em cadastro | Caso iniciado sem todos os dados minimos definidos. | Criacao manual do rascunho. | Completar dados ou descartar rascunho. |
| Em acompanhamento | Caso ativo com unidade e responsavel definidos. | Dados minimos completos. | Registrar eventos, pendencia, pos-parto ou encerramento autorizado. |
| Com pendencia | Ha item aberto que requer acompanhamento. | Registro manual ou regra automatizada aprovada. | Resolver, justificar ou iniciar busca ativa. |
| Em busca ativa | Existe acao de contato/localizacao para uma pendencia. | Busca ativa criada com responsavel. | Registrar resultado e retornar a acompanhamento ou pendencia. |
| Pos-parto em acompanhamento | Desfecho registrado com continuidade ou encaminhamento pendente. | Parto/aborto e necessidade de continuidade. | Registrar encaminhamento/resultado ou encerrar conforme regra aprovada. |
| Encerrado | Monitoramento concluido com justificativa e evidencia. | Acao de usuario autorizado. | Reabrir somente com motivo auditavel e permissao aprovada. |

## Transicoes

| De | Evento | Para | Registro minimo | Dependencia |
| --- | --- | --- | --- | --- |
| Em cadastro | Dados minimos completos | Em acompanhamento | Unidade, responsavel, identificacao e campos obrigatorios. | Matriz de obrigatoriedade. |
| Em acompanhamento | Pendencia identificada | Com pendencia | Categoria, descricao, data e responsavel. | Criterios clinicos aprovados para automacao. |
| Com pendencia | Busca ativa iniciada | Em busca ativa | Acao, responsavel e data. | Prazos e canais permitidos. |
| Em busca ativa | Resultado sem resolucao | Com pendencia | Resultado e proxima acao. | Prazo para nova tentativa. |
| Em busca ativa | Pendencia resolvida | Em acompanhamento | Evidencia ou justificativa. | Criterio por tipo de pendencia. |
| Em acompanhamento ou Com pendencia | Desfecho com continuidade | Pos-parto em acompanhamento | Tipo de desfecho, local e encaminhamento quando aplicavel. | Criterios de continuidade. |
| Em acompanhamento ou Pos-parto | Encerramento autorizado | Encerrado | Motivo, data, usuario e evidencias. | Autoridade e criterios de encerramento. |
| Encerrado | Reabertura autorizada | Em acompanhamento ou Com pendencia | Motivo, usuario e data. | Perfis e prazo de reabertura. |

## Fluxo resumido

```text
Criar caso manualmente
  -> validar dados minimos e vincular unidade/responsavel
  -> Em acompanhamento
     -> registrar eventos de tratamento, exames e parceiro
     -> registrar pendencia, se houver necessidade
        -> Com pendencia
        -> iniciar busca ativa, se necessaria
           -> Em busca ativa
           -> registrar resultado
           -> Em acompanhamento ou Com pendencia
     -> registrar desfecho gestacional
        -> Pos-parto em acompanhamento, se houver continuidade
     -> encerrar somente com justificativa e permissao aprovadas
        -> Encerrado
```

## Seguranca e rastreabilidade

- A visibilidade deve respeitar perfil e unidade apos aprovacao da matriz RBAC.
- Criacao, mudanca de estado, resolucao de pendencia, busca ativa, encerramento e reabertura devem gerar auditoria.
- Logs, erros e demonstracoes nao podem expor dados clinicos ou de contato desnecessarios.
- Exclusao fisica de casos nao integra este fluxo; depende da politica de retencao e anonimização.

## Criterios de aceite atendidos

- Estados de monitoramento foram definidos sem confundir classificacao clinica com fluxo.
- Transicoes, registros minimos e dependencias de validacao foram identificados.
- O fluxo respeita entrada manual e ausencia de integracoes automaticas na versao 1.0.
