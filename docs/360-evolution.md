# MENU FLOW 360 EVOLUTION — SMART APPS, PERFORMANCE & INTEGRATIONS

**Entrega de engenharia para revisão · 15/12/2026 UTC · sem merge ou publicação em produção**

A [proposta principal #97](https://github.com/WarllesNoletoTech/Menu-Flow/pull/97) parte de `main` em `5046800` e usa a branch `feat/menuflow-360-evolution`. O [PR #96](https://github.com/WarllesNoletoTech/Menu-Flow/pull/96) já estava integrado. A revisão encontrou uma rejeição explícita de código em HTTP 409 que mantinha a tentativa pendente. A correção tem reprodução automatizada.

**Decisão de liberação** — Manter os três PRs em rascunho. Permanecem dois alertas críticos relacionados ao driver do MongoDB, homologações externas e parte do escopo de permissões. Os testes locais e o CI não demonstram homologação comercial.

[Inventário da base](360-inventario.md) · [Arquivos alterados](https://github.com/WarllesNoletoTech/Menu-Flow/pull/97/files) · [Medições e cenários](360-evidencias/metricas.json) · [Backend #7](https://github.com/WarllesNoletoTech/Menu-Flow-backend/pull/7) · [Frontend #3](https://github.com/WarllesNoletoTech/Menu-Flow-frontend/pull/3)

## 1. Diagnóstico e arquitetura

O inventário estático identificou 62 páginas, 63 componentes, 350 declarações de controllers e rotas, 51 modelos, 135 declarações de índices, 33 serviços e guards, 16 arquivos com temporizadores ou consumidores e 166 arquivos de testes. São contagens do código. Não houve acesso às estatísticas de produção do Atlas.

| Área | Situação inicial | Mudança verificável |
| --- | --- | --- |
| Identidade | Permissões de mesas e permissões inferidas por função, com destinos genéricos | Catálogo no servidor, padrões por função, edição auditada, versão de acesso e destino após login |
| Autorização | Listagens operacionais e eventos podiam transportar dados além da necessidade da função | Projeção de pedidos, validação do vínculo e acesso por operação, sinais de atualização para a equipe, filtros de impressão e notificações |
| Logística | Uma resposta explícita de código incorreto em 409 ficava bloqueada como resultado incerto | A tentativa recusada é liberada após o intervalo de segurança. Confirmações ambíguas aguardam conciliação |
| Entregador | Consulta conjunta em cada atualização e bloqueio simultâneo de ações | Consulta limitada à aba, agrupamento de eventos, bloqueio por corrida, sinalização de desconexão |
| PWA | Quatro identidades, instalação da equipe apresentada como exclusiva do garçom | Cinco identidades, ícones e atalhos, cache restrito, tela pública de contingência |
| Publicação | Fontes inicialmente equivalentes, dependências sem lockfile isolado e artefatos rastreados | Arquivos de dependências próprios, builds fora do workspace, comparação por objeto Git |

O monorepo continua reunindo Next.js, NestJS, MongoDB, Socket.IO e os consumidores existentes. As entregas seguem vinculadas ao estabelecimento e ao pedido externo. A interface recebe avisos e recarrega dados autorizados. O cache público do service worker não é uma fila de alterações de negócio. Os módulos extensos de mesas, integração iFood e entregadores ainda concentram muita lógica. O trabalho isolou política de acesso e consultas por aba, sem substituir os módulos contábeis.

## 2. Experiências e permissões

| Experiência | Entrada e comportamento |
| --- | --- |
| Admin | `/admin`, manifesto próprio e verificação manual do estado da API e banco. A escolha entre manual, frota Menu Flow e Rappidex segue exclusiva da administração |
| Lojista | `/empresa/pedidos`, acesso rápido às rotinas e editor de funcionários com busca, agrupamento, resumo e restauração dos padrões disponíveis |
| Funcionários | `/funcionario`, navegação conforme acesso, estoque, pedidos ou mesas por setor. O identificador histórico `/pwa/menu-flow-garcom` foi preservado para não criar instalação duplicada |
| Entregador | `/entregador`, início, livres, minhas, histórico, ganhos, atalhos, alertas e perfil. O entregador continua com política própria |
| Cliente | `/cliente` após login e abertura pública em `/`. Cardápio por slug continua sem instalação obrigatória. Favoritos locais por loja e usuário, repetição de pedido concluído com revisão do catálogo e projeção restrita de acompanhamento |

A repetição não envia pedido automaticamente. Preserva carrinho ou tentativa em andamento, restringe o fluxo a pedidos elegíveis fora de mesa e usa os preços atuais. Favoritos não são sincronizados entre aparelhos. O escopo raiz do cliente atende aos slugs públicos. Escopos de instalação não substituem autenticação. O cache `menu-flow-pwa-v10` limita os recursos armazenados. OneSignal usa o escopo separado `/push/onesignal/`.

### Matriz de acesso padrão

| Função | Destino e acessos iniciais |
| --- | --- |
| Superadministrador | Painel da plataforma, sem delegação de administração, plano ou modalidade logística |
| Lojista | Pedidos e recursos da própria loja, incluindo gestão da equipe |
| Gerente | Visão operacional, mesas do garçom, preparo, impressão, consulta e atualização de pedidos, leitura de estoque |
| Garçom | Mesas, abertura, itens, entrega na mesa, transferência e solicitação de conta |
| Cozinha e bar | Fila do setor, preparo e impressão autorizada. A tela destaca espera prolongada |
| Caixa | Mesas, pagamento, impressão e fechamento, consulta, turno e comprovante. Desconto, suprimento e sangria têm controles próprios |
| Entregador | Corridas elegíveis, etapas, validação, histórico e ganhos próprios. Sem permissões genéricas de funcionário |
| Estoquista | Saldos e estoque mínimo, entradas e saídas autorizadas com identificador de operação |
| Atendente | Consulta e atualização de pedidos, total e forma de pagamento. Cancelamento não integra o padrão |
| Outra função | Sem concessões automáticas para novos cadastros |
| Cliente | Dados, pedidos e endereços da própria conta em sessão independente |

A [política do servidor](../Menu-Flow-backend/src/auth/employee-access.ts) define 23 permissões delegáveis, sendo 12 de mesas e produção, cinco de caixa, quatro de pedidos e duas de estoque. A disponibilidade de mesas e caixa considera as opções de serviço de mesas e aplicativo do garçom. A API rejeita permissões externas à lista. Cargo, acesso e desativação são conferidos pelo servidor. A interface revalida a equipe na reconexão ou retorno à página, reage à expiração e ao logout em outra aba. Sessões de cliente e equipe permanecem separadas.

**Migração** — Novos cadastros e edições de acessos usam `permissionVersion=1`. Contas sem versão usam um adaptador de compatibilidade que preserva direitos anteriores, incluindo acessos implícitos de pedidos. Ele não transforma chaves novas arbitrárias em privilégios. A criação e a revisão registram auditoria em transação. Alterações relevantes invalidam o token com `authVersion`. Não houve regravação em massa. Antes de abrir edição para toda a base, revisar por loja as concessões implícitas e testar a transição com contas legadas. O modelo atual mantém um vínculo por conta e e-mail único.

## 3. Estabilidade de entregas e integrações

O fluxo de código agora identifica uma rejeição explícita mesmo quando o provedor usa 409. O teste reproduziu a falha antes da mudança com a API local, MongoDB real e resposta iFood simulada. O backend remove a tentativa rejeitada, conserva a etapa, impede repasse e controla o intervalo de 30 segundos. O campo usa `aria-invalid` e associa o alerta em vermelho **“Código incorreto! Confira com o cliente e tente novamente.”** A tela permite corrigir o valor. O código digitado não integra as evidências deste relatório.

- Um status genérico de erro não basta para afirmar que o código está errado. Código já validado mantém a espera por conclusão. Limite de tentativas tem mensagem e espera próprias.
- Um HTTP 202 isolado não fecha a corrida. A conciliação exige o vínculo do pedido, o canal correto e evidência temporal compatível com o envio e as etapas. A recuperação de resposta perdida continua mais restritiva em operação real. Não se cria uma confirmação de código fictícia.
- Permanecem os controles de concorrência e as transações de fechamento, capacidade e repasse. O ambiente de teste continua isolado de valores reais. Não houve mudança de fórmula de repasse, mensalidade ou taxa de desenvolvimento.
- Mantidos os modos compartilhado e separado do PDV e Logistics. O webhook compartilhado usa `/integrations/ifood/webhook`. Para aplicativos independentes, Logistics usa `/integrations/ifood/logistics/webhook`. Nenhuma URL ou credencial foi trocada.
- A comparação com o Rappidex em `524940c` foi somente leitura, incluindo o tratamento de `verifyDeliveryCode`. O ciclo de pedido precisa respeitar quem é o responsável logístico. Retirada, logística do iFood e vínculo de corrida existente não devem criar nova corrida em outro sistema. A atribuição de eventos e o escopo de reconhecimento entre sistemas precisam de confirmação externa.
- WhatsApp reconhece novas variações de digitação de cardápio e transferência humana. Os testes cobrem arquivo, link, recusa, pedido de produto e perguntas que não devem disparar transferência. Foram preservados os mecanismos de contexto, histórico, fila e regras de venda.

A documentação de [homologação](https://developer.ifood.com.br/en-US/docs/food/guides/modules/logistics/homologation) e [detalhes de Logistics](https://developer.ifood.com.br/en-US/docs/guides/modules/logistics/details/) retornou HTTP 403 neste ambiente. A avaliação utilizou contratos existentes, o PR #96 e a implementação de referência. Não foram inventados novos endpoints. A conferência da documentação vigente e a execução autorizada com o fornecedor continuam pendentes.

## 4. Resultados medidos

| Indicador | Base ou controle | Revisão | Como foi medido |
| --- | ---: | ---: | --- |
| Leituras para 20 eventos de entrega juntos | 20 | 1 | Chromium, mesmo estímulo sintético e API simulada |
| Botões bloqueados em duas corridas durante um comando | 2 | 1 | Resposta simulada em 1,3 segundo e verificação em 200 ms |
| JS inicial de `/entregador` e `/empresa/entregadores` | 144 kB | 139 kB | Relatório de build Next.js por rota |
| JS inicial de `/admin` | 121 kB | 121 kB | Mesmo build |
| JS inicial de pedidos do cliente, equipe do lojista e mesas | 117 / 124 / 135 kB | 118 / 125 / 136 kB | Cada página aumentou 1 kB |
| Média de bytes de resposta | 18.339 | 284 | Contrato combinado e `view=active` no mesmo backend atualizado |
| Latência p50 na rodada final | 34,08 ms | 32,78 ms | HTTP local, seis requisições simultâneas |
| Latência p95 na rodada final | 55,17 ms | 38,84 ms | Mesmo ensaio |

O ensaio HTTP usa três lojas, seis entregadores, 50 corridas fechadas e 50 lançamentos por pessoa, sem corrida ativa. Foram 36 leituras por variante após aquecimento por rodada, alternando a ordem. As três rodadas de p95 foram 95,20 → 60,51 ms, 60,69 → 49,45 ms e 55,17 → 38,84 ms. O ganho de tamanho depende do histórico e das corridas em aberto. A medição usa JSON sem compressão. Foram verificados loja, identidade, totais e ausência das listas dispensáveis. Esta comparação usa a resposta completa preservada como controle. Não mede latência de produção.

O simulador de WhatsApp cobriu 19 cenários, 4.745 entradas únicas somadas, até 1.000 estabelecimentos ativos e 2.000 clientes ativos. Na execução curta de estresse entraram 6.167 mensagens e saíram 6.167 respostas, com zero mensagens ausentes, execuções duplicadas, divergências entre lojas ou pendências. O p95 foi 2.244 ms. IA, persistência e transporte Meta foram simulados em memória neste ensaio. As suítes de integração e a carga HTTP usaram MongoDB real local. Não foi medido o desempenho de um modelo externo nem realizado ensaio de longa duração.

## 5. Verificação reproduzível

Node 22.24.0, npm 11.19.1, Next.js 15.5.29, NestJS 11.2.3, MongoDB 7.0.24 em replica set local `rs0` e Playwright Core 1.66.0 com Chromium. Os scripts pedidos existem. No projeto, `lint` executa `tsc --noEmit`, portanto não representa uma segunda auditoria independente de estilo.

| Comando ou prova | Resultado local |
| --- | --- |
| `npm ci` | Instalação limpa aprovada |
| `npm run typecheck` e `npm run lint` | Aprovados nos dois workspaces |
| `npm run test --workspace @menu-flow/frontend` | 123 aprovados |
| `npm run test --workspace @menu-flow/backend` | 2.380 aprovados, ante 2.375 na base |
| `node --test Menu-Flow-backend/test/*.offline.cjs scripts/ia360/harness.test.cjs` | 90 aprovados |
| `npm run build` | Next e Nest aprovados. Após o ajuste final de sessão, typecheck, testes e build do frontend foram repetidos |
| `npm ci` e `npm run build` em cada repositório isolado | Ambos aprovados fora dos workspaces |
| `actionlint` 1.7.9 | Workflow validado |
| `npm ci --prefix scripts/evolution --ignore-scripts` e `bash scripts/evolution/verify.sh` | 11 jornadas, carga HTTP, atualização em rajada e contingência offline aprovadas |

**Total local das três suítes automatizadas** — 2.593 aprovados, zero falhas, zero cancelados, zero ignorados ou pendentes. A contagem não inclui os ensaios de navegador e carga. A cobertura dos testes existentes não garante que todas as combinações de plano, aparelho e fornecedor tenham sido exercitadas.

No navegador, os tamanhos foram 360, 390 e 1.280 por 840, além de 375 por 812 no entregador. O roteiro verifica o destino após login, largura da tela, editor de equipe, consulta de saúde, bloqueio por URL, retorno após perda de rede, logout entre abas, repetição de pedido e favorito após recarga. O 401 do gerente é injetado para validar o encerramento da sessão. A revogação no servidor também tem teste integrado. A validação do entregador injeta os eventos e a resposta de código recusado e confere o texto exato, o vínculo acessível com o campo e a classe de erro. A reconexão não reenviou o comando.

| Código recusado, dados simulados | Entregador no laboratório | Caixa no laboratório |
| --- | --- | --- |
| <img src="360-evidencias/retry.png" width="245" alt="Aviso vermelho de código incorreto ao lado do campo"> | <img src="360-evidencias/D00.png" width="245" alt="Painel do entregador com resumo e navegação"> | <img src="360-evidencias/CASHIER.png" width="245" alt="Área de caixa e impressão"> |

Outras capturas locais mostram [estoque](360-evidencias/STOCK.png), [painel do lojista](360-evidencias/company.png), [favoritos](360-evidencias/favorites.png) e [contingência offline](360-evidencias/offline.png). Todos os dados exibidos são fictícios.

### Falhas encontradas durante o desenvolvimento

- A reprodução de 409 falhou na base porque a rejeição confirmada conservava a tentativa pendente. Passou após a correção.
- Três testes de backend com perfis ou eventos simulados e dois testes offline com dependências ausentes falharam durante a adaptação. Os cenários foram atualizados com as novas exigências e reexecutados.
- A primeira instalação offline encontrou erro sintático do worker. A suíte agora compila o script como JavaScript e o navegador confirma a ativação. O teste da página offline passou a verificar a mensagem, a privacidade e a recuperação do conteúdo, pois a página estática não possui manifesto.
- Houve HTTP 429 ao agrupar mais de dez logins em um minuto. O roteiro respeita o intervalo real entre lotes sem desativar a limitação.
- A avaliação separada do Mongoose 9.13.5 gerou 63 erros TypeScript. Essa mudança incompatível não foi aplicada.

### Roteiro técnico

Usar um executor descartável, sem credenciais externas, com replica set local ativo. As onze variáveis `*_TEST_MONGODB_URI` e a inicialização do replica set estão em [validate.yml](../.github/workflows/validate.yml). Elas incluem operações, analytics, taxa de desenvolvimento, endereços, checkout, CRM, visão geral, ferramentas, suporte, WhatsApp e auditoria WhatsApp. Definir `NEXT_PUBLIC_API_URL=http://localhost:3001` antes do build. O [roteiro do navegador](../scripts/evolution/verify.sh) usa Chrome ou Chromium, inicia a API na porta 3001 e o Next na 3202 e cria uma base inédita com prefixo `evolution_lab_`. Não publicar o arquivo temporário de autenticação ou os logs. O roteiro encerra os processos que inicia. Descartar o ambiente de teste ao terminar.

```sh
npm ci
npm run typecheck
npm run lint
npm run test --workspace @menu-flow/frontend
npm run test --workspace @menu-flow/backend
node --test Menu-Flow-backend/test/*.offline.cjs scripts/ia360/harness.test.cjs
npm run build
npm ci --prefix scripts/evolution --ignore-scripts
bash scripts/evolution/verify.sh
node scripts/ia360/load.cjs --dist Menu-Flow-backend/dist --label atualizado --suite full --out /tmp/mf-load.json
node scripts/ia360/stress.cjs --dist Menu-Flow-backend/dist --phase 2 --soak 20 --rate 250 --out /tmp/mf-stress.json
npm audit
```

O GitHub Actions faz a instalação travada e compila cada subárvore isoladamente. A [primeira execução](https://github.com/WarllesNoletoTech/Menu-Flow/actions/runs/49446355532) passou. A [execução com navegador e carga](https://github.com/WarllesNoletoTech/Menu-Flow/actions/runs/49447211848) passou nos três jobs da revisão `0f97c79`. Para o estado de cada nova revisão, consultar os [checks do PR #97](https://github.com/WarllesNoletoTech/Menu-Flow/pull/97/checks).

## 6. Segurança e ambientes

**Bloqueio de segurança** — `npm audit` sinalizou dois pacotes críticos (`mongodb` e `mongoose`, a mesma cadeia de dependências) e três moderados (`@nestjs/cli`, `glob` e `minimatch`) no monorepo e no backend isolado. Frontend e ferramentas de navegador tiveram zero alertas. O driver 6.22.0 continua instalado sob o Mongoose 8.24.13. A aplicação exige URI `mongodb://` com hosts explícitos e agora recusa `MONGODB-OIDC` na URI, inclusive com parâmetros codificados. Não há callback humano OIDC configurado. Essas medidas reduzem a exposição às condições descritas em [GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) e [GHSA-c5cf-gf4q-92vj](https://github.com/advisories/GHSA-c5cf-gf4q-92vj). Os pacotes ainda são sinalizados. Planejar migração compatível do driver, do ODM e da CLI com validação de transações, tipos, filtros, índices e dados legados antes do merge.

| Ambiente | Verificado | Ainda sem evidência |
| --- | --- | --- |
| Heroku | `GET /health` público no host informado respondeu HTTP 200, `status=ok` e `database=ok`. Procfile aponta para `npm run start:prod`. Build local isolado passou | SHA da release ativa, buildpack efetivo, variáveis e workers em produção |
| Vercel | `https://www.menuflowapps.com/` respondeu HTTP 200 com `x-vercel-cache: PRERENDER`. Build isolado passou | A conexão disponível não identificou um projeto associado. Commit ativo, variáveis, aliases e previews automáticos não foram confirmados |
| MongoDB | Replica set local com transações, concorrência e consultas de escopo. A API respondeu ao health check | Configuração, backups, índices materializados e planos de execução no Atlas |
| Integrações | Simulações e testes de contratos, incluindo validação de eventos e regressões | Credenciais, autorizações e funcionamento ponta a ponta com iFood, Rappidex, Meta, IA externa, OneSignal e impressoras físicas |

As respostas públicas descrevem a versão que já estava no ar. Não houve promoção de release, alteração de credencial, escrita em produção ou intervenção em corridas reais.

### Configuração sem segredos

Usar o [.env.example](../.env.example) como referência. A evolução não requer nova credencial de produção. Conferir `MONGODB_URI` com hosts explícitos, TLS, `authSource` e `replicaSet`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CUSTOMER_JWT_EXPIRES_IN`, `PORT`, `FRONTEND_URL` para CORS e WebSocket, `NEXT_PUBLIC_API_URL` no build e `IMAGE_HOSTS`. Confirmar que seed de administrador está desativado e preservar a política existente de automação financeira.

Para logística, conferir `IFOOD_PDV_ENABLED`, `IFOOD_EVENT_MODE`, `IFOOD_CLIENT_ID`, `IFOOD_CLIENT_SECRET`, `IFOOD_HOMOLOGATION_MERCHANT_IDS`, `IFOOD_STANDALONE_MERCHANT_IDS`, `IFOOD_LOGISTICS_ENABLED`, `IFOOD_LOGISTICS_CLIENT_ID`, `IFOOD_LOGISTICS_CLIENT_SECRET`, `RAPPIDEX_API_URL` e `RAPPIDEX_INTEGRATION_SECRET`. Credenciais iguais mantêm o modo compartilhado. Só usar credenciais separadas após autorização e conferência dos vínculos.

Verificar as variáveis `WHATSAPP_*`, `OPENAI_API_KEY`, `ONESIGNAL_APP_ID`, `ONESIGNAL_REST_API_KEY`, `NEXT_PUBLIC_ONESIGNAL_APP_ID` e `NEXT_PUBLIC_ONESIGNAL_SAFARI_WEB_ID` apenas nos ambientes correspondentes. Segredos de servidor não entram no bundle público.

## 7. Sincronização, publicação e reversão

Os repositórios de publicação começaram, respectivamente, em `dbce4c6` e `19bba95`. O backend rastreava 209 arquivos de `node_modules` e um arquivo incremental de build. O frontend também rastreava um arquivo incremental. Foram retirados apenas do índice das branches de revisão. Os lockfiles próprios fixam as dependências quando não existe o workspace raiz.

| Repositório | Commit da proposta | Árvore Git verificada contra a subpasta oficial |
| --- | --- | --- |
| Menu-Flow-backend | `c67fab2` | `b4c88346f9356e2799db7bf84ea0fe4e6a9e122a` |
| Menu-Flow-frontend | `8e4dc99` | `5ddc9e8766afadce4ea2d7a0a3ba3bd6c55b45d6` |

1. Resolver os bloqueios, revisar os commits e exigir sucesso do CI no SHA final do monorepo. Validar as alterações com perfis de homologação antes de aprovar a origem.
2. Com os três clones lado a lado, usar branches de revisão limpas derivadas das respectivas `main`. Exportar `git archive HEAD:Menu-Flow-backend` e `git archive HEAD:Menu-Flow-frontend` a partir do commit aprovado. Revisar inclusões, remoções e qualquer mudança paralela no destino. Nunca copiar `.git`, arquivos de ambiente ou dependências locais.
3. Em cada destino, revisar o diff, fazer commit e validar `npm ci` e `npm run build`. Executar `node scripts/evolution/check-publication.cjs` no monorepo. O comando falha se a árvore divergir ou houver alterações locais pendentes. Repetir após qualquer rebase ou mudança de fonte.
4. Verificar os gatilhos automáticos das branches de publicação. Registrar releases anteriores, backup e plano de recuperação. Publicar primeiro o backend compatível com a consulta combinada. Validar saúde, conexão, sessões, isolamento por loja, filas e ausência de duplicação de consumo.
5. Só depois liberar o frontend contra a API correta. Conferir manifestos e atualização de cache, login, caixa, checkout, notificações, socket e uma entrega controlada. Monitorar recusas, atrasos, corridas presas e reconciliação financeira. Interromper se houver divergência de identidade, valor ou etapa.

| Fase | Aceite e regressões | Reversão |
| --- | --- | --- |
| A · Estabilidade | Código incorreto liberado para correção, 202 sem conclusão artificial, reconciliação sem repasse duplicado, builds reproduzíveis | Interromper reenvios, conservar tentativas e eventos e reconciliar com fonte oficial. Reverter apenas o módulo afetado mantendo a correção do #96 |
| B · Acessos | Rotas e operações negadas após revogação, auditoria confirmada, revisão dos legados por loja | Pausar edições. Manter servidor que reconheça a versão 1. Restaurar concessões anteriores por mudança auditada e invalidar sessões. Um backend antigo pode reabrir privilégios implícitos |
| C · Aplicativos | Validar as cinco instalações e links por aparelho, sessão e troca de conta | Restaurar frontend compatível e publicar nova versão do cache mantendo identificadores |
| D · Desempenho | Reproduzir medição por aba, conferir reconexão sem reenvio e ausência de bloqueio global | Voltar à consulta combinada compatível e comparar indicadores |
| E · Integrações | Eventos duplicados e fora de ordem, homologação externa por canal, conciliação de entrega e valor | Retornar à configuração previamente aprovada com um consumidor por fluxo. Preservar registros e evitar repetição cega de comandos |

Em uma reversão geral, retornar o frontend à última versão compatível antes de trocar o servidor. Não apagar eventos, saldos, concessões ou pedidos. Não retornar a um servidor que ignore restrições já aplicadas.

## 8. Pendências reais

- A delegação cobre a operação de mesas, produção, caixa, pedidos e estoque. WhatsApp, CRM, cardápio administrativo, marketing, gestão de entregadores, relatórios, exportações, financeiro e configurações ainda não têm a matriz completa de permissões individuais solicitada. Foram preservados os limites de acesso do lojista e da plataforma.
- Continua pendente a seleção de contexto para múltiplos vínculos legítimos. Os perfis atuais não representam esse caso. Não foi criado um segundo tipo de administrador.
- Falta validar em dispositivos físicos a instalação e atualização dos cinco PWAs, os conflitos de escopo em iOS e Android, o recebimento real de push, a impressão e a experiência em redes móveis. O navegador usou tamanhos de tela simulados.
- Ainda é preciso homologar os ciclos reais do PDV, Widget e Logistics, inclusive reconhecimento de eventos compartilhados, mudanças de modalidade em pedidos sem responsável e recuperação após falha externa. Não houve certificação de entrega em produção.
- A revisão de desempenho concentrou-se nas consultas de entregas, nos eventos e no acesso operacional. Permanecem a análise de consultas lentas com dados representativos do Atlas, Web Vitals em campo, carga prolongada e a revisão visual completa dos demais módulos.

## 9. Arquivos da mudança

A lista a seguir identifica as alterações no monorepo em relação a `5046800`. Os PRs de publicação incluem também a retirada dos artefatos gerados mencionados acima.


<details>
<summary>Backend · 37 arquivos</summary>

- [Menu-Flow-backend/.gitignore](../Menu-Flow-backend/.gitignore)
- [Menu-Flow-backend/package-lock.json](../Menu-Flow-backend/package-lock.json)
- [Menu-Flow-backend/package.json](../Menu-Flow-backend/package.json)
- [Menu-Flow-backend/src/auth/auth.service.ts](../Menu-Flow-backend/src/auth/auth.service.ts)
- [Menu-Flow-backend/src/auth/employee-access.ts](../Menu-Flow-backend/src/auth/employee-access.ts)
- [Menu-Flow-backend/src/auth/jwt.guard.ts](../Menu-Flow-backend/src/auth/jwt.guard.ts)
- [Menu-Flow-backend/src/cash-register/cash-register.service.ts](../Menu-Flow-backend/src/cash-register/cash-register.service.ts)
- [Menu-Flow-backend/src/common/mongo-uri-security.ts](../Menu-Flow-backend/src/common/mongo-uri-security.ts)
- [Menu-Flow-backend/src/common/schemas.ts](../Menu-Flow-backend/src/common/schemas.ts)
- [Menu-Flow-backend/src/couriers/courier.controller.ts](../Menu-Flow-backend/src/couriers/courier.controller.ts)
- [Menu-Flow-backend/src/couriers/courier.service.ts](../Menu-Flow-backend/src/couriers/courier.service.ts)
- [Menu-Flow-backend/src/merchant-tools/merchant-tools.controller.ts](../Menu-Flow-backend/src/merchant-tools/merchant-tools.controller.ts)
- [Menu-Flow-backend/src/notifications/notifications.service.ts](../Menu-Flow-backend/src/notifications/notifications.service.ts)
- [Menu-Flow-backend/src/orders/orders.controller.ts](../Menu-Flow-backend/src/orders/orders.controller.ts)
- [Menu-Flow-backend/src/orders/orders.gateway.ts](../Menu-Flow-backend/src/orders/orders.gateway.ts)
- [Menu-Flow-backend/src/orders/orders.service.ts](../Menu-Flow-backend/src/orders/orders.service.ts)
- [Menu-Flow-backend/src/printer/printer.service.ts](../Menu-Flow-backend/src/printer/printer.service.ts)
- [Menu-Flow-backend/src/restaurants/ifood-logistics-operational-policy.ts](../Menu-Flow-backend/src/restaurants/ifood-logistics-operational-policy.ts)
- [Menu-Flow-backend/src/restaurants/ifood-logistics-trial-policy.ts](../Menu-Flow-backend/src/restaurants/ifood-logistics-trial-policy.ts)
- [Menu-Flow-backend/src/restaurants/ifood-logistics-trial.ts](../Menu-Flow-backend/src/restaurants/ifood-logistics-trial.ts)
- [Menu-Flow-backend/src/restaurants/restaurants.controller.ts](../Menu-Flow-backend/src/restaurants/restaurants.controller.ts)
- [Menu-Flow-backend/src/restaurants/restaurants.service.ts](../Menu-Flow-backend/src/restaurants/restaurants.service.ts)
- [Menu-Flow-backend/src/tables/tables.service.ts](../Menu-Flow-backend/src/tables/tables.service.ts)
- [Menu-Flow-backend/src/users/users.controller.ts](../Menu-Flow-backend/src/users/users.controller.ts)
- [Menu-Flow-backend/src/whatsapp/whatsapp-language.ts](../Menu-Flow-backend/src/whatsapp/whatsapp-language.ts)
- [Menu-Flow-backend/src/whatsapp/whatsapp.logic.ts](../Menu-Flow-backend/src/whatsapp/whatsapp.logic.ts)
- [Menu-Flow-backend/test/couriers.test.js](../Menu-Flow-backend/test/couriers.test.js)
- [Menu-Flow-backend/test/customer-checkout.integration.test.js](../Menu-Flow-backend/test/customer-checkout.integration.test.js)
- [Menu-Flow-backend/test/employee-access.test.js](../Menu-Flow-backend/test/employee-access.test.js)
- [Menu-Flow-backend/test/high-priority-regression.offline.cjs](../Menu-Flow-backend/test/high-priority-regression.offline.cjs)
- [Menu-Flow-backend/test/ifood-logistics-intake.integration.test.js](../Menu-Flow-backend/test/ifood-logistics-intake.integration.test.js)
- [Menu-Flow-backend/test/ifood-logistics-operational.test.js](../Menu-Flow-backend/test/ifood-logistics-operational.test.js)
- [Menu-Flow-backend/test/merchant-tools.integration.test.js](../Menu-Flow-backend/test/merchant-tools.integration.test.js)
- [Menu-Flow-backend/test/order-identity.test.js](../Menu-Flow-backend/test/order-identity.test.js)
- [Menu-Flow-backend/test/orders-gateway-security.test.js](../Menu-Flow-backend/test/orders-gateway-security.test.js)
- [Menu-Flow-backend/test/phase1-config.offline.cjs](../Menu-Flow-backend/test/phase1-config.offline.cjs)
- [Menu-Flow-backend/test/whatsapp-human.test.js](../Menu-Flow-backend/test/whatsapp-human.test.js)

</details>

<details>
<summary>Frontend · 45 arquivos</summary>

- [Menu-Flow-frontend/.gitignore](../Menu-Flow-frontend/.gitignore)
- [Menu-Flow-frontend/app/admin/layout.tsx](../Menu-Flow-frontend/app/admin/layout.tsx)
- [Menu-Flow-frontend/app/admin/page.tsx](../Menu-Flow-frontend/app/admin/page.tsx)
- [Menu-Flow-frontend/app/cliente/layout.tsx](../Menu-Flow-frontend/app/cliente/layout.tsx)
- [Menu-Flow-frontend/app/cliente/pedidos/page.tsx](../Menu-Flow-frontend/app/cliente/pedidos/page.tsx)
- [Menu-Flow-frontend/app/empresa/funcionarios/page.tsx](../Menu-Flow-frontend/app/empresa/funcionarios/page.tsx)
- [Menu-Flow-frontend/app/empresa/instalar-app/page.tsx](../Menu-Flow-frontend/app/empresa/instalar-app/page.tsx)
- [Menu-Flow-frontend/app/empresa/page.tsx](../Menu-Flow-frontend/app/empresa/page.tsx)
- [Menu-Flow-frontend/app/funcionario/estoque/page.tsx](../Menu-Flow-frontend/app/funcionario/estoque/page.tsx)
- [Menu-Flow-frontend/app/funcionario/instalar-app/page.tsx](../Menu-Flow-frontend/app/funcionario/instalar-app/page.tsx)
- [Menu-Flow-frontend/app/funcionario/layout.tsx](../Menu-Flow-frontend/app/funcionario/layout.tsx)
- [Menu-Flow-frontend/app/funcionario/page.tsx](../Menu-Flow-frontend/app/funcionario/page.tsx)
- [Menu-Flow-frontend/app/login/page.tsx](../Menu-Flow-frontend/app/login/page.tsx)
- [Menu-Flow-frontend/components/AuthProvider.tsx](../Menu-Flow-frontend/components/AuthProvider.tsx)
- [Menu-Flow-frontend/components/auth/UserMenu.tsx](../Menu-Flow-frontend/components/auth/UserMenu.tsx)
- [Menu-Flow-frontend/components/couriers/IfoodLogisticsTrial.tsx](../Menu-Flow-frontend/components/couriers/IfoodLogisticsTrial.tsx)
- [Menu-Flow-frontend/components/couriers/JobCard.tsx](../Menu-Flow-frontend/components/couriers/JobCard.tsx)
- [Menu-Flow-frontend/components/couriers/Workspace.tsx](../Menu-Flow-frontend/components/couriers/Workspace.tsx)
- [Menu-Flow-frontend/components/couriers/model.ts](../Menu-Flow-frontend/components/couriers/model.ts)
- [Menu-Flow-frontend/components/dashboard/DashboardShell.tsx](../Menu-Flow-frontend/components/dashboard/DashboardShell.tsx)
- [Menu-Flow-frontend/components/dashboard/OrdersList.tsx](../Menu-Flow-frontend/components/dashboard/OrdersList.tsx)
- [Menu-Flow-frontend/components/dashboard/RoleGuard.tsx](../Menu-Flow-frontend/components/dashboard/RoleGuard.tsx)
- [Menu-Flow-frontend/components/dashboard/config.ts](../Menu-Flow-frontend/components/dashboard/config.ts)
- [Menu-Flow-frontend/components/empresa/EmpresaShell.tsx](../Menu-Flow-frontend/components/empresa/EmpresaShell.tsx)
- [Menu-Flow-frontend/components/empresa/PermissionEditor.tsx](../Menu-Flow-frontend/components/empresa/PermissionEditor.tsx)
- [Menu-Flow-frontend/components/empresa/types.ts](../Menu-Flow-frontend/components/empresa/types.ts)
- [Menu-Flow-frontend/components/menu.tsx](../Menu-Flow-frontend/components/menu.tsx)
- [Menu-Flow-frontend/components/pwa/PwaInstallContext.tsx](../Menu-Flow-frontend/components/pwa/PwaInstallContext.tsx)
- [Menu-Flow-frontend/components/pwa/PwaInstallPrompt.tsx](../Menu-Flow-frontend/components/pwa/PwaInstallPrompt.tsx)
- [Menu-Flow-frontend/components/tables/TablesWorkspace.tsx](../Menu-Flow-frontend/components/tables/TablesWorkspace.tsx)
- [Menu-Flow-frontend/lib/auth.ts](../Menu-Flow-frontend/lib/auth.ts)
- [Menu-Flow-frontend/lib/authenticated-request.ts](../Menu-Flow-frontend/lib/authenticated-request.ts)
- [Menu-Flow-frontend/lib/notifications.ts](../Menu-Flow-frontend/lib/notifications.ts)
- [Menu-Flow-frontend/next.config.ts](../Menu-Flow-frontend/next.config.ts)
- [Menu-Flow-frontend/package-lock.json](../Menu-Flow-frontend/package-lock.json)
- [Menu-Flow-frontend/package.json](../Menu-Flow-frontend/package.json)
- [Menu-Flow-frontend/public/manifest-admin.webmanifest](../Menu-Flow-frontend/public/manifest-admin.webmanifest)
- [Menu-Flow-frontend/public/manifest-entregador.webmanifest](../Menu-Flow-frontend/public/manifest-entregador.webmanifest)
- [Menu-Flow-frontend/public/manifest-garcom.webmanifest](../Menu-Flow-frontend/public/manifest-garcom.webmanifest)
- [Menu-Flow-frontend/public/manifest-lojista.webmanifest](../Menu-Flow-frontend/public/manifest-lojista.webmanifest)
- [Menu-Flow-frontend/public/manifest.webmanifest](../Menu-Flow-frontend/public/manifest.webmanifest)
- [Menu-Flow-frontend/public/sw.js](../Menu-Flow-frontend/public/sw.js)
- [Menu-Flow-frontend/test/apps.test.js](../Menu-Flow-frontend/test/apps.test.js)
- [Menu-Flow-frontend/test/authenticated-request.test.js](../Menu-Flow-frontend/test/authenticated-request.test.js)
- [Menu-Flow-frontend/test/employee-access.test.js](../Menu-Flow-frontend/test/employee-access.test.js)

</details>

<details>
<summary>CI, scripts e documentação · 20 arquivos</summary>

- [.github/workflows/validate.yml](../.github/workflows/validate.yml)
- [docs/360-evidencias/CASHIER.png](../docs/360-evidencias/CASHIER.png)
- [docs/360-evidencias/D00.png](../docs/360-evidencias/D00.png)
- [docs/360-evidencias/STOCK.png](../docs/360-evidencias/STOCK.png)
- [docs/360-evidencias/company.png](../docs/360-evidencias/company.png)
- [docs/360-evidencias/favorites.png](../docs/360-evidencias/favorites.png)
- [docs/360-evidencias/metricas.json](../docs/360-evidencias/metricas.json)
- [docs/360-evidencias/offline.png](../docs/360-evidencias/offline.png)
- [docs/360-evidencias/retry.png](../docs/360-evidencias/retry.png)
- [docs/360-evolution.md](../docs/360-evolution.md)
- [docs/360-inventario.md](../docs/360-inventario.md)
- [package-lock.json](../package-lock.json)
- [scripts/evolution/check-publication.cjs](../scripts/evolution/check-publication.cjs)
- [scripts/evolution/check.cjs](../scripts/evolution/check.cjs)
- [scripts/evolution/driver.cjs](../scripts/evolution/driver.cjs)
- [scripts/evolution/package-lock.json](../scripts/evolution/package-lock.json)
- [scripts/evolution/package.json](../scripts/evolution/package.json)
- [scripts/evolution/seed.cjs](../scripts/evolution/seed.cjs)
- [scripts/evolution/traffic.cjs](../scripts/evolution/traffic.cjs)
- [scripts/evolution/verify.sh](../scripts/evolution/verify.sh)

</details>
