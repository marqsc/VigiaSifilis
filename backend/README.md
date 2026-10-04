# Backend VigiaSifilis

## Provisionar o primeiro administrador

O comando `npm run admin:create` cria somente o primeiro usuário com perfil `ADMINISTRADOR`. Ele não expõe uma rota HTTP e recusa a execução se já houver administrador ou se o e-mail já existir.

Depois de configurar a conexão com o banco e aplicar `db/migrations/001_create_roles_and_users.sql`, defina as variáveis temporárias no mesmo terminal:

```powershell
$env:ADMIN_NAME = 'Nome fictício do administrador'
$env:ADMIN_EMAIL = 'administrador@exemplo.local'
$env:ADMIN_PASSWORD = 'defina-uma-senha-local-com-12-ou-mais-caracteres'
npm run admin:create
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

Não adicione essas variáveis ao `.env`, `.env.docker` ou a arquivos versionados. A saída do comando não mostra senha, hash, token ou dados de conexão.

Com Docker Compose, defina as mesmas variáveis temporárias no terminal, então execute:

```powershell
docker compose --env-file .env.docker run --rm -e ADMIN_NAME -e ADMIN_EMAIL -e ADMIN_PASSWORD api npm run admin:create
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

Após a criação, valide com `POST /api/auth/login` e `GET /api/auth/me` usando o token retornado.

## Contrato de autenticação

### `POST /api/auth/login`

Envie um JSON com `email` e `senha`. A senha é informada somente na requisição em execução e nunca deve ser registrada em logs ou documentação.

```json
{
  "email": "usuario.ficticio@exemplo.local",
  "senha": "<informada somente durante a execução>"
}
```

Em `200 OK`, a API retorna um token JWT e somente os campos seguros do usuário:

```json
{
  "token": "<JWT omitido>",
  "usuario": {
    "id": 1,
    "nome": "Usuário fictício",
    "email": "usuario.ficticio@exemplo.local",
    "perfil": "ADMINISTRADOR"
  }
}
```

Dados ausentes ou inválidos retornam `400`; credenciais inválidas retornam `401`, sem indicar qual campo falhou.

### `GET /api/auth/me`

Envie `Authorization: Bearer <JWT omitido>`. Em `200 OK`, a resposta contém o objeto seguro `usuario`, com os mesmos campos acima. Token ausente, inválido ou expirado retorna `401`.

O middleware `authorize(...perfis)` retorna `403` quando um usuário autenticado não possui perfil permitido pela rota.

## CORS

Defina `CORS_ORIGIN` como a origem exata do frontend local, por exemplo `http://localhost:3000`. Em produção, a API recusa `CORS_ORIGIN=*`; não use curinga para dados de saúde.
