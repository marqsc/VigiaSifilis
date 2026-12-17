# VigiaSifilis

Base inicial do sistema de acompanhamento de casos de sífilis em gestantes.

## Estrutura

- `frontend`: aplicação React criada com Vite.
- `backend`: API Node.js com Express e conexão MySQL.

## Contratos vigentes

- [Contrato operacional de eventos de doses — SCRUM-50](docs/contratos/SCRUM-50-contrato-operacional-de-doses.md)
- [Contrato operacional de acompanhamento pós-parto e encaminhamento — SCRUM-83](docs/contratos/SCRUM-83-contrato-operacional-pos-parto.md)
- [Contrato do módulo de casos — SCRUM-43](docs/discovery/SCRUM-43-contrato_do_modulo_de_casos.md)

## Pré-requisitos

- Node.js 24 LTS e npm.
- Docker Desktop e Docker Compose.
- MySQL no contêiner local `DB-VigiaSifilis`, publicado na porta `3307`.

## Preparação do banco de dados local

### Configuração do banco de dados

O projeto utiliza um banco de dados MySQL executado no contêiner local `DB-VigiaSifilis`, publicado na porta `3307`. As migrations são executadas manualmente nesta sprint; o Docker Compose não cria nem remove o banco de dados.

Para configurar o ambiente:

1. Confirme que o contêiner MySQL existe e está em execução:

   ```powershell
   docker ps -a --filter "name=DB-VigiaSifilis"
   docker ps --filter "name=DB-VigiaSifilis"
   ```

2. Em uma instalação nova, configure o banco de dados e as permissões do usuário da aplicação conforme os valores definidos em `DB_NAME` e `DB_USER`. Não recrie um banco que contenha dados necessários.

3. Configure as variáveis de ambiente localmente. Para executar a aplicação com Docker Compose, copie `.env.docker.example` para `.env.docker` e preencha `DB_NAME`, `DB_USER`, `DB_PASSWORD` e `JWT_SECRET`. Não versione arquivos de ambiente, credenciais ou segredos.

### Migrations do banco de dados

Em uma instalação nova, execute as migrations abaixo na ordem indicada:

1. `backend/db/migrations/001_create_roles_and_users.sql`
2. `backend/db/migrations/002_create_audit_log.sql`
3. `backend/db/migrations/003_create_acompanhamento_e_vdrl.sql`
4. `backend/db/migrations/004_create_unidades_e_vinculos.sql`
5. `backend/db/migrations/005_alter_doses_gestante.sql`
6. `backend/db/migrations/006_permitir_campos_desconhecidos_em_acompanhamentos.sql`
7. `backend/db/migrations/007_create_pendencias.sql`
8. `backend/db/migrations/008_add_ficha_materna_fields.sql`
9. `backend/db/migrations/008_create_acompanhamento_pos_parto.sql`
10. `backend/db/migrations/009_link_ficha_materna_unidades.sql`

Para executar os arquivos, copie-os para o contêiner MySQL:

```powershell
docker cp backend/db/migrations/001_create_roles_and_users.sql DB-VigiaSifilis:/tmp/001_create_roles_and_users.sql
docker cp backend/db/migrations/002_create_audit_log.sql DB-VigiaSifilis:/tmp/002_create_audit_log.sql
docker cp backend/db/migrations/003_create_acompanhamento_e_vdrl.sql DB-VigiaSifilis:/tmp/003_create_acompanhamento_e_vdrl.sql
docker cp backend/db/migrations/004_create_unidades_e_vinculos.sql DB-VigiaSifilis:/tmp/004_create_unidades_e_vinculos.sql
docker cp backend/db/migrations/005_alter_doses_gestante.sql DB-VigiaSifilis:/tmp/005_alter_doses_gestante.sql
docker cp backend/db/migrations/006_permitir_campos_desconhecidos_em_acompanhamentos.sql DB-VigiaSifilis:/tmp/006_permitir_campos_desconhecidos_em_acompanhamentos.sql
docker cp backend/db/migrations/007_create_pendencias.sql DB-VigiaSifilis:/tmp/007_create_pendencias.sql
docker cp backend/db/migrations/008_add_ficha_materna_fields.sql DB-VigiaSifilis:/tmp/008_add_ficha_materna_fields.sql
docker cp backend/db/migrations/008_create_acompanhamento_pos_parto.sql DB-VigiaSifilis:/tmp/008_create_acompanhamento_pos_parto.sql
docker cp backend/db/migrations/009_link_ficha_materna_unidades.sql DB-VigiaSifilis:/tmp/009_link_ficha_materna_unidades.sql
```

Conecte-se ao banco utilizando o usuário configurado para a aplicação:

```powershell
docker exec -it DB-VigiaSifilis mysql -u <usuario-do-banco> -p <nome-do-banco>
```

Substitua os valores entre `< >` pelos valores locais. No prompt do MySQL, execute:

```sql
SOURCE /tmp/001_create_roles_and_users.sql;
SOURCE /tmp/002_create_audit_log.sql;
SOURCE /tmp/003_create_acompanhamento_e_vdrl.sql;
SOURCE /tmp/004_create_unidades_e_vinculos.sql;
SOURCE /tmp/005_alter_doses_gestante.sql;
SOURCE /tmp/006_permitir_campos_desconhecidos_em_acompanhamentos.sql;
SOURCE /tmp/007_create_pendencias.sql;
SOURCE /tmp/008_add_ficha_materna_fields.sql;
SOURCE /tmp/008_create_acompanhamento_pos_parto.sql;
SOURCE /tmp/009_link_ficha_materna_unidades.sql;
```

O MySQL solicitará a senha ao estabelecer a conexão. Execute as migrations somente em uma base que ainda não tenha recebido essas alterações; não as reaplique em um banco existente com dados.

Em uma base que já executou as migrations 001 a 005, aplique as migrations 006, 007, as duas migrations 008 e a migration 009, uma única vez e nesta ordem. Se 006 a 008 já foram aplicadas, aplique somente 009.

A migration 006 permite que campos clínicos ainda não informados permaneçam como `NULL`. Ela não altera nem preenche dados clínicos existentes.

Confirme que a lista inclui, no mínimo: `perfis`, `usuarios`, `auditoria`, `pacientes`, `casos`, `acompanhamentos`, `doses_gestante`, `vdrl_seguimento`, `busca_ativa_contatos`, `unidades_saude`, `usuario_unidades`, `pendencias`, `acompanhamentos_pos_parto` e `historico_acompanhamento_pos_parto`.

### Seed de unidades fictícias

O seed oficial de unidades fictícias para desenvolvimento e demonstração é `backend/db/seeds/dev_unidades_ficticias.sql`.

Para executá-lo, copie o arquivo para o contêiner:

```powershell
docker cp backend/db/seeds/dev_unidades_ficticias.sql DB-VigiaSifilis:/tmp/dev_unidades_ficticias.sql
```

Conecte-se ao banco de desenvolvimento e execute:

```sql
SOURCE /tmp/dev_unidades_ficticias.sql;
```

O seed utiliza o CNES para atualizar unidades existentes em vez de duplicá-las. O arquivo `backend/db/seeds/dev_unidades.sql` foi removido para evitar duas fontes de dados concorrentes.

### Caso fictício de demonstração

O script `backend/scripts/seed-caso-exemplo.js` pode ser utilizado para criar um caso de demonstração. Revise os dados e as condições de execução antes de utilizá-lo, exclusivamente no banco de desenvolvimento.

### Tabelas esperadas

Após a execução das migrations 001 a 009, devem existir as seguintes tabelas:

- `perfis`
- `usuarios`
- `auditoria`
- `pacientes`
- `casos`
- `acompanhamentos`
- `doses_gestante`
- `vdrl_seguimento`
- `busca_ativa_contatos`
- `unidades_saude`
- `usuario_unidades`
- `pendencias`
- `acompanhamentos_pos_parto`
- `historico_acompanhamento_pos_parto`

### Massa integrada de demonstração

O roteiro [docs/SCRUM-60-RoteiroDemonstracao.md](docs/SCRUM-60-RoteiroDemonstracao.md)
documenta a carga fictícia integrada para casos, doses, busca ativa,
seguimento, pendências e pós-parto. Ela exige as migrations 001 a 009, incluindo
as duas migrations com prefixo 008.

Para conferir as tabelas no MySQL:

```sql
SHOW TABLES;
```

## Inicialização da aplicação com Docker

Com o MySQL configurado e o arquivo `.env.docker` preenchido, execute os comandos abaixo na raiz do projeto.

Para construir as imagens e iniciar a API e a interface:

```powershell
docker compose --env-file .env.docker up -d --build
```

Para verificar o estado dos serviços:

```powershell
docker compose --env-file .env.docker ps
```

A interface fica disponível em `http://localhost:3000` e a API em `http://localhost:3001`. Para verificar a saúde da API, acesse `http://localhost:3001/health`.

Utilize exclusivamente dados fictícios no ambiente de demonstração. Nunca versione credenciais, segredos ou dados pessoais reais.


## Configuração local

O roteiro reproduzível de instalação limpa, com comandos, resultados recentes e limitações do ambiente, está em [docs/teste-instalacao-limpa.md](docs/teste-instalacao-limpa.md).

1. Copie `backend/.env.example` para `backend/.env`.
2. Preencha `DB_PASSWORD` e `JWT_SECRET` com valores locais seguros. O segredo JWT deve ter ao menos 32 caracteres.
3. Instale as dependências, caso necessário:

   ```powershell
   cd frontend
   npm install
   cd ../backend
   npm install
   ```

4. Siga a seção [Preparação do banco de dados local](#preparação-do-banco-de-dados-local) antes de iniciar a API.

5. Inicie a API:

   ```powershell
   npm run dev
   ```

A API responde em `http://localhost:3001/health`.

## API

- `GET /api/unidades`: lista unidades; Administradores podem usar `?ativas=true` ou `?ativas=false` para filtrar. Sem parâmetro, lista todas;
- `POST /api/unidades`: cadastra unidade (Administrador);
- `PATCH /api/unidades/:unidadeId`: edita nome, CNES e tipo (Administrador);
- `PATCH /api/unidades/:unidadeId/status`: ativa ou inativa uma unidade sem exclusão física (Administrador);

- `GET /health`: disponibilidade da API;
- `POST /api/auth/login`: recebe `email` e `senha`, emitindo um JWT para credenciais válidas;
- `GET /api/auth/me`: retorna os dados seguros do usuário autenticado com `Authorization: Bearer <token>`.

Tokens ausentes, inválidos ou expirados retornam `401`. O middleware reutilizável de autorização retorna `403` para perfis não permitidos.

## Execução com Docker

O projeto usa o contêiner MySQL já criado (`DB-VigiaSifilis`). O Docker Compose
publica somente a API e a interface; ele não recria, altera ou remove o banco.

1. Copie `.env.docker.example` para `.env.docker`.
2. Informe `DB_PASSWORD` e `JWT_SECRET` no arquivo local. Não versione esses valores.
3. No diretório raiz, execute:

   ```powershell
   docker compose --env-file .env.docker up --build
   ```

4. A interface estará em `http://localhost:3000` e a API em
   `http://localhost:3001/health`.

Para encerrar os contêineres da aplicação, sem afetar o banco:

```powershell
docker compose down
```

Em uma publicação futura, as credenciais devem ser fornecidas pelo ambiente de
deploy ou pelo cofre de segredos da plataforma, nunca por arquivos versionados.

## Segurança

O arquivo `backend/.env` nunca deve ser versionado. Use dados fictícios ou anonimizados no ambiente de desenvolvimento.
