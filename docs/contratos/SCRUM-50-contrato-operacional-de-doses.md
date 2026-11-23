# Contrato operacional de eventos de doses — SCRUM-50

**Status:** referência vigente para a Sprint 4.  
**Escopo:** acompanhamento operacional de eventos de doses em casos já
cadastrados. Este contrato não define protocolo, esquema terapêutico, dose,
intervalo, alerta clínico, reinício de tratamento ou regra de busca ativa.

## Finalidade

Registrar e consultar eventos de doses informados por fontes operacionais,
mantendo histórico sem sobrescrever registros anteriores.

## Perfis autorizados

| Operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade |
| --- | --- | --- | --- |
| Consultar histórico | Sim | Sim | Sim, dentro do acesso ao caso |
| Registrar evento | Sim | Sim | Não |

Todas as operações exigem autenticação. A API aplica as restrições de acesso;
a interface apenas reflete essa permissão.

Na implementação atual, a consulta ainda não possui recorte por unidade de
saúde. A decisão consolidada sobre acesso ao módulo de casos está em
[SCRUM-78 — Matriz de acesso do módulo de casos](SCRUM-78-matriz-de-acesso-casos.md).

## Estados e evidências mínimas

Cada registro é um evento independente, com uma única situação operacional:

| Situação | Campo obrigatório |
| --- | --- |
| `PREVISTA` | `dataPrevista` |
| `APLICADA` | `dataAplicada` |
| `INTERROMPIDA` | `dataInterrupcao` |

Também é obrigatório informar `origemInformacao` com um dos valores:

- `ATENDIMENTO_UNIDADE`
- `PEC`
- `PLANILHA_VIEP`
- `OUTRA_FONTE`

`observacao` é opcional e aceita até 500 caracteres.

## Contrato HTTP

### Consultar histórico

`GET /api/casos/:codigo/doses`

Retorna `200` com:

```json
{
  "doses": [
    {
      "id": 1,
      "acompanhamentoId": 10,
      "situacao": "APLICADA",
      "dataPrevista": "2026-10-01",
      "dataAplicada": "2026-10-01",
      "dataInterrupcao": null,
      "origemInformacao": "ATENDIMENTO_UNIDADE",
      "observacao": null,
      "registradoPor": 5,
      "criadoEm": "2026-10-01T12:00:00.000Z",
      "atualizadoEm": "2026-10-01T12:00:00.000Z"
    }
  ]
}
```

Retorna `404` quando o caso não existe; um caso sem eventos retorna uma lista
vazia.

### Registrar evento

`POST /api/casos/:codigo/doses`

Exemplo de corpo para evento aplicado:

```json
{
  "situacao": "APLICADA",
  "dataAplicada": "2026-10-01",
  "origemInformacao": "ATENDIMENTO_UNIDADE",
  "observacao": "Registro operacional fictício."
}
```

Retorna `200` com o caso atualizado. Retorna `400` para campos ausentes ou
inválidos, `401` sem autenticação, `403` para perfil sem escrita e `404`
quando o caso não existe.

## Persistência e efeitos

- O registro é somente de acréscimo: não altera nem remove eventos já
  existentes.
- O sistema registra auditoria do evento sem expor conteúdo clínico em logs.
- Não há preenchimento de número de dose, unidade aplicadora ou profissional
  aplicador neste contrato.
- Não há cálculo, alerta, decisão clínica, reinício automático, alteração de
  classificação ou atualização automática de busca ativa.

## Lacunas deliberadas

As definições abaixo permanecem como **DECISION_REQUIRED** para a Vigilância
Epidemiológica:

- protocolos, medicamentos, doses e intervalos;
- interpretação clínica de interrupção;
- alertas clínicos e critérios de adequação;
- vínculo entre eventos de doses, busca ativa, VDRL e outros acompanhamentos.
