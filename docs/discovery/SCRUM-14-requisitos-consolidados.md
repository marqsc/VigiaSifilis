# SCRUM-14 - Requisitos consolidados

**Projeto:** VigiaSifilis  
**Data:** 02/10/2026  
**Responsavel:** Tech Lead

## Resultado

Foram consolidados o Documento de Escopo 1.0, o fluxo AS-IS e a reuniao de 14/08. O VigiaSifilis e uma camada web de acompanhamento centralizado; nao substitui sistemas oficiais, prontuarios ou decisoes clinicas.

## Requisitos confirmados para a versao 1.0

| Area | Requisito |
| --- | --- |
| Finalidade | Acompanhar casos de sifilis em gestantes, do registro manual ao desfecho gestacional e encaminhamento pos-parto. |
| Acesso | Perfis de Administrador, Vigilancia Epidemiologica e Profissional de Unidade de Saude; cadastro, ativacao, desativacao e vinculo de usuarios a unidades. |
| Cadastros | Unidades, equipes e dominios de classificacao, exames, tratamento, parceiro e pendencias. |
| Casos | Cadastro manual, consulta, atualizacao, filtros e alerta de possivel duplicidade. |
| Acompanhamento | Registro de tratamento, doses, exames, parceiro, pendencias, busca ativa e pos-parto. |
| Saidas | Listas filtradas, pendencias, acompanhamento por unidade e indicadores basicos. |
| Demonstracao | Uso exclusivo de dados ficticios ou anonimizados. |

## Fora do escopo

- Integracoes automaticas com SINAN, PEC, GAL, Compilab, LACEN, CAAV ou outros sistemas.
- Importacao automatica de planilhas e migracao de historico.
- Mensagens automaticas por e-mail, WhatsApp, SMS ou outro canal externo.
- Prescricao, receita, decisao clinica automatizada ou substituicao de protocolo clinico.
- Acompanhamento completo de sifilis adquirida, congenita ou crianca exposta.

## Divergencias, lacunas e encaminhamentos

| ID | Registro | Encaminhamento |
| --- | --- | --- |
| L01 | A reuniao menciona tres tipos de sifilis; o escopo 1.0 restringe o produto ao caso em gestante. | **DECISAO:** aplicar o escopo 1.0. Os demais tipos nao entram no cadastro de casos atual. |
| L02 | Parametros de doses, intervalos, VDRL, classificacao e pendencias clinicas nao foram aprovados. | **DECISION_REQUIRED:** validacao da Vigilancia antes de qualquer alerta clinico automatizado. |
| L03 | Perfis e vinculo a unidade existem no escopo, mas a matriz de operacoes permitidas nao foi definida. | Detalhar na SCRUM-5/SCRUM-17 antes da autorizacao por unidade. |
| L04 | O dicionario de dados precisa ser associado a etapas e validacoes do fluxo. | Usar a SCRUM-16 como entrada para contratos de API e telas. |
| L05 | Retencao, anonimização e descarte de dados nao foram definidos. | Resolver na SCRUM-8 antes de qualquer uso fora de demonstracao. |
| L06 | A reuniao cita sistemas laboratoriais e mensagens externas, mas o escopo os exclui. | Manter registro manual; qualquer integracao exige nova decisao de escopo. |
| L07 | Nao ha criterio aprovado para encerrar ou reabrir acompanhamento. | Validar com a Vigilancia antes da implementacao. |

## Decisoes para a proxima etapa

1. O caso de gestante em monitoramento e a entidade central da V1.
2. Notificacao, tratamento, exames, parceiro e pos-parto sao registros relacionados; nao sao estados clinicos exclusivos.
3. O registro e manual e nao comprova notificacao oficial.
4. Pendencias clinicas so podem ser automatizadas apos a aprovacao dos parametros correspondentes.

## Criterios de aceite atendidos

- Requisitos das tres fontes foram consolidados.
- Itens dentro e fora do escopo foram separados.
- Divergencias, lacunas e encaminhamentos foram registrados.
