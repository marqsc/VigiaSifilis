# Models

Os conversores de domínio estão alinhados às tabelas SQL: `paciente`, `caso`,
`acompanhamento`, `doseGestante`, `vdrlSeguimento` e `buscaAtivaContato`.
Cada função `to...` recebe uma linha do MySQL (snake_case ou aliases camelCase)
e devolve o objeto de domínio correspondente.
