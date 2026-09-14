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
2. Preencha `DB_PASSWORD` com a senha local do usuário `vigia_app`.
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

5. Inicie a API:

   ```powershell
   npm run dev
   ```

A API responde em `http://localhost:3001/health`.

## Execução com Docker

O projeto usa o contêiner MySQL já criado (`DB-VigiaSifilis`). O Docker Compose
publica somente a API e a interface; ele não recria, altera ou remove o banco.

1. Copie `.env.docker.example` para `.env.docker`.
2. Informe em `DB_PASSWORD` a senha do usuário `vigia_app`.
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
