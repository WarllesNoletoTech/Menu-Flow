# Menu Flow

Plataforma SaaS de cardápio digital multi-tenant para restaurantes. O monorepo separa uma vitrine **Next.js/PWA** (`Menu-Flow-frontend`) de uma API **NestJS + MongoDB/Mongoose** (`Menu-Flow-backend`). Os nomes dessas pastas são mantidos intencionalmente.

## Endereço principal, rolagem e revisão responsiva — 11/12/2026

O checkout preenche o endereço principal da conta automaticamente, inclusive depois de entrar na conta durante a finalização. Os modais e o menu lateral compartilham um único controle de rolagem, com liberação ao fechar ou navegar; os diálogos acompanham a área visível quando o teclado móvel abre. Atualizações temporariamente indisponíveis preservam o conteúdo confirmado no acompanhamento e no histórico de pedidos.

O novo painel de aprendizado funciona **em observação**: reúne sinais e propõe conhecimentos objetivos a partir de respostas humanas, com revisão e simulação isolada. A base aprovada ainda não é aplicada ao atendimento dos clientes. O processamento, os prompts e a fila do atendimento que já funciona foram preservados. Consulte [RELATORIO-ENDERECO-RESPONSIVIDADE-E-APRENDIZADO.md](RELATORIO-ENDERECO-RESPONSIVIDADE-E-APRENDIZADO.md) para escopo, validação e publicação.

## Checkout com conta, confirmação no site e endereço salvo — 11/12/2026

Pedidos do cardápio digital, inclusive pelo QR da mesa, exigem conta de cliente. O login ou cadastro acontece no checkout, preservando a sacola; a confirmação registra o pedido no sistema e leva ao acompanhamento, sem abrir o WhatsApp da loja. O endereço dos pedidos de entrega é salvo na conta para os próximos pedidos. Consulte [RELATORIO-CHECKOUT-CONTA-E-CONFIRMACAO.md](RELATORIO-CHECKOUT-CONTA-E-CONFIRMACAO.md) para os fluxos, testes e orientações de publicação. As correções anteriores estão incluídas.

## Auditoria anterior da IA e dos atendimentos — 11/12/2026

Esta revisão reforça a confirmação de troco, separa perguntas de autorizações para alterar o pedido, preserva a decisão do operador durante retomadas e torna o envio manual idempotente e transacional. Também corrige a espera de respostas manuais atrás de mensagens automáticas antigas, o tratamento de limites do provedor e consultas desatualizadas no painel. Consulte [RELATORIO-AUDITORIA-IA-ATENDIMENTOS.md](RELATORIO-AUDITORIA-IA-ATENDIMENTOS.md) para os defeitos reproduzidos, testes executados e limites da validação local. As atualizações anteriores abaixo continuam incluídas.

## Atualização anterior do atendimento WhatsApp — 11/12/2026

Esta versão corrige a interrupção ao trocar de endereço, o comando curto `carrinho` e esperas evitáveis na fila de mensagens. Inclui as correções da fase 1. Consulte [RELATORIO-CORRECAO-WHATSAPP-LATENCIA.md](RELATORIO-CORRECAO-WHATSAPP-LATENCIA.md) para o diagnóstico reproduzido, os resultados e a retomada das conversas existentes após publicar o backend.

## Decisões de arquitetura e riscos tratados

- **Mongoose, não TypeORM:** o catálogo possui estruturas variáveis (grupos de adicionais e snapshots do pedido), que se encaixam naturalmente em documentos MongoDB.
- **Isolamento por tenant:** todo documento pertencente a uma loja possui `restaurantId`; queries administrativas recebem o tenant do JWT e o `TenantGuard` rejeita uma URL de outra loja. O navegador nunca é a autoridade para trocar de restaurante.
- **Pedidos imutáveis:** preço, nome e adicionais são gravados como snapshot no pedido. No checkout a API ignora qualquer preço vindo do cliente, busca os produtos do restaurante e recalcula subtotal e entrega.
- **Domínio público separado:** cardápio usa o `slug` apenas para resolver a loja. Escritas de gestão exigem JWT e papel apropriado.
- **Tempo real extensível:** `OrdersGateway` publica eventos por sala `restaurant:<id>`. A autenticação/entrada de sockets do painel deve sempre validar o JWT antes de permitir a associação à sala.
- **Rappidex:** a integração implementada em `Menu-Flow-backend/src/integrations/rappidex.service.ts` usa fila persistente, consulta de status e processamento de atualizações do provedor. Os testes locais substituem o transporte externo; não acionam entregas reais.

> Antes de produção, configure backup/retention no Atlas, restrinja `FRONTEND_URL`, faça upload de mídia com armazenamento externo e acrescente auditoria, testes de integração e paginação nas listagens administrativas.

## Estrutura

```text
Menu-Flow-frontend/     Next.js, TypeScript, Tailwind e manifest PWA
Menu-Flow-backend/      NestJS, REST, JWT, guards, Mongoose e WebSocket
```

Os modelos Mongoose contemplam `User`, `Restaurant`, `Category`, `Product`, `AddonGroup`, `Addon`, `Order`, `OrderItem`, `Customer`, endereço embutido, `Coupon`, `DeliveryZone`, `Payment` e `RestaurantSettings`.

## Configuração local

1. Tenha Node.js 22.x e MongoDB Atlas ou um MongoDB local em replica set (pode ter um único nó). O caixa, as comandas, a confirmação de pedidos do cardápio e do WhatsApp e o registro de respostas manuais com a pausa da automação usam transações do MongoDB.
2. Copie o exemplo: `cp .env.example Menu-Flow-backend/.env` e configure `MONGODB_URI` e um `JWT_SECRET` longo e aleatório. Esta versão exige uma URI padrão `mongodb://` com os hosts explícitos fornecidos pelo provedor; a API rejeita `mongodb+srv://`. Não basta trocar o prefixo: preserve TLS, `replicaSet`, `authSource` e as demais opções aplicáveis. Consulte [HOTFIX-PRIORIDADE-ALTA.md](HOTFIX-PRIORIDADE-ALTA.md) para os requisitos da atualização.
3. Crie `Menu-Flow-frontend/.env.local` com `NEXT_PUBLIC_API_URL=http://localhost:3001`.
4. Instale as versões registradas no lockfile, na raiz: `npm ci`.
5. Execute a API: `npm run dev:api`.
6. Em outro terminal, execute a vitrine: `npm run dev`.
7. Abra `http://localhost:3000` para entrar no sistema; o cardápio continua público em `http://localhost:3000/<slug-do-restaurante>`.

A API atende em `http://localhost:3001`; o Swagger fica em `/api`.

## Diagnóstico e migração de vínculos legados

Versões antigas podem ter persistido `User.restaurantId` como BSON `string`, embora o schema atual use BSON `ObjectId`. O MongoDB considera esses tipos diferentes em consultas, mesmo quando o texto hexadecimal é igual. Os comandos abaixo são manuais: não fazem parte do bootstrap nem do `heroku-postbuild`.

1. Gere o relatório de integridade, que lê a collection nativa (sem casting do Mongoose) e não exibe senhas:

   ```bash
   npm run check:legacy-links
   ```

2. Faça obrigatoriamente o dry run. Esse é o modo padrão e não grava no banco:

   ```bash
   npm run migrate:legacy-links -- --dry-run
   ```

3. Revise os usuários elegíveis, IDs, estabelecimentos inexistentes, valores inválidos e casos com mais de um lojista. Casos ambíguos nunca são alterados automaticamente. Só depois aplique:

   ```bash
   npm run migrate:legacy-links -- --apply
   ```

A migração seleciona apenas `RESTAURANT_ADMIN` e `EMPLOYEE` cujo tipo BSON real é `string`. Ela valida o hexadecimal, confirma `Restaurant._id`, e atualiza exclusivamente o tipo do campo para `ObjectId`, preservando o mesmo ID. Ela não cria nem exclui documentos e não altera nome, e-mail, senha, role, status ou pedidos.

Os horários possuem uma verificação separada para `RestaurantSettings`. O primeiro comando é sempre um dry run: ele lista IDs ausentes/inválidos, vínculos órfãos e duplicidades sem alterar dados. O modo `--apply` somente converte vínculos string seguros, inicializa campos ausentes e cria/confirma o índice único quando não há ambiguidades:

```bash
npm run migrate:business-hours --workspace @menu-flow/backend
# somente depois de revisar o relatório:
npm run migrate:business-hours --workspace @menu-flow/backend -- --apply
```

Se houver duplicidades ou documentos órfãos, a migração encerra sem excluir ou mesclar documentos; esses IDs devem ser revisados manualmente antes de uma nova execução.

Em produção, após publicar e antes de aplicar, abra um dyno one-off (substitua somente o nome da aplicação):

```bash
heroku run bash -a <APP>
```

Dentro do dyno, execute o JavaScript já compilado, nesta ordem:

```bash
node Menu-Flow-backend/dist/scripts/check-legacy-user-links.js
node Menu-Flow-backend/dist/scripts/migrate-legacy-restaurant-links.js --dry-run
node Menu-Flow-backend/dist/scripts/migrate-business-hours.js
# após revisar e aprovar o dry run:
node Menu-Flow-backend/dist/scripts/migrate-legacy-restaurant-links.js --apply
node Menu-Flow-backend/dist/scripts/migrate-business-hours.js --apply
```

Se o diretório raiz do app Heroku for `Menu-Flow-backend`, remova o prefixo `Menu-Flow-backend/` desses três caminhos. A aplicação não precisa receber nenhum segredo na linha de comando: o dyno usa `MONGODB_URI` já configurada no ambiente.

## Primeiro acesso e desenvolvimento

1. Faça uma única chamada `POST /auth/bootstrap` com `{ "name", "email", "password" }` para criar o `SUPER_ADMIN` inicial. Como alternativa somente em desenvolvimento, defina `ADMIN_SEED_ENABLED=true` e `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`: o bootstrap automático é idempotente, não cria duplicatas e nunca roda com `NODE_ENV=production`.
2. Autentique por `POST /auth/login` e envie `Authorization: Bearer <token>`.
3. Crie uma loja por `POST /restaurants` com `{ "name", "slug", "description" }`.
4. Crie usuários de loja com `restaurantId` e o papel `RESTAURANT_ADMIN` ou `EMPLOYEE` através do módulo de usuários (o papel `SUPER_ADMIN` não deve ser usado no dia a dia).
5. Cadastre categorias, produtos, zonas de entrega e formas de pagamento usando os endpoints protegidos daquele `restaurantId`.

O login em `/` solicita e-mail e senha ao endpoint `POST /auth/login`, guarda apenas o JWT e os dados não sensíveis da sessão no `sessionStorage` (nenhuma senha é persistida) e direciona o papel retornado pela API para `/admin`, `/empresa` ou `/funcionario`. Essas páginas verificam o perfil no cliente para uma navegação adequada; a autorização efetiva e o isolamento entre restaurantes permanecem nos guards JWT, roles e tenant da API.

## Verificação

```bash
npm run build
npm run lint
npm run typecheck
```

## Deploy

- Faça deploy de `frontend` na Vercel e informe `NEXT_PUBLIC_API_URL`.
- Faça deploy de `backend` no Railway/Heroku com Node.js 22.x, `MONGODB_URI` e `JWT_SECRET`. `FRONTEND_URL` é obrigatória em produção e deve conter as origens autorizadas do frontend, separadas por vírgula quando houver mais de uma. Antes de publicar, configure e valide a URI padrão `mongodb://` com hosts explícitos; esta versão não inicializa com `mongodb+srv://`. Siga [HOTFIX-PRIORIDADE-ALTA.md](HOTFIX-PRIORIDADE-ALTA.md). No Heroku, **não** defina uma porta fixa: a plataforma fornece `PORT` automaticamente. No Heroku, conecte o repositório pela raiz deste monorepo: o `package.json` raiz, o `Procfile` e o `app.json` selecionam o buildpack Node.js, compilam somente a API e iniciam `@menu-flow/backend`. Se configurar `Menu-Flow-backend` como diretório raiz do deploy, use o `package.json` e o `Procfile` existentes nessa pasta.
- Use MongoDB Atlas com usuário de menor privilégio e whitelist de rede apropriada.

## Fluxos já implementados

- O cardápio é público, mas a confirmação do pedido exige JWT de cliente. O checkout recalcula preços no servidor, recusa produtos de outro tenant, loja bloqueada/fechada, pedido abaixo do mínimo e bairros sem zona de entrega.
- Cupons válidos aplicam desconto no servidor; o pedido persiste somente o valor calculado.
- Administradores podem criar e atualizar categorias e produtos no restaurante do token. Produtos suportam grupos de adicionais e regras mínimas/máximas, validadas no checkout pelo backend. Funcionários podem consultar pedidos e avançar o status conforme o fluxo permitido.
- A criação de usuários exige uma associação válida entre o papel e uma loja existente; administradores da loja não podem alterar o bloqueio da plataforma.
- Eventos `order.created` e `order.updated` usam salas Socket.IO por restaurante. O painel deve conectar com `auth: { token }` e `query: { restaurantId }`; o gateway valida ambos antes de ingressar na sala.

## Usuários e seed de desenvolvimento

A autenticação é centralizada em `POST /auth/login`: a API devolve o papel do usuário e a interface o direciona para `/admin`, `/empresa`, `/funcionario` ou `/cliente`. Clientes (`CUSTOMER`) não possuem `restaurantId`. Novos pedidos enviados pelo cardápio e pelo QR público exigem conta de cliente e recebem o `customerId` do JWT. O campo continua opcional no modelo para os caminhos internos e os registros históricos; isso não permite checkout de visitante pela API pública. `/<slug>` permanece o cardápio público, com login e cadastro de cliente disponíveis dentro do checkout e em `/cliente/login`.

Para preparar dados de desenvolvimento/teste, com o MongoDB configurado:

```bash
npm install
npm run seed:test
```

O comando é idempotente e bloqueado quando `NODE_ENV=production`. Ele cria o restaurante `restaurante-teste`, itens básicos do cardápio, um pedido de exemplo e as contas abaixo:

| Papel | E-mail | Senha |
| --- | --- | --- |
| SUPER_ADMIN | admin.teste@menuflow.local | Admin@123456 |
| RESTAURANT_ADMIN | empresa.teste@menuflow.local | Empresa@123456 |
| EMPLOYEE | funcionario.teste@menuflow.local | Funcionario@123456 |
| CUSTOMER | cliente.teste@menuflow.local | Cliente@123456 |

**Essas credenciais são somente para desenvolvimento/testes. Não utilizar em produção.**

## Migração do WhatsApp para pedidos

O campo `Restaurant.orderWhatsapp` armazena exclusivamente o número brasileiro normalizado (`55` + DDD + número). Para instalações que já utilizavam o WhatsApp administrativo, revise primeiro o dry-run e só então aplique o backfill não destrutivo:

```bash
npm run migrate:order-whatsapp
npm run migrate:order-whatsapp -- --apply
```

Números inválidos são apenas reportados e não são alterados. O campo administrativo legado permanece intacto.
