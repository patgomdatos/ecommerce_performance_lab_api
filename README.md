# E-commerce Performance Lab API

API REST local para aulas de testes de performance com k6 e JMeter. A aplicação usa Node.js, Express e armazenamento exclusivamente em memória; não depende de banco de dados nem de serviços externos. Os dados iniciais são criados novamente a cada inicialização.

## Requisitos e instalação

- Node.js 18 ou superior e npm.

Na pasta do projeto:

```bash
npm install
npm start
```

O serviço inicia em `http://localhost:3000`. Para desenvolvimento com reinício automático: `npm run dev`.

## Usuário de demonstração e autenticação

Credenciais: `admin@ecommerce.local` / `123456`.

```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"email":"admin@ecommerce.local","password":"123456"}'
```

A resposta inclui `token` e `user`. Envie o token nas rotas protegidas usando `Authorization: Bearer <token>`. Também é possível criar uma conta com `POST /auth/register`.

## Endpoints

| Método | Rota | Acesso |
|---|---|---|
| GET | `/status` | Público |
| POST | `/auth/register` | Público |
| POST | `/auth/login` | Público |
| GET | `/auth/me` | JWT |
| GET, POST | `/categories` | POST exige JWT |
| GET | `/categories/:id` | Público |
| GET, POST | `/products` | POST exige JWT |
| GET, PATCH, DELETE | `/products/:id` | PATCH/DELETE exigem JWT |
| GET | `/products/:id/stock` | Público |
| GET | `/search/products` | Público |
| GET, DELETE | `/cart` | JWT |
| POST | `/cart/items` | JWT |
| PATCH, DELETE | `/cart/items/:productId` | JWT |
| GET, POST | `/orders` | JWT |
| GET | `/orders/:id` | JWT |
| PATCH | `/orders/:id/status` | JWT |
| GET, PATCH | `/users/me` | JWT |

As listas de produtos aceitam `category`, `minPrice`, `maxPrice`, `search`, `page` e `limit`. A busca aceita `q`, `category`, `minPrice`, `maxPrice`, `page` e `limit`. `GET /orders` aceita filtro `status`.

## Exemplos

```bash
curl 'http://localhost:3000/products?category=Computers&minPrice=500&maxPrice=5000&page=1&limit=10'
curl 'http://localhost:3000/search/products?q=notebook&category=Computers&minPrice=1000&maxPrice=5000'
curl http://localhost:3000/status
curl http://localhost:3000/cart -H 'Authorization: Bearer SEU_TOKEN'
curl -X POST http://localhost:3000/cart/items -H 'Authorization: Bearer SEU_TOKEN' -H 'Content-Type: application/json' -d '{"productId":10,"quantity":2}'
curl -X POST http://localhost:3000/orders -H 'Authorization: Bearer SEU_TOKEN'
```

Exemplo de resposta paginada: `{"items":[{"id":1,"name":"Notebook Pro 15 1","categoryId":1,"price":49.9,"stock":20,"createdAt":"..."}],"page":1,"limit":10,"total":100,"totalPages":10}`. Um pedido contém `id`, `userId`, `items`, `total`, `status` e `createdAt`.

## Swagger / OpenAPI

Abra [http://localhost:3000/api-docs](http://localhost:3000/api-docs). A especificação JSON fica em `/api-docs/openapi.json`. No Swagger UI, use **Authorize** e informe o JWT para explorar rotas protegidas.

## Testes automatizados

```bash
npm test
```

Os testes usam Jest e Supertest e executam localmente sem serviços externos.

## Testes de performance com k6

### Como executar

Com a API rodando, execute o comando do modelo desejado na raiz do projeto.

```bash
k6 run tests/modelo_fechado_modularizado.test.js
k6 run tests/modelo_aberto.test.js
```

**Versão original do modelo fechado.** O arquivo `modelo_fechado_original.test.js` preserva o cenário anterior à modularização e serve de referência para comparar como as requisições foram extraídas para `helpers/requests/`. Para executar o modelo fechado da entrega e gerar o relatório HTML, use `modelo_fechado_modularizado.test.js`. [Versão original](tests/modelo_fechado_original.test.js)

### Requisitos da entrega

1. **Ramp-up e ramp-down (`stages`).** O cenário fechado começa com 1 usuário virtual (VU), sobe para 10 em 5 segundos, mantém 10 por 10 segundos e sobe para 15 em mais 20 segundos. Depois, desce para 5 em 10 segundos e chega a 0 nos últimos 5 segundos. O cenário aberto `ramping_arrival` também usa `stages`, com metas em iterações por segundo. [Estágios do modelo fechado](tests/modelo_fechado_modularizado.test.js#L20) · [Estágios do modelo aberto](tests/modelo_aberto.test.js#L16)
2. **Think time (`sleep`).** O modelo fechado chama `sleep(0.5)` depois de criar o produto e depois de consultar o perfil. Cada pausa simula meio segundo de espera do usuário no fluxo. [Pausa após criar o produto](tests/modelo_fechado_modularizado.test.js#L51) · [Pausa após consultar o perfil](tests/modelo_fechado_modularizado.test.js#L65)
3. **Checks.** No modelo fechado, `check()` espera HTTP 201 no cadastro de usuário (`POST /auth/register`) e de produto (`POST /products`), e HTTP 200 na consulta de perfil (`GET /users/me`). No modelo aberto, há um check por iteração, que espera HTTP 200 em `GET /products`. [Checks do modelo fechado](tests/modelo_fechado_modularizado.test.js#L41) · [Check do modelo aberto](tests/modelo_aberto.test.js#L38)
4. **Thresholds.** O bloco `options.thresholds` do modelo aberto define os critérios de aprovação da execução. A latência média deve ser de até 200 ms, o p95 de até 250 ms e a taxa de falhas HTTP de até 1%. O teste deve registrar pelo menos 750 requisições e até 30 VUs disponíveis. O teto de VUs corresponde à soma dos dois `maxVUs` configurados. [Thresholds do modelo aberto](tests/modelo_aberto.test.js#L30)
5. **Geração dinâmica de dados únicos.** A cada cadastro, `cadastrarUsuario()` gera nome, e-mail e senha com um identificador que combina o timestamp, o ID do VU e o número da iteração. A API exige e-mail único e retorna HTTP 409 quando o e-mail já existe. [Geração dos dados do usuário](helpers/requests/cadastrarUsuario.js#L6) · [Validação de unicidade na API](src/app.js#L31)
6. **Reaproveitamento de dados de outra requisição.** O JWT retornado por `POST /auth/login` chega à função `default` como `data`. O fluxo usa o mesmo token no cabeçalho `Authorization: Bearer` ao criar um produto e ao consultar o perfil. [Passagem do token para o produto](tests/modelo_fechado_modularizado.test.js#L47) · [Uso do token na consulta de perfil](tests/modelo_fechado_modularizado.test.js#L57)
7. **Variáveis de ambiente.** Os dois scripts e os módulos de requisição leem `__ENV.BASE_URL`, com `http://localhost:3000` como padrão. Se a API estiver rodando em outra porta, passe o endereço na execução. Por exemplo, `k6 run -e BASE_URL=http://localhost:3001 tests/modelo_aberto.test.js`. [Configuração do modelo fechado](tests/modelo_fechado_modularizado.test.js#L8) · [Configuração do modelo aberto](tests/modelo_aberto.test.js#L4)
8. **Massa de dados externa com `SharedArray`.** O módulo de produtos lê o JSON durante a inicialização do k6 com `open()` dentro de `SharedArray`, que compartilha a massa entre os VUs. A cada chamada, o módulo sorteia um produto e complementa seu nome antes do envio. [Massa de produtos](fixtures/massaDeDados.json) · [Leitura e seleção](helpers/requests/cadastrarProduto.js#L7)
9. **Função `setup()`.** Antes das iterações do modelo fechado, `setup()` usa a conta de demonstração para fazer login uma vez e retorna apenas o token da resposta. O módulo `realizarLogin()` envia e-mail e senha para `POST /auth/login`. [Função `setup()`](tests/modelo_fechado_modularizado.test.js#L35) · [Requisição de login](helpers/requests/realizarLogin.js#L5)
10. **Métricas customizadas.** Para `POST /products` e `GET /users/me`, o modelo fechado registra a duração em `Trend`, o número de requisições em `Counter`, a proporção de checks que falham em `Rate` e o comprimento do corpo da resposta em `Gauge`. As séries usam os prefixos `post_products_` e `get_users_me_`. [Declaração das métricas](tests/modelo_fechado_modularizado.test.js#L10) · [Coleta no fluxo](tests/modelo_fechado_modularizado.test.js#L47)
11. **Modelo fechado.** O executor `ramping-vus` define a quantidade de usuários virtuais ao longo do tempo. Cada VU termina o fluxo de cadastro de usuário, criação de produto e consulta de perfil antes de começar outra iteração. [Configuração do cenário fechado](tests/modelo_fechado_modularizado.test.js#L20) · [Fluxo de cada iteração](tests/modelo_fechado_modularizado.test.js#L41)
12. **Modelo aberto com carga baseada em throughput.** Os dois cenários rodam em paralelo e programam o início de iterações por segundo. `const_arrival_rate` mantém 15 iterações por segundo durante 30 segundos. `ramping_arrival` começa em 5, sobe até 10 em 5 segundos, mantém 10 por 10 segundos, sobe até 15 nos 10 segundos seguintes e desce até 1 nos últimos 5 segundos. Cada iteração faz um único `GET /products`, então a taxa programada de iterações corresponde à taxa de requisições. A API retorna a primeira página, com até 20 produtos. [Cenários e requisição do modelo aberto](tests/modelo_aberto.test.js#L6)
13. **Modularização.** O cenário fechado importa funções de `helpers/requests/` para login, cadastro de usuário e cadastro de produto. Cada módulo prepara e envia sua requisição. O script do cenário organiza o fluxo, executa as verificações e registra as métricas. [Imports do cenário fechado](tests/modelo_fechado_modularizado.test.js#L4) · [Login](helpers/requests/realizarLogin.js) · [Cadastro de usuário](helpers/requests/cadastrarUsuario.js) · [Cadastro de produto](helpers/requests/cadastrarProduto.js)

### Relatório HTML do modelo fechado

Com a API rodando, entre em `tests/` a partir da raiz do projeto e execute o cenário com o Web Dashboard ativado. O k6 agrega as métricas a cada 2 segundos e exporta [`relatorio/relatorio.html`](relatorio/relatorio.html) ao final da execução.

```bash
cd tests
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=../relatorio/relatorio.html K6_WEB_DASHBOARD_PERIOD=2s k6 run modelo_fechado_modularizado.test.js
```

A execução registrada no HTML completou 444 iterações e passou em 1.332 verificações, com 0% de falhas HTTP.
