# Teste reproduzível de instalação limpa

## Ambiente e resultado recente

Execução em 22/10/2026, no Windows/PowerShell, Node.js `v24.18.0` e npm `11.16.0`, Docker Engine `29.8.1` e MySQL `8.4.11` no contêiner local.

| Etapa | Comando | Resultado |
| --- | --- | --- |
| Instalação limpa da API | `cd backend; npm ci --no-audit --no-fund` | OK; 124 pacotes instalados. npm avisou que o script opcional `bcrypt` ainda não foi aprovado para execução. |
| Testes da API | `cd backend; npm test` | OK; 37 passaram, 0 falharam. |
| Instalação limpa da interface | `cd frontend; npm ci --no-audit --no-fund` | OK; 29 pacotes instalados. |
| Build da interface | `cd frontend; npm run build` | OK; Vite 8.3.0 gerou `frontend/dist`. |
| Banco, migrations e seed | Schema `vigiasifilis_instalacao_limpa`; migrations `001`–`004`; `npm run db:check`; `npm run seed:caso` | OK; 11 tabelas criadas, conexão confirmada e caso fictício `VS-0251` provisionado. A migration 005 foi adicionada posteriormente e deve ser aplicada em novas instalações. |
| API e interface locais | API em porta temporária `13001` conectada ao schema de teste; Vite em `15173`; GET `/health` e `/` | OK; ambos responderam HTTP 200 (`{"status":"ok"}` na API). |

As portas temporárias e variáveis de ambiente usadas no teste existiram somente nos processos de execução. Nenhum segredo foi escrito neste documento. As instalações foram feitas com `npm ci`, usando os lockfiles; `node_modules` e `dist` são ignorados pelo Git. O schema de teste permanece no contêiner para inspeção; nenhuma base existente foi apagada ou alterada.

## Repetir a instalação e validar API/interface

Execute na raiz do repositório em PowerShell. `npm ci` recria as dependências a partir do lockfile em cada pasta:

```powershell
Push-Location backend
npm ci --no-audit --no-fund
npm test
Pop-Location

Push-Location frontend
npm ci --no-audit --no-fund
npm run build
Pop-Location
```

Para validar a API e a interface em execução, configure `backend/.env` localmente conforme `backend/.env.example`, com banco disponível e `JWT_SECRET` local. Em dois terminais:

```powershell
Push-Location backend
npm run dev
```

```powershell
Push-Location frontend
npm run dev
```

Confira `http://localhost:3001/health` e o endereço Vite mostrado no terminal. Não copie valores reais de `.env` para o histórico de execução ou para este registro.

## Banco novo, migrations e dados fictícios

Use uma base vazia dedicada ao teste. Não reaplique as migrations em uma base com dados. O teste registrado criou `vigiasifilis_instalacao_limpa`; para repetir a instalação do zero, escolha outro nome de schema vazio e substitua `vigiasifilis_instalacao_limpa` em todos os comandos/SQL desta seção. Com o contêiner local `DB-VigiaSifilis` iniciado e credenciais locais configuradas, copie e aplique as migrations na ordem abaixo. O login com `-p` solicita a senha sem colocá-la no comando:

```powershell
docker start DB-VigiaSifilis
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
docker exec -it DB-VigiaSifilis mysql -u <usuario-administrador> -p
```

No prompt SQL, crie uma base nova dedicada (o exemplo usa o nome abaixo), conceda ao usuário de aplicação configurado em `backend/.env` as permissões necessárias nessa base e saia:

```sql
CREATE DATABASE vigiasifilis_instalacao_limpa CHARACTER SET utf8mb4;
GRANT ALL PRIVILEGES ON vigiasifilis_instalacao_limpa.* TO 'vigia_app'@'%';
```

No `GRANT`, substitua `'vigia_app'@'%'` pela conta MySQL local correspondente a `DB_USER` e ao host permitido. Se a conta ainda não existir, crie-a com uma senha local solicitada/configurada fora do repositório; não registre a senha neste roteiro.

Configure `DB_NAME=vigiasifilis_instalacao_limpa` localmente, então aplique as migrations com o usuário de aplicação:

```powershell
docker exec -it DB-VigiaSifilis mysql -u <usuario-de-aplicacao> -p vigiasifilis_instalacao_limpa
```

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
SHOW TABLES;
```

Confirme que a listagem inclui as tabelas de auditoria, casos, acompanhamento e unidades. A migration 006 permite que campos clínicos ainda não informados permaneçam como `NULL`; ela não altera nem preenche dados clínicos existentes. Depois, na pasta `backend`, execute:

```powershell
npm run db:check
npm run seed:caso
```

O seed cria o caso demonstrativo `VS-0251` com dados fictícios embutidos no script. Use-o somente nessa base descartável de desenvolvimento; não associe os dados a uma pessoa real. A saída esperada é `Database connection successful.` e `Caso de exemplo VS-0251 provisionado com sucesso!`. Para subir os serviços, siga a seção anterior e valide `/health` e a interface.

## Ajustes identificados

- O roteiro histórico registrou as migrations `001`–`004`; a migration `005` foi incluída posteriormente e agora faz parte das instruções para novas instalações.
- A migration `006` deve ser incluída em novas instalações. Em bases que já aplicaram as migrations `001`–`005`, aplique somente a `006` uma única vez.
- O primeiro acesso ao Docker nesta sessão foi negado pelo sandbox; a verificação foi repetida com acesso autorizado ao Docker Engine. O teste completo terminou com sucesso no schema dedicado.
- O `npm ci` do backend alertou que `bcrypt` tem um script de instalação opcional não aprovado pela política de scripts do npm neste ambiente. Os 37 testes passaram mesmo assim. Se a criação de administrador falhar por falta do binding nativo em outra instalação, revise/aprove o script conforme a política local do npm e repita a instalação; não habilite scripts indiscriminadamente.
