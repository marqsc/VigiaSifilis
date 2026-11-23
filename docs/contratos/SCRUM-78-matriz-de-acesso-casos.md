# SCRUM-78 — Matriz de acesso do módulo de casos

**Status:** decisão de integração para a Sprint 6.  
**Data:** 16/11/2026.  
**Escopo:** harmonizar os contratos já vigentes e definir o acesso mínimo do
módulo de pendências. Este documento não altera permissões implementadas nem
define regra clínica.

## Referências e precedência

1. O comportamento efetivamente implementado na API é a referência para os
   recursos existentes.
2. Este documento substitui, para fins de acesso, a indicação de que o
   `PROFISSIONAL_UNIDADE` não acessa o módulo de casos no contrato SCRUM-43.
3. Os contratos SCRUM-50 e SCRUM-65 permanecem vigentes, com as referências a
   esta matriz.

## Fatos verificados na implementação atual

| Recurso | Administrador | Vigilância Epidemiológica | Profissional da Unidade | Observação |
| --- | --- | --- | --- | --- |
| Listar e consultar casos | Permitido | Permitido | Permitido | Não há recorte por unidade na implementação atual. |
| Cadastrar e atualizar casos | Permitido | Permitido | Permitido | Comportamento existente; não é uma aprovação de política definitiva. |
| Consultar histórico de doses | Permitido | Permitido | Permitido | Requer acesso autenticado ao caso. |
| Registrar dose | Permitido | Permitido | Negado (`403`) | A interface deve ocultar a ação ao perfil sem escrita (SCRUM-75). |
| Registrar busca ativa | Permitido | Permitido | Permitido | Comportamento existente; ver lacuna de política. |
| Registrar seguimento | Permitido | Permitido | Permitido | Comportamento existente; ver lacuna de política. |

Todos os recursos da tabela exigem autenticação. A API não possui, até esta
data, vínculo de caso com unidade capaz de restringir dados por unidade.

## DECISÕES para a Sprint 6

1. A consulta de casos e do histórico de doses permanecerá disponível aos três
   perfis enquanto não existir vínculo de caso com unidade de saúde.
2. Somente `ADMINISTRADOR` e `VIGILANCIA_EPIDEMIOLOGICA` podem registrar doses.
   O bloqueio deve continuar sendo aplicado pela API; a interface apenas evita
   expor a ação indevida.
3. O novo módulo de pendências adotará menor privilégio: somente
   `ADMINISTRADOR` e `VIGILANCIA_EPIDEMIOLOGICA` poderão listar, criar e
   resolver pendências na Sprint 6. `PROFISSIONAL_UNIDADE` não poderá consultar
   nem alterar pendências nesta versão.
4. Esta matriz não amplia nem reduz, por si só, as permissões já implementadas
   para cadastro/atualização de casos, busca ativa e seguimento.

## Matriz do módulo de pendências

| Operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade |
| --- | --- | --- | --- |
| Listar pendências de um caso | Sim | Sim | Não |
| Criar pendência | Sim | Sim | Não |
| Resolver pendência | Sim | Sim | Não |

Os detalhes de estado, evidência, campos e interrupção estão definidos no
[contrato operacional da SCRUM-79](SCRUM-79-contrato-pendencias-operacionais.md).
A ausência de acesso do profissional nesta fase evita
expor pendências de casos de outras unidades enquanto o modelo ainda não tem
escopo territorial aplicável.

## DECISION_REQUIRED — validação posterior

- Vincular caso à unidade de saúde e definir o recorte de leitura por unidade.
- Definir a política final de escrita de casos, busca ativa e seguimento para
  `PROFISSIONAL_UNIDADE`.
- Definir se o profissional poderá visualizar ou tratar pendências após o
  recorte por unidade existir.
- Confirmar categorias, evidências, reabertura e retenção de pendências na
  SCRUM-79, sem criar alertas ou regras clínicas automáticas.

## Impacto de implementação

A SCRUM-78 é documental. As alterações de interface e API decorrentes são
tratadas separadamente: SCRUM-75 para ocultar o registro de dose e SCRUM-79 a
SCRUM-81 para o módulo de pendências.
