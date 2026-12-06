# Menu Flow 2.0

Revisão de interface e navegação preparada na branch `redesign/menu-flow-v2`, a partir da `main` do monorepo em `1c9c3f8`, que já continha a configuração global da taxa de desenvolvimento e a cobrança nos pedidos elegíveis. O redesign usa o kit oficial de 2026. O [checklist de rotas](rotas.md) descreve o escopo, as funcionalidades preservadas e a cobertura adicional de cada uma das 48 páginas. O GitHub mostra a relação completa de arquivos e alterações na aba **Files changed** do pull request.

## Mapa da implantação existente

| Código | Referência conferida antes da implementação |
| --- | --- |
| Monorepo `WarllesNoletoTech/Menu-Flow` | `main` em `1c9c3f8`. Contém os workspaces Next.js e NestJS. |
| Frontend em produção | Projeto `menu-frontend` da Vercel, ligado a `WarllesNoletoTech/Menu-Flow-frontend/main`. A implantação de produção consultada estava `READY` em `e512cbe48fd5baf8369cb042ef8e209fe36df07c` e servia `menuflowapps.com`. A árvore de código corresponde ao subdiretório do frontend na base do monorepo. |
| Repositório separado do backend | `WarllesNoletoTech/Menu-Flow-backend/main` em `c2239bf956a9c40f7f6ad75207ce80f51daa11cf`, com a mesma árvore do backend na base do monorepo. A configuração do host de produção da API ficou fora da verificação. |

## Interface e componentes

- Tokens de cor, tipografia, espaçamento, superfícies, estados e foco. A marca usa os arquivos oficiais, com Montserrat e Inter carregadas localmente. As logomarcas das lojas permanecem vinculadas aos próprios cadastros.
- `DashboardShell` reúne navegação por perfil, menu recolhível, breadcrumb, cabeçalho de conta, tema e versão para celular. As preferências clara e escura persistem nos painéis.
- `PageHeader`, `Panel`, `MetricCard`, `ChartCard`, `StatusBadge`, `DataTable`, `Pagination`, `Dialog`, `EmptyState`, `ErrorState` e `LoadingState` centralizam padrões repetidos. Gráficos compartilham navegação por teclado e formatação de valores. Componentes como `OrdersList`, `CatalogManager`, `TablesWorkspace`, `AccountPage` e `BusinessHoursEditor` aplicam esses padrões às telas que já os reutilizavam.
- Administração, financeiro, loja e equipe ganham filtros, indicadores, gráficos e estados de interface de acordo com os dados disponíveis. Vitrine, checkout, comprovante, acompanhamento e conta do cliente têm novos layouts com a identidade própria de cada loja na vitrine.
- Landing, autenticação, páginas legais, ícones, manifesto, tela de instalação e fallback offline usam a nova identidade. Os três manifestos preservam `id`, `start_url` e escopo. O service worker atualiza o cache do Menu Flow e preserva os demais caches da origem.
- As dependências novas de frontend são `lucide-react`, `@fontsource-variable/inter` e `@fontsource-variable/montserrat`. Os gráficos usam componentes React e SVG do projeto.

## Backend e dados

- Os [indicadores administrativos](../../MENU-FLOW-2-ANALYTICS.md) usam agregações MongoDB de leitura e sessão `SUPER_ADMIN`. O dashboard aceita recortes de data, cidade, estado e loja. As consultas de WhatsApp e Rappidex retornam atividade agregada e omitem conteúdo privado e credenciais.
- `GET /restaurants/me/overview` e `GET /restaurants/me/overview/live` reutilizam a identificação do estabelecimento da sessão e as fontes de pedidos, faturamento, clientes e catálogo. Retornam séries e contagens agregadas. A fila ao vivo é limitada. Os comparativos usam períodos de duração equivalente no horário de Brasília.
- `GET /public/billing-plan` retorna somente os limites e valores em centavos das faixas públicas do plano padrão vigente. A leitura não cria planos nem expõe documentos internos.
- O novo visual dos PDFs institucionais usa um recurso empacotado junto ao build do NestJS. Os valores, tributos e dados exibidos continuam vindo das respectivas cobranças e relatórios. A taxa histórica continua usando o valor gravado por pedido. A taxa acumulada e a mensalidade recebida aparecem separadamente. O detalhamento semanal consulta pedidos concluídos e apresenta o período, sem executar fechamento ou liquidação.
- A entrega não exige migração de schema ou de dados. As bases de teste e a base da prévia são separadas da produção.

## Validação reproduzida

| Verificação | Resultado |
| --- | --- |
| Referência antes do redesign | 146 testes de backend e 22 de frontend passaram. O build de referência do frontend foi executado. |
| `npm test --workspace @menu-flow/backend` | 151 testes passaram com MongoDB descartável e zero pulados. A primeira rodada final detectou a mudança no texto de conexão manual do WhatsApp. O texto anterior foi restaurado e o teste e a suíte completa foram repetidos. |
| `npm test --workspace @menu-flow/frontend` | 25 testes passaram, zero pulados. |
| `npm run build` | Next.js e NestJS concluíram a compilação de produção. |
| `npm run lint` e `npm run typecheck` | Ambos concluídos com sucesso nos dois workspaces. |
| Chromium e API com banco descartável | Login e permissões, indicadores por perfil, filtros, catálogo, gerenciamento de estabelecimentos, operação, checkout, histórico do cliente, relatórios, PDF, exportação e PWA. O checklist diferencia navegação, mutações e testes automatizados. |
| Responsividade | Portal, autenticação, páginas legais, cardápio público e painéis principais foram verificados em 360, 390, 768, 1024, 1280, 1440 e 1920 px. Outras telas foram testadas nas larguras registradas no checklist. |

O checkout foi exercitado com um pedido de verdade na base de teste. A mudança de taxa entre cotação e confirmação retornou conflito e não gravou pedido. A nova confirmação gravou uma única taxa. Na operação de mesa, foram verificados por HTTP tanto o fluxo garçom → cozinha → caixa quanto a recusa de acesso fora da loja ou da função. No navegador, um pedido para retirada avançou da aceitação à conclusão e preservou os eventos na linha do tempo. Relatórios, PDF e recibo alternativo no navegador foram conferidos separadamente.

### Limites da verificação

Impressora física, instalação nativa do PWA, pagamentos com dinheiro real, disparo externo de notificações, credenciais e webhooks reais de WhatsApp e Rappidex, e liquidação de taxas ficaram fora da execução. A suíte automatizada e os cenários locais cobrem contratos, permissões e os caminhos descritos no checklist. A base atual possui configuração individual de IA, mas não traz consumo de provedor nem conversões atribuídas. Também não há integração iFood operacional, recuperação pública de senha ou registro de repasse semanal. As telas usam os dados disponíveis e registram quando uma medida não pode ser apurada.

## Publicação após aprovação

1. Revisar o PR e a prévia, guardar os IDs dos deploys ativos e confirmar a configuração efetiva de produção do backend.
2. Integrar a alteração aprovada no monorepo. Preparar alterações revisadas para os repositórios espelho a partir dos subdiretórios correspondentes, seguindo o fluxo de sincronização vigente de cada repositório.
3. Implantar primeiro o backend e conferir os endpoints de leitura e a disponibilidade da API. Implantar em seguida o frontend pelo projeto `menu-frontend` conectado ao repositório separado. Preservar os valores de API, domínios, permissões e integrações já configurados. `NEXT_PUBLIC_MENU_FLOW_WHATSAPP` é opcional e permite apontar o contato institucional para o número oficial.
4. Verificar a versão servida, login por perfil, atualização de sessão e pedidos, checkout, visualização de mensalidades e registro do service worker. Exercitar impressão e integrações externas com o procedimento operacional autorizado antes de ampliar o uso.

## Rollback

1. Restaurar primeiro o deployment anterior do frontend na Vercel. Conferir que os domínios atendem à versão anterior e que cardápio, login e pedidos respondem.
2. Se a versão da API também precisar ser revertida, restaurar o deploy anterior pelo provedor do backend. Confirmar a recuperação dos endpoints e da atualização de pedidos. Os deploys antigos e novos compartilham o mesmo schema.
3. Se a reversão precisar persistir no Git, abrir PRs de reversão nos repositórios envolvidos e sincronizar as referências pelo fluxo de publicação. Manter os dados gravados pelos pedidos. Conferir a atualização do service worker ao voltar ao deploy anterior, inclusive em uma sessão com PWA já instalado.

## Capturas da prévia

As imagens usam cadastros e pedidos de teste.

- Portal [desktop](capturas/landing-desktop.png) e [mobile](capturas/landing-mobile.png).
- Administração [claro](capturas/admin-claro.png), [escuro](capturas/admin-escuro.png) e [mobile](capturas/admin-mobile.png).
- [Visão geral do lojista](capturas/lojista.png) e [faturamento](capturas/faturamento.png).
- Operação [garçom](capturas/garcom.png), [cozinha](capturas/cozinha.png) e [caixa](capturas/caixa.png).
- [Cardápio](capturas/cardapio-desktop.png), [checkout móvel](capturas/checkout-mobile.png), [acompanhamento](capturas/acompanhamento-desktop.png) e [pedidos do cliente no tema escuro](capturas/cliente-pedidos-escuro.png).
