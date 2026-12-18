# Redesign Menu Flow 2026

Base oficial: `cd59f7c23f41053006ba88d2ab947d464c43ed3c` (main antes do redesign).
Branch exclusiva: `codex/redesign-premium-20261218`.

## Identidade e arquitetura

- A identidade fornecida no ZIP foi usada como referência, não como código. Os 14 ativos já publicados de marca coincidem byte a byte (SHA-256) com os do pacote. A variante vertical para fundos escuros foi incorporada diretamente do kit para as telas de autenticação. Cores do manual, Inter e Montserrat são preservados. Os 16px/10px de raio do manual centralizam a geometria.
- `app/premium-system.css`: camada compartilhada, com as variáveis do design system anterior, navegação, métricas, controles operacionais, ações e cartão de instalação. Mantém tema claro/escuro, foco e movimento reduzido.
- `lib/dashboard-navigation.ts`: mapeamento por perfil, grupos, aliases de busca e seleção de rotas com parâmetros. `dashboard-config.ts` preserva a configuração canônica usada também fora dos painéis.
- Grupos são controlados e persistidos por usuário e perfil; busca Ctrl/⌘+K pesquisa somente links aprovados pelas mesmas permissões de navegação existentes. O menu mobile mantém foco, Escape e bloqueio de scroll. Não há chamadas adicionais de API para buscar navegação.
- Dashboard lojista/admin: atalhos por ação, sem mudança nas fontes de dados. Pedidos: grupos em duas colunas no celular e quatro em telas largas. Cardápio: canal explícito Menu Flow/iFood e parâmetros ligados às abas.
- Central de entregas: áreas Operação, Histórico e Gestão com subabas e links profundos. O app do entregador conserva seu fluxo e navegação inferior. Pedidos e entrega continuam usando a responsabilidade já decidida pelo backend (Menu Flow, Rappidex, iFood).
- O aviso de instalação no painel não cria faixas acima do layout. Aparece com evento de instalação disponível e mostra instruções para iOS; ocultação por sessão. O navegador não fornece uma API universal para saber se uma PWA foi instalada em outra janela/dispositivo, portanto não presumimos esse estado. Nenhum aviso em execução standalone.
- Não foram alterados credenciais, apps, permissões do iFood, roteamento do Rappidex, regras de cobrança, contratos de entrega ou configurações reais de produção.

## Correção de mensalidades

O comportamento anterior do admin filtrava a listagem e os totais pela competência do ciclo mais recente. Uma loja com a última mensalidade paga podia ocultar valores anteriores ainda devidos na apresentação. A tela agora começa em **Todas as competências** e mantém o filtro opcional de ciclo para conferência e emissão. Cada linha mostra sua competência, e a lista permite abrir o histórico por estabelecimento.

O endpoint administrativo adicional `GET /billing/monthly-balances` retorna apenas saldos mensais positivos não quitados, agregados por estabelecimento em uma única consulta. A listagem `GET /billing/invoices` mantém os parâmetros existentes e aceita filtro opcional de estabelecimento com ObjectId validado; o resumo acompanha a competência/loja selecionadas, independentemente do filtro de status da lista. Indicador financeiro é separado do recebimento de pedidos e não bloqueia lojas.

O modal lojista reconcilia a seleção com as cobranças ainda presentes depois de cada atualização, preservando a cobrança selecionada quando válida e usando a primeira cobrança válida quando a anterior saiu da lista. Pix usa os dados da API, sem registrar pagamentos como confirmados pelo clique.

## Validação

Os testes utilizam MongoDB local descartável, usuários e cobranças de teste. Não utilizam contas reais, Pix real, pedidos de produção nem credenciais de integrações externas. Capturas contêm apenas dados de teste. O inventário detalhado está em [INVENTARIO.md](INVENTARIO.md).

- Base anterior: build completo e roteiro Chrome padrão para todos os perfis passaram; varredura visual estendida identificou um erro no roteiro (ele terminava em outra aba antes de verificar a saúde), corrigido nesta branch.
- Testes do frontend: 161 aprovados, 0 falhas.
- Testes backend com MongoDB replica set local: 2.413 aprovados, 0 falhas, 0 ignorados.
- Testes offline: 90 aprovados, 0 falhas.
- TypeScript e lint: aprovados.
- Builds frontend/Next.js e backend/NestJS: aprovados. O pacote compartilhado inicial reportado pelo Next.js permaneceu 103 kB.
- As integrações externas reais, homologações iFood, dispositivo iOS real e ambiente de produção não foram acionados. CI no GitHub utiliza Node.js 22; executor local utiliza Node.js 24.

## Escopo e limitações

O redesign estrutural é compartilhado pelos painéis autenticados e muda diretamente as telas operacionais principais. Telas secundárias usam o novo shell e design system, não foram reconstruídas individualmente. A identidade configurável do cardápio público de cada loja, telas de acompanhamento, páginas legais e regras de negócio foram preservadas; não se afirma redesign individual de cada tela pública. Nenhuma migração destrutiva, merge ou deploy em produção.

### Jornadas no navegador e evidências

A inspeção de navegador em Chrome headless foi executada antes e depois com dados descartáveis. A varredura do menu percorreu as rotas internas de admin, lojista (inclusive links de submenu parametrizados) e cliente. A primeira rodada após mudanças detectou Escape no campo de busca e um seletor ambíguo no teste de mensalidades; o código de Escape e o seletor foram corrigidos. A repetição direcionada do admin, cozinha, entregador, bar, caixa, atendente, garçom e gerente terminou com **0 falhas**. Lojista, estoque e cliente passaram na varredura estendida, incluindo Pix, clique de instalação simulado, permissões, navegação offline e repetição de pedido. A execução suplementar confirmou navegação 1440px/768px/360px, recolhimento e persistência do menu, navegação por URL para catálogo e repasses, tema escuro e ausência de erros JavaScript de página.

Capturas reais do navegador (dados de laboratório; os valores dos indicadores podem diferir porque a massa posterior inclui o cenário de regressão financeira):

- [Admin — antes/depois](evidencias/admin-antes-depois.webp)
- [Lojista — visão geral, pedidos, entregas e cardápio antes/depois](evidencias/lojista-antes-depois.webp)
- [Cliente — antes/depois](evidencias/cliente-antes-depois.webp)
- [Cozinha — antes/depois](evidencias/cozinha-antes-depois.webp)
- [Entregador — antes/depois](evidencias/entregador-antes-depois.webp)
- [Instalação e aviso Pix](evidencias/pwa-e-pix.webp)
- [Histórico administrativo com mensalidade anterior vencida e posterior paga](evidencias/mensalidades-historico.webp)
- [Lojista desktop](evidencias/lojista-desktop.webp)
- [Menu tablet](evidencias/lojista-tablet-menu.webp)
- [Tablet tema escuro](evidencias/lojista-tablet-escuro.webp)
- [Login desktop](evidencias/login.webp)

A revisão não testa cada combinação de estado, permissão, navegador e resolução, nem interações com APIs de terceiros em produção. Não é certificado de homologação de iFood, Mercado Pago ou de acessibilidade formal.
