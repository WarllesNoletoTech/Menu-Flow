# MENU FLOW 360 — INDEPENDENT PDV & LOGISTICS STABLE

**Resultado da auditoria** · O defeito de leitura de pedidos Logistics foi reproduzido e corrigido no Menu Flow. Os testes locais passaram. A origem de cada falha comunicada em produção continua em aberto. A publicação depende das verificações externas descritas abaixo.

| Referência | Revisão examinada |
|---|---|
| Menu Flow | `main` em `7d373a8`, com os merges #87 a #91, conferida novamente antes do envio |
| Implementação | `fix/menuflow-360-pdv-logistics-independent`, código em `95b442c` e CI em `4152c31` |
| Rappidex Express | `524940c`, PR #20, somente leitura |

## 1. Por que o pedido podia sumir

A falha comprovada fica **depois da persistência**. Na revisão base, `IfoodLogisticsOperational.drainIntake` podia consultar detalhes com o cliente Logistics e gravar `IfoodOrder`. A consulta `IfoodOrders.list` exigia `pdvConfigured()` e `ifoodPdvSince`. A consulta administrativa também dependia da ativação PDV. No navegador, `useIfoodOrdersMerchant` condicionava a leitura ao estado de PDV obtido pela configuração do Widget.

Reproduzi com Nest, requisições HTTP reais, MongoDB 7.0.24 em replica set e transporte do fornecedor simulado. Usei uma loja vinculada apenas ao Logistics, o PDV desligado e um evento `CONFIRMED` assinado. A camada de entrada já tinha **um documento** para o pedido. No backend compilado de `7d373a8`, a nova asserção de `ifood-logistics-intake.integration.test.js` falhou em `GET /restaurants/me/ifood-orders?group=in_progress` com `enabled=false`, embora o pedido estivesse gravado. O teste atual verifica `enabled=true`, uma linha, zero ações comerciais, uma linha na administração e nenhuma na outra loja. Para repetir o diagnóstico, compile o backend anterior e execute o primeiro caso desse arquivo contra o `dist` anterior em uma cópia descartável.

Outros riscos encontrados incluem ACK de polling Logistics para eventos descartados, decisão logística influenciada por variáveis globais e associação de entregadores antigos por identificadores BSON de tipos diferentes. Esses problemas têm proteções próprias. Nenhum deles foi atribuído a um pedido real sem rastreio.

**Limite da prova** · Sem um pedido afetado identificado, logs dos dynos, trilha do aplicativo no portal e acesso de leitura ao Atlas, não foi possível distinguir rejeição de assinatura, credencial inválida, escopo insuficiente, ausência de evento, atraso de fila e erro de projeção em produção.

## 2. Arquitetura e operação

| Etapa | Comportamento implementado |
|---|---|
| Cadastro | O Merchant ID é único e reaproveitável no estabelecimento. PDV, autorização de gestão, Widget e Logistics têm estados separados. Desligar o PDV preserva Logistics. A troca silenciosa de merchant é recusada. |
| Autenticação | Cada cliente usa sua credencial, cache e renovação. Logistics fica indisponível se as credenciais colidirem com o PDV ativo. O Widget mantém a configuração de comunicação. Login e catálogo não dependem de OAuth externo. |
| Entrada | Assinatura HMAC sobre bytes originais antes de tratar o conteúdo. Evento único, lista e envelope `events` passam por validação individual. A resposta HTTP de transporte não significa aceite comercial. Eventos alheios são ignorados e não entram na lista explícita de ACK. |
| Filas | O webhook PDV usa `IfoodWebhookEvent`. Logistics usa `ifood_logistics_operational_events`, com origem, horário, loja, merchant, evento e reserva de processamento. Polling PDV confirma depois da projeção. Polling Logistics confirma os IDs elegíveis depois do registro durável. O consumidor pode retomar a consulta de detalhes. |
| Recuperação | Reservas atômicas, tentativas com intervalos crescentes e controle de `Retry-After`. O webhook PDV reabre lotes esgotados após 15 minutos. O polling PDV roda a cada 30 s quando selecionado. A conferência Logistics roda a cada 5 min se habilitada. Os workers permanecem no processo Nest, com temporizadores e filas separados. |
| Leitura | `Order` e `IfoodOrder` alimentam o mesmo painel com contagens, busca, grupos e histórico por fuso. Cada canal usa sua janela de ativação. A segunda origem pode complementar o registro existente. O painel não cria uma segunda venda, não inventa valor nem expõe dados de preparação no resumo administrativo. |
| Atualização | Socket.IO avisa as salas autorizadas. O painel relê a fonte após reconexão, retorno de foco e em intervalos de recuperação. A primeira inserção de `PLACED` elegível sinaliza o alerta sonoro quando o lojista o ativou. Ambientes isolados não disparam esse sinal. |
| Operação | A aceitação confirmada cria uma espera. Apenas `READY` ou `READY_TO_PICKUP` permite oferecer a corrida. Com liberação local manual, o botão está no PDV. Reserva de vaga, versão do trabalho e atribuição são transacionais. Um HTTP 202 deixa o comando pendente. |
| Entrega | A sequência própria com Logistics é atribuição, deslocamento à origem, chegada, despacho após coleta, chegada ao destino, validação de código quando exigível e conclusão oficial. Não há repetição cega de comando enviado com resposta incerta. O código do cliente não fica em banco. |
| Financeiro | Trabalho de teste não gera repasse. Ganhos de frota própria dependem da conclusão e das chaves de corrida e diária. Vínculo remoto não gera outra corrida ou pagamento próprio. O fluxo de pagamento agrupado foi mantido. |

**Identidade e índices.** A consulta leva `restaurantId`, `merchantId` e `orderId`. A identidade para combinar os cartões deriva dos três campos. O índice único existente `(merchantId, orderId)` é mais restritivo que um índice que permitisse repetir o mesmo pedido em outra loja. Mantive também a unicidade parcial do merchant, as chaves `(merchantId, eventId)` e `(merchantId, id)`, o identificador de trabalho por pedido e os índices de fila. Uma divergência de conteúdo com o mesmo ID não troca a identidade do registro. Não houve migração destrutiva.

### Responsabilidade por pedido

| Decisão | Condição e efeito |
|---|---|
| `OWN` | Pedido nativo com escolha própria e plano habilitado. Para iFood com entrega do estabelecimento, exige comprovação de exclusividade ou reserva exata aceita pelo outro sistema. Espera, liberação e repasse locais. |
| `RAPPIDEX` | A configuração orienta o pedido. Para iFood, deve existir uma entrega remota confirmada. `STATUS` consulta a entrega, `READY` solicita a liberação, e a frota local não assume a corrida. |
| `IFOOD` | O entregador oficial é o iFood. Acompanhamento pelos eventos disponíveis, sem criar corrida em outra frota. |
| `MANUAL` | A loja conduz a entrega. Despacho no PDV somente com permissão e responsabilidade confirmada, sem reserva Logistics ou entregador concorrente. |
| `NONE` | Retirada e pedidos sem necessidade de entrega não criam corrida nem repasse. |
| `UNRESOLVED` | Preparo autorizado continua disponível. A atribuição fica bloqueada e a pendência aparece no cartão e no diagnóstico. |

O pedido conserva o responsável já definido. Alterar a preferência da loja não troca uma corrida em andamento. Uma entrega livre pode voltar à espera com a pausa da frota. O tratamento de vínculos anteriores verifica o recibo do mesmo pedido e entrega antes de uma desvinculação. Nenhuma queda de conexão prova ausência de vínculo.

**Comparação com o Rappidex.** Em `rappidexexpress-back/src/menuflow-integration/menuflow-integration.service.ts`, `syncIfood` procura uma entrega existente e a reserva `reserveLocal` usa a autoridade compartilhada por merchant e pedido. Em `delivery/delivery.service.ts`, a liberação verifica estado, ausência de entregador e eventos verificados. O Menu Flow usa esse contrato sem criar outra entrega iFood. Uma resposta genérica sem vínculo não vale como reserva. O webhook do Rappidex e seu consumidor não foram modificados. O comportamento conjunto foi analisado em código e simulado na fronteira HTTP. Não houve ensaio simultâneo com o serviço Rappidex real.

### Exclusividade independente

A opção por operação sem consulta ao Rappidex exige que o operador responsável comprove e mantenha o Merchant ID exclusivo durante a janela. Implementei uma declaração Ed25519 por estabelecimento e merchant, verificada localmente. Ela permite que a loja opere com o Rappidex indisponível ou configurado para outra empresa. **A assinatura autentica a declaração do emissor. Ela não desabilita outro aplicativo e não é uma autorização emitida pelo iFood.** Se o merchant puder ser disputado, não emita a declaração. Use o contrato de reserva por pedido e mantenha a atribuição bloqueada enquanto faltar a resposta.

- Guarde apenas a chave pública PEM em `IFOOD_EXCLUSIVITY_PUBLIC_KEY`. A chave privada fica fora do Menu Flow e do repositório.
- `IFOOD_EXCLUSIVITY_GRANTS` é um objeto JSON cuja chave é `<restaurantId>:<merchantId>`. Cada entrada contém `since` e `until` inteiros em milissegundos Unix, e `signature` em Base64.
- O emissor assina em UTF-8 a sequência exata `menuflow-exclusive-v1:<restaurantId>:<merchantId>:<since>:<until>`. O pedido e a verificação precisam cair na janela. A prova é revalidada antes da primeira atribuição. A expiração não transfere uma corrida em andamento.
- A lista antiga `IFOOD_STANDALONE_MERCHANT_IDS` sozinha deixou de habilitar novos pedidos. Inventarie as lojas que a usam antes do rollout. Em instalações independentes com lista preenchida, ela também restringe o escopo. Testes oficiais continuam exigindo isolamento próprio.


## 3. Validação e evidências

Node 22.24.0, npm 10.9.11, Next.js 15.5.29 e MongoDB 7.0.24, com `phase1rs` temporário em loopback. O utilitário de teste configurou as nove URIs de integração para bancos locais. Cada conjunto remove seus dados descartáveis. Nenhuma URI de produção foi usada.

| Execução final | Resultado |
|---|---|
| `npm ci` | 544 pacotes instalados. Cache gravável e Node 22 após a tentativa inicial com erro de ambiente. Aviso de depreciação do ESLint. |
| `npm run typecheck` | Frontend e backend passaram |
| `npm run lint` | Passou. Ambos os workspaces usam `tsc --noEmit` nesse script. Não equivale a uma rodada independente de regras ESLint. |
| `npm run test --workspace @menu-flow/frontend` | 120 passaram |
| `npm run test --workspace @menu-flow/backend` | 2.366 passaram, 13 suítes reportadas pelo Node |
| `node --test Menu-Flow-backend/test/*.offline.cjs scripts/ia360/harness.test.cjs` | 89 passaram |
| `npm run build` | `next build` e `nest build` passaram |
| `git diff --check` | Sem erros |

**2.575 testes passaram, zero falharam, zero ignorados, zero cancelados e zero TODO na rodada final.** O total inclui casos unitários, offline e integrados. Não equivale a 2.575 testes externos. Além do primeiro caso vermelho de diagnóstico, uma execução intermediária do backend teve sete falhas em entregas, transferência, capacidade e aceite de pedidos antigos. Corrigi a pausa de trabalhos livres, a preservação de atribuições e a seleção por loja. Duas falhas offline expuseram uma loja sem configuração de teste e um carregador que não importava a política Rappidex. Tornei a modalidade explícita na fixture e carreguei o módulo real, preservando as asserções de persistência e recuperação. A liberação antes de pronto passou a ser verificada como conflito, seguida de liberação positiva com evento oficial. O despacho manual também exige evidência positiva.

Para reproduzir, use Node 22, `MONGOD_BINARY` apontando para o executável de MongoDB 7 e `NEXT_PUBLIC_API_URL` apontando à API local. Na raiz, após a instalação, os comandos de teste com banco são

```sh
node scripts/phase1/with-local-mongo.cjs npm run test --workspace @menu-flow/backend
node scripts/phase1/with-local-mongo.cjs node --test Menu-Flow-backend/test/*.offline.cjs scripts/ia360/harness.test.cjs
```

### Matriz de não interferência

Os arquivos abaixo estão em `Menu-Flow-backend/test`. **Intake** designa `ifood-logistics-intake.integration.test.js`, **PDV** designa `ifood-widget.integration.test.js`, **Frota** designa `couriers.test.js` e **Corridas** designa `phase1-rappidex.integration.test.js`. Esses testes usam banco real isolado. Respostas de iFood e Rappidex, incluindo eventos e códigos, foram produzidas por adaptadores de teste. Os testes offline usam repositórios em memória. A coluna de evidência identifica onde termina a validação.

| Nº | Cenário | Evidência e limite |
|---|---|---|
| 1 | Menu Flow sem Rappidex | Bootstrap real sem credenciais opcionais, checkout e Frota |
| 2 | Só Rappidex | Intake descarta merchant alheio e retém ACK. Código remoto revisado, operação autônoma externa pendente |
| 3 | Só Logistics | Intake com HTTP assinado, lista da loja e administrador, sem gestão comercial |
| 4 | Só PDV | PDV com webhook, polling, consulta e gestão autorizada |
| 5 | PDV e Logistics | Intake enriquece registro único sem perder os dados comerciais |
| 6 | Menu Flow e Rappidex | Corridas e Intake confirmam estados e liberação no adaptador remoto |
| 7 | Frota própria | Intake com declaração válida e Rappidex global configurado, zero chamadas externas de entrega |
| 8 | Entrega iFood | PDV e política de roteamento excluem frota local e Rappidex. Retirada também coberta |
| 9 | Várias modalidades | Lojas distintas, preferências e permissões em Frota e Intake |
| 10 | Merchant comum | Reserva exata, negação genérica e conflito de vínculo em Intake e `rappidex-binding.test.js`. Falta ensaio conjunto real |
| 11 | Duas origens do mesmo pedido | Intake verifica uma projeção e um cartão após enriquecimento |
| 12 | Entrega existente no Rappidex | Intake reutiliza o delivery ID. Nenhuma criação, corrida própria ou repasse próprio |
| 13 | Aceito e aguardando | Intake verifica `WAITING` e rejeita liberação e aceite antecipados |
| 14 | Pronto | Intake cobre liberação automática e manual, local e liberação remota condicionada |
| 15 | Dois entregadores | Frota testa aceite simultâneo, versão, vaga e preço |
| 16 | Duas autoridades | Dois sincronizadores, resposta sem prova e vínculo já existente. Disputa entre processos externos reais pendente |
| 17 | Cancelamento concorrente | Corridas verifica reserva entre instâncias e retorno tardio |
| 18 | Duplicidade | Intake e PDV repetem evento e envelope, com uma gravação lógica |
| 19 | Fora de ordem | `PLACED` atrasado não reabre pedido pronto. Corridas verifica callback tardio |
| 20 | Expiração | OAuth 401 e renovação com transporte simulado em `ifood-logistics-client.test.js`, JWT vencido via HTTP |
| 21 | Webhook | Assinatura inválida, nova entrega, divergência de ID e revogação |
| 22 | Limite de chamadas | HTTP 429, `Retry-After` e operação mantida em fila |
| 23 | Rappidex fora do ar | Reserva independente não chama Rappidex. Entrega remota aguarda recuperação e volta por `STATUS` |
| 24 | iFood fora do ar | Falha de detalhes, comando sem avanço fictício, entrada pendente e bootstrap independente |
| 25 | Reinício | Outro consumidor assume a fila vencida com duas instâncias e uma tentativa efetiva |
| 26 | Falha na atribuição | Intake preserva a vaga, impede ação sem detalhes e confirma a tentativa posterior |
| 27 | Falha na conclusão | Intake interrompe a transação antes do commit. A etapa continua em verificação até nova conciliação |
| 28 | Código | Testes positivos, ausência de código, verificação exigida, sem gravação do código no trabalho |
| 29 | Repasse duplicado | Frota cobre diária única, agrupamento, concorrência, isolamento e comprovantes |
| 30 | Loops | Intake emite uma liberação e volta a consultar o estado, sem eco de comando Logistics |
| 31 | Acesso cruzado | Bootstrap, PDV, Intake e Frota testam outra loja, outros cargos e dados privados |
| 32 | Transferência | Frota rejeita resposta ausente ou com identificador errado. Só o recibo correto permite desvincular |
| 33 | Tempo real | Webhook local, persistência, Socket.IO e Chromium no PDV. Sem SLA de terceiros |
| 34 | Login | Bootstrap HTTP, teste de sessão e navegador. Cargos e rotas abaixo |
| 35 | Regressão | Suites de IA, memória, WhatsApp, atendimento simultâneo, checkout, caixa, mesas, taxas, cobrança, estoque, cancelamentos, reversões e repasses. Sem transação bancária real |

### Telas e latência

Usei Chromium com builds locais de produção, API Nest e replica set isolado. A loja e o pedido são fictícios. O cliente de detalhes Logistics retornou uma fixture. No primeiro ensaio, o cartão apareceu em 2.346 ms. No último, `POST` assinado retornou 200, o log `ifood.logistics.projection` indicou **1.165 ms** desde o registro da entrada até a projeção e o navegador exibiu o cartão **1.312 ms** após iniciar o POST, com `order.updated`, um sinal de novo pedido e o indicador de leitura. Os intervalos incluem agendamento do worker e usam pontos de partida ligeiramente distintos. A audibilidade em um dispositivo físico não foi medida.

Testei entrada, redirecionamento e saída com remoção da sessão em dez contas locais. Superadministrador abriu `/admin`, lojista `/empresa/pedidos`, funcionário, garçom e gerente `/funcionario`, cozinha, caixa e bar `/funcionario/mesas`, motoboy `/entregador` e cliente `/cliente`. O sistema não define um papel `ADMIN` separado. A expiração foi verificada pela API com JWT válido na assinatura e vencido. O formulário de motoboy encerra a sessão em Meu perfil.

As capturas usam 1440 × 960, 820 × 1180 e 390 × 844. Não houve estouro horizontal nas nove verificações. As capturas do ambiente local mostram a escolha simulada de produção para uma loja fictícia. Não representam credenciais homologadas.

[PDV](pdv.jpg) · [Visão geral das integrações](geral.jpg) · [iFood Logistics](logistics.jpg)


## 4. Infraestrutura, escopos e pendências

| Alvo | Verificação realizada | O que ainda exige acesso |
|---|---|---|
| Heroku | `GET /health` respondeu 200 com `status=ok` e `database=ok`. CORS respondeu com a origem `https://www.menuflowapps.com` e credenciais permitidas. Engine.IO polling respondeu 200 e o upgrade WebSocket respondeu 101. A conexão de diagnóstico foi encerrada sem enviar token ou evento. | Conferir repositório conectado, SHA da release, dynos, logs, variáveis, modo de recebimento e entrega autenticada entre dynos |
| Webhook PDV | [GET publicado](https://menuflow-4b754a422fe3.herokuapp.com/integrations/ifood/webhook) respondeu 200 com mensagem do Menu Flow | Verificar URL inscrita no aplicativo Order e um POST assinado pelo fornecedor |
| Webhook Logistics | [GET publicado](https://menuflow-4b754a422fe3.herokuapp.com/integrations/ifood/logistics/webhook) respondeu 200 com a mensagem do webhook independente | Confirmar inscrição, escopos, assinatura, tipo do evento, detalhe e ACK do aplicativo Logistics |
| Vercel | Projeto `menu-frontend`, produção `READY` na consulta, deployment `dpl_Fc8YX8jc7xLzBXXo5MuBg7ow9qEc` de `WarllesNoletoTech/Menu-Flow-frontend`, `main` em `d9b75e6` | A versão desta branch ainda não foi publicada. Verificar SHA e API de destino depois da aprovação |
| MongoDB | Replica set real local, índices e transações exercitados. A saúde pública da API relatou banco disponível | Confirmar cluster, índices, duplicatas históricas, filas, planos de consulta e latência no Atlas |

Comparei os diretórios de código antes das mudanças com `Menu-Flow-frontend` em `d9b75e6` e `Menu-Flow-backend` em `ac54b23`. As fontes correspondiam à base. O repositório do deploy Heroku não pôde ser confirmado pelo endpoint público. O workflow de validação do monorepo não replica os diretórios automaticamente. Nenhuma mudança foi enviada aos repositórios separados.

**Contrato oficial.** As tentativas de consultar [webhook](https://developer.ifood.com.br/en-US/docs/food/guides/modules/events/webhook-request), [polling](https://developer.ifood.com.br/en-US/docs/food/guides/modules/events/polling), [Logistics](https://developer.ifood.com.br/en-US/docs/guides/modules/logistics/details/) e [Order](https://developer.ifood.com.br/pt-BR/docs/guides/order/workflow) retornaram HTTP 403 nesta rede. Preservei os endereços, métodos, formato de ACK e respostas HTTP de transporte já usados. A validação de elegibilidade, a leitura de envelopes e a seleção interna de ACK foram exercitadas com dados sintéticos. Não foi possível confirmar a regra atual de consumo entre aplicativos do mesmo merchant, o acesso de cada client aos detalhes nem os nomes e respostas reais de todos os eventos. Antes de ativar o polling em paralelo, conferir no portal o escopo de consumo e se a combinação com webhook é admitida. Não usar um token para investigar o outro aplicativo. Nunca alterar o webhook do Rappidex nessa validação.

**Rastreio pendente.** Para um pedido real autorizado, correlacionar horário UTC, aplicação, merchant, ID do evento e pedido nas trilhas restritas. Conferir no portal entrega do evento e HTTP, depois registro da fila, motivos de falha, idade e tentativas, consulta de detalhes, chaves e janela da projeção, consulta autenticada da loja, sala Socket.IO e atualização do cartão. Usar identificadores mascarados em relatórios. Não registrar cabeçalho de autorização, token, código de entrega ou corpo com dados pessoais.

### Configuração necessária

- API e interface usam `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CUSTOMER_JWT_EXPIRES_IN`, `FRONTEND_URL` e `NEXT_PUBLIC_API_URL` conforme o ambiente. Manter TLS, hosts autorizados e replica set.
- Order usa `IFOOD_PDV_ENABLED`, `IFOOD_CLIENT_ID`, `IFOOD_CLIENT_SECRET` e `IFOOD_EVENT_MODE`. O valor padrão é `polling`. Para o webhook, selecionar `webhook` e conferir `IFOOD_WEBHOOK_SECRET` quando houver chave de assinatura dedicada.
- Logistics usa `IFOOD_LOGISTICS_ENABLED`, `IFOOD_LOGISTICS_CLIENT_ID`, `IFOOD_LOGISTICS_CLIENT_SECRET` e `IFOOD_LOGISTICS_POLLING_ENABLED`. O último permite desativar a reconciliação periódica com `false`. O diagnóstico de detalhes depende de pedido elegível e dispensa o módulo Merchant.
- O cadastro técnico controla ambiente, data de ativação e autorização comercial. `IFOOD_HOMOLOGATION_MERCHANT_IDS` reforça a proteção dos testes. Manter ambientes e credenciais coerentes. O sistema usa um par de credenciais por aplicativo na implantação.
- O Widget tem cadastro independente e fallback `NEXT_PUBLIC_IFOOD_WIDGET_ID`. Quando aplicável, usar `RAPPIDEX_API_URL` e `RAPPIDEX_INTEGRATION_SECRET` somente no servidor. A opção independente está descrita na seção de exclusividade. Nenhum valor secreto integra o relatório.

## 5. Implantação após aprovação

1. Conferir CI no SHA final, revisar as regras oficiais bloqueadas pelo 403, obter rastreio de um pedido elegível e validar num ambiente autorizado. Não publicar enquanto houver dúvida sobre consumo, titularidade concorrente ou autorização real.
2. Registrar releases anteriores e configuração sem exportar segredos. Inventariar merchants, pedidos ativos, filas e responsáveis. Verificar índices e duplicatas antes de ativar workers. Revisar a duração das agregações administrativas com volumes do Atlas.
3. Confirmar o repositório efetivo do Heroku. Se o deploy sair dos repositórios separados, abrir PRs de sincronização dos diretórios aprovados para as respectivas raízes. Preservar históricos, manifests, lockfiles e arquivos específicos de deploy. Comparar as árvores de fontes com o SHA aprovado, rodar CI lá e verificar o SHA da release e do deployment. Não supor que aprovar o monorepo atualiza a Vercel.
4. Publicar a API compatível antes da interface, começando com uma loja autorizada. Conferir saúde, CORS, WebSocket, login e as duas URLs assinadas. Verificar um pedido por canal, PDV mais Logistics, uma entrega própria exclusiva, uma remota, retirada e entrega do iFood. Conferir as filas independentes e os repasses. Não usar dados de produção sem autorização.
5. Acompanhar erros de OAuth, HTTP 401/403/429, atraso da fila, responsabilidades pendentes, duplicidades e uso de banco. Confirmar a conciliação de comandos ambíguos antes de ampliar o rollout.

## 6. Rollback

Suspender a expansão e novas atribuições da loja afetada. Registrar reservas, entregas atribuídas, eventos já reconhecidos e comandos com envio incerto. Manter a conciliação das corridas em curso e evitar que duas releases despachem simultaneamente. Reverter a interface para o deployment anterior. Só reverter o backend para a release registrada após confirmar compatibilidade de leitura e drenagem das filas novas. A versão anterior pode ocultar pedidos Logistics sem PDV. Nesse caso manter o leitor corrigido e suspender novas ativações até conciliar. Preservar documentos, índices, recibos, vínculos, saldos e registros de pagamento. Não reenviar ACK, criação, despacho ou repasse às cegas. Revalidar saúde, login, painel, titularidade e financeiro.

## 7. Arquivos alterados

A lista abaixo cobre o código, os testes e a validação da branch. Este relatório, as três capturas e o [guia operacional](../IFOOD-LOGISTICS-OPERACIONAL.md) complementam a mudança.

- `.github/workflows/validate.yml`
- `Menu-Flow-backend/src/common/schemas.ts`
- `Menu-Flow-backend/src/couriers/courier.service.ts`
- `Menu-Flow-backend/src/couriers/records.ts`
- `Menu-Flow-backend/src/integrations/rappidex.service.ts`
- `Menu-Flow-backend/src/orders/orders.gateway.ts`
- `Menu-Flow-backend/src/orders/orders.service.ts`
- `Menu-Flow-backend/src/restaurants/ifood-envelope.ts`
- `Menu-Flow-backend/src/restaurants/ifood-logistics-client.ts`
- `Menu-Flow-backend/src/restaurants/ifood-logistics-operational.ts`
- `Menu-Flow-backend/src/restaurants/ifood-logistics-policy.ts`
- `Menu-Flow-backend/src/restaurants/ifood-logistics-trial-policy.ts`
- `Menu-Flow-backend/src/restaurants/ifood-logistics-trial.controller.ts`
- `Menu-Flow-backend/src/restaurants/ifood-orders.ts`
- `Menu-Flow-backend/src/restaurants/ifood-rappidex.ts`
- `Menu-Flow-backend/src/restaurants/ifood-webhook.ts`
- `Menu-Flow-backend/src/restaurants/restaurants.service.ts`
- `Menu-Flow-backend/test/high-priority-regression.offline.cjs`
- `Menu-Flow-backend/test/ifood-logistics-client.test.js`
- `Menu-Flow-backend/test/ifood-logistics-intake.integration.test.js`
- `Menu-Flow-backend/test/ifood-widget.integration.test.js`
- `Menu-Flow-backend/test/phase1-bootstrap.integration.test.js`
- `Menu-Flow-frontend/app/admin/integracoes/IfoodLogisticsPanel.tsx`
- `Menu-Flow-frontend/app/admin/integracoes/IfoodLogisticsSessionPanel.tsx`
- `Menu-Flow-frontend/app/admin/integracoes/IfoodPanel.tsx`
- `Menu-Flow-frontend/app/admin/integracoes/RappidexPanel.tsx`
- `Menu-Flow-frontend/app/admin/integracoes/page.tsx`
- `Menu-Flow-frontend/app/admin/integracoes/useIntegrationData.ts`
- `Menu-Flow-frontend/app/empresa/pedidos/page.tsx`
- `Menu-Flow-frontend/components/couriers/JobCard.tsx`
- `Menu-Flow-frontend/components/couriers/Logistics.tsx`
- `Menu-Flow-frontend/components/couriers/model.ts`
- `Menu-Flow-frontend/components/dashboard/IfoodOrders.tsx`
- `Menu-Flow-frontend/components/dashboard/OrdersList.tsx`
- `Menu-Flow-frontend/components/empresa/EmpresaShell.tsx`
- `Menu-Flow-frontend/components/empresa/IfoodConnectivityPanel.tsx`
- `Menu-Flow-frontend/components/empresa/IfoodLogisticsStatus.tsx`
- `Menu-Flow-frontend/components/empresa/IfoodWidgetOverlay.tsx`
- `Menu-Flow-frontend/components/empresa/WhatsappHandoffAlert.tsx`
- `Menu-Flow-frontend/lib/order-channels.ts`
