# VigiaSifilis

Base inicial do sistema de acompanhamento de casos de sífilis em gestantes.

## Estrutura

- `frontend`: aplicação React criada com Vite.
- `backend`: API Node.js com Express e conexão MySQL.

## Pré-requisitos

- Node.js 24 LTS e npm.
- MySQL no contêiner `DB-VigiaSifilis`, publicado na porta `3307`.
- Docker Desktop (opcional, para executar a API e a interface em contêineres).

## Configuração local

1. Copie `backend/.env.example` para `backend/.env`.
2. Preencha `DB_PASSWORD` e `JWT_SECRET` com valores locais seguros. O segredo JWT deve ter ao menos 32 caracteres.
3. Instale as dependências, caso necessário:

   ```powershell
   cd frontend
   npm install
   cd ../backend
   npm install
   ```

4. Valide o banco:

   ```powershell
   cd backend
   npm run db:check
   ```

5. Execute a migration `backend/db/migrations/001_create_roles_and_users.sql` uma única vez no banco de desenvolvimento. Ela cria os perfis e as tabelas de autenticação, sem criar usuários ou senhas padrão.

6. Inicie a API:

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
