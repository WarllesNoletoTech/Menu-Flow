# Inventário de rotas — Menu Flow 2026

Base: `cd59f7c23f41053006ba88d2ab947d464c43ed3c`. 63 arquivos de rota identificados, incluindo aliases e páginas dinâmicas.

As autorizações continuam no servidor e nos guards existentes. O menu só apresenta as rotas do perfil e, para funcionários, as permissões efetivas de `canVisit`. Entregadores conservam o workspace específico. Os módulos desabilitados mantêm as instruções e proteções existentes, sem presumir novos contratos comerciais.

| Rota | Acesso | Cobertura da mudança |
|---|---|---|
| `/cliente/login` | Público | Alteração direta ou componente operacional compartilhado |
| `/[slug]/login` | Público | Redirecionamento por perfil |
| `/[slug]/mesa/[token]` | Público | Interface pública preservada; tokens/componentes compartilhados quando usados |
| `/[slug]` | Público | Interface pública preservada; tokens/componentes compartilhados quando usados |
| `/acompanhar/[orderNumber]` | Público | Interface pública preservada; tokens/componentes compartilhados quando usados |
| `/admin/banners` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/cobrancas/mensalidades` | SUPER_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/admin/cobrancas` | SUPER_ADMIN | Redirecionamento → /admin/cobrancas/mensalidades |
| `/admin/cobrancas/planos` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/conta` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/entregadores` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/integracoes/ifood` | SUPER_ADMIN | Redirecionamento → /admin/integracoes?aba=ifood |
| `/admin/integracoes` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/notificacoes` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin` | SUPER_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/admin/pedidos` | SUPER_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/admin/restaurantes/[id]` | SUPER_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/admin/restaurantes` | SUPER_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/admin/suporte` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/taxa-de-desenvolvimento` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/tipos-estabelecimento` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/usuarios` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/admin/whatsapp` | SUPER_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/cliente/conta` | CUSTOMER | Shell, navegação e componentes globais; fluxo preservado |
| `/cliente/enderecos` | CUSTOMER | Shell, navegação e componentes globais; fluxo preservado |
| `/cliente` | CUSTOMER | Shell, navegação e componentes globais; fluxo preservado |
| `/cliente/pedidos` | CUSTOMER | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/alertas` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/assinatura` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/cardapio` | RESTAURANT_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/empresa/categorias` | RESTAURANT_ADMIN | Redirecionamento → /empresa/cardapio?tab=categories |
| `/empresa/clientes` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/configuracoes` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/conta` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/dados` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/despesas` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/entregadores` | RESTAURANT_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/empresa/estoque` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/faturamento` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/funcionarios` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/horarios` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/ifood` | RESTAURANT_ADMIN | Redirecionamento → /empresa/integracoes |
| `/empresa/instalar-app` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/integracoes` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/marketing` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/mesas` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/notificacoes` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa` | RESTAURANT_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/empresa/pedidos` | RESTAURANT_ADMIN | Alteração direta ou componente operacional compartilhado |
| `/empresa/suporte` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/empresa/whatsapp` | RESTAURANT_ADMIN | Shell, navegação e componentes globais; fluxo preservado |
| `/entregador` | EMPLOYEE — COURIER | Alteração direta ou componente operacional compartilhado |
| `/exclusao-de-dados` | Público | Interface pública preservada; tokens/componentes compartilhados quando usados |
| `/funcionario/conta` | EMPLOYEE — canVisit | Shell, navegação e componentes globais; fluxo preservado |
| `/funcionario/estoque` | EMPLOYEE — canVisit | Shell, navegação e componentes globais; fluxo preservado |
| `/funcionario/instalar-app` | EMPLOYEE — canVisit | Shell, navegação e componentes globais; fluxo preservado |
| `/funcionario/mesas` | EMPLOYEE — canVisit | Shell, navegação e componentes globais; fluxo preservado |
| `/funcionario` | EMPLOYEE — canVisit | Shell, navegação e componentes globais; fluxo preservado |
| `/funcionario/pedidos` | EMPLOYEE — canVisit | Alteração direta ou componente operacional compartilhado |
| `/login` | Público | Alteração direta ou componente operacional compartilhado |
| `/` | Público | Interface pública preservada; tokens/componentes compartilhados quando usados |
| `/politica-de-privacidade` | Público | Interface pública preservada; tokens/componentes compartilhados quando usados |
| `/termos-de-uso` | Público | Interface pública preservada; tokens/componentes compartilhados quando usados |

## Inventário de componentes por domínio

**admin (1)**: `admin/ImageUrlField.tsx`

**auth (4)**: `auth/AuthFrame.tsx`, `auth/CustomerAuthForm.tsx`, `auth/PasswordField.tsx`, `auth/UserMenu.tsx`

**couriers (9)**: `couriers/DeliveryActions.tsx`, `couriers/FinancePanel.tsx`, `couriers/IfoodLogisticsTrial.tsx`, `couriers/JobCard.tsx`, `couriers/Logistics.tsx`, `couriers/Manual.tsx`, `couriers/ProfileFields.tsx`, `couriers/Progress.tsx`, `couriers/Workspace.tsx`

**dashboard (8)**: `dashboard/AccountPage.tsx`, `dashboard/DashboardContext.tsx`, `dashboard/DashboardShell.tsx`, `dashboard/DeliveryBoard.tsx`, `dashboard/IfoodOrders.tsx`, `dashboard/OrdersList.tsx`, `dashboard/PrivateDashboard.tsx`, `dashboard/RoleGuard.tsx`

**empresa (15)**: `empresa/BusinessHoursEditor.tsx`, `empresa/CatalogManager.tsx`, `empresa/EmpresaContext.tsx`, `empresa/EmpresaShell.tsx`, `empresa/IfoodConnectivityPanel.tsx`, `empresa/IfoodLauncherMark.tsx`, `empresa/IfoodLogisticsStatus.tsx`, `empresa/IfoodWidgetOverlay.tsx`, `empresa/OverdueNotice.tsx`, `empresa/PermissionEditor.tsx`, `empresa/WhatsappAiCommercial.tsx`, `empresa/WhatsappAiLearning.tsx`, `empresa/WhatsappAiPreferences.tsx`, `empresa/WhatsappHandoffAlert.tsx`, `empresa/WhatsappSignup.tsx`

**finance (2)**: `finance/FinanceNavigation.tsx`, `finance/WeeklyDevelopmentFee.tsx`

**home (6)**: `home/CitySelector.tsx`, `home/Discovery.tsx`, `home/Header.tsx`, `home/HomeBannerCarousel.tsx`, `home/PublicPricing.tsx`, `home/SearchBar.tsx`

**ifood (8)**: `ifood/Catalog.tsx`, `ifood/CatalogForms.tsx`, `ifood/Management.tsx`, `ifood/Merchant.tsx`, `ifood/OrderReception.tsx`, `ifood/OwnerCatalog.tsx`, `ifood/common.tsx`, `ifood/usePauses.tsx`

**legal (1)**: `legal/LegalPage.tsx`

**locations (1)**: `locations/LocationSelects.tsx`

**merchant-tools (3)**: `merchant-tools/MerchantLoyalty.tsx`, `merchant-tools/MerchantOperations.tsx`, `merchant-tools/MerchantTools.tsx`

**notifications (2)**: `notifications/DashboardNotifications.tsx`, `notifications/NotificationSettings.tsx`

**pwa (4)**: `pwa/PwaInstallContext.tsx`, `pwa/PwaInstallPrompt.tsx`, `pwa/PwaRegister.tsx`, `pwa/ViewportObserver.tsx`

**restaurants (2)**: `restaurants/RestaurantCard.tsx`, `restaurants/RestaurantGrid.tsx`

**support (1)**: `support/SupportPanel.tsx`

**tables (1)**: `tables/TablesWorkspace.tsx`

**ui (3)**: `ui/WorkspaceActions.tsx`, `ui/charts.tsx`, `ui/dashboard.tsx`

**Componentes raiz**: `AuthProvider.tsx`, `BrandLogo.tsx`, `DevelopmentFeeRow.tsx`, `WhatsAppIcon.tsx`, `menu.tsx`
