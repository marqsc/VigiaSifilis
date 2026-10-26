# Roteiro de demonstração — VigiaSífilis (SCRUM-60)

Este roteiro cobre **acesso, administração, casos e doses** usando apenas dados **fictícios**.
Não use paciente, unidade, CNES, credencial ou informação clínica reais.

> **Aviso clínico.** A massa de demonstração não define, sugere nem valida regra clínica.
> Não há medicamento real, classificação de tratamento, prazo de pendência, dose atrasada nem
> reinício de esquema. Os valores servem só para exercitar as telas. Qualquer regra clínica
> depende de validação formal da Vigilância Epidemiológica.

## 1. Pré-requisitos

- Node.js 24 LTS, npm, Docker Desktop e Docker Compose.
- Contêiner MySQL `DB-VigiaSifilis` em execução (porta `3307`), em banco de
  **desenvolvimento/demonstração**, nunca produção. Confira com `docker ps --filter "name=DB-VigiaSifilis"`.
- Arquivo `.env.docker` preenchido (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`), conforme o
  `README.md`. Não versione credenciais nem segredos.

Endereços usados neste roteiro: interface `http://localhost:3000` e API `http://localhost:3001`.

## 2. Migrations

Aplique **uma única vez**, em ordem, os arquivos de `backend/db/migrations/`:

1. `001_create_roles_and_users.sql`
2. `002_create_audit_log.sql`
3. `003_create_acompanhamento_e_vdrl.sql`
4. `004_create_unidades_e_vinculos.sql`
5. `005_alter_doses_gestante.sql`

> O `README.md` lista apenas as migrations 001 a 004. A 005 também é necessária, porque o seed e a API
> usam o modelo de doses (`situacao`, `origem_informacao`) criado por ela.

Para executar (PowerShell, na raiz do projeto), siga o mesmo procedimento do `README.md`:

```powershell
docker cp backend/db/migrations/005_alter_doses_gestante.sql DB-VigiaSifilis:/tmp/005_alter_doses_gestante.sql
docker exec -it DB-VigiaSifilis mysql --default-character-set=utf8mb4 -u <usuario-do-banco> -p <nome-do-banco>
```

```sql
SOURCE /tmp/005_alter_doses_gestante.sql;
```

(Repita `docker cp` e `SOURCE` para cada migration ainda não aplicada.) Confirme a conexão com
`npm run db:check`, em `backend/`.

## 3. Ordem de execução da massa

Os scripts ficam em `backend/db/seeds/`. Copie-os para o contêiner e execute no prompt do MySQL, nesta ordem:

```powershell
docker cp backend/db/seeds/cleanup_demo.sql DB-VigiaSifilis:/tmp/cleanup_demo.sql
docker cp backend/db/seeds/seed_demo.sql DB-VigiaSifilis:/tmp/seed_demo.sql
docker exec -it DB-VigiaSifilis mysql --default-character-set=utf8mb4 -u <usuario-do-banco> -p <nome-do-banco>
```

```sql
SOURCE /tmp/cleanup_demo.sql;
SOURCE /tmp/seed_demo.sql;
```

1. **`cleanup_demo.sql`** remove somente dados de demonstração (casos `DEMO-%`, pacientes ligadas a
   eles, usuários `@demo.vigiasifilis.test`, unidades com CNES `DEMO%`).
2. **`seed_demo.sql`** carrega a massa.

**O seed não é reaplicável sozinho.** Uma segunda execução falha por registros duplicados.
Antes de reaplicar a massa, o responsável deve executar **manualmente** o `cleanup_demo.sql`.
A limpeza apaga dados e, por isso, não é automatizada.

Cada script termina com uma conferência: no cleanup todas as colunas devem ser `0`; no seed cada coluna
traz o valor esperado no nome.

Não execute `npm run seed:caso` junto com esta massa: o script cria outro caso de demonstração, e o
`cleanup_demo.sql` só remove casos com código `DEMO-`.

## 4. Subir a aplicação

Na raiz do projeto:

```powershell
docker compose --env-file .env.docker up -d --build
```

Verifique `http://localhost:3001/health`. (Alternativa sem Docker para a API: `npm run dev` em `backend/`.)

## 5. Credenciais fictícias

Use estas senhas **apenas** em ambiente de demonstração.

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin.demo@demo.vigiasifilis.test` | `DemoAdmin#2026` |
| Vigilância Epidemiológica | `vigilancia.demo@demo.vigiasifilis.test` | `DemoVigil#2026` |
| Profissional de Unidade (Centro, `DEMO001`) | `profissional.centro.demo@demo.vigiasifilis.test` | `DemoCentro#2026` |
| Profissional de Unidade (Norte, `DEMO002`) | `profissional.norte.demo@demo.vigiasifilis.test` | `DemoNorte#2026` |
| Usuário inativo | `inativo.demo@demo.vigiasifilis.test` | `DemoInativo#2026` |

Unidades fictícias: `DEMO001` UBS Demonstração Centro, `DEMO002` UBS Demonstração Norte,
`DEMO003` Maternidade Demonstração.

## 6. Casos da massa

| Código | Paciente (fictícia) | Doses | Observação |
|---|---|---|---|
| `DEMO-0001` | Ana Paula Exemplo | 1 aplicada, 2 previstas | Busca ativa em curso |
| `DEMO-0002` | Beatriz Modelo Santos | 3 aplicadas (origens PEC, planilha VIEP, outra fonte) | Sem pendências; 2 VDRL de seguimento |
| `DEMO-0003` | Carla Fictícia Lima | 1 aplicada | Busca ativa em curso; 1 VDRL de seguimento |
| `DEMO-0004` | Débora Teste Oliveira | 1 aplicada, 1 interrompida | Busca ativa encerrada |
| `DEMO-0005` | Elisa Demonstração Rocha | 3 previstas | Sem contato cadastrado (dados incompletos) |

Os casos são abertos pelo **código** na URL, por exemplo `http://localhost:3000/casos/DEMO-0001`.

## 7. Passos da demonstração

### 7.1 Acesso
1. Acesse `http://localhost:3000/login` e entre como **Administrador**. Esperado: acesso concedido.
2. Saia e tente entrar com o **usuário inativo**. Esperado: login recusado.
3. Tente entrar com senha incorreta. Esperado: login recusado, sem indicar qual dado falhou.
4. Entre como **Profissional Centro** e tente abrir `http://localhost:3000/administracao`.
   Esperado: redirecionamento para a página inicial (a área é só do Administrador).

### 7.2 Administração (perfil Administrador)
1. Abra `http://localhost:3000/administracao` e confira os 5 usuários de demonstração, com perfil e status.
2. Abra um usuário (`/administracao/usuarios/:id`) e confira o vínculo com a unidade.
3. Para criar algo novo na demonstração, use e-mail `@demo.vigiasifilis.test`. Assim a limpeza final
   remove o que foi criado.

### 7.3 Casos
1. Entre como **Vigilância** e abra `http://localhost:3000/casos/DEMO-0001`. Percorra as abas
   **Resumo**, **Tratamento**, **Seguimento**, **Exames**, **Parceria**, **Pendências e busca ativa** e **Histórico**.
2. Abra `DEMO-0005` e observe o cenário de dados incompletos (sem contato da paciente).
3. Abra `DEMO-0002` e `DEMO-0004` e compare os históricos de busca ativa.
4. Em **Pendências e busca ativa**, use **Registrar busca ativa** em `DEMO-0001`, com texto fictício, e
   confirme que o contato aparece no histórico.
5. Na aba **Seguimento**, apenas consulte. Não classifique o tratamento: essa classificação depende de
   validação da Vigilância.
6. Para cadastrar um caso novo (pela API, pois a interface não tem tela de cadastro), use código
   iniciado em `DEMO-` (por exemplo `DEMO-0006`) e CPF fictício válido (`000.000.099-03`):

   ```http
   POST http://localhost:3001/api/casos
   Authorization: Bearer <token>
   Content-Type: application/json

   { "codigo": "DEMO-0006",
     "paciente": { "nome": "Paciente Fictícia Teste", "cpf": "000.000.099-03" },
     "semanasGestacionais": 20 }
   ```

   Esperado: `201`. O cleanup remove esse caso e a paciente. Não registre dose, busca ativa nem
   seguimento nesse caso (veja a seção 9).
7. Para listar os casos (a interface não tem tela de lista): `GET http://localhost:3001/api/casos`.

**Como obter o token:**

```http
POST http://localhost:3001/api/auth/login
Content-Type: application/json

{ "email": "vigilancia.demo@demo.vigiasifilis.test", "senha": "DemoVigil#2026" }
```

Use o campo `token` da resposta no cabeçalho `Authorization: Bearer <token>`.

### 7.4 Doses
As doses são demonstradas **pela API**, porque a tela atual ainda não segue o contrato de doses
(veja a seção 9).

1. Com o token da **Vigilância** (ou do Administrador), liste as doses de `DEMO-0002`:
   `GET http://localhost:3001/api/casos/DEMO-0002/doses`.
   Esperado: 3 eventos com situação **APLICADA** e origens `PEC`, `PLANILHA_VIEP` e `OUTRA_FONTE`.
2. Liste `DEMO-0001` (1 `APLICADA` e 2 `PREVISTA`) e `DEMO-0004` (1 `APLICADA` e 1 `INTERROMPIDA`, com observação).
3. Registre uma dose em `DEMO-0005`:

   ```http
   POST http://localhost:3001/api/casos/DEMO-0005/doses
   Authorization: Bearer <token>
   Content-Type: application/json

   { "situacao": "APLICADA", "origemInformacao": "ATENDIMENTO_UNIDADE",
     "dataAplicada": "DD/MM/AAAA", "observacao": "Registro fictício" }
   ```

   Esperado: `200` e o novo evento ao listar as doses de `DEMO-0005`. Para `PREVISTA` use `dataPrevista`;
   para `INTERROMPIDA`, `dataInterrupcao`.
4. Repita o `POST` com o token de um **Profissional**. Esperado: `403`.

### 7.5 Auditoria
1. Como **Administrador** ou **Vigilância**, consulte `GET http://localhost:3001/api/auditoria`
   (filtros opcionais: `usuarioId`, `entidade`, `dataInicio`, `dataFim`, `pagina`, `tamanhoPagina`).
2. Confira os eventos `LOGIN_SUCCESS` e `LOGIN_FAILURE` dos passos do item 7.1, o `LOGOUT` (se a
   interface chamou o logout) e o `DOSE_REGISTRADA` do passo 7.4.3.
3. Com o perfil **Profissional**, a mesma consulta deve retornar `403`.

## 8. Limpeza final

Execute manualmente, no prompt do MySQL (após `docker cp` do arquivo, como na seção 3):

```sql
SOURCE /tmp/cleanup_demo.sql;
```

Todas as colunas da conferência devem retornar `0`. O script também apaga a auditoria dos usuários de
demonstração e as tentativas de login com e-mail `@demo.vigiasifilis.test`. Dados criados fora do padrão
`DEMO` (outros e-mails, CNES ou códigos de caso, tentativas de login com outros e-mails) não são removidos
e precisam ser tratados à mão.

## 9. Limitações conhecidas desta versão

Estes pontos vêm do código atual e não foram alterados por esta task:

- **Tela de doses fora do contrato.** A aba **Tratamento** lê `numero`, `prevista`, `aplicada` e `status`, e o
  botão **Registrar dose** envia o formato antigo (`doseId`, `dataAplicacao`, `reiniciado`...). A API atual
  espera `situacao` e `origemInformacao` e devolve outro formato. Por isso a tela não mostra o histórico de
  eventos e o botão não grava no banco (a interface exibe "dose salva em memória"). Doses são
  demonstradas pela API.
- **Regra clínica fixa na tela.** A aba **Tratamento** exibe um alerta de intervalo de 9 dias e o texto de
  reinício de esquema, sem parâmetros aprovados pela Vigilância.
- **Dados de apoio no frontend.** Se a API falha (por exemplo, sem login ou código inexistente), a tela
  carrega `src/data/mockCaso` como alternativa. Dados que não pertencem aos casos `DEMO-` indicam falha de carga.
- **Padrões clínicos no serializador.** Campos vazios do acompanhamento aparecem com valores padrão
  (`03 DOSES`, `NÃO REALIZADO`, `LATENTE RECENTE`, medicamento real etc.). A massa grava valores neutros onde
  possível, mas esquema e classificação do tratamento só aceitam valores clínicos e continuam com o padrão.
- **Acompanhamento criado com conteúdo clínico fixo.** Registrar dose, busca ativa ou seguimento em um caso
  **sem acompanhamento** (como um caso recém-cadastrado) cria um acompanhamento com dados clínicos embutidos
  no código. Por isso eventos só são registrados nos casos `DEMO-0001` a `DEMO-0005`.
- **Perfil Profissional e casos.** O SCRUM-17 e o SCRUM-43 (v1.1) preveem "sem acesso" ao módulo de casos,
  mas as rotas atuais permitem leitura, cadastro e busca ativa a esse perfil, bloqueando só a escrita de
  doses. Esta demonstração não exercita casos com o perfil Profissional até a decisão.
- **Auditoria parcial.** No módulo de casos, só o registro de dose gera evento (`DOSE_REGISTRADA`; a matriz
  usa `TREATMENT_DOSE_REGISTERED`). Cadastro e atualização de caso, busca ativa e `ACCESS_DENIED` não são auditados.
- **Navegação do frontend.** `/`, `/casos`, `/pendencias` e `/novo-caso` redirecionam para `/casos/VS-0251`,
  que não existe na massa. Acesse os casos pelo código `DEMO-000X`.