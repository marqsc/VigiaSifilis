# Catálogo de Dados de Referências Epidemiológicas — SCRUM-91

**Status:** rascunho técnico — aguardando validação da Secretaria Municipal de Saúde / Vigilância Epidemiológica.  
**Data:** 29/11/2026.  
**Origem preliminar analisada:** `ROTEIRO PARA O SISTEMA DE MONITORAMENTO DA SÍFILIS EM GESTANTES.docx` (insumo da equipe responsável pelo projeto) e schema vigente até a migration `007`.  
**Escopo:** mapear e preparar a base documental e técnica para utilização futura dos catálogos de **raça/cor**, **escolaridade**, **unidades de saúde** e **bairros** indicados pela Vigilância, definindo fontes candidatas, identificadores, estrutura de persistência/consulta, tratamento de valores especiais, versionamento e lacunas (`DECISION_REQUIRED`).  
**Fora do escopo:** importar listas oficiais no banco de dados, criar telas, criar endpoints, gerar migrations SQL, alterar dados de casos existentes, fixar catálogos em código ou utilizar dados pessoais reais.  
**Dependência:** confirmação formal da Secretaria sobre as fontes oficiais, códigos de referência e governança de atualização.

---

## 1. Finalidade

Estabelecer uma especificação única e rastreável para os catálogos de referência epidemiológica utilizados no cadastro da gestante, notificação, acompanhamento pré-natal, parto/desfecho e encaminhamentos.

Nenhum catálogo descrito neste documento está aprovado para ser fixado (`hardcoded`) em código, `ENUM` de banco de dados ou listas estáticas de frontend antes da aprovação formal dos itens marcados como `DECISION_REQUIRED`.

---

## 2. Estado atual no repositório (linha de base)

| Domínio | Situação atual no banco/API | Observação |
| --- | --- | --- |
| **Raça/Cor** | Não modelado em `pacientes` (`migration 003`). | Aguarda definição de catálogo e código oficial antes de alterar `pacientes`. |
| **Escolaridade** | Não modelado em `pacientes` (`migration 003`). | Aguarda definição de catálogo e código oficial antes de alterar `pacientes`. |
| **Unidades de Saúde** | Tabela `unidades_saude` (`id`, `nome`, `cnes`, `tipo`, `ativa`, `criado_em`, `atualizado_em`) criada na `migration 004`, com consulta em `/api/unidades`. | Em `acompanhamentos.unidade_equipe_pre_natal` e `doses_gestante.unidade_aplicacao`, ainda há campos `VARCHAR(150)` livres sem vínculo por chave estrangeira. |
| **Bairros** | Não modelado em `pacientes` ou `casos` (`migration 003`). | Também não há campo de `zona` (`URBANA`, `RURAL`, `PERIURBANA`) persistido atualmente. |

---

## 3. Mapeamento dos catálogos

### 3.1 Visão consolidada

| Catálogo | Fonte oficial candidata | Identificador oficial esperado | Formato esperado | Responsável pela atualização | Versionamento / Periodicidade |
| --- | --- | --- | --- | --- | --- |
| **Raça/Cor** | IBGE / Ficha de Notificação SINAN / e-SUS APS | Código oficial SINAN/IBGE (ex.: código numérico de 1 dígito) + sigla/chave interna | Código + descrição textual (`VARCHAR`) | `DECISION_REQUIRED-04` | `DECISION_REQUIRED-05` (tende a ser estável, versionado por norma MS/IBGE) |
| **Escolaridade** | Ficha de Notificação SINAN / e-SUS APS | Código oficial SINAN (ex.: `0` a `9` ou equivalente da ficha) | Código + descrição textual (`VARCHAR`) | `DECISION_REQUIRED-04` | `DECISION_REQUIRED-05` (versionado conforme ficha SINAN adotada) |
| **Unidades de Saúde** | SCNES/CNES (Ministério da Saúde) + relação oficial da SMS | `CNES` (7 dígitos) para estabelecimento e/ou `INE` para equipe (`DECISION_REQUIRED-02`) | Código (`CHAR(7)` / `VARCHAR`) + nome oficial + tipo + flag ativa | `DECISION_REQUIRED-04` | `DECISION_REQUIRED-05` (atualização contínua conforme abertura/inativação de unidades/equipes) |
| **Bairros / Localidades** | Cadastro oficial da Prefeitura / SMS / base territorial IBGE ou e-SUS | Código municipal / código de localidade (`DECISION_REQUIRED-03`) | Código (se houver) + nome oficial normalizado + zona associada (se aplicável) | `DECISION_REQUIRED-04` | `DECISION_REQUIRED-05` (atualização sob demanda de expansão urbana/rural) |

### 3.2 Levantamento preliminar a partir do roteiro (`.docx`)

O roteiro da equipe apresenta valores preliminares que servem de referência para validação com a Vigilância, mas **não substituem a fonte oficial**:

1. **Raça/Cor (6 valores no roteiro):**
   - Valores listados: `PRETA`, `PARDA`, `BRANCA`, `AMARELA`, `INDÍGENA`, `IGNORADO`.
   - Observações: alinha-se às categorias do IBGE/SINAN e prevê explicitamente `IGNORADO`. Não traz os códigos numéricos oficiais nem prevê `Não se aplica`.

2. **Escolaridade (10 valores no roteiro):**
   - Valores listados:
     - `1ª a 4ª série incompleta do EF (antigo primário ou 1º grau)`
     - `4ª série completa do EF (antigo primário ou 1º grau)`
     - `5ª à 8ª série incompleta do EF (antigo ginásio ou 1º grau)`
     - `Ensino fundamental completo (antigo ginásio ou 1º grau)`
     - `Ensino médio incompleto (antigo colegial ou 2º grau)`
     - `Ensino médio completo (antigo colegial ou 2º grau)`
     - `Educação superior incompleta`
     - `Educação superior completa`
     - `Ignorado`
     - `Não se aplica`
   - Observações: segue a estrutura da ficha SINAN e prevê `Ignorado` e `Não se aplica`, porém **omite a categoria `"Analfabeto"`** (presente no SINAN padrão) e não informa os códigos numéricos correspondentes (`DECISION_REQUIRED-01`).

3. **Unidades de Saúde (~80 itens no roteiro):**
   - O roteiro mistura em uma única lista:
     - Unidades básicas/saúde da família (`USF`, `UBS`, `CS`, `APS`, `CAE II`);
     - Equipes específicas e gerências (ex.: `EAP PANORAMA - GERÊNCIA`, `EAP PANORAMA I`, `EAP PANORAMA II`, `C.S RÉGIS PACHECO – EQUIPE I`);
     - Urgência, hospitais e maternidades (`UPA`, `FSVC`, `HGVC`, `SAMUR`, `HSVP`, `IBR`, `UNIMEC`, `HSVP - PRIME`);
     - Serviço especializado (`CAAV`);
     - Rede privada / genérico (`CASULO-UNIMED`, `PARTICULAR`).
   - Também aparecem variações de grafia no próprio documento (ex.: `VITORIA` vs `VITÓRIA`, `C.S` vs `C. S`, `1` vs `I`).
   - No roteiro, o catálogo aparece em múltiplos contextos: `UNIDADE NOTIFICADORA`, `EQUIPE NOTIFICADORA`, `UNIDADE/EQUIPE DE SAÚDE DO PRÉ-NATAL`, `SE MATERNIDADE/HOSPITAL QUAL?` e `NOME DO HOSPITAL` (`DECISION_REQUIRED-02`).

4. **Bairros / Localidades (~250 itens no roteiro):**
   - O roteiro lista sob `BAIRROS` uma combinação de:
     - Bairros urbanos;
     - Distritos, povoados, fazendas e localidades rurais (ex.: `INHOBIM`, `PRADOSO`, `FAZENDA SANTA MARTA`, `ZONA RURAL`);
     - Duplicidades e divergências ortográficas no próprio texto (ex.: `ESPIRITO SANTO` repetido, `SAO JOAO DA VITORIA` e `SÃO JOÃO DA VITÓRIA`, `SAO BERNARDO` e `SAO BERNADO II`, `POÃO VERDE`, `SERRA DA VITA VISTA`, `LAGOAD DE JUSTINO`, `FLANBOYANT`).
   - No bloco `DADOS PESSOAIS`, `BAIRRO` coexiste com `ZONA (URBANA, RURAL, PERIURBANA)`, mas o roteiro não define vínculo formal entre ambos nem código identificador oficial (`DECISION_REQUIRED-03`).

---

## 4. Proposta de persistência e consulta

### 4.1 Princípios arquiteturais

1. **Catálogos em tabelas dedicadas (sem `ENUM` rígido ou lista fixa no código):** permite ativar, inativar, corrigir rótulos e versionar origens sem alterar código-fonte ou executar `ALTER TABLE` a cada mudança da rede municipal.
2. **Inativação lógica em vez de exclusão física:** nenhum item referenciado (ou potencialmente referenciado) em casos pode ser removido com `DELETE`. Alterações de rede usam `ativo = FALSE` (ou fim de vigência), preservando integridade referencial e leitura histórica.
3. **Rastreabilidade da origem em cada item:** todo registro de catálogo deve guardar de onde veio e em qual versão/vigência foi incorporado.
4. **Vínculo por chave estrangeira nos registros de negócio:** `pacientes`, `casos`, `acompanhamentos` e futuros registros materno-infantis devem referenciar o `id` do item de catálogo (quando aplicável), mantendo os campos legados de texto livre apenas durante transição futura, se necessário.

### 4.2 Estrutura conceitual comum aos catálogos

Cada catálogo persistido em banco deve contemplar, no mínimo, os seguintes atributos conceituais:

| Atributo conceitual | Finalidade |
| --- | --- |
| `id` | Chave primária interna (`surrogate key`) usada nos relacionamentos entre tabelas. |
| `codigo_oficial` | Código da fonte oficial (ex.: código SINAN/IBGE, `CNES`, `INE` ou código municipal), único dentro da mesma `fonte_origem` quando preenchido. |
| `nome` / `descricao` | Rótulo oficial apresentado na interface e relatórios. |
| `tipo_valor` (ou equivalente) | Distingue item ordinário de valor especial previsto pela fonte (`PADRAO`, `IGNORADO`, `NAO_SE_APLICA`), evitando comparação por texto livre. |
| `ativo` | Indica se o item está disponível para novos cadastros e seleções (`TRUE`/`FALSE`). |
| `fonte_origem` | Identificação da fonte oficial que originou o registro (ex.: `SINAN`, `IBGE`, `CNES`, `SMS`). |
| `versao_catalogo` | Identificador da versão/competência da carga oficial (ex.: `2026.1`, `SINAN-5.0`, data de referência). |
| `vigencia_inicio` / `vigencia_fim` | Janela opcional de validade administrativa do item. |
| `criado_em` / `atualizado_em` | Carimbos temporais de persistência e manutenção. |

#### Particularidades por catálogo

- **Raça/Cor e Escolaridade:** tabelas de domínio simples com `codigo_oficial`, `descricao`, `ordem_exibicao`, `tipo_valor`, `ativo`, `fonte_origem` e `versao_catalogo`.
- **Unidades de Saúde:** evoluir futuramente a tabela `unidades_saude` já existente (`migration 004`), preservando `id`, `nome`, `cnes`, `tipo`, `ativa` e acrescentando metadados de rastreabilidade (`fonte_origem`, `versao_catalogo`) e eventual estrutura para equipes (`INE`) conforme `DECISION_REQUIRED-02`.
- **Bairros / Localidades:** tabela dedicada com `nome` oficial, `nome_normalizado` (para busca e prevenção de duplicidades), `codigo_oficial` (se existir na fonte), `classificacao_territorial` ou vínculo opcional com `zona` (`URBANA`, `RURAL`, `PERIURBANA`), `ativo`, `fonte_origem` e `versao_catalogo`.

### 4.3 Padrão proposto de consulta (API e Interface)

1. **Listagem para seleção em novos cadastros/edições:**
   - Endpoint de consulta retorna apenas itens ativos por padrão (ex.: `?ativos=true`, seguindo o padrão já adotado em `GET /api/unidades?ativas=true`).
   - Suporta ordenação previsível (`ordem_exibicao` para Raça/Cor e Escolaridade, mantendo `Ignorado`/`Não se aplica` ao final; ordenação alfabética ou filtro por busca textual para Unidades e Bairros).
2. **Leitura de casos e registros históricos:**
   - Ao carregar um caso existente, a API deve retornar normalmente o rótulo do item vinculado **mesmo que ele tenha sido marcado como `ativo = FALSE` posteriormente**.
   - Na interface de edição de um caso antigo cujo valor atual esteja inativo, o valor histórico deve permanecer visível e identificável (ex.: indicação de item inativo), sem obrigar alteração silenciosa.
3. **Auditoria:**
   - Inclusões, edições de rótulo, inativações e cargas de atualização de catálogos devem registrar evento na tabela `auditoria` com usuário responsável, data/hora e resumo da alteração.

---

## 5. Tratamento de valores ausentes, “Ignorado” e “Não se aplica”

Seguindo a diretriz já estabelecida na `migration 006` (campos clínicos não informados permanecem como `NULL`), o modelo distingue **três situações semanticamente diferentes**:

| Situação | Representação proposta | Significado operacional | Onde se aplica segundo o roteiro |
| --- | --- | --- | --- |
| **Ausente (não informado)** | `NULL` na coluna de referência do caso/paciente | O dado ainda não foi coletado, digitado ou obtido no sistema (pode gerar pendência operacional de preenchimento). | Todos os 4 catálogos quando o preenchimento for opcional ou incremental. |
| **“Ignorado”** | Referência ao item explícito de catálogo com `tipo_valor = 'IGNORADO'` e `codigo_oficial` da fonte | A informação foi buscada/perguntada e não foi possível obtê-la (não é ausência de digitação). | **Raça/Cor** e **Escolaridade** (previstos no `.docx`). Para Unidades e Bairros, depende de `DECISION_REQUIRED-06`. |
| **“Não se aplica”** | Referência ao item explícito de catálogo com `tipo_valor = 'NAO_SE_APLICA'` e `codigo_oficial` da fonte | A variável não é aplicável ao caso concreto conforme regra da ficha epidemiológica. | **Escolaridade** (previsto no `.docx`). Não previsto para Raça/Cor, Unidades ou Bairros no `.docx`. |

**Regras operacionais decorrentes:**
- O sistema **não deve converter `NULL` em `"Ignorado"` automaticamente**, nem tratar `"Ignorado"` como `NULL` em relatórios ou exportações epidemiológicas.
- Em futuros relatórios/indicadores, casos com `NULL` devem ser contabilizados como *sem preenchimento*, enquanto `IGNORADO` e `NAO_SE_APLICA` preservam suas categorias oficiais da fonte.

---

## 6. Versionamento e governança

- **Este documento** é versionado no repositório em `docs/discovery/` e qualquer alteração de escopo ou decisão validada deve atualizar sua data, status e tabela de decisões.
- **Cargas futuras nos catálogos** (quando autorizadas) deverão registrar identificador de versão (`versao_catalogo`), fonte (`fonte_origem`) e data de vigência, permitindo rastrear sob qual versão da tabela um caso foi cadastrado.
- **Alterações administrativas** (criação/inativação manual de unidade ou bairro, se permitida pelo fluxo da Secretaria) devem passar por perfil autorizado e trilha de auditoria.

---

## 7. Lacunas e decisões pendentes (`DECISION_REQUIRED`)

| ID | Tema | Pergunta / Lacuna para a Secretaria e Vigilância | Impacto técnico |
| --- | --- | --- | --- |
| `DECISION_REQUIRED-01` | **Fontes e códigos de Raça/Cor e Escolaridade** | Confirmar se a fonte oficial é a ficha SINAN/IBGE vigente, quais os códigos numéricos oficiais adotados e se a categoria `"Analfabeto"` (presente no SINAN, ausente no `.docx`) deve constar em Escolaridade. | Define exatamente os registros, códigos e validações dos catálogos de perfil da gestante. |
| `DECISION_REQUIRED-02` | **Granularidade de Unidades vs Equipes e rede externa** | O catálogo único deve misturar estabelecimentos (`USF`, `UBS`, `UPA`, `HGVC`) e equipes (`EAP I`, `II`, `Gerência`), ou deve separar **Unidade (`CNES`)** e **Equipe (`INE`)**? Como representar serviços sem CNES próprio (ex.: `PARTICULAR`, `OUTRO`, maternidades de outros municípios)? Todos os campos do fluxo (notificação, pré-natal, aplicação de dose, parto, internação hospitalar) compartilham a mesma tabela `unidades_saude` filtrada por `tipo`? | Define a evolução da tabela `unidades_saude` (`migration 004`) e as futuras chaves estrangeiras em `casos`, `acompanhamentos` e `doses_gestante`. |
| `DECISION_REQUIRED-03` | **Fonte oficial e saneamento de Bairros/Localidades** | Qual é a fonte oficial do catálogo de bairros/localidades (cadastro municipal, IBGE, e-SUS)? Como sanear duplicidades e erros de grafia presentes no `.docx`? O bairro determina automaticamente a `zona` (`URBANA`, `RURAL`, `PERIURBANA`) ou são campos independentes? Como registrar gestantes residentes fora do município ou em localidade não listada? | Define a estrutura da tabela de bairros, regras de normalização/busca e obrigatoriedade de `zona`. |
| `DECISION_REQUIRED-04` | **Proprietário de cada catálogo** | Quem é o responsável institucional (Vigilância Epidemiológica, Coordenação de Atenção Básica, TI da SMS) por fornecer, validar e aprovar atualizações de cada um dos 4 catálogos? | Define papéis RBAC autorizados a manter catálogos no sistema e fluxo de aprovação antes de carga. |
| `DECISION_REQUIRED-05` | **Versionamento e periodicidade de atualização** | Qual a periodicidade de revisão dos catálogos (sob demanda, mensal, semestral, por competência CNES)? A carga será por arquivo oficial (CSV/planilha) ou manutenção manual via tela administrativa? | Define estratégia de importação futura, formato de `versao_catalogo` e necessidade de histórico de versões. |
| `DECISION_REQUIRED-06` | **“Ignorado” / “Outros” em Unidades e Bairros** | Quando a unidade de pré-natal/parto ou o bairro da gestante não for conhecido no momento da notificação, o campo deve aceitar `NULL` (ausente), um item `"Ignorado"`/`"Não informado"` no catálogo, ou texto complementar? | Evita bloqueios no cadastro real da vigilância quando a informação ainda está em investigação. |
| `DECISION_REQUIRED-07` | **Regra de obrigatoriedade por etapa do fluxo** | Quais campos referenciados a esses catálogos são obrigatórios na notificação inicial e quais podem permanecer `NULL` até conclusão de busca ativa/investigação? | Impacta contratos futuros de validação na API e formulários do frontend. |

---

## 8. Critérios de aceite desta entrega

- [x] Fontes candidatas e identificadores esperados mapeados para os 4 catálogos (Raça/Cor, Escolaridade, Unidades de Saúde, Bairros).
- [x] Estrutura proposta de persistência e consulta documentada, com suporte a itens ativos/inativos e rastreabilidade de origem.
- [x] Regras documentadas para valores ausentes (`NULL`), `"Ignorado"` e `"Não se aplica"`.
- [x] Proprietário, versionamento e lacunas registradas explicitamente como `DECISION_REQUIRED`.
- [x] Nenhum catálogo fixado em código, `ENUM`, seed ou migration sem aprovação da Secretaria.
