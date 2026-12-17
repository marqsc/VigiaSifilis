# Contrato operacional da ficha materna e acompanhamento gestacional — SCRUM-96

**Status:** aprovado para implementação.  
**Data:** 17/12/2026.  
**Origem analisada:** `ROTEIRO PARA O SISTEMA DE MONITORAMENTO DA SÍFILIS EM GESTANTES.docx` (blocos `DADOS PESSOAIS`, `DADOS DE ACOMPANHAMENTO` e `DADOS DO SEGUIMENTO`) e modelo vigente até a `migration 007`.  
**Escopo:** documentar os campos do roteiro aplicáveis à gestante e definir o contrato HTTP de consulta e edição estruturada da ficha materna (identificação complementar, notificação, pré-natal, exames e classificação registrada, parceria, tratamento informado e VDRL gestacional).  
**Fora do escopo:** protocolo clínico, cálculo ou inferência de adequação do tratamento, dose, intervalo, alerta automático, interpretação de exames, integração externa (SINAN, PEC, GAL, LACEN), desfecho da gestação/parto (`SCRUM-83` / `SCRUM-92`) e acompanhamento da criança exposta (`SCRUM-92`).

---

## 1. Finalidade e princípios

Permitir o registro e a consulta estruturada da ficha materna de um caso já cadastrado, centralizando as informações operacionais da gestação em blocos definidos, sem depender de informações dispersas.

- **Preenchimento incremental:** campos ainda não informados permanecem `null` (diretriz da `migration 006` e da `SCRUM-91`). O sistema não converte `null` em `"IGNORADO"` nem `"NAO_SE_APLICA"`.
- **Sem inferência clínica:** `classificacaoClinica` e `classificacaoTratamento` são valores informados manualmente a partir de fonte operacional/assistencial; a API e a interface não calculam adequação, não sugerem conduta e não disparam alertas.
- **Preservação da listagem mínima:** a listagem (`GET /api/casos`, contrato `SCRUM-65`) continua exibindo apenas `codigo`, `paciente.nome`, `semanasGestacionais` e `statusAcompanhamento`, sem expor CPF, telefone, endereço, notificação, exames ou dados clínicos.
- **Separação de doses:** o histórico de eventos de doses (`PREVISTA`, `APLICADA`, `INTERROMPIDA`) permanece regido exclusivamente pelo contrato *append-only* da [SCRUM-50](SCRUM-50-contrato-operacional-de-doses.md) (`GET/POST /api/casos/:codigo/doses`).

---

## 2. Autorização e auditoria

Todas as rotas exigem autenticação (`Authorization: Bearer <token>`). A API aplica as restrições de acesso no servidor; a interface apenas reflete as permissões recebidas.

| Operação | Administrador | Vigilância Epidemiológica | Profissional da Unidade | Observação |
| --- | --- | --- | --- | --- |
| Consultar ficha materna (`GET /api/casos/:codigo/ficha-materna`) | Sim | Sim | Não (`403`) | Leitura sem recorte por unidade; ver [SCRUM-78](SCRUM-78-matriz-de-acesso-casos.md). |
| Atualizar ficha materna (`PATCH /api/casos/:codigo/ficha-materna`) | Sim | Sim | Não (`403`) | A API e a interface restringem a edição aos perfis autorizados. |
| Registrar evento de dose (`POST /api/casos/:codigo/doses`) | Sim | Sim | Não (`403`) | Regra vigente da `SCRUM-50` e `SCRUM-78`. |

### Auditoria

- Toda atualização bem-sucedida da ficha materna gera registro de auditoria (`CASE_UPDATED` ou evento específico `FICHA_MATERNA_ATUALIZADA`), contendo identificador do caso, usuário executor, data/hora e blocos alterados.
- Tentativas de acesso sem permissão retornam `403` e geram `ACCESS_DENIED`.
- **Privacidade em logs:** valores de exames, titulações, CPF, telefone, endereço, justificativas e observações clínicas não devem ser replicados em logs técnicos de aplicação.

---

## 3. Mapeamento dos campos do roteiro aplicáveis à gestante

Os blocos abaixo organizam todos os campos dos blocos `DADOS PESSOAIS`, `DADOS DE ACOMPANHAMENTO` e `DADOS DO SEGUIMENTO` do roteiro aplicáveis à gestante, indicando o alinhamento com a API atual e os novos campos a suportar.

### Bloco 1 — Identificação (dados pessoais e complementares)

| Campo no roteiro | Campo na API (`paciente` / raiz) | Tipo / Formato | Obrigatório | Situação atual / Observação |
| --- | --- | --- | --- | --- |
| `CPF` | `paciente.cpf` | `string` (11 dígitos ou `000.000.000-00`, único) | Sim (no cadastro do caso) | Já existente (`pacientes.cpf`). |
| `NOME DA GESTANTE` | `paciente.nome` | `string` (1 a 150 chars) | Sim | Já existente (`pacientes.nome`). |
| `DATA DE NASCIMENTO` | `paciente.dataNascimento` | `string` (`YYYY-MM-DD`, não futura) ou `null` | Não | Novo campo em `pacientes`. |
| `NOME DA MÃE` | `paciente.nomeMae` | `string` (até 150 chars) ou `null` | Não | Novo campo em `pacientes`. |
| `TELEFONE` | `paciente.contato` | `string` (até 30 chars) ou `null` | Não | Já existente (`pacientes.contato`). |
| `RAÇA/COR` | `paciente.racaCor` | `string` (catálogo `SCRUM-91`) ou `null` | Não | Novo campo; valores preliminares do roteiro: `PRETA`, `PARDA`, `BRANCA`, `AMARELA`, `INDIGENA`, `IGNORADO`. |
| `ESCOLARIDADE` | `paciente.escolaridade` | `string` (catálogo `SCRUM-91`) ou `null` | Não | Novo campo; aceita valores do roteiro, `IGNORADO` e `NAO_SE_APLICA`. |
| `BAIRRO` | `paciente.endereco.bairro` | `string` (até 120 chars; futuro vínculo `SCRUM-91`) ou `null` | Não | Novo campo. |
| `LOGRADOURO` | `paciente.endereco.logradouro` | `string` (até 150 chars) ou `null` | Não | Novo campo. |
| `NÚMERO` | `paciente.endereco.numero` | `string` (até 20 chars) ou `null` | Não | Novo campo. |
| `COMPLEMENTO` | `paciente.endereco.complemento` | `string` (até 100 chars) ou `null` | Não | Novo campo. |
| `ZONA` | `paciente.endereco.zona` | `URBANA`, `RURAL`, `PERIURBANA` ou `null` | Não | Novo campo. |
| *(Resumo do caso, somente leitura nesta ficha)* | `caso.semanasGestacionais` | `integer` (`1` a `42`) ou `null` | — | Já existente (`casos.semanas_gestacionais`). |
| *(Resumo do caso, somente leitura nesta ficha)* | `caso.statusAcompanhamento` | `string` (até 60 chars) | — | Já existente (`casos.status_acompanhamento`). |

### Bloco 2 — Notificação

| Campo no roteiro | Campo na API (`notificacao`) | Tipo / Formato | Obrigatório | Observação |
| --- | --- | --- | --- | --- |
| `NÚMERO DA NOTIFICAÇÃO` | `notificacao.numero` | `string` (até 40 chars) ou `null` | Não | Registro manual da ficha SINAN; não comprova envio automático. |
| `UNIDADE NOTIFICADORA` | `notificacao.unidadeNotificadoraId` | ID de `unidades_saude` ou `null` | Não | Referência a unidade ativa no momento da seleção; vínculo histórico é preservado. |
| `EQUIPE NOTIFICADORA` | `notificacao.equipeNotificadora` | `string` (até 150 chars) ou `null` | Não | Futuro vínculo com catálogo de equipes (`INE`, `SCRUM-91`). |
| `DATA DO DIAGNÓSTICO` | `notificacao.dataDiagnostico` | `string` (`YYYY-MM-DD`) ou `null` | Não | Data informada do diagnóstico. |
| `DATA DA NOTIFICAÇÃO` | `notificacao.dataNotificacao` | `string` (`YYYY-MM-DD`) ou `null` | Não | Data informada da notificação. |

### Bloco 3 — Pré-natal

| Campo no roteiro | Campo na API (`preNatal`) | Tipo / Formato | Obrigatório | Observação |
| --- | --- | --- | --- | --- |
| `REALIZOU PRÉ-NATAL` | `preNatal.realizouPreNatal` | `boolean` (`true`/`false`) ou `null` | Não | Já existente (`acompanhamentos.realizou_pre_natal`). |
| `UNIDADE DE SAÚDE DO PRÉ-NATAL` | `preNatal.unidadePreNatalId` | ID de `unidades_saude` ou `null` | Não | Referência independente da unidade notificadora; vínculo histórico é preservado. |
| `EQUIPE DE SAÚDE DO PRÉ-NATAL` | `preNatal.equipePreNatal` | `string` (até 150 chars) ou `null` | Não | Texto livre; não cria catálogo de equipes. |
| `IDADE GESTACIONAL NO DIAGNÓSTICO` | `preNatal.idadeGestacionalDiagnostico` | `1_TRIMESTRE`, `2_TRIMESTRE`, `3_TRIMESTRE`, `NO_PARTO` ou `null` | Não | Já existente (`acompanhamentos.idade_gestacional_diagnostico`). |

### Bloco 4 — Exames e classificação registrada

| Campo no roteiro | Campo na API (`diagnostico`) | Tipo / Formato | Obrigatório | Observação |
| --- | --- | --- | --- | --- |
| `RESULTADO DO TESTE TREPONÊMICO` | `diagnostico.testeTreponemico.resultado` | `REAGENTE`, `NAO_REAGENTE`, `NAO_REALIZADO` ou `null` | Não | Já existente. |
| *(Complemento vigente na API)* | `diagnostico.testeTreponemico.tipo` | `string` (até 100 chars) ou `null` | Não | Já existente (`tipo_teste_treponemico`). |
| *(Complemento vigente na API)* | `diagnostico.testeTreponemico.data` | `string` (`YYYY-MM-DD`) ou `null` | Não | Já existente (`data_teste_treponemico`). |
| `RESULTADO DO TESTE NÃO TREPONÊMICO` | `diagnostico.testeNaoTreponemico.resultado` | `REAGENTE`, `NAO_REAGENTE`, `NAO_REALIZADO` ou `null` | Não | Já existente. |
| `TITULAÇÃO DO TESTE NÃO TREPONÊMICO` | `diagnostico.testeNaoTreponemico.titulacao` | `string` (até 20 chars) ou `null` | Não | Já existente; sem interpretação clínica automática. |
| `DATA DO TESTE NÃO TREPONÊMICO` | `diagnostico.testeNaoTreponemico.data` | `string` (`YYYY-MM-DD`) ou `null` | Não | Já existente. |
| `CLASSIFICAÇÃO CLÍNICA DA SÍFILIS` | `diagnostico.classificacaoClinica` | `PRIMARIA`, `SECUNDARIA`, `TERCIARIA`, `LATENTE_RECENTE`, `LATENTE_TARDIA`, `IGNORADO` ou `null` | Não | Já existente; valor informado manualmente. |

### Bloco 5 — Parceria

| Campo no roteiro | Campo na API (`parceiro`) | Tipo / Formato | Obrigatório | Observação |
| --- | --- | --- | --- | --- |
| `PARCEIRO CONVOCADO?` | `parceiro.convocado` | `boolean` ou `null` | Não | Já existente. |
| `PARCEIRO TRATADO?` | `parceiro.tratado` | `boolean` ou `null` | Não | Já existente. |
| `PARCEIRO TRATADO CONCOMITANTE À GESTANTE?` | `parceiro.tratadoConcomitante` | `boolean` ou `null` | Não | Já existente. |
| `TRATAMENTO DO PARCEIRO` | `parceiro.esquemaTratamento` | `DOSE_UNICA`, `03_DOSES` ou `null` | Não | Já existente. |
| `MOTIVO DE NÃO TRATAR O PARCEIRO` | `parceiro.motivoNaoTratar` | `string` (até 500 chars) ou `null` | Não | Já existente. |

### Bloco 6 — Tratamento informado

| Campo no roteiro | Campo na API (`tratamento`) | Tipo / Formato | Obrigatório | Observação |
| --- | --- | --- | --- | --- |
| `ESQUEMA DE TRATAMENTO PRESCRITO À GESTANTE` | `tratamento.esquemaPrescrito` | `DOSE_UNICA`, `03_DOSES` ou `null` | Não | Já existente. |
| *(Complemento vigente na API)* | `tratamento.medicamento` | `string` (até 150 chars) ou `null` | Não | Já existente (`acompanhamentos.medicamento`). |
| `JUSTIFICATIVA DOSE ÚNICA (VIU LESÃO DE SÍFILIS PRIMÁRIA OU SECUNDÁRIA?)` | `tratamento.doseUnica.justificativaLesao` | `boolean` ou `null` | Não | Já existente. |
| `TRATAMENTO DA GESTANTE REINICIADO?` | `tratamento.reiniciado` | `boolean` ou `null` | Não | Já existente. |
| *(Complemento vigente na API)* | `tratamento.justificativaReinicio` | `string` (até 500 chars) ou `null` | Não | Já existente. |
| `CLASSIFICAÇÃO DO TRATAMENTO` | `seguimento.classificacaoTratamento` | `ADEQUADO`, `INADEQUADO`, `NAO_REALIZADO` ou `null` | Não | Já existente; informada manualmente, **nunca** inferida pela API/UI. |
| `DATA DA 1ª / 2ª / 3ª DOSE` | `tratamento.doses` *(somente leitura aqui)* | Lista de eventos (`SCRUM-50`) | — | Lançada exclusivamente via `POST /api/casos/:codigo/doses` (`SCRUM-50`). |

> **Nota sobre `NECESSIDADE DE BUSCA ATIVA DA GESTANTE`:** já pertence ao bloco `buscaAtiva` (`POST /api/casos/:codigo/busca-ativa`) e permanece preservado na consulta do caso sem alteração de escopo neste contrato.

### Bloco 7 — VDRL gestacional (seguimento)

| Campo no roteiro | Campo na API (`seguimento.vdrlMensal`) | Tipo / Formato | Obrigatório | Observação |
| --- | --- | --- | --- | --- |
| `1º VDRL` a `5º VDRL` — `DATA` | `seguimento.vdrlMensal[].data` | `string` (`YYYY-MM-DD`) ou `null` | Condicional | Se um item for preenchido, `data` e `titulacao` são obrigatórios juntos. |
| `1º VDRL` a `5º VDRL` — `TITULAÇÃO` | `seguimento.vdrlMensal[].titulacao` | `string` (até 20 chars, ex.: `1:8`, `Não reagente`) ou `null` | Condicional | Sem interpretação automática de queda ou aumento de titulação. |
| *(Identificador sequencial)* | `seguimento.vdrlMensal[].numero` | `integer` (`1` a `5`) | Sim (no item) | Identifica do 1º ao 5º VDRL gestacional. |

---

## 4. Contrato HTTP

### 4.1 Consultar ficha materna do caso

`GET /api/casos/:codigo/ficha-materna`

Retorna `200 OK` com o caso, os dados cadastrais necessários da paciente, a ficha organizada por blocos e referências aos módulos próprios. Campos não preenchidos retornam `null` (ou lista vazia em históricos).

```json
{
  "caso": {
    "codigo": "DEMO-0001",
    "semanasGestacionais": 24,
    "statusAcompanhamento": "Acompanhamento ativo"
  },
  "paciente": {
      "nome": "Paciente Fictícia",
      "cpf": "000.000.000-00",
      "dataNascimento": "1998-05-14",
      "nomeMae": "Genitora Fictícia",
      "contato": "(77) 99999-0000",
      "racaCor": "PARDA",
      "escolaridade": "ENSINO_MEDIO_COMPLETO",
      "endereco": {
        "bairro": "CENTRO",
        "logradouro": "Rua Exemplo",
        "numero": "100",
        "complemento": null,
        "zona": "URBANA"
      }
  },
  "ficha": {
    "casoCodigo": "DEMO-0001",
    "notificacao": {
      "numero": "2026000123",
      "unidadeNotificadoraId": 3,
      "unidadeNotificadoraNome": "USF Exemplo",
      "equipeNotificadora": "Equipe I",
      "dataDiagnostico": "2026-10-01",
      "dataNotificacao": "2026-10-02"
    },
    "preNatal": {
      "realizouPreNatal": true,
      "unidadePreNatalId": 3,
      "unidadePreNatalNome": "USF Exemplo",
      "equipePreNatal": "Equipe I",
      "idadeGestacionalDiagnostico": "2_TRIMESTRE"
    },
    "diagnostico": {
      "classificacaoClinica": "LATENTE_RECENTE",
      "testeTreponemico": {
        "resultado": "REAGENTE",
        "tipo": "Teste Rápido",
        "data": "2026-10-01"
      },
      "testeNaoTreponemico": {
        "resultado": "REAGENTE",
        "titulacao": "1:16",
        "data": "2026-10-01"
      }
    },
    "parceiro": {
      "convocado": true,
      "tratado": true,
      "tratadoConcomitante": true,
      "esquemaTratamento": "03_DOSES",
      "motivoNaoTratar": null
    },
    "tratamento": {
      "esquemaPrescrito": "03_DOSES",
      "medicamento": "Penicilina benzatina 7,2 milhões UI",
      "doseUnica": { "justificativaLesao": null },
      "reiniciado": false,
      "justificativaReinicio": null,
      "doses": []
    },
    "seguimento": {
      "classificacaoTratamento": "ADEQUADO",
      "vdrlMensal": [
        { "numero": 1, "data": "2026-11-01", "titulacao": "1:8" },
        { "numero": 2, "data": null, "titulacao": null }
      ]
    },
    "buscaAtiva": {
      "necessidadeBuscaAtiva": false,
      "pendenciaDescricao": null,
      "prazoPendencia": null,
      "historicoContatos": []
    },
    "referencias": {
      "doses": "/api/casos/DEMO-0001/doses",
      "vdrl": "/api/casos/DEMO-0001/ficha-materna",
      "buscaAtiva": "/api/casos/DEMO-0001"
    },
    "atualizadoEm": "2026-12-17T12:00:00.000Z"
  }
}
```

### 4.2 Atualizar ficha materna do caso

`PATCH /api/casos/:codigo/ficha-materna`

Aceita atualização parcial com qualquer subconjunto não vazio dos blocos `paciente`, `notificacao`, `preNatal`, `diagnostico`, `parceiro`, `tratamento` (exceto `doses`) e `seguimento`. Os dados de controle do caso são exibidos somente para consulta nesta ficha.

- O campo `codigo` do caso é imutável e não pode ser alterado nesta rota.
- Campos não enviados no `PATCH` preservam o valor atual no banco; campos enviados explicitamente como `null` limpam o valor (exceto `paciente.nome` e `paciente.cpf`, que são obrigatórios).
- A atualização de `paciente`, `casos`, `acompanhamentos` e `vdrl_seguimento` ocorre em transação única (`BEGIN` / `COMMIT` / `ROLLBACK`).

Exemplo de corpo (atualizando identificação complementar, notificação e VDRL):

```json
{
  "paciente": {
    "dataNascimento": "1998-05-14",
    "racaCor": "PARDA",
    "escolaridade": "ENSINO_MEDIO_COMPLETO",
    "endereco": {
      "bairro": "CENTRO",
      "zona": "URBANA"
    }
  },
  "notificacao": {
    "numero": "2026000123",
    "unidadeNotificadoraId": 3,
    "equipeNotificadora": "Equipe I",
    "dataDiagnostico": "2026-10-01",
    "dataNotificacao": "2026-10-02"
  },
  "preNatal": {
    "unidadePreNatalId": 2,
    "equipePreNatal": "Equipe de referência"
  },
  "seguimento": {
    "classificacaoTratamento": "ADEQUADO",
    "vdrlMensal": [
      { "numero": 1, "data": "2026-11-01", "titulacao": "1:8" }
    ]
  }
}
```

Retorna `200 OK` no mesmo envelope de consulta, com os dados atualizados.

> **Compatibilidade:** as rotas já existentes `PATCH/PUT /api/casos/:codigo` e `PUT /api/casos/:codigo/seguimento` continuam válidas para seus payloads atuais até eventual consolidação.

---

## 5. Validações e erros

### Regras de validação

1. **Corpo vazio ou campos desconhecidos:** requisição sem ao menos um bloco válido ou com chaves fora do contrato retorna `400 Bad Request`.
2. **Datas:** todas as datas devem estar no formato `YYYY-MM-DD` e representar datas válidas de calendário; `dataNascimento` não pode ser futura.
3. **CPF:** quando enviado em `paciente.cpf`, deve ser válido (11 dígitos) e não pode colidir com outra paciente já cadastrada (`409 Conflict`).
4. **Limites de texto:** strings são aparadas (`trim`); strings vazias são convertidas em `null` nos campos opcionais ou rejeitadas com `400` nos campos obrigatórios (`paciente.nome`, `paciente.cpf`).
5. **Referências de unidade:** `unidadeNotificadoraId` e `unidadePreNatalId` devem apontar para unidades existentes e ativas ao serem selecionadas. Referências já armazenadas de unidades posteriormente inativadas permanecem válidas para leitura histórica.
6. **Coerência mínima de entrada (sem inferência clínica):**
   - Em `seguimento.vdrlMensal`, `numero` deve ser inteiro de `1` a `5`, sem duplicidade no mesmo payload; se um item informar `data` ou `titulacao`, ambos os campos do item devem ser informados.
   - `tratamento.doses` não é aceito neste endpoint (se enviado, retorna `400` indicando uso de `POST /api/casos/:codigo/doses`).

### Tabela de erros

| Situação | Status HTTP | Resposta padrão |
| --- | --- | --- |
| Corpo vazio, campo desconhecido, tipo/formato/data inválidos | `400 Bad Request` | `{ "erro": "Dados da ficha materna inválidos.", "campos": { ... } }` |
| Token ausente, inválido ou expirado | `401 Unauthorized` | `{ "erro": "..." }` |
| Perfil sem permissão | `403 Forbidden` | `{ "erro": "..." }` |
| Caso não encontrado para `:codigo` | `404 Not Found` | `{ "erro": "Caso não encontrado." }` |
| CPF já vinculado a outra paciente | `409 Conflict` | `{ "erro": "O CPF informado já está cadastrado para outra paciente." }` |

Nenhuma resposta de erro pode expor SQL, stack trace ou dados clínicos/pessoais além do necessário para identificar o campo inválido.

---

## 6. Requisitos de interface (após a API estar disponível)

1. **Organização visual:** separar claramente os blocos **Identificação**, **Notificação**, **Pré-natal**, **Exames e Classificação**, **Parceria**, **Tratamento informado** (com histórico de doses via `SCRUM-50`) e **VDRL gestacional**.
2. **Unidades de saúde:** selecionar unidades ativas do catálogo de `unidades_saude`, mantendo referências históricas de unidades inativadas; as equipes permanecem como texto livre.
3. **Estados da tela:** exibir carregamento inicial e ao salvar, validações por campo, mensagem de sucesso após persistência e tratamento de erro legível sem perda do que foi digitado.
4. **Sem mocks:** consumir exclusivamente os endpoints reais da API.
5. **Sem inferência clínica:** não exibir badges/alertas automáticos de "tratamento inadequado", "atraso" ou "esquema recomendado" calculados no frontend.
6. **Listagem protegida:** não exibir dados sensíveis adicionais na listagem de casos (`SCRUM-65`).

---

## 7. `DECISION_REQUIRED` e dependências

Dependem de confirmação da Vigilância Epidemiológica e/ou Tech Lead, em alinhamento com a [SCRUM-91](../discovery/SCRUM-91-catalogo-referencias-epidemiologicas.md) e a [SCRUM-78](SCRUM-78-matriz-de-acesso-casos.md):

1. **Catálogos epidemiológicos (`SCRUM-91`):** códigos definitivos de `racaCor` e `escolaridade` (incluindo inclusão ou não de `"Analfabeto"`) e normalização de `bairro`. As equipes permanecem em texto livre; unidade de saúde usa referência ao catálogo `unidades_saude`.
2. **Recorte territorial (`SCRUM-78`):** definir o vínculo do caso com unidade antes de limitar a leitura dos casos por unidade.
3. **Formato de retorno de datas e enums:** manter padrão ISO (`YYYY-MM-DD`) e chaves canônicas (`1_TRIMESTRE`, `LATENTE_RECENTE`, `03_DOSES`) na API, deixando a formatação `DD/MM/YYYY` e rótulos legíveis para a camada de apresentação (ou documentar conversão explícita caso se opte por manter a serialização atual do `casoSerializer.js`).

---

## 8. Critérios de aceite

- [ ] Contrato registra entrada, saída, permissões, validações e erros para todos os blocos aplicáveis à gestante.
- [ ] API implementa leitura e atualização estruturada conforme este contrato e auditoria sem exposição de dados sensíveis em logs.
- [ ] Interface de consulta e edição separa identificação, notificação, pré-natal, exames, parceria, tratamento informado e VDRL, exibindo validação, carregamento, sucesso e erro.
- [ ] Tela utiliza exclusivamente dados da API, sem mocks.
- [ ] Listagem de casos permanece sem exposição desnecessária de dados sensíveis (`SCRUM-65`).
- [ ] Nenhuma conduta, adequação clínica, dose, intervalo ou alerta é inferido automaticamente.
