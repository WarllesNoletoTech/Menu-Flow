# Inventário do monorepositório

## Modelos e índices declarados

Leitura dos esquemas compilados pelo Nest e Mongoose. Nomes de coleção seguem a definição explícita ou a pluralização padrão do Mongoose. A lista exclui o índice implícito de `_id`. A presença efetiva e os planos de consulta no Atlas dependem da implantação. U indica unicidade, P filtro parcial, S índice esparso e TTL o prazo de expiração em segundos.

| Modelo | Coleção | Índices | Definição |
|---|---|---|---|
| EstablishmentTypeDefinition | establishmenttypedefinitions | `slug 1` U<br>`normalizedName 1` U<br>`active 1`<br>`sortOrder 1`<br>`sortOrder 1, name 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| HomeBanner | homebanners | `active 1`<br>`sortOrder 1`<br>`active 1, sortOrder 1, createdAt 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| IfoodWidgetConfig | ifoodwidgetconfigs | `key 1` U | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| Restaurant | restaurants | `slug 1` U<br>`establishmentTypeId 1`<br>`ifoodPollAfter 1` P<br>`ifoodWidgetMerchantId 1` U P<br>`blocked 1, city 1, state 1, establishmentType 1, open 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| User | users | `email 1` U | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| NotificationPreference | notificationpreferences | `userId 1` U | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| OneSignalSubscriptionRecord | onesignalsubscriptionrecords | `userId 1`<br>`subscriptionId 1` U<br>`active 1`<br>`userId 1, active 1, updatedAt -1`<br>`userId 1, deviceId 1` U P | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| Category | categories | `restaurantId 1`<br>`restaurantId 1, order 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| Product | products | `restaurantId 1`<br>`restaurantId 1, categoryId 1, order 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| Order | orders | `restaurantId 1`<br>`customerId 1`<br>`orderNumber 1` U S<br>`publicToken 1` U S<br>`idempotencyKey 1` U S<br>`tableId 1`<br>`tableSessionId 1`<br>`waiterId 1`<br>`rappidexSyncRequested 1`<br>`rappidexReleaseRequested 1`<br>`rappidexCancelRequested 1`<br>`restaurantId 1, createdAt -1`<br>`checkoutNoticeNextAttemptAt 1, createdAt 1` P<br>`restaurantId 1, status 1, createdAt -1`<br>`restaurantId 1, status 1, completedAt 1`<br>`status 1, developmentFeeAccountedAt 1, developmentFeeReceivedAt 1, completedAt 1` P<br>`restaurantId 1, status 1, rejectedAt 1`<br>`restaurantId 1, status 1, cancelledAt 1`<br>`customerId 1, createdAt -1`<br>`restaurantId 1, tableSessionId 1, createdAt 1`<br>`restaurantId 1, printerAutoRetryAt 1, createdAt 1` P<br>`rappidexSyncRequested 1, rappidexSyncStatus 1, createdAt 1`<br>`rappidexSyncNextAttemptAt 1, createdAt 1` P<br>`fulfillment 1, rappidexSyncStatus 1, status 1, createdAt 1`<br>`rappidexReleaseRequested 1, createdAt 1`<br>`rappidexReleaseNextAttemptAt 1, createdAt 1` P<br>`rappidexCancelRequested 1, rappidexCancelNextAttemptAt 1, createdAt 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| BillingPlan | billingplans | — | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| BillingInvoice | billinginvoices | `restaurantId 1, period 1` U<br>`status 1, dueDate 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| BillingReport | billingreports | `restaurantId 1`<br>`reportNumber 1` U<br>`status 1`<br>`restaurantId 1, periodStart -1`<br>`restaurantId 1, status 1, merchantViewedAt 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| ServiceReportItem | servicereportitems | `reportId 1`<br>`restaurantId 1`<br>`orderId 1` U P | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| AuditLog | auditlogs | `targetType 1, targetId 1, createdAt -1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| PlatformBillingSettings | platformbillingsettings | `key 1` U | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| BillingCounter | billingcounters | `key 1` U | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| Customer | customers | `restaurantId 1`<br>`restaurantId 1, phone 1` U | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| Coupon | coupons | `restaurantId 1`<br>`restaurantId 1, code 1` U | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| DeliveryZone | deliveryzones | `restaurantId 1`<br>`coverageType 1`<br>`restaurantId 1, name 1` U<br>`restaurantId 1, active 1`<br>`restaurantId 1, coverageType 1, active 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| Payment | payments | `restaurantId 1`<br>`restaurantId 1, method 1` U | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| RestaurantSettings | restaurantsettings | `restaurantId 1` U<br>`printerTokenHash 1` U S | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| RestaurantTable | restauranttables | `restaurantId 1`<br>`active 1`<br>`qrToken 1` U<br>`restaurantId 1, number 1` U<br>`restaurantId 1, sortOrder 1, number 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| TableSession | tablesessions | `restaurantId 1`<br>`primaryTableId 1`<br>`status 1`<br>`active 1`<br>`waiterId 1`<br>`restaurantId 1, status 1, openedAt -1`<br>`restaurantId 1, tableIds 1` U P<br>`restaurantId 1, tableIds 1, status 1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| TableEvent | tableevents | `restaurantId 1`<br>`tableSessionId 1`<br>`tableId 1`<br>`tableSessionId 1, createdAt -1` | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| CashRegisterShift | cashregistershifts | `restaurantId 1`<br>`status 1`<br>`restaurantId 1, openedAt -1`<br>`restaurantId 1, status 1` U P | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| CashMovement | cashmovements | `restaurantId 1`<br>`shiftId 1`<br>`type 1`<br>`recordedAt 1`<br>`shiftId 1, recordedAt -1`<br>`restaurantId 1, recordedAt -1`<br>`sourceKey 1` U S | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| PrintJob | printjobs | `restaurantId 1`<br>`printerRole 1`<br>`status 1`<br>`restaurantId 1, status 1, printerRole 1, createdAt 1`<br>`sourceKey 1` U S<br>`createdAt 1` TTL 2592000 | [schemas.ts](../../Menu-Flow-backend/src/common/schemas.ts) |
| DevelopmentFeeRevision | development_fee_revisions | — | [development-fee.schema.ts](../../Menu-Flow-backend/src/development-fee/development-fee.schema.ts) |
| WeeklyFee | development_fee_weeks | `restaurantId 1, week 1` U | [weekly-fee.schema.ts](../../Menu-Flow-backend/src/development-fee/weekly-fee.schema.ts) |
| MerchantLoyaltyProgram | merchantloyaltyprograms | `restaurantId 1` U | [merchant-loyalty.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-loyalty.schemas.ts) |
| MerchantLoyaltyAccount | merchantloyaltyaccounts | `restaurantId 1, customerId 1` U | [merchant-loyalty.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-loyalty.schemas.ts) |
| MerchantOperationsSettings | merchantoperationssettings | `restaurantId 1` U | [merchant-operations.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-operations.schemas.ts) |
| MerchantStockJournal | merchantstockjournals | `restaurantId 1, orderId 1` U<br>`restaurantId 1, state 1, completedAt 1`<br>`orderId 1` | [merchant-operations.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-operations.schemas.ts) |
| MerchantCampaign | merchantcampaigns | `restaurantId 1`<br>`restaurantId 1, archived 1, createdAt -1` | [merchant-tools.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-tools.schemas.ts) |
| MerchantStockMovement | merchantstockmovements | `restaurantId 1`<br>`restaurantId 1, ingredientId 1, operationId 1` U<br>`restaurantId 1, ingredientId 1, at -1, _id -1` | [merchant-tools.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-tools.schemas.ts) |
| MerchantIngredient | merchantingredients | `restaurantId 1`<br>`restaurantId 1, name 1` U | [merchant-tools.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-tools.schemas.ts) |
| MerchantRecipe | merchantrecipes | `restaurantId 1`<br>`restaurantId 1, productId 1` U | [merchant-tools.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-tools.schemas.ts) |
| MerchantExpense | merchantexpenses | `restaurantId 1`<br>`restaurantId 1, dueDay 1`<br>`restaurantId 1, paidDay 1` | [merchant-tools.schemas.ts](../../Menu-Flow-backend/src/merchant-tools/merchant-tools.schemas.ts) |
| IfoodOrder | ifoodorders | `rappidexSyncAfter 1` S<br>`merchantId 1, orderId 1` U<br>`restaurantId 1, merchantId 1, placedAt -1`<br>`restaurantId 1, merchantId 1, status 1, eventAt -1` | [ifood-orders.ts](../../Menu-Flow-backend/src/restaurants/ifood-orders.ts) |
| IfoodWebhookEvent | ifoodwebhookevents | `merchantId 1, eventId 1` U<br>`nextAttemptAt 1` S<br>`expiresAt 1` TTL 0 | [ifood-webhook.ts](../../Menu-Flow-backend/src/restaurants/ifood-webhook.ts) |
| RestaurantDevelopmentSettings | restaurant_development_settings | — | [restaurant-development-settings.schema.ts](../../Menu-Flow-backend/src/restaurants/restaurant-development-settings.schema.ts) |
| Ticket | support_tickets | `restaurantId 1, updatedAt -1`<br>`status 1, updatedAt -1` | [support.module.ts](../../Menu-Flow-backend/src/support/support.module.ts) |
| WhatsappAiUsage | whatsapp_ai_usage | `restaurantId 1`<br>`conversationId 1`<br>`key 1` U<br>`restaurantId 1, day 1`<br>`restaurantId 1, month 1`<br>`restaurantId 1, conversationId 1, day 1`<br>`restaurantId 1, conversationId 1, createdAt 1` | [whatsapp-ai.schema.ts](../../Menu-Flow-backend/src/whatsapp/whatsapp-ai.schema.ts) |
| WhatsappProviderPause | whatsapp_provider_pauses | `until 1` TTL 0 | [whatsapp-ai.schema.ts](../../Menu-Flow-backend/src/whatsapp/whatsapp-ai.schema.ts) |
| WhatsappLearningCandidate | whatsapp_learning_candidates | `restaurantId 1, fingerprint 1` U<br>`restaurantId 1, status 1, lastSeenAt -1`<br>`expiresAt 1` TTL 0 | [whatsapp-learning.schema.ts](../../Menu-Flow-backend/src/whatsapp/whatsapp-learning.schema.ts) |
| WhatsappLearningEvent | whatsapp_learning_events | `restaurantId 1, messageId 1` U<br>`restaurantId 1, candidateId 1, expiresAt 1`<br>`restaurantId 1, conversationId 1, sourceAt 1`<br>`expiresAt 1` TTL 0 | [whatsapp-learning.schema.ts](../../Menu-Flow-backend/src/whatsapp/whatsapp-learning.schema.ts) |
| WhatsappLearningState | whatsapp_learning_states | `restaurantId 1` U | [whatsapp-learning.schema.ts](../../Menu-Flow-backend/src/whatsapp/whatsapp-learning.schema.ts) |
| WhatsappConnection | whatsappconnections | `restaurantId 1` U<br>`phoneNumberId 1` U S | [whatsapp.schemas.ts](../../Menu-Flow-backend/src/whatsapp/whatsapp.schemas.ts) |
| WhatsappConversation | whatsappconversations | `restaurantId 1, phoneNumberId 1, customerPhone 1` U<br>`restaurantId 1, updatedAt -1`<br>`sessionClosedAt 1, sessionCheckedAt 1, restaurantId 1`<br>`restaurantId 1, human 1, optedOut 1, handoffRequestedAt -1` | [whatsapp.schemas.ts](../../Menu-Flow-backend/src/whatsapp/whatsapp.schemas.ts) |
| WhatsappMessage | whatsappmessages | `key 1` U<br>`restaurantId 1, status 1, createdAt 1`<br>`restaurantId 1, metaId 1`<br>`restaurantId 1, acceptedTextParts 1` P<br>`conversationId 1, createdAt -1`<br>`restaurantId 1, conversationId 1, status 1, createdAt 1, _id 1`<br>`restaurantId 1, aiSessionStartedAt 1, conversationId 1`<br>`retentionExpiresAt 1` TTL 0<br>`restaurantId 1, createdAt -1, aiQualityEvents 1`<br>`status 1, restaurantId 1, createdAt 1`<br>`restaurantId 1, updatedAt 1, _id 1` | [whatsapp.schemas.ts](../../Menu-Flow-backend/src/whatsapp/whatsapp.schemas.ts) |

51 esquemas e 173 índices descritos acima.

## Rotas, serviços e tarefas por pasta

O quadro inclui os arquivos de entrada e as rotinas periódicas encontradas no código. Algumas pastas usam controllers e providers no próprio arquivo do módulo.

| Pasta | Controllers | Serviços injetáveis | Timers |
|---|---|---|---|
| [admin-analytics](../../Menu-Flow-backend/src/admin-analytics) | `admin-analytics.controller.ts` | `admin-analytics.service.ts` | — |
| [auth](../../Menu-Flow-backend/src/auth) | `auth.controller.ts` | `auth.service.ts`<br>`jwt.guard.ts`<br>`optional-jwt.guard.ts` | — |
| [billing](../../Menu-Flow-backend/src/billing) | `billing.controller.ts`<br>`public-billing.controller.ts` | `billing.service.ts` | `billing.service.ts` |
| [cash-register](../../Menu-Flow-backend/src/cash-register) | `cash-register.controller.ts` | `cash-register.service.ts` | — |
| [catalog](../../Menu-Flow-backend/src/catalog) | `catalog.controller.ts` | `catalog.service.ts` | — |
| [common](../../Menu-Flow-backend/src/common) | — | `roles.guard.ts`<br>`tenant.guard.ts` | — |
| [customers](../../Menu-Flow-backend/src/customers) | `customers.controller.ts` | `customers.service.ts` | — |
| [development-fee](../../Menu-Flow-backend/src/development-fee) | `development-fee.controller.ts`<br>`weekly-fee.controller.ts` | `development-fee.service.ts`<br>`weekly-fee.service.ts` | `weekly-fee.service.ts` |
| [establishment-types](../../Menu-Flow-backend/src/establishment-types) | `establishment-types.controller.ts` | `establishment-types.service.ts` | — |
| [home-banners](../../Menu-Flow-backend/src/home-banners) | `home-banners.controller.ts` | `home-banners.service.ts` | — |
| [integrations](../../Menu-Flow-backend/src/integrations) | `rappidex.controller.ts` | `rappidex-arrival-notice.service.ts`<br>`rappidex.guard.ts`<br>`rappidex.service.ts` | `rappidex.service.ts` |
| [locations](../../Menu-Flow-backend/src/locations) | `locations.controller.ts` | `locations.service.ts` | — |
| [merchant-tools](../../Menu-Flow-backend/src/merchant-tools) | `merchant-loyalty.controller.ts`<br>`merchant-operations.controller.ts`<br>`merchant-tools.controller.ts` | `merchant-operations.service.ts` | `merchant-operations.service.ts` |
| [notifications](../../Menu-Flow-backend/src/notifications) | `notifications-push.controller.ts`<br>`notifications.controller.ts` | `notifications.service.ts` | — |
| [orders](../../Menu-Flow-backend/src/orders) | `merchant-crm.controller.ts`<br>`orders.controller.ts` | `order-metrics.service.ts`<br>`orders.service.ts` | `orders.service.ts` |
| [printer](../../Menu-Flow-backend/src/printer) | `printer.controller.ts` | `printer.service.ts` | — |
| [restaurants](../../Menu-Flow-backend/src/restaurants) | `ifood-rappidex.ts`<br>`ifood-webhook.ts`<br>`merchant-overview.ts`<br>`public-restaurants.controller.ts`<br>`restaurants.controller.ts` | `ifood-orders.ts`<br>`ifood-rappidex.ts`<br>`ifood-webhook.ts`<br>`merchant-overview.ts`<br>`restaurants.service.ts` | `ifood-orders.ts`<br>`ifood-rappidex.ts`<br>`ifood-webhook.ts` |
| [scripts](../../Menu-Flow-backend/src/scripts) | — | — | — |
| [support](../../Menu-Flow-backend/src/support) | `support.module.ts` | — | — |
| [tables](../../Menu-Flow-backend/src/tables) | `tables.controller.ts` | `tables.service.ts` | — |
| [users](../../Menu-Flow-backend/src/users) | `users.controller.ts` | — | — |
| [whatsapp](../../Menu-Flow-backend/src/whatsapp) | `whatsapp-diagnostics.ts`<br>`whatsapp-learning.controller.ts`<br>`whatsapp.controller.ts` | `whatsapp-ai.service.ts`<br>`whatsapp-diagnostics.ts`<br>`whatsapp-learning.service.ts`<br>`whatsapp.service.ts` | `whatsapp-learning.service.ts`<br>`whatsapp.service.ts` |

## Telas do Next.js

57 arquivos de página. Os agrupamentos entre parênteses são do App Router.

- [`(public)/cliente/login/page.tsx`](../../Menu-Flow-frontend/app/%28public%29/cliente/login/page.tsx)
- [`[slug]/login/page.tsx`](../../Menu-Flow-frontend/app/%5Bslug%5D/login/page.tsx)
- [`[slug]/mesa/[token]/page.tsx`](../../Menu-Flow-frontend/app/%5Bslug%5D/mesa/%5Btoken%5D/page.tsx)
- [`[slug]/page.tsx`](../../Menu-Flow-frontend/app/%5Bslug%5D/page.tsx)
- [`acompanhar/[orderNumber]/page.tsx`](../../Menu-Flow-frontend/app/acompanhar/%5BorderNumber%5D/page.tsx)
- [`admin/banners/page.tsx`](../../Menu-Flow-frontend/app/admin/banners/page.tsx)
- [`admin/cobrancas/mensalidades/page.tsx`](../../Menu-Flow-frontend/app/admin/cobrancas/mensalidades/page.tsx)
- [`admin/cobrancas/page.tsx`](../../Menu-Flow-frontend/app/admin/cobrancas/page.tsx)
- [`admin/cobrancas/planos/page.tsx`](../../Menu-Flow-frontend/app/admin/cobrancas/planos/page.tsx)
- [`admin/conta/page.tsx`](../../Menu-Flow-frontend/app/admin/conta/page.tsx)
- [`admin/integracoes/ifood/page.tsx`](../../Menu-Flow-frontend/app/admin/integracoes/ifood/page.tsx)
- [`admin/integracoes/page.tsx`](../../Menu-Flow-frontend/app/admin/integracoes/page.tsx)
- [`admin/notificacoes/page.tsx`](../../Menu-Flow-frontend/app/admin/notificacoes/page.tsx)
- [`admin/page.tsx`](../../Menu-Flow-frontend/app/admin/page.tsx)
- [`admin/pedidos/page.tsx`](../../Menu-Flow-frontend/app/admin/pedidos/page.tsx)
- [`admin/restaurantes/[id]/page.tsx`](../../Menu-Flow-frontend/app/admin/restaurantes/%5Bid%5D/page.tsx)
- [`admin/restaurantes/page.tsx`](../../Menu-Flow-frontend/app/admin/restaurantes/page.tsx)
- [`admin/suporte/page.tsx`](../../Menu-Flow-frontend/app/admin/suporte/page.tsx)
- [`admin/taxa-de-desenvolvimento/page.tsx`](../../Menu-Flow-frontend/app/admin/taxa-de-desenvolvimento/page.tsx)
- [`admin/tipos-estabelecimento/page.tsx`](../../Menu-Flow-frontend/app/admin/tipos-estabelecimento/page.tsx)
- [`admin/usuarios/page.tsx`](../../Menu-Flow-frontend/app/admin/usuarios/page.tsx)
- [`admin/whatsapp/page.tsx`](../../Menu-Flow-frontend/app/admin/whatsapp/page.tsx)
- [`cliente/conta/page.tsx`](../../Menu-Flow-frontend/app/cliente/conta/page.tsx)
- [`cliente/enderecos/page.tsx`](../../Menu-Flow-frontend/app/cliente/enderecos/page.tsx)
- [`cliente/page.tsx`](../../Menu-Flow-frontend/app/cliente/page.tsx)
- [`cliente/pedidos/page.tsx`](../../Menu-Flow-frontend/app/cliente/pedidos/page.tsx)
- [`empresa/alertas/page.tsx`](../../Menu-Flow-frontend/app/empresa/alertas/page.tsx)
- [`empresa/assinatura/page.tsx`](../../Menu-Flow-frontend/app/empresa/assinatura/page.tsx)
- [`empresa/cardapio/page.tsx`](../../Menu-Flow-frontend/app/empresa/cardapio/page.tsx)
- [`empresa/categorias/page.tsx`](../../Menu-Flow-frontend/app/empresa/categorias/page.tsx)
- [`empresa/clientes/page.tsx`](../../Menu-Flow-frontend/app/empresa/clientes/page.tsx)
- [`empresa/configuracoes/page.tsx`](../../Menu-Flow-frontend/app/empresa/configuracoes/page.tsx)
- [`empresa/conta/page.tsx`](../../Menu-Flow-frontend/app/empresa/conta/page.tsx)
- [`empresa/dados/page.tsx`](../../Menu-Flow-frontend/app/empresa/dados/page.tsx)
- [`empresa/despesas/page.tsx`](../../Menu-Flow-frontend/app/empresa/despesas/page.tsx)
- [`empresa/estoque/page.tsx`](../../Menu-Flow-frontend/app/empresa/estoque/page.tsx)
- [`empresa/faturamento/page.tsx`](../../Menu-Flow-frontend/app/empresa/faturamento/page.tsx)
- [`empresa/funcionarios/page.tsx`](../../Menu-Flow-frontend/app/empresa/funcionarios/page.tsx)
- [`empresa/horarios/page.tsx`](../../Menu-Flow-frontend/app/empresa/horarios/page.tsx)
- [`empresa/instalar-app/page.tsx`](../../Menu-Flow-frontend/app/empresa/instalar-app/page.tsx)
- [`empresa/marketing/page.tsx`](../../Menu-Flow-frontend/app/empresa/marketing/page.tsx)
- [`empresa/mesas/page.tsx`](../../Menu-Flow-frontend/app/empresa/mesas/page.tsx)
- [`empresa/notificacoes/page.tsx`](../../Menu-Flow-frontend/app/empresa/notificacoes/page.tsx)
- [`empresa/page.tsx`](../../Menu-Flow-frontend/app/empresa/page.tsx)
- [`empresa/pedidos/page.tsx`](../../Menu-Flow-frontend/app/empresa/pedidos/page.tsx)
- [`empresa/suporte/page.tsx`](../../Menu-Flow-frontend/app/empresa/suporte/page.tsx)
- [`empresa/whatsapp/page.tsx`](../../Menu-Flow-frontend/app/empresa/whatsapp/page.tsx)
- [`exclusao-de-dados/page.tsx`](../../Menu-Flow-frontend/app/exclusao-de-dados/page.tsx)
- [`funcionario/conta/page.tsx`](../../Menu-Flow-frontend/app/funcionario/conta/page.tsx)
- [`funcionario/instalar-app/page.tsx`](../../Menu-Flow-frontend/app/funcionario/instalar-app/page.tsx)
- [`funcionario/mesas/page.tsx`](../../Menu-Flow-frontend/app/funcionario/mesas/page.tsx)
- [`funcionario/page.tsx`](../../Menu-Flow-frontend/app/funcionario/page.tsx)
- [`funcionario/pedidos/page.tsx`](../../Menu-Flow-frontend/app/funcionario/pedidos/page.tsx)
- [`login/page.tsx`](../../Menu-Flow-frontend/app/login/page.tsx)
- [`page.tsx`](../../Menu-Flow-frontend/app/page.tsx)
- [`politica-de-privacidade/page.tsx`](../../Menu-Flow-frontend/app/politica-de-privacidade/page.tsx)
- [`termos-de-uso/page.tsx`](../../Menu-Flow-frontend/app/termos-de-uso/page.tsx)
