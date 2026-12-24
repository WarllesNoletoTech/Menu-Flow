# Auditoria de preparação comercial do Menu Flow

Base `86bd27e` da branch `main` e revisão do contrato do Rappidex Express em `8bdaac1`. A revisão usa a auditoria 360° anterior para distinguir correções já entregues dos problemas ainda presentes. A validação desta revisão usa dados sintéticos, um replica set local e transportes de teste. [Auditoria anterior](auditoria-menu-flow-360/README.md)

A seção [Acompanhamento da fila e do MongoDB](#acompanhamento-da-fila-e-do-mongodb) registra a migração concluída e repete a medição depois da PR #113.

## Fluxos e controles inspecionados

| Fluxo | Caminho no monorepo | Controle verificado no código |
| --- | --- | --- |
| Identidade e permissões | `auth`, `common/roles.guard`, `common/tenant.guard`, `users`, `orders.gateway` | Escopo de loja, sessão revogável, papéis de operação e associação do socket à loja. |
| Cardápio, checkout e acompanhamento | `catalog`, `public-restaurants`, `components/menu.tsx`, `orders`, `customers` | Catálogo por loja, cotação recalculada no servidor, adicionais e snapshot, confirmação com chave de idempotência, consulta do pedido por token. |
| WhatsApp e IA | `whatsapp.controller`, `whatsapp.service`, `whatsapp-ai.service`, `whatsapp-learning`, `orders` | Validação da assinatura no corpo original, vínculo por Phone Number ID e WABA quando cadastrado, fila persistente e reserva por loja, carrinho e memória por conversa, revisão de preço e criação transacional do pedido. |
| iFood PDV e Events | `ifood-webhook`, `ifood-orders`, `ifood-envelope` | Persistência antes do ACK, identidade de evento por merchant, projeção condicional de status e tratamento de devolução de lote. |
| iFood Logistics e Rappidex | `ifood-logistics-*`, `ifood-rappidex`, `integrations/rappidex*`, `couriers` | Responsabilidade por pedido, somente entrega `MERCHANT` nas rotas próprias do iFood, bloqueio diante de vínculo incerto, estado de corrida persistente e reconciliação de atualização externa. |
| iFood Merchant e Catalog | `ifood-management`, central iFood do lojista e do administrador | Validação conjunta de loja, merchant e aplicativo. Operações de agenda e catálogo remoto seguem o vínculo da integração. |
| Operação interna | `tables`, `cash-register`, `printer`, `couriers`, `support`, painéis e PWA | Comandas, pagamentos e caixa têm controles no backend. Entregas, permissões e identificação de dispositivos são checadas antes das ações. |
| Financeiro e notificações | `billing`, `development-fee`, `admin-analytics`, `notifications` | Pix de cobrança, registros administrativos, taxas, relatórios, agendamento e geração de PDF. A baixa de fatura mensal é administrativa. |

## Achados e correções

| Prioridade | Achado e impacto | Alteração |
| --- | --- | --- |
| P1 | Uma consulta ou um ACK com falha no polling compartilhado interrompia os lotes seguintes de PDV e Logistics. As lojas seguintes já tinham sido reservadas para aquela rodada. | `restaurants/ifood-webhook.ts` registra a falha por lote, preserva a possibilidade de reentrega dos eventos e continua a rodada. Os dois modos de falha têm casos de regressão. |
| P1 | Alterar ou excluir uma fatura mensal e gravar sua auditoria eram escritas independentes. Uma falha deixava o estado financeiro divergente do histórico. Repetir uma baixa também sobrescrevia data e responsável. | `billing/billing.service.ts` une escrita e auditoria em uma transação. Repetir o estado atual preserva os dados da primeira baixa. A regressão verifica rollback, duas baixas concorrentes e a trilha de exclusão no MongoDB. |
| P2 | Um recibo de entrega ou leitura podia atualizar uma saída incerta do WhatsApp, deixando visível o erro antigo. | `whatsapp/whatsapp.service.ts` restringe recibos a saídas da loja vinculada. Quando o provedor confirma o envio, entrega ou leitura, limpa o erro anterior e preserva a progressão do status. |
| P2 | O cardápio podia continuar consultando após desmontagem e iniciar consultas de horário simultâneas sob rede lenta. | `components/menu.tsx` cancela as leituras na saída, compartilha consultas em andamento e aplica a atualização à loja esperada. |
| P2 | A CLI do Nest instalada trazia versões vulneráveis de `glob` e `minimatch`. | Os lockfiles do monorepo e do backend resolvem versões corrigidas com a mesma versão da CLI. |
| P1, escalabilidade | Na revisão, o lote de 500 lojas drenou 999 entradas com P95 de resposta de 227,54 s. A espera ocorreu principalmente na fila. | Acompanhar atraso e vazão por loja. A ampliação do piloto depende de medições sustentadas com várias instâncias do backend e latência real dos provedores. |
| P0, dependência | O `npm audit` sinaliza o driver `mongodb` 6.x e o Mongoose que o carrega. O backend exige URI `mongodb://` com hosts explícitos e recusa `MONGODB-OIDC`. | Mongoose atualizado dentro da série 8. O ensaio com Mongoose 9 e driver 7.9.1 zerou o alerta e revelou incompatibilidades de compilação nos filtros tipados da aplicação. A migração continua pendente para revisão dedicada. [SRV](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) · [OIDC](https://github.com/advisories/GHSA-c5cf-gf4q-92vj) |

## Integrações e validação externa

- **Meta e OpenAI.** O replay e a concorrência usam a fila da aplicação e dados sintéticos. O teste de checkout conversacional verifica duas lojas, o mesmo número de cliente, nomes de produtos iguais, complementos distintos e valores de R$ 85,00 e R$ 30,00 para pizzaria e açaiteria. Antes de abrir a operação, validar o onboarding de números autorizados, permissões do aplicativo, renovação conforme o tipo de token, janela de 24 horas, templates, áudio com consentimento e contabilização de chamadas e transcrições. Uma avaliação de qualidade linguística com o modelo escolhido e o catálogo real é necessária para cada nicho do piloto.
- **iFood.** A consulta aos guias oficiais de Events, Logistics, Merchant e Catalog retornou HTTP 403 no ambiente de revisão. O código e os contratos registrados no repositório orientaram a análise. Conferir as permissões do Developer Portal e homologar com merchants de teste. Testar aceite, preparo, pronto, cancelamento, avanço fora de ordem, conciliação de pedidos, código de entrega, troca de entregador, pausas, horários no fuso da loja e edição de catálogo pelo Portal do Parceiro. [Guias iFood](https://developer.ifood.com.br/pt-BR/docs/food/guides/modules/merchant/introduction)
- **Rappidex Express.** No repositório complementar, conferi criação idempotente por pedido e loja, reserva de roteamento, conciliação de corrida iFood existente, liberação, cancelamento e callback de status. O provedor precisa ser homologado com as três combinações de entrega, incluindo a proteção contra segunda corrida, confirmação de código e repasse. [Revisão do contrato Rappidex](https://github.com/WarllesNoletoTech/rappidex-express-main/tree/8bdaac1/rappidexexpress-back/src/menuflow-integration)
- **Financeiro.** O checkout oferece os meios cadastrados pelo estabelecimento e o faturamento tem baixa administrativa. A busca por integração ativa do Mercado Pago no monorepo não encontrou implementação. A reconciliação automática ainda pode recriar uma competência elegível após exclusão física. Para manter a decisão de dispensar o valor, o fluxo administrativo oferece cancelamento e isenção com histórico. A liquidação em banco, OneSignal e a confirmação da impressora física exigem validação com as integrações e dispositivos configurados.

| Configuração de entrega | Roteamento esperado na homologação |
| --- | --- |
| Entrega sob responsabilidade do iFood | O iFood controla a entrega. Rappidex e frota do Menu Flow ficam sem corrida. |
| Entrega do estabelecimento com vínculo Rappidex habilitado | Rappidex controla a corrida. Para pedidos importados pelo iFood, o Menu Flow reconcilia o vínculo existente. |
| Entrega do estabelecimento com Rappidex desabilitado ou vínculo ausente segundo o parceiro | O Menu Flow segue a configuração da loja após confirmar a elegibilidade local. Em caso de consulta inconclusiva, o sistema conserva a pendência para reconciliação. |

## Validação automatizada

| Verificação | Resultado |
| --- | --- |
| TypeScript e lint | Aprovados nos dois workspaces pelo GitHub Actions. |
| Backend com MongoDB 7 em replica set | 2.422 aprovados, incluindo casos de integração, concorrência, isolamento e transações. |
| Frontend | 161 aprovados. |
| Regressões offline e simulador IA360 | 90 aprovadas. |
| Builds | API e frontend aprovados juntos e em árvores isoladas, com os respectivos lockfiles. |
| Chrome em CI | Fluxos de administração, lojista, estoque, atendimento, cozinha, bar, caixa, garçom, gerente, cliente e entregador aprovados. Navegação revisada em 360, 768 e 1.440 px. |
| Revisão local focada | 45 casos aprovados com MongoDB 7.0.50, incluindo falhas simuladas de iFood, recibos de entrega, auditoria financeira e pedidos simultâneos entre lojas. |
| `npm audit` | A referência tinha cinco ocorrências, três moderadas e duas críticas. A revisão ficou com duas críticas, registradas pelo `mongodb` e propagadas para o `mongoose`. O ensaio com `--omit=dev` retorna as mesmas duas ocorrências. |

A referência `86bd27e` e a revisão `cdbb0b3` passaram no GitHub Actions. As execuções de CI não registraram testes pulados na revisão. Na referência, nove fluxos de checkout em Chromium local com API simulada também passaram, incluindo reenvio de compra, revisão de cotação, QR e troca de sessão. [CI da referência](https://github.com/WarllesNoletoTech/Menu-Flow/actions/runs/50232843063) · [CI da revisão](https://github.com/WarllesNoletoTech/Menu-Flow/actions/runs/51393304565)

## Carga concorrente por estabelecimento

O ensaio submete uma a três mensagens simultâneas por loja em lotes de 10, 50, 100 e 500 lojas distintas. Números de clientes se repetem entre lojas. Uma instância da aplicação usa a fila real, o agendador padrão e o MongoDB 7.0.50 local. O transporte da Meta e a decisão da IA são simulados com esperas de 10 e 25 ms. A checagem cruza cada mensagem com a conversa, a loja e o destinatário. O ensaio de fila não cria pedidos. Os testes de checkout cobrem essa persistência separadamente.

Use um replica set descartável em loopback. Compile a versão desejada e execute o mesmo roteiro em cada revisão.

```sh
npm ci
npm run build --workspace @menu-flow/backend
MONGOD_BINARY=/caminho/para/mongod AUDIT_OUT=./resultado-carga.json \
  node scripts/phase1/with-local-mongo.cjs node scripts/latency/audit-360.cjs --tenant-scale
```

O atraso de fila vai da submissão da entrada ao início do tratamento pela IA simulada. A latência de resposta vai da submissão à aceitação pelo transporte simulado. O relógio começa após a criação das lojas e exclui a limpeza. A taxa de resposta divide as respostas aceitas pelo tempo da janela. O RSS e a CPU medem o processo Node, incluindo as verificações de integridade. Um prazo esgotado registra a fila remanescente e os percentis das respostas já observadas. O custo externo observado foi R$ 0,00. A projeção comercial ainda exige volume de tokens de entrada e saída, minutos de áudio e as tarifas aplicáveis ao modelo e à conta Meta.

### Resultados

| Versão | Lojas | Entradas salvas | Respostas | Pendentes | Erros e falhas | Respostas/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Referência | 10 | 19 | 19 | 0 | 0 | 0,72 |
| Referência | 50 | 99 | 99 | 0 | 0 | 0,88 |
| Referência | 100 | 199 | 199 | 0 | 0 | 2,13 |
| Referência | 500 | 999 | 999 | 0 | 0 | 4,11 |
| PR | 10 | 19 | 19 | 0 | 0 | 0,72 |
| PR | 50 | 99 | 99 | 0 | 0 | 1,26 |
| PR | 100 | 199 | 199 | 0 | 0 | 4,23 |
| PR | 500 | 999 | 999 | 0 | 0 | 4,27 |

| Versão | Lojas | Fila P95 (s) | Resposta P50 / P95 / P99 (s) | RSS máximo (MiB) | CPU Node (s) | Duração (s) |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| Referência | 10 | 24,39 | 17,59 / 26,31 / 26,31 | 126,9 | 7,81 | 26,38 |
| Referência | 50 | 107,03 | 48,01 / 108,83 / 112,31 | 161,25 | 30,56 | 113,08 |
| Referência | 100 | 91,53 | 68,17 / 91,85 / 93,44 | 174,39 | 38,69 | 93,57 |
| Referência | 500 | 232,33 | 130,15 / 232,88 / 240,71 | 311,52 | 180,98 | 242,79 |
| PR | 10 | 24,83 | 17,74 / 26,25 / 26,25 | 132,27 | 10,23 | 26,29 |
| PR | 50 | 77,19 | 62,84 / 78,32 / 78,76 | 148,1 | 31,89 | 78,84 |
| PR | 100 | 44,84 | 25,83 / 45,35 / 46,98 | 176,48 | 35,72 | 47,03 |
| PR | 500 | 227,12 | 133,33 / 227,54 / 232,79 | 296,19 | 180,35 | 233,86 |

Os ensaios passaram pelas checagens de loja, conversa e ausência de respostas duplicadas. As execuções compartilharam a máquina com outros processos de validação. As medidas descrevem lotes curtos em uma instância. Atribuir as diferenças às correções exige um ensaio isolado e repetido. Estimar a capacidade comercial exige medir a fila em várias instâncias com tráfego sustentado e latência real dos provedores.

## Checklist para piloto

- [ ] Validar versão de MongoDB compatível com produção, transações, índices únicos, retenção, backup e restauração no Atlas. Planejar a migração do driver e confirmar nos processos a política de URI já aplicada.
- [ ] Conferir CORS, variáveis por ambiente, contas de menor privilégio e logs de eventos críticos sem conteúdo de conversa nem segredos.
- [ ] Validar o Gerenciador da Meta, a conta OpenAI, as lojas de homologação iFood e o vínculo Rappidex com credenciais próprias de teste. Confirmar rastreabilidade do pedido e da corrida até a baixa.
- [ ] Exercitar recuperação de acesso, suporte humano, Safari e Android reais, acessibilidade com tecnologia assistiva, notificações push, impressão e conciliação financeira.
- [ ] Medir várias réplicas do backend. Monitorar idade da mensagem mais antiga, P95/P99 de filas, capacidade do pool MongoDB, erros por provedor e orçamento da IA.
- [ ] Após revisão humana, publicar em etapas. Acompanhar faturas e auditoria pendentes, `ifood.shared_poll.batch_failed` e mensagens WhatsApp com envio incerto. Em caso de regressão, pausar o canal afetado e reconciliar as operações em trânsito antes de reenviar ou reverter.

## Parecer

A expansão comercial geral permanece pendente da homologação externa, da migração do driver e de medições prolongadas em várias instâncias. O piloto controlado deve usar lojas de teste até comprovar a confirmação de pedidos, corrida única, códigos obrigatórios e conciliação de ponta a ponta.

## Acompanhamento da fila e do MongoDB

A PR #114 parte de `cf6bd74`, que incorpora a PR #113. O backend agora usa Mongoose 9.13.6 e MongoDB Node.js Driver 7.9.1. A atualização adapta os filtros ao `QueryFilter`, mantém a leitura de registros legados e habilita explicitamente o update por pipeline usado nas configurações de estoque. Os contratos de conexão existentes, com hosts explícitos e autenticação sem OIDC, continuam válidos. A atualização do código roda sem conversão de documentos ou execução de backfills. O `npm audit` do monorepo, do backend isolado e das dependências de produção retornou zero ocorrências. [Guia da migração do Mongoose](https://mongoosejs.com/docs/migrating_to_9.html)

A fila passa a consultar, em uma única leitura por conversa, a primeira mensagem e as candidatas de cada prioridade. O MongoDB usa o filtro por estabelecimento, conversa e estado pendente. A ordem de atendimento mantém os controles urgentes, as respostas manuais e a recuperação do turno interrompido. As reservas de processamento e os limites de concorrência continuam aplicados.

O novo ensaio compara `cf6bd74` e a PR #114 em sequência, no mesmo computador. Usa Node.js 22.24.0, MongoDB 7.0.50 com replica set local descartável, três lojas em processamento por instância e quatro conversas simultâneas por loja. O roteiro envia 999 mensagens para 500 lojas e valida a correspondência entre mensagens, conversas e destinatários. A IA e a Meta usam os mesmos simuladores da primeira auditoria.

```sh
npm ci
npm run build --workspace @menu-flow/backend
MONGOD_BINARY=/caminho/para/mongod AUDIT_OUT=./resultado-500-lojas.json \
  node scripts/phase1/with-local-mongo.cjs node scripts/latency/audit-360.cjs --tenant-scale=500
```

| Lote de 500 lojas | Entradas | Respostas | Pendentes | P95 da fila | P95 da resposta | Duração | Comandos `find` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `main` em `cf6bd74`, nova medição | 999 | 999 | 0 | 116,62 s | 116,82 s | 121,90 s | 31.551 |
| PR #114, versão revisada | 999 | 999 | 0 | 96,38 s | 96,66 s | 103,09 s | 20.538 |

A revisão reduziu o P95 de resposta em 17,3% e o número de comandos `find` em 34,9% em relação à nova medição de referência. O total de comandos MongoDB passou de 52.118 para 43.918 e a vazão subiu de 8,20 para 9,69 respostas por segundo. Ambos os lotes passaram nas verificações de isolamento e duplicidade e encerraram com zero erros, falhas ou envios incertos. O P95 de 227,54 s da auditoria original fica registrado acima como histórico de um ensaio em condições diferentes. A latência comercial ainda precisa ser medida com carga sustentada e provedores reais.

O painel sincronizado no frontend cancela consultas antigas ao trocar de conversa ou sair da tela. As cópias de publicação estão nas PRs do [backend](https://github.com/WarllesNoletoTech/Menu-Flow-backend/pull/9) e do [frontend](https://github.com/WarllesNoletoTech/Menu-Flow-frontend/pull/5).

## Redução adicional da espera na fila

O agendador passa a processar até 12 lojas por instância por padrão. Configurações explícitas de `WHATSAPP_QUEUE_TENANTS`, como `3`, continuam válidas. A mudança evita reconsultar conversas adiadas quando outra loja libera uma vaga e reduz leituras e escritas repetidas no MongoDB. As verificações de reserva, cancelamento e atendimento humano antes do envio continuam em vigor. O limite padrão de quatro conversas por loja e os limites da Meta permanecem os mesmos.

O novo ensaio repetiu o lote de 999 mensagens simultâneas para 500 lojas na mesma máquina com Node.js 22.24.0, MongoDB 7.0.50 descartável e os mesmos simuladores de IA e Meta. A referência comparável é `e3b9938`, que incorpora a PR #114. A medição de 96,66 s acima pertence à rodada anterior, sob outra carga na máquina.

| Versão | Lojas simultâneas | P95 da fila | P95 da resposta | P99 da resposta | Duração | Respostas/s | Comandos MongoDB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `e3b9938` | 3 | 31,38 s | 31,54 s | 32,69 s | 32,99 s | 30,28 | 41.842 |
| Revisão, novo padrão | 12 | 24,84 s | 25,06 s | 25,86 s | 25,93 s | 38,53 | 35.245 |
| Revisão, configuração explícita | 3 | 32,79 s | 32,87 s | 34,17 s | 34,58 s | 28,89 | 36.751 |

Com o novo padrão, o P95 de resposta caiu 20,6% e o total de comandos MongoDB caiu 15,8% frente à referência da rodada. Com três vagas, houve menos comandos ao banco, mas o P95 subiu neste ensaio. Cada execução confirmou as 999 respostas, sem pendências, erros, falhas, envios incertos, duplicatas ou cruzamento entre lojas. Os dados medem um lote em uma instância com provedores simulados.

```sh
npm run build --workspace @menu-flow/backend
MONGOD_BINARY=/caminho/para/mongod AUDIT_OUT=./resultado-500-lojas.json \
  node scripts/phase1/with-local-mongo.cjs node scripts/latency/audit-360.cjs --tenant-scale=500 --tenant-slots 12
```
