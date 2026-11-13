# Relatório de Validação Funcional e Aceite — Manutenção de Unidades de Saúde

**Task:** Restaurar manutenção de unidades de saúde  
**Subtask:** Validar o aceite da manutenção de unidades  
**Responsável pela Validação Funcional:** Felipe Oliveira de Abreu  
**Data da Execução:** 13/11/2026  
**Ambiente:** Local (Node.js v24.14.0, Vite 8.3.0, MySQL 8.0 em contêiner Docker `vigiasifilis-db` na porta 3307)  
**Massa de Dados:** Dados estritamente fictícios (`dev_unidades_ficticias.sql` e registros técnicos de teste)

---

## 1. Resumo Executivo

O roteiro de testes de aceite funcional foi executado com dados fictícios cobrindo as operações de cadastro, edição, ativação/inativação lógica, controle de permissões por perfil (RBAC), verificação no banco de dados e filtros de situação.

* **Total de Casos de Teste Executados:** 17
* **Aprovados (PASS):** 16
* **Reprovados / Desvios Encontrados (FAIL):** 1
* **Resultado Geral:** **ACEITE PARCIAL COM DEFEITO REGISTRADO**

> [!WARNING]
> Foi identificado um defeito no filtro de unidades por situação no backend (`GET /api/unidades?ativas=false`), que impacta diretamente a exibição de unidades inativas na interface. O registro detalhado para abertura de bug no Jira encontra-se na Seção 4.

---

## 2. Roteiro e Resultados dos Casos de Teste

| ID | Cenário de Teste | Entrada / Ação | Resultado Esperado | Resultado Observado | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **CT-01.1** | Cadastro com dados válidos completos | `POST /api/unidades` com `nome`, `cnes` de 7 dígitos e `tipo` UBS | HTTP 201 Created; `unidade.ativa = true` | HTTP 201 Created; Unidade ID 5 persistida com `ativa: true` | **PASS** |
| **CT-01.2** | Cadastro com dados mínimos | `POST /api/unidades` apenas com `nome` | HTTP 201 Created; `cnes` e `tipo` como `null` | HTTP 201 Created; Unidade ID 6 persistida com valores nulos | **PASS** |
| **CT-01.3** | Validação de CNES duplicado | `POST /api/unidades` com CNES já cadastrado (`9000010`) | HTTP 409 Conflict; mensagem amigável sem vazar SQL | HTTP 409 Conflict; `{"erro": "CNES já cadastrado."}` | **PASS** |
| **CT-01.4** | Validação de nome obrigatório/espaços | `POST /api/unidades` com `nome: "   "` | HTTP 400 Bad Request | HTTP 400 Bad Request; validação informada | **PASS** |
| **CT-01.5** | Validação de formato de CNES | `POST /api/unidades` com `cnes: "123"` (< 7 chars) | HTTP 400 Bad Request | HTTP 400 Bad Request; campo `cnes` apontado | **PASS** |
| **CT-01.6** | Validação de catálogo de Tipo | `POST /api/unidades` com `tipo: "HOSPITAL"` | HTTP 400 Bad Request; tipos permitidos informados | HTTP 400 Bad Request; catálogo restrito a UBS/CTA/MATERNIDADE | **PASS** |
| **CT-02.1** | Edição parcial de dados | `PATCH /api/unidades/5` alterando `nome` e `tipo: "CTA"` | HTTP 200 OK; dados atualizados no retorno e persistência | HTTP 200 OK; tipo alterado para CTA | **PASS** |
| **CT-02.2** | Edição vazia | `PATCH /api/unidades/5` com corpo `{}` | HTTP 400 Bad Request | HTTP 400 Bad Request | **PASS** |
| **CT-02.3** | Edição com CNES duplicado | `PATCH /api/unidades/5` alterando para CNES existente | HTTP 409 Conflict | HTTP 409 Conflict; `{"erro": "CNES já cadastrado."}` | **PASS** |
| **CT-02.4** | Edição de unidade inexistente | `PATCH /api/unidades/99999` com dados válidos | HTTP 404 Not Found | HTTP 404 Not Found; `{"erro": "Unidade não encontrada."}` | **PASS** |
| **CT-03.1** | Inativação de unidade ativa | `PATCH /api/unidades/5/status` com `{ ativa: false }` | HTTP 200 OK; `unidade.ativa = false` | HTTP 200 OK; campo `ativa` atualizado para `false` | **PASS** |
| **CT-03.2** | Reativação de unidade inativa | `PATCH /api/unidades/5/status` com `{ ativa: true }` | HTTP 200 OK; `unidade.ativa = true` | HTTP 200 OK; campo `ativa` atualizado para `true` | **PASS** |
| **CT-03.3** | Validação de tipo do status | `PATCH /api/unidades/5/status` com `{ ativa: "invalido" }` | HTTP 400 Bad Request | HTTP 400 Bad Request | **PASS** |
| **CT-04.1** | Filtro por Todas / Ativas / Inativas | `GET /api/unidades?ativas=false` após inativar unidade | Retornar apenas unidades inativas | Retornou todas as 6 unidades (5 ativas e 1 inativa) | **FAIL** |
| **CT-05.1** | Restrição de escrita para Vigilância | `POST /api/unidades` e `PATCH` com perfil `VIGILANCIA_EPIDEMIOLOGICA` | HTTP 403 Forbidden | HTTP 403 Forbidden em todas as operações de escrita | **PASS** |
| **CT-05.2** | Restrição de escrita para Profissional | `POST /api/unidades` e `PATCH` com perfil `PROFISSIONAL_UNIDADE` | HTTP 403 Forbidden | HTTP 403 Forbidden em todas as operações de escrita | **PASS** |
| **CT-05.3** | Bloqueio de acesso não autenticado | `POST /api/unidades` e `GET /api/unidades` sem token | HTTP 401 Unauthorized | HTTP 401 Unauthorized em todas as rotas | **PASS** |

---

## 3. Evidências Técnicas

### 3.1. Verificação de Exclusão Física vs Lógica no Banco de Dados (MySQL)
Foi verificado que o sistema **não realiza `DELETE` físico** de registros da tabela `unidades_saude`. Ao inativar a unidade ID 5, o registro permanece persistido no banco com a coluna lógica `ativa = 0`:

```sql
SELECT id, nome, cnes, tipo, ativa FROM unidades_saude WHERE id = 5;
```

**Resultado obtido no MySQL:**
```
+----+----------------------------------+---------+------+-------+
| id | nome                             | cnes    | tipo | ativa |
+----+----------------------------------+---------+------+-------+
|  5 | UBS Jardim Esperança Atualizada  | 9000010 | CTA  |     0 |
+----+----------------------------------+---------+------+-------+
1 row in set (0.00 sec)
```

### 3.2. Verificação de Controle de Visualização na Interface (Frontend)
Na tela [`UnidadesAdmin.jsx`](frontend/src/pages/Administracao/UnidadesAdmin.jsx):
* Usuário logado como **`ADMINISTRADOR`**:
  * Botão `+ Nova unidade` é exibido no cabeçalho.
  * Coluna `Ações` é exibida com os botões `Editar` e `Inativar` / `Ativar`.
  * Estados de carregamento (*"Salvando..."*) e feedbacks (*"Unidade cadastrada com sucesso."*, *"Unidade inativada com sucesso."*) são renderizados corretamente.
* Usuário logado como **`VIGILANCIA_EPIDEMIOLOGICA`** ou **`PROFISSIONAL_UNIDADE`**:
  * Botão `+ Nova unidade` não é renderizado.
  * Coluna `Ações` e botões de alteração não são renderizados (interface puramente de consulta).

---

## 4. Registro de Defeito para o Jira

Abaixo está o registro formal do desvio encontrado durante a execução da subtask, pronto para cadastro no Jira:

```markdown
Título: [BUG] Filtro por situação 'Inativas' na API e tela de unidades retorna todas as unidades (ativas e inativas)
Tipo: Defeito (Bug)
Severidade: Média
Componente: backend / api / frontend-unidades
Responsável pelo Relato: Felipe Oliveira de Abreu (Validação Funcional)

Descrição do Problema:
Ao filtrar unidades de saúde pela situação "Inativas" (seja selecionando 'Inativas' no dropdown do frontend ou chamando diretamente o endpoint GET /api/unidades?ativas=false), a listagem retorna todas as unidades cadastradas, incluindo as ativas.

Passos para Reproduzir:
1. Autenticar com perfil Administrador.
2. Criar ou possuir ao menos 1 unidade inativa (ativa: false) e várias unidades ativas (ativa: true).
3. Na interface em 'Administração > Unidades de saúde', selecionar no filtro de Situação: "Inativas".
   Ou via terminal/API:
   curl -H "Authorization: Bearer <token_admin>" "http://localhost:3001/api/unidades?ativas=false"

Comportamento Esperado:
A API deve retornar apenas as unidades cujo campo `ativa` seja `false` (no teste, apenas 1 unidade).
A tela deve exibir apenas as unidades inativas.

Comportamento Observado:
A API retornou todas as 6 unidades (5 ativas e 1 inativa).
A interface exibe unidades ativas mesmo quando o filtro "Inativas" está selecionado.

Causa Raiz Identificada:
1. No backend `backend/src/controllers/unidadeController.js` (linha 11):
   `apenasAtivas: request.query.ativas === 'true'`
   Quando `request.query.ativas` é `'false'`, a expressão avalia para `false`.
2. No backend `backend/src/repositories/unidadeRepository.js` (linhas 6 e 11):
   O repositório recebe `apenasAtivas = false` e só adiciona a cláusula `WHERE ativa = TRUE` quando `apenasAtivas` for verdadeiro. Não existe tratamento para quando o usuário deseja filtrar especificamente por `ativa = FALSE`.
```

---

## 5. Conclusão e Próximos Passos

A subtask de **Validação Funcional** cumpriu integralmente seu escopo:
1. Os fluxos de cadastro, edição, inativação, reativação e regras RBAC foram testados com dados fictícios e aprovados.
2. Foi comprovada a ausência de exclusão física no banco de dados.
3. Foi identificado, isolado e documentado com evidências reproduzíveis o defeito no filtro de inativas para correção da equipe de desenvolvimento.
