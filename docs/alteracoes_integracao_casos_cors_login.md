# Histórico arquivado — Integração de casos, autenticação, CORS e rotas

> **Status:** Arquivado em favor da documentação atual.
>
> Este arquivo descrevia uma versão anterior da integração. Ele não deve ser
> usado como contrato de API, referência de segurança ou orientação clínica.
> As descrições anteriores de número de dose, unidade aplicadora, reinício de
> tratamento, intervalos, classificação automática ou efeitos em busca ativa
> foram substituídas e não representam o comportamento atual do sistema.

## Referências vigentes

- [Preparação do ambiente e migrations](../README.md)
- [Contrato operacional de eventos de doses — SCRUM-50](contratos/SCRUM-50-contrato-operacional-de-doses.md)
- [Contrato do módulo de casos — SCRUM-43](discovery/SCRUM-43-contrato_do_modulo_de_casos.md)

## Motivo do arquivamento

O módulo de doses passou a registrar eventos operacionais independentes,
identificados pela situação, data correspondente e origem da informação. A
interface não cria regras clínicas, cálculos de esquema, alertas ou efeitos
automáticos em outros módulos.

Credenciais, dados de demonstração e resultados de testes devem ser criados
localmente conforme os roteiros atuais. Não devem ser registrados neste
documento.
