# Roteiro de demonstração — VigiaSífilis

Este roteiro prepara uma massa reproduzível para ambiente local de
desenvolvimento ou demonstração. Todos os nomes e registros são fictícios.
Não utilize dados pessoais, clínicos, credenciais ou infraestrutura de
produção.

## 1. Pré-requisitos

- Node.js 24 LTS, npm, Docker Desktop e Docker Compose.
- Contêiner MySQL `DB-VigiaSifilis` em execução, na porta `3307`.
- Arquivo local `.env.docker` com `DB_NAME`, `DB_USER`, `DB_PASSWORD` e
  `JWT_SECRET`; não versione esse arquivo.
- Banco dedicado vazio para a demonstração. Não execute migrations nem a
  limpeza em uma base que contenha dados necessários.

Os endereços usados são a interface `http://localhost:3000` e a API
`http://localhost:3001`.

## 2. Preparar um banco vazio

Em uma instalação limpa, aplique as migrations uma única vez, nesta ordem:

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

Siga o procedimento de cópia e `SOURCE` do [README.md](../README.md), incluindo
as migrations 007, as duas 008 e 009. Confirme a conexão em `backend/` com `npm run db:check`.

## 3. Aplicar e reaplicar a massa

Copie os dois scripts para o contêiner MySQL:

```powershell
docker cp backend/db/seeds/cleanup_demo.sql DB-VigiaSifilis:/tmp/cleanup_demo.sql
docker cp backend/db/seeds/seed_demo.sql DB-VigiaSifilis:/tmp/seed_demo.sql
docker exec -it DB-VigiaSifilis mysql --default-character-set=utf8mb4 -u <usuario-do-banco> -p <nome-do-banco>
```

No prompt MySQL, prepare a massa:

```sql
SOURCE /tmp/cleanup_demo.sql;
SOURCE /tmp/seed_demo.sql;
```

Para repor a mesma massa, execute os mesmos dois `SOURCE` na mesma ordem.
`seed_demo.sql` não é idempotente sozinho; a limpeza remove somente os casos
`DEMO-%`, pacientes sem outros casos vinculados, unidades `DEMO%`, vínculos a
essas unidades e contas locais com e-mail `@demo.vigiasifilis.test`. Ela remove
antes as pendências e os demais registros filhos.

Ao final do seed, a consulta de conferência deve retornar: 2 unidades, 4 casos,
4 eventos de dose, 2 registros de seguimento, 3 contatos de busca ativa, 2
pendências (1 `ABERTA`, 1 `RESOLVIDA`) e 1 acompanhamento pós-parto com seu
evento de histórico. Após a limpeza, a consulta final deve
retornar zero para identificadores da massa base. Não execute o cleanup em uma
base compartilhada sem revisar os identificadores.

## 4. Contas locais e inicialização

O seed não cria usuários, senhas, hashes ou vínculos de perfil. Provisione
localmente as contas necessárias, usando senhas fortes e fora do Git. O
Administrador inicial pode ser criado com `npm run admin:create` em
`backend/`, conforme o README. Contas adicionais podem ser criadas na área de
Administração:

| Perfil | E-mail fictício sugerido |
|---|---|
| Administrador | `admin.demo@demo.vigiasifilis.test` |
| Vigilância Epidemiológica | `vigilancia.demo@demo.vigiasifilis.test` |
| Profissional de Unidade | `profissional.demo@demo.vigiasifilis.test` |

Vincule perfis profissionais às unidades `DEMO001` ou `DEMO002` se necessário.
Não registre senhas em arquivos, roteiro, commits, capturas de tela ou logs.

Com o MySQL configurado e `.env.docker` preenchido, suba os serviços na raiz:

```powershell
docker compose --env-file .env.docker up -d --build
```

Confirme `http://localhost:3001/health` e acesse `http://localhost:3000`.

## 5. Cenários disponíveis

| Caso | Doses operacionais | Busca ativa | Seguimento | Pendência | Pós-parto |
|---|---|---|---|---|---|
| `DEMO-0001` | 1 evento `PREVISTA` | — | — | — | — |
| `DEMO-0002` | 1 evento `APLICADA` | — | 2 registros com marcador `FICTICIO` | — | — |
| `DEMO-0003` | 1 evento `INTERROMPIDA` | 2 contatos sintéticos | — | 1 `ABERTA` | — |
| `DEMO-0004` | 1 evento `APLICADA` | 1 contato sintético | — | 1 `RESOLVIDA` | 1 `ENCAMINHADO` |

Os eventos de dose são independentes: não representam esquema, quantidade,
intervalo, atraso, reinício ou qualquer regra clínica. `FICTICIO` é apenas um
marcador de demonstração no campo textual do seguimento; não é resultado,
titulação ou dado de exame. Contatos, descrições e evidências de pendência são
textos operacionais sintéticos, sem contato real. Campos clínicos dos
acompanhamentos e dados de contato dos pacientes permanecem não informados.

## 6. Passos da demonstração

1. Entre com uma conta local de Vigilância e abra a lista de casos.
2. Consulte `DEMO-0001`; na aba **Doses**, confira o evento técnico e registre
   outro evento fictício, se desejar.
3. Consulte `DEMO-0002`; em **Seguimento**, confira os dois registros que usam
   o marcador não clínico `FICTICIO`.
4. Consulte `DEMO-0003`; em **Busca ativa**, confira o histórico e, em
   **Pendências**, confira a pendência aberta.
5. Consulte `DEMO-0004`; confira a pendência resolvida, o contato sintético e o registro pós-parto encaminhado.
6. Na fila geral de pendências, confira os estados aberto e resolvido.
7. Entre como Profissional de Unidade e confirme os limites de acesso
   definidos pelos contratos vigentes; não use contas reais.

Os cenários de doses, busca ativa, seguimento, pendências e pós-parto podem
ser alterados pela interface conforme as permissões da conta. O pós-parto usa
somente o estado operacional `ENCAMINHADO`, destino e justificativa fictícios;
não representa diagnóstico, conduta ou decisão clínica.

## 7. Limpeza

No prompt MySQL, execute:

```sql
SOURCE /tmp/cleanup_demo.sql;
```

Confirme que as colunas da consulta final retornam `0`. O script não remove
registros que não usem os identificadores restritos da demonstração.
