# Roteiro de demonstração — VigiaSífilis (SCRUM-60)

Este roteiro usa somente dados fictícios em um banco de desenvolvimento ou demonstração. Não utilize dados pessoais, clínicos, credenciais ou infraestrutura de produção.

## 1. Pré-requisitos

- Node.js 24 LTS, npm, Docker Desktop e Docker Compose.
- Contêiner MySQL `DB-VigiaSifilis` em execução, na porta `3307`.
- Arquivo `.env.docker` local com `DB_NAME`, `DB_USER`, `DB_PASSWORD` e `JWT_SECRET`; não versione esse arquivo.

Os endereços usados são interface `http://localhost:3000` e API `http://localhost:3001`.

## 2. Migrations

Em uma instalação nova, aplique manualmente e uma única vez, nesta ordem:

1. `001_create_roles_and_users.sql`
2. `002_create_audit_log.sql`
3. `003_create_acompanhamento_e_vdrl.sql`
4. `004_create_unidades_e_vinculos.sql`
5. `005_alter_doses_gestante.sql`
6. `006_permitir_campos_desconhecidos_em_acompanhamentos.sql`

Instalações novas devem aplicar as migrations `001` a `006`. Bases já preparadas até a migration `005` devem aplicar somente a migration `006` uma única vez. Siga o procedimento de cópia e `SOURCE` do `README.md`. A migration `005` é obrigatória para os eventos de dose (`situacao`, datas específicas por evento e `origem_informacao`). A migration `006` impede que informações clínicas negativas sejam criadas por padrão quando ainda não foram informadas. Confirme a conexão em `backend/` com `npm run db:check`.

## 3. Aplicar a massa técnica

Copie os scripts para o contêiner e abra o cliente MySQL com o usuário definido em `DB_USER`; a senha deve ser solicitada no terminal.

```powershell
docker cp backend/db/seeds/cleanup_demo.sql DB-VigiaSifilis:/tmp/cleanup_demo.sql
docker cp backend/db/seeds/seed_demo.sql DB-VigiaSifilis:/tmp/seed_demo.sql
docker exec -it DB-VigiaSifilis mysql --default-character-set=utf8mb4 -u <valor-de-DB_USER> -p <valor-de-DB_NAME>
```

No prompt do MySQL, execute:

```sql
SOURCE /tmp/cleanup_demo.sql;
SOURCE /tmp/seed_demo.sql;
```

O seed não é reaplicável sozinho. Antes de executá-lo novamente, rode manualmente `cleanup_demo.sql`. Ele remove apenas casos `DEMO-%`, unidades com CNES `DEMO%` e contas locais com e-mail `@demo.vigiasifilis.test`.

A conferência do seed deve retornar: 2 unidades, 4 casos, 4 eventos, 1 evento `PREVISTA`, 2 `APLICADA` e 1 `INTERROMPIDA`. A conferência do cleanup deve retornar zero para seus identificadores de massa.

## 4. Contas locais de demonstração

O seed não cria contas, senhas ou hashes. O responsável deve provisionar localmente as contas necessárias e definir senhas fortes fora do Git.

- Se não houver administrador, use o comando operacional `npm run admin:create` em `backend/`, conforme o README, com variáveis temporárias da sessão local.
- Após autenticar como Administrador, crie pela área de Administração as contas fictícias abaixo e vincule perfis profissionais às unidades `DEMO001` ou `DEMO002` quando necessário.
- Não registre senhas em arquivos, roteiro, commits, capturas de tela ou logs.

| Perfil | E-mail fictício sugerido |
|---|---|
| Administrador | `admin.demo@demo.vigiasifilis.test` |
| Vigilância Epidemiológica | `vigilancia.demo@demo.vigiasifilis.test` |
| Profissional de Unidade | `profissional.demo@demo.vigiasifilis.test` |

## 5. Subir a aplicação

Na raiz do projeto:

```powershell
docker compose --env-file .env.docker up -d --build
```

Confirme `http://localhost:3001/health` e acesse `http://localhost:3000`.

## 6. Massa disponível

| Caso | Evento independente | Origem da informação |
|---|---|---|
| `DEMO-0001` | `PREVISTA` | `ATENDIMENTO_UNIDADE` |
| `DEMO-0002` | `APLICADA` | `PEC` |
| `DEMO-0003` | `INTERROMPIDA` | `PLANILHA_VIEP` |
| `DEMO-0004` | `APLICADA` | `OUTRA_FONTE` |

Esses registros são técnicos e fictícios. Eles não representam esquema, quantidade, intervalo, atraso, reinício ou qualquer interpretação clínica.

## 7. Passos da demonstração

1. Entre com uma conta local de Administrador. Confirme o acesso à Administração e a criação de usuários fictícios.
2. Entre com a conta local de Vigilância e abra `http://localhost:3000/casos/DEMO-0001`.
3. Na aba **Tratamento**, confira o histórico de eventos retornado pela API. A tela utiliza `situacao`, `origemInformacao` e a data correspondente ao evento.
4. Abra `DEMO-0002`, `DEMO-0003` e `DEMO-0004` para verificar as quatro origens permitidas e os três estados (`PREVISTA`, `APLICADA` e `INTERROMPIDA`).
5. Pela interface, use **Registrar dose** para incluir um novo evento técnico fictício. Escolha a situação, a data exibida para essa situação e uma origem permitida. Confirme que o novo evento aparece no histórico.
6. Como Profissional de Unidade, tente registrar um evento de dose. O resultado esperado é bloqueio por permissão (`403`).

Opcionalmente, o mesmo fluxo pode ser validado pela API com data ISO:

```http
POST http://localhost:3001/api/casos/DEMO-0001/doses
Authorization: Bearer <token-local>
Content-Type: application/json

{
  "situacao": "PREVISTA",
  "dataPrevista": "2026-10-27",
  "origemInformacao": "ATENDIMENTO_UNIDADE",
  "observacao": "Evento técnico fictício"
}
```

O resultado esperado é `200`. Para `APLICADA`, informe `dataAplicada`; para `INTERROMPIDA`, informe `dataInterrupcao`.

## 8. Limpeza final

No prompt do MySQL, execute manualmente:

```sql
SOURCE /tmp/cleanup_demo.sql;
```

Todas as colunas da conferência devem retornar `0`. O script não remove dados que não usem os identificadores restritos de demonstração.
