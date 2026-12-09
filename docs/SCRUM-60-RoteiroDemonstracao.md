# Roteiro de demonstração do MVP do VigiaSífilis

Na demonstração da Sprint 7, vamos entrar no VigiaSífilis com três perfis e
mostrar como a equipe consulta um caso, acompanha os registros e resolve uma
pendência. Todos os casos são fictícios e ficam em um banco local dedicado.

## 1. Antes da apresentação

- Node.js 24 LTS, npm, Docker Desktop e Docker Compose.
- Contêiner MySQL `DB-VigiaSifilis` em execução, na porta `3307`.
- Arquivo local `.env.docker` com `DB_NAME`, `DB_USER`, `DB_PASSWORD` e
  `JWT_SECRET`; não versione esse arquivo.
- Banco dedicado vazio e versão integrada com o seed, a API e a tela de pendências.

Os endereços usados são a interface `http://localhost:3000` e a API
`http://localhost:3001`.

## 2. Preparar o banco da demo

Em uma instalação limpa, aplique as migrations uma única vez, na ordem abaixo.

1. `backend/db/migrations/001_create_roles_and_users.sql`
2. `backend/db/migrations/002_create_audit_log.sql`
3. `backend/db/migrations/003_create_acompanhamento_e_vdrl.sql`
4. `backend/db/migrations/004_create_unidades_e_vinculos.sql`
5. `backend/db/migrations/005_alter_doses_gestante.sql`
6. `backend/db/migrations/006_permitir_campos_desconhecidos_em_acompanhamentos.sql`
7. `backend/db/migrations/007_create_pendencias.sql`

Siga o procedimento de cópia e `SOURCE` do [README.md](../README.md) até a
migration 007. Se a versão integrada incluir
`008_create_acompanhamento_pos_parto.sql`, aplique-a em seguida pelo mesmo
procedimento.

## 3. Carregar os casos fictícios

Copie os dois scripts para o contêiner MySQL e entre no banco da demo.

```powershell
docker cp backend/db/seeds/cleanup_demo.sql DB-VigiaSifilis:/tmp/cleanup_demo.sql
docker cp backend/db/seeds/seed_demo.sql DB-VigiaSifilis:/tmp/seed_demo.sql
docker exec -it DB-VigiaSifilis mysql --default-character-set=utf8mb4 -u <usuario-do-banco> -p <nome-do-banco>
```

No prompt MySQL do banco recém-preparado, carregue a massa.

```sql
SOURCE /tmp/seed_demo.sql;
```

Confira na saída 2 unidades, 4 casos, 4 eventos de dose (1 previsto, 2 aplicados
e 1 interrompido), 2 registros de seguimento, 3 contatos de busca ativa e 2
pendências (1 aberta e 1 resolvida). Use os quatro casos base nesta demonstração.

## 4. Subir a aplicação e preparar os acessos

Na raiz do projeto, suba os serviços.

```sh
docker compose --env-file .env.docker up -d --build
docker compose --env-file .env.docker exec api npm run db:check
```

Confirme `http://localhost:3001/health` e abra `http://localhost:3000`.
Crie o Administrador inicial pelo procedimento Docker do
[README do backend](../backend/README.md). Entre na Administração para criar
as demais contas, com senhas locais fora do Git.

| Perfil | E-mail fictício sugerido |
|---|---|
| Administrador | `admin.demo@demo.vigiasifilis.test` |
| Vigilância Epidemiológica | `vigilancia.demo@demo.vigiasifilis.test` |
| Profissional de Unidade | `profissional.demo@demo.vigiasifilis.test` |

Vincule o Profissional de Unidade à UBS fictícia `DEMO001`.

## 5. Onde encontrar cada cenário

| Caso | Doses operacionais | Busca ativa | Seguimento | Pendência |
|---|---|---|---|---|
| `DEMO-0001` | 1 evento `PREVISTA` | — | — | — |
| `DEMO-0002` | 1 evento `APLICADA` | — | 2 registros com marcador `FICTICIO` | — |
| `DEMO-0003` | 1 evento `INTERROMPIDA` | 2 contatos sintéticos | — | 1 `ABERTA` |
| `DEMO-0004` | 1 evento `APLICADA` | 1 contato sintético | — | 1 `RESOLVIDA` |

Cada evento de dose é um registro isolado, criado para mostrar a tela.
No seguimento, o texto `FICTICIO` ocupa o campo que exibiria um resultado.
Os contatos de busca ativa e as pendências também foram inventados para a demo.
Os campos clínicos e os dados de contato das pacientes ficam em branco.

## 6. Apresentar a jornada

Você pode abrir a apresentação assim.

> Vamos acompanhar o trabalho da equipe no VigiaSífilis. Primeiro, vou mostrar
> como os acessos são organizados. Depois, vamos abrir os casos, ver o que já
> foi registrado e resolver uma pendência.

### Comece pela Administração

Entre como **Administrador** e abra **Administração**. Mostre as contas de
Vigilância Epidemiológica e de Profissional de Unidade. Na conta do profissional,
aponte o vínculo com a UBS fictícia `DEMO001`. Encerre a sessão para trocar de
perfil.

### Passe para a rotina da Vigilância

Entre como **Vigilância Epidemiológica** e abra **Casos**.

1. Localize `DEMO-0001` e abra **Doses**. Mostre o evento previsto. Em
   **Registrar dose**, salve um evento fictício com situação **Aplicada**,
   data `03/11/2026` e origem **PEC**. Mostre onde o novo evento aparece no
   histórico.
2. Abra `DEMO-0002` e vá para **Seguimento**. Mostre os dois registros e
   explique ao público que `FICTICIO` é o texto usado na demonstração.
3. Em `DEMO-0003`, abra **Busca ativa**. Mostre como a equipe vê o que já foi
   feito pelo histórico de contatos. Neste caso, há uma ligação e uma visita
   domiciliar, cada uma com seu registro fictício.
4. Ainda em `DEMO-0003`, abra **Pendências** e mostre o registro aberto.
   Passe pela fila geral para mostrar os dois estados lado a lado. A
   pendência de `DEMO-0003` está **Aberta** e a de `DEMO-0004` está
   **Resolvida**.
5. Volte a `DEMO-0003`, selecione **Resolver pendência** e informe
   `Conferência fictícia da demonstração`. Abra novamente o detalhe e
   confira a fila. Mostre que a pendência passou para **Resolvida** e que o
   texto ficou registrado no detalhe.

### Mostre a visão do Profissional de Unidade

Encerre a sessão da Vigilância e entre como **Profissional de Unidade**.
Volte ao caso `DEMO-0001` e abra **Doses**. O histórico continua disponível,
com acesso limitado à consulta nessa aba. Para mostrar como a restrição
funciona na fila, abra `http://localhost:3000/pendencias` e confira a mensagem
de falta de permissão.

### Pós-parto

Mostre esta etapa se a história estiver concluída na versão da demo, com a
migration 008 aplicada e a tela integrada à API. O caso começa sem registro
de pós-parto para que você possa mostrar a criação durante a apresentação.

1. Como **Vigilância Epidemiológica**, abra o pós-parto de `DEMO-0004` e
   registre um acompanhamento fictício com data `2026-11-20` e situação
   `EM_ACOMPANHAMENTO`. Confira a situação atual e o evento de criação.
2. Altere para `ENCAMINHADO`, com destino `Unidade fictícia de referência`
   e justificativa `Encaminhamento fictício da demonstração`. Reabra o detalhe
   e confira a nova situação e os dois eventos no histórico.
3. Como **Profissional de Unidade**, consulte o mesmo acompanhamento.
   Confira a situação e o histórico em modo de leitura.

## 7. Preparar a próxima execução

Se o roteiro foi executado até pendências, volte ao cliente MySQL da base
dedicada e rode os comandos abaixo. Confira os zeros retornados pela limpeza
e as contagens da carga inicial. Recrie as contas de demonstração e o vínculo
do profissional, pois a limpeza remove as contas do domínio
`@demo.vigiasifilis.test`.

```sql
SOURCE /tmp/cleanup_demo.sql;
SOURCE /tmp/seed_demo.sql;
```

Se a demonstração criou um acompanhamento pós-parto, prepare uma nova base
dedicada a partir da seção 2. O script de limpeza da massa ainda não remove
os registros pós-parto vinculados ao caso. Aponte `DB_NAME` em `.env.docker`
para a nova base antes de subir os serviços.
