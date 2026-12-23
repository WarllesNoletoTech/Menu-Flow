# Auditoria de preparação comercial do Menu Flow

Base `86bd27e` da branch `main` e revisão do contrato do Rappidex Express em `8bdaac1`. A revisão usa a auditoria 360° anterior para distinguir correções já entregues dos problemas ainda presentes. A validação desta revisão usa dados sintéticos, um replica set local e transportes de teste. [Auditoria anterior](auditoria-menu-flow-360/README.md)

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
| P0, dependência | O `npm audit` sinaliza o driver `mongodb` 6.x e o Mongoose que o carrega. O backend exige URI `mongodb://` com hosts explícitos e recusa `MONGODB-OIDC`. | Mongoose atualizado dentro da série 8. A migração experimental para Mongoose 9 e driver 7.9.1 zerou o alerta, mas não compilou com os filtros tipados da aplicação. A migração continua pendente para revisão dedicada. [SRV](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) · [OIDC](https://github.com/advisories/GHSA-c5cf-gf4q-92vj) |

## Integrações e validação externa

- **Meta e OpenAI.** O replay e a concorrência usam a fila da aplicação e dados sintéticos. O teste de checkout conversacional verifica duas lojas, o mesmo número de cliente, nomes de produtos iguais, complementos distintos e valores de R$ 85,00 e R$ 30,00 para pizzaria e açaiteria. Antes de abrir a operação, validar o onboarding de números autorizados, permissões do aplicativo, renovação conforme o tipo de token, janela de 24 horas, templates, áudio com consentimento e contabilização de chamadas e transcrições. Uma avaliação de qualidade linguística com o modelo escolhido e o catálogo real é necessária para cada nicho do piloto.
- **iFood.** A consulta aos guias oficiais de Events, Logistics, Merchant e Catalog retornou HTTP 403 no ambiente de revisão. O código e os contratos registrados no repositório orientaram a análise. Conferir as permissões do Developer Portal e homologar com merchants de teste. Testar aceite, preparo, pronto, cancelamento, avanço fora de ordem, conciliação de pedidos, código de entrega, troca de entregador, pausas, horários no fuso da loja e edição de catálogo pelo Portal do Parceiro. [Guias iFood](https://developer.ifood.com.br/pt-BR/docs/food/guides/modules/merchant/introduction)
- **Rappidex Express.** No repositório complementar, conferi criação idempotente por pedido e loja, reserva de roteamento, conciliação de corrida iFood existente, liberação, cancelamento e callback de status. O provedor precisa ser homologado com as três combinações de entrega, incluindo a proteção contra segunda corrida, confirmação de código e repasse. [Revisão do contrato Rappidex](https://github.com/WarllesNoletoTech/rappidex-express-main/tree/8bdaac1/rappidexexpress-back/src/menuflow-integration)
- **Financeiro.** A pesquisa do código do monorepo não encontrou integração ativa com API ou webhook do Mercado Pago. O checkout oferece os meios cadastrados pelo estabelecimento e o faturamento tem baixa administrativa. A conciliação bancária automática, a entrega do OneSignal e a confirmação da impressora física exigem validação independente com as integrações e dispositivos configurados.

## Checklist para piloto

- [ ] Validar versão de MongoDB compatível com produção, transações, índices únicos, retenção, backup e restauração no Atlas. Planejar a migração do driver e confirmar nos processos a política de URI já aplicada.
- [ ] Conferir CORS, variáveis por ambiente, contas de menor privilégio e logs de eventos críticos sem conteúdo de conversa nem segredos.
- [ ] Validar o Gerenciador da Meta, a conta OpenAI, as lojas de homologação iFood e o vínculo Rappidex com credenciais próprias de teste. Confirmar rastreabilidade do pedido e da corrida até a baixa.
- [ ] Exercitar recuperação de acesso, suporte humano, Safari e Android reais, acessibilidade com tecnologia assistiva, notificações push, impressão e conciliação financeira.
- [ ] Medir várias réplicas do backend. Monitorar idade da mensagem mais antiga, P95/P99 de filas, capacidade do pool MongoDB, erros por provedor e orçamento da IA.
- [ ] Após revisão humana, publicar em etapas. Acompanhar faturas e auditoria pendentes, `ifood.shared_poll.batch_failed` e mensagens WhatsApp com envio incerto. Em caso de regressão, pausar o canal afetado e reconciliar as operações em trânsito antes de reenviar ou reverter.

## Parecer

A expansão comercial geral permanece pendente da homologação externa, da migração do driver e de medições prolongadas em várias instâncias. O piloto controlado deve usar lojas de teste até comprovar a confirmação de pedidos, corrida única, códigos obrigatórios e conciliação de ponta a ponta.
