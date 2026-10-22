# VigiaSifilis

Base inicial do sistema de acompanhamento de casos de sífilis em gestantes.

## Estrutura

- `frontend`: aplicação React criada com Vite.
- `backend`: API Node.js com Express e conexão MySQL.

## Pré-requisitos

- Node.js 24 LTS e npm.
- Docker Desktop e Docker Compose.
- MySQL no contêiner local `DB-VigiaSifilis`, publicado na porta `3307`.

## Preparação do banco de dados local

As migrations são **manuais nesta sprint**. Não existe executor automático no projeto. O Docker Compose sobe a API e a interface, mas não cria, recria nem remove o MySQL; use o contêiner local `DB-VigiaSifilis`.

1. Copie `backend/.env.example` para `backend/.env` e preencha localmente `DB_PASSWORD` e `JWT_SECRET`. Para executar a API por Docker, copie também `.env.docker.example` para `.env.docker` e preencha as mesmas variáveis necessárias. Não versione esses arquivos.

2. Confirme que o contêiner existe e inicie-o:

   ```powershell
   docker ps -a --filter "name=DB-VigiaSifilis"
   docker start DB-VigiaSifilis
   docker ps --filter "name=DB-VigiaSifilis"
   ```

3. Copie as migrations para o contêiner:

   ```powershell
   docker cp backend/db/migrations/001_create_roles_and_users.sql DB-VigiaSifilis:/tmp/001_create_roles_and_users.sql
   docker cp backend/db/migrations/002_create_audit_log.sql DB-VigiaSifilis:/tmp/002_create_audit_log.sql
   docker cp backend/db/migrations/003_create_acompanhamento_e_vdrl.sql DB-VigiaSifilis:/tmp/003_create_acompanhamento_e_vdrl.sql
   docker cp backend/db/migrations/004_create_unidades_e_vinculos.sql DB-VigiaSifilis:/tmp/004_create_unidades_e_vinculos.sql
   ```

4. **Somente em uma base nova**, crie o banco com um usuário administrador do MySQL. A senha será solicitada no terminal; nunca a registre no README, em arquivos de ambiente ou em commits. O exemplo usa `vigiasifilis`; substitua-o se `DB_NAME` tiver outro valor:

   ```powershell
   docker exec -it DB-VigiaSifilis mysql -u <usuario-administrador> -p
   ```

   ```sql
   CREATE DATABASE IF NOT EXISTS vigiasifilis CHARACTER SET utf8mb4;
   ```

5. Após o banco existir e o usuário definido em `DB_USER` já possuir permissão sobre ele, conecte-se com esse usuário para aplicar as migrations. A senha será solicitada no terminal:

   ```powershell
   docker exec -it DB-VigiaSifilis mysql -u <valor-de-DB_USER> -p vigiasifilis
   ```

   No prompt do MySQL, execute:

   ```sql
   SOURCE /tmp/001_create_roles_and_users.sql;
   SOURCE /tmp/002_create_audit_log.sql;
   SOURCE /tmp/003_create_acompanhamento_e_vdrl.sql;
   SOURCE /tmp/004_create_unidades_e_vinculos.sql;
   ```

   A ordem é obrigatória: `001` cria usuários e perfis; `002` referencia usuários para auditoria; `003` referencia usuários para acompanhamento. Não reaplique migrations já executadas em uma base com dados.

6. Ainda no MySQL, confirme as tabelas esperadas:

   ```sql
   SHOW TABLES;
   ```

   A lista deve incluir, no mínimo: `perfis`, `usuarios`, `auditoria`, `pacientes`, `casos`, `acompanhamentos`, `doses_gestante`, `vdrl_seguimento`, `busca_ativa_contatos`, `unidades_saude` e `usuario_unidades`.

7. Valide que a API consegue abrir a conexão usando as variáveis de `backend/.env`:

   ```powershell
   cd backend
   npm install
   npm run db:check
   ```

   O resultado esperado é `Database connection successful.`. Para validar a saúde HTTP após iniciar a API (`npm run dev`), acesse `http://localhost:3001/health`.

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
