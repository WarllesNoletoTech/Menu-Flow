# Inventário de fontes RC2 → RC3

Varredura estática de 112 arquivos: 55 páginas, demais layouts/componentes e arquivos de estilo. Sinais são heurísticos, não comprovam defeito. A coluna intervenção informa alteração direta ou revisão por inspeção estática/estilos compartilhados. Nenhuma rota real foi executada.

| Arquivo | Rota | Sinais de risco presentes | Intervenção |
|---|---|---|---|
| `app/(public)/cliente/login/page.tsx` | /cliente/login | grid, flex, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `app/[slug]/login/page.tsx` | /[slug]/login | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/[slug]/page.tsx` | /[slug] | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/acompanhar/[orderNumber]/page.tsx` | /acompanhar/[orderNumber] | grid, flex, altura, posicionamento, nowrap | Inventariado; componentes compartilhados quando aplicáveis |
| `app/admin/banners/page.tsx` | /admin/banners | grid, flex, posicionamento, overflow, campos, dialogos | Alteração direta |
| `app/admin/cobrancas/mensalidades/page.tsx` | /admin/cobrancas/mensalidades | grid, flex, campos, dialogos, graficos | Alteração direta |
| `app/admin/cobrancas/page.tsx` | /admin/cobrancas | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/admin/cobrancas/planos/page.tsx` | /admin/cobrancas/planos | grid, flex, campos, tabelas, nowrap | Alteração direta |
| `app/admin/conta/page.tsx` | /admin/conta | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/admin/integracoes/page.tsx` | /admin/integracoes | grid, flex, campos, graficos | Alteração direta |
| `app/admin/layout.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/admin/notificacoes/page.tsx` | /admin/notificacoes | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/admin/page.tsx` | /admin | grid, flex, campos, graficos | Alteração direta |
| `app/admin/pedidos/page.tsx` | /admin/pedidos | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/admin/restaurantes/[id]/page.tsx` | /admin/restaurantes/[id] | grid, flex, posicionamento, campos | Alteração direta |
| `app/admin/restaurantes/page.tsx` | /admin/restaurantes | grid, flex, posicionamento, campos, dialogos, graficos | Alteração direta |
| `app/admin/suporte/page.tsx` | /admin/suporte | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/admin/taxa-de-desenvolvimento/page.tsx` | /admin/taxa-de-desenvolvimento | grid, flex, campos, tabelas, graficos, nowrap | Alteração direta |
| `app/admin/tipos-estabelecimento/page.tsx` | /admin/tipos-estabelecimento | grid, flex, posicionamento, campos, dialogos, graficos | Alteração direta |
| `app/admin/usuarios/page.tsx` | /admin/usuarios | grid, flex, largura, posicionamento, campos, dialogos | Alteração direta |
| `app/admin/whatsapp/page.tsx` | /admin/whatsapp | grid, flex, overflow, campos, dialogos, tabelas, graficos | Alteração direta |
| `app/cliente/conta/page.tsx` | /cliente/conta | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/cliente/enderecos/page.tsx` | /cliente/enderecos | grid, flex, campos, dialogos | Inventariado; componentes compartilhados quando aplicáveis |
| `app/cliente/layout.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/cliente/page.tsx` | /cliente | grid, flex | Inventariado; componentes compartilhados quando aplicáveis |
| `app/cliente/pedidos/page.tsx` | /cliente/pedidos | grid, flex, posicionamento, campos | Alteração direta |
| `app/empresa/alertas/page.tsx` | /empresa/alertas | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/assinatura/page.tsx` | /empresa/assinatura | grid, flex, overflow, dialogos, graficos | Alteração direta |
| `app/empresa/cardapio/page.tsx` | /empresa/cardapio | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/categorias/page.tsx` | /empresa/categorias | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/clientes/page.tsx` | /empresa/clientes | grid, flex, campos, dialogos, graficos | Alteração direta |
| `app/empresa/configuracoes/page.tsx` | /empresa/configuracoes | grid, flex, posicionamento, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/conta/page.tsx` | /empresa/conta | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/dados/page.tsx` | /empresa/dados | grid, flex, largura, posicionamento, overflow, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/despesas/page.tsx` | /empresa/despesas | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/estoque/page.tsx` | /empresa/estoque | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/faturamento/page.tsx` | /empresa/faturamento | grid, flex, posicionamento, campos, tabelas, graficos | Alteração direta |
| `app/empresa/funcionarios/page.tsx` | /empresa/funcionarios | grid, flex, campos, dialogos, graficos | Alteração direta |
| `app/empresa/horarios/page.tsx` | /empresa/horarios | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/instalar-app/page.tsx` | /empresa/instalar-app | grid, flex | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/layout.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/marketing/page.tsx` | /empresa/marketing | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/mesas/page.tsx` | /empresa/mesas | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/notificacoes/page.tsx` | /empresa/notificacoes | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/page.tsx` | /empresa | grid, flex, campos, graficos | Alteração direta |
| `app/empresa/pedidos/page.tsx` | /empresa/pedidos | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/suporte/page.tsx` | /empresa/suporte | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/empresa/whatsapp/page.tsx` | /empresa/whatsapp | grid, flex, largura, altura, overflow, campos | Alteração direta |
| `app/error.tsx` | — | flex, altura | Inventariado; componentes compartilhados quando aplicáveis |
| `app/exclusao-de-dados/page.tsx` | /exclusao-de-dados | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/funcionario/conta/page.tsx` | /funcionario/conta | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/funcionario/instalar-app/page.tsx` | /funcionario/instalar-app | grid, flex | Alteração direta |
| `app/funcionario/layout.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/funcionario/mesas/page.tsx` | /funcionario/mesas | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/funcionario/page.tsx` | /funcionario | grid, flex | Inventariado; componentes compartilhados quando aplicáveis |
| `app/funcionario/pedidos/page.tsx` | /funcionario/pedidos | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/globals.css` | — | flex, overflow | Alteração direta |
| `app/layout.tsx` | — | sem sinais detectados | Alteração direta |
| `app/loading.tsx` | — | altura | Inventariado; componentes compartilhados quando aplicáveis |
| `app/login/page.tsx` | /login | flex, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `app/not-found.tsx` | — | altura | Inventariado; componentes compartilhados quando aplicáveis |
| `app/page.tsx` | / | grid, flex, largura, altura, posicionamento, overflow | Alteração direta |
| `app/politica-de-privacidade/page.tsx` | /politica-de-privacidade | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `app/termos-de-uso/page.tsx` | /termos-de-uso | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/AuthProvider.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/BrandLogo.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/DevelopmentFeeRow.tsx` | — | flex | Inventariado; componentes compartilhados quando aplicáveis |
| `components/WhatsAppIcon.tsx` | — | graficos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/admin/ImageUrlField.tsx` | — | flex, largura, altura, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/auth/AuthFrame.tsx` | — | grid, flex, largura, altura, posicionamento, overflow | Alteração direta |
| `components/auth/PasswordField.tsx` | — | posicionamento, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/auth/UserMenu.tsx` | — | flex, largura, posicionamento, overflow, nowrap | Alteração direta |
| `components/dashboard/AccountPage.tsx` | — | grid, flex, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/dashboard/DashboardContext.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/dashboard/DashboardShell.tsx` | — | flex, largura, altura, posicionamento, overflow | Alteração direta |
| `components/dashboard/OrdersList.tsx` | — | grid, flex, posicionamento, overflow, campos, dialogos | Alteração direta |
| `components/dashboard/PrivateDashboard.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/dashboard/RoleGuard.tsx` | — | altura | Inventariado; componentes compartilhados quando aplicáveis |
| `components/empresa/BusinessHoursEditor.tsx` | — | grid, flex, campos | Alteração direta |
| `components/empresa/CatalogManager.tsx` | — | grid, flex, overflow, campos, dialogos, tabelas, graficos, nowrap | Alteração direta |
| `components/empresa/EmpresaContext.tsx` | — | altura | Inventariado; componentes compartilhados quando aplicáveis |
| `components/empresa/EmpresaShell.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/empresa/WhatsappAiCommercial.tsx` | — | grid, flex, overflow, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/empresa/WhatsappAiPreferences.tsx` | — | grid, flex, largura, overflow, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/empresa/WhatsappHandoffAlert.tsx` | — | flex | Inventariado; componentes compartilhados quando aplicáveis |
| `components/empresa/WhatsappSignup.tsx` | — | flex, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/finance/FinanceNavigation.tsx` | — | flex | Alteração direta |
| `components/finance/WeeklyDevelopmentFee.tsx` | — | grid, flex, campos, dialogos | Alteração direta |
| `components/home/CitySelector.tsx` | — | posicionamento, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/home/Discovery.tsx` | — | grid, flex, largura, overflow, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/home/Header.tsx` | — | flex, largura, altura, posicionamento, nowrap | Alteração direta |
| `components/home/HomeBannerCarousel.tsx` | — | flex, largura, posicionamento, overflow | Inventariado; componentes compartilhados quando aplicáveis |
| `components/home/PublicPricing.tsx` | — | grid, flex, largura | Inventariado; componentes compartilhados quando aplicáveis |
| `components/home/SearchBar.tsx` | — | posicionamento, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/legal/LegalPage.tsx` | — | grid, flex, altura, posicionamento | Inventariado; componentes compartilhados quando aplicáveis |
| `components/locations/LocationSelects.tsx` | — | campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/menu.tsx` | — | grid, flex, largura, altura, posicionamento, overflow, campos, dialogos, nowrap | Alteração direta |
| `components/merchant-tools/MerchantLoyalty.tsx` | — | grid, flex, campos, dialogos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/merchant-tools/MerchantOperations.tsx` | — | grid, flex, campos, dialogos | Alteração direta |
| `components/merchant-tools/MerchantTools.tsx` | — | grid, flex, campos, dialogos | Alteração direta |
| `components/notifications/DashboardNotifications.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/notifications/NotificationSettings.tsx` | — | grid, flex, posicionamento, campos | Alteração direta |
| `components/pwa/PwaInstallContext.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/pwa/PwaInstallPrompt.tsx` | — | grid, flex, largura, posicionamento | Alteração direta |
| `components/pwa/PwaRegister.tsx` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
| `components/restaurants/RestaurantCard.tsx` | — | flex, largura, posicionamento, overflow, nowrap | Inventariado; componentes compartilhados quando aplicáveis |
| `components/restaurants/RestaurantGrid.tsx` | — | grid, overflow | Inventariado; componentes compartilhados quando aplicáveis |
| `components/support/SupportPanel.tsx` | — | grid, flex, campos | Inventariado; componentes compartilhados quando aplicáveis |
| `components/tables/TablesWorkspace.tsx` | — | grid, flex, largura, altura, overflow, campos, dialogos, graficos, nowrap | Alteração direta |
| `components/ui/charts.tsx` | — | flex, posicionamento, graficos | Alteração direta |
| `components/ui/dashboard.tsx` | — | grid, flex, largura, altura, overflow, dialogos, tabelas, nowrap | Alteração direta |
| `tailwind.config.ts` | — | sem sinais detectados | Inventariado; componentes compartilhados quando aplicáveis |
