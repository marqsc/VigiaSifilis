# Documentação Técnica: Integração de Casos, Autenticação, CORS e Rotas

Este documento descreve detalhadamente o funcionamento da integração front-end/back-end, as alterações realizadas no tratamento de CORS, o fluxo de autenticação e login, e a arquitetura de rotas e endpoints do **VigiaSifilis**.

---

## 1. Visão Geral da Arquitetura de Comunicação

O fluxo de comunicação entre a interface do usuário e o banco de dados opera conforme o diagrama abaixo:

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuário / Navegador
    participant Vite as Frontend / Vite (Porta 3000)
    participant API as Backend Express (Porta 3001)
    participant DB as MySQL (Porta 3307)

    User->>Vite: Acessa /casos/VS-0251
    Vite->>Vite: ProtectedRoute checa token JWT no sessionStorage
    alt Não autenticado
        Vite-->>User: Redireciona para /login
        User->>Vite: Submete e-mail e senha
        Vite->>API: POST /api/auth/login (via proxy Vite)
        API->>DB: Consulta usuário por e-mail e valida senha (BCrypt)
        DB-->>API: Dados do usuário
        API-->>Vite: Retorna JWT (HS256) + dados seguros
        Vite->>Vite: Salva token em sessionStorage
        Vite-->>User: Redireciona de volta para /casos/VS-0251
    end

    User->>Vite: Renderiza CasoDetalhes
    Vite->>API: GET /api/casos/VS-0251 (Bearer Token)
    API->>DB: Consulta caso, paciente, acompanhamento, doses, VDRL e busca ativa
    DB-->>API: Registros relacionais
    API->>API: Serializa formato relacional -> objeto do frontend
    API-->>Vite: Retorna JSON consolidado do caso
    Vite-->>User: Exibe dados clínicos em abas e timeline
```

---

## 2. Funcionamento do CORS (Cross-Origin Resource Sharing)

### O Problema Original
Por padrão, os navegadores implementam a **Política de Mesma Origem (Same-Origin Policy)**. Quando um aplicativo carregado em `http://localhost:3000` (ou `http://127.0.0.1:3000`) tenta efetuar uma chamada HTTP via `fetch` para um host ou porta diferente (como `http://localhost:3001`), o navegador emite uma requisição de preflight (`OPTIONS`) ou inspeciona o cabeçalho `Origin`.

Caso o servidor não responda com o cabeçalho:
```http
Access-Control-Allow-Origin: <origem-do-frontend>
```
o navegador bloqueia a leitura da resposta por segurança e o JavaScript recebe um erro de rede genérico (`TypeError: Failed to fetch`). Na interface, isso causava a mensagem *"Não foi possível acessar o serviço agora"*.

### A Solução Implementada (Estratégia em Duas Camadas)

#### Camada 1: Whitelist Dinâmica no Backend (`backend/src/app.js`)
Anteriormente, o middleware de CORS aceitava apenas o valor literal de `config.corsOrigin` (geralmente `http://localhost:3000`). Se o desenvolvedor abrisse via `127.0.0.1:3000`, ou se o Vite subisse na porta `5173`, a requisição era rejeitada.

Configurou-se uma lista de permissões explícita para ambientes locais:
```javascript
const allowedOrigins = new Set([
  config.corsOrigin,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
```
Origens não autorizadas continuam sendo bloqueadas, mantendo a conformidade com as regras de segurança em saúde auditadas nos testes unitários.

#### Camada 2: Proxy Reverso no Vite Dev Server (`frontend/vite.config.js`)
No frontend, configurou-se um proxy direto para qualquer rota iniciada por `/api`:
```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
```
* **Efeito prático**: O arquivo `.env` do frontend mantém `VITE_API_URL=` vazio. Com isso, chamadas são feitas para a mesma origem (`/api/...`), e o próprio servidor Vite faz o encaminhamento interno para a porta 3001. Aos olhos do navegador, trata-se de requisições *same-origin*, eliminando bloqueios de CORS durante o desenvolvimento.

---

## 3. Autenticação, Usuários e Sessão

### Provisionamento Seguro de Usuário
O sistema adota o princípio de privilégio mínimo. O banco possui as tabelas `perfis` (`ADMINISTRADOR`, `VIGILANCIA_EPIDEMIOLOGICA`, `PROFISSIONAL_UNIDADE`) e `usuarios`. 

Para evitar mocks e assegurar que as senhas sejam armazenadas exclusivamente em formato de hash criptográfico com sal, o primeiro usuário foi provisionado via script oficial (`backend/scripts/create-first-admin.js`) com **BCrypt**:
* **E-mail**: `admin@vigiasifilis.local`
* **Senha**: `SenhaSegura123!` (criptografada em banco com hash de 60 caracteres)
* **Perfil**: `ADMINISTRADOR`

### Fluxo de Login (`frontend/src/services/auth.js`)
1. O usuário submete formulário em `Login.jsx`.
2. O serviço dispara `POST /api/auth/login`.
3. A API compara a senha com `bcrypt.compare` e emite um token **JWT (JSON Web Token)** assinado com chave simétrica (`HS256`) e validade configurável (ex.: 8h).
4. O frontend armazena a sessão no `sessionStorage` sob a chave `vigiasifilis.session`:
   ```json
   {
     "token": "eyJhbGciOi...",
     "usuario": {
       "id": 1,
       "nome": "Administrador Teste",
       "email": "admin@vigiasifilis.local",
       "perfil": "ADMINISTRADOR"
     }
   }
   ```
5. As mensagens de erro em `Login.jsx` foram aprimoradas para exibir com exatidão a resposta retornada pela API caso ocorra falha.

---

## 4. Arquitetura de Rotas e Redirecionamentos

### Proteção de Rota (`frontend/src/components/auth/ProtectedRoute.jsx`)
Toda rota privada é encapsulada por `ProtectedRoute`:
* Ao inicializar, verifica a presença e a validade temporal do JWT decodificando o payload (`exp * 1000 > Date.now()`).
* Valida a integridade da sessão chamando assincronamente `GET /api/auth/me`.
* Caso o token não exista ou esteja expirado, o componente realiza o redirecionamento com preservação de rota de origem:
  ```jsx
  <Navigate to="/login" replace state={{ from: location }} />
  ```
* Ao concluir o login com sucesso, o formulário recupera `location.state?.from?.pathname` e redireciona o profissional exatamente para a tela que ele pretendia acessar.

### Estrutura de Rotas (`frontend/src/routes/AppRoutes.jsx`)
* `/login` $\rightarrow$ Página de autenticação pública.
* `/` e `/casos` $\rightarrow$ Redirecionam temporariamente para o caso padrão ativo (`/casos/VS-0251`).
* `/casos/:id` $\rightarrow$ Renderiza `CasoDetalhes.jsx`, capturando dinamicamente o parâmetro `:id` da URL via `useParams()`.
* `/administracao` $\rightarrow$ Painel de auditoria e controle administrativo.

---

## 5. Módulo de Casos: Endpoints e Persistência Clínica

### Banco de Dados Relacional
A migração `003_create_acompanhamento_e_vdrl.sql` estrutura os dados em 6 tabelas interligadas:
1. `pacientes`: Identificação da gestante (CPF único, nome, contato).
2. `casos`: Código do episódio (`VS-0251`), semanas gestacionais e status.
3. `acompanhamentos`: Dados consolidados do pré-natal, classificação clínica, exames treponêmicos/não-treponêmicos, conduta da parceria e classificação do tratamento.
4. `doses_gestante`: Doses 1, 2 e 3 com data prevista, data aplicada, unidade e profissional aplicador.
5. `vdrl_seguimento`: Exames 1º a 5º VDRL mensal de controle de cura pós-tratamento.
6. `busca_ativa_contatos`: Histórico com data, tipo de contato, relato e necessidade de continuidade.

### Serializador Bidirecional (`backend/src/services/casoSerializer.js`)
O serializador converte a representação relacional do MySQL (com enums e campos snake_case) no modelo estruturado em objetos aninhados que a interface React consome, além de converter formatos de data (`DD/MM/AAAA` para `YYYY-MM-DD`).

### Novos Endpoints Implementados

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/casos/:codigo` | Consulta a árvore clínica consolidada do caso pelo código |
| `POST` | `/api/casos/:codigo/doses` | Registra aplicação de dose (`APLICADA`, data, unidade, responsável). Finaliza busca ativa automaticamente se todas forem aplicadas |
| `POST` | `/api/casos/:codigo/busca-ativa` | Registra contato de busca ativa e atualiza o estado da pendência |
| `PUT` | `/api/casos/:codigo/seguimento` | Salva classificação do tratamento materno e faz *upsert* dos VDRLs mensais |

### Integração no Frontend (`frontend/src/services/casos.js`)
Criou-se o módulo de serviço para executar as chamadas injetando o cabeçalho `Authorization: Bearer <token>`. O componente `CasoDetalhes.jsx` foi conectado para:
- Carregar dados reais da API ao montar o componente.
- Conectar o modal de doses (`ModalRegistrarDose`) ao endpoint `POST /api/casos/:codigo/doses`.
- Conectar o modal de busca ativa (`ModalBuscaAtiva`) ao endpoint `POST /api/casos/:codigo/busca-ativa`.
- Conectar a tabela de VDRL e classificação de tratamento ao endpoint `PUT /api/casos/:codigo/seguimento`.
- Manter fallback gracioso em memória caso ocorra oscilação na rede, exibindo alertas descritivos.

---

## 6. Procedimentos de Inicialização e Testes

### Execução dos Servidores
1. **Backend** (API Express na porta 3001):
   ```bash
   cd backend
   npm run dev
   ```
2. **Frontend** (Vite na porta 3000):
   ```bash
   cd frontend
   npm run dev
   ```

### Testes Automatizados
Todos os 28 testes automatizados do backend cobrem o fluxo completo de autenticação, CORS, CRUD de casos e operações clínicas:
```bash
cd backend
npm test
```
Saída esperada: **28 pass, 0 fail**.
