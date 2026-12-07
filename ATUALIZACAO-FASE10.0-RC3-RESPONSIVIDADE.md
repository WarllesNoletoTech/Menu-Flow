# Menu Flow 10.0 RC3 — Responsividade e UX

**Candidata à homologação. Não é certificação de compatibilidade integral.** Base: `Menu-Flow-fase10.0-RC2-operacoes-fidelidade.zip`. Nenhum arquivo original removido; backend, Printer, manifestos, service workers, OneSignal SDK, variáveis de ambiente, permissões, cálculos e contratos de API preservados. Não há novas dependências npm nem migração. Não foi realizado deploy.

## Alterações e problemas abordados

| Área | Problema observado no código | Alteração |
|---|---|---|
| Shell de todos os perfis | Menus longos e cabeçalho em áreas estreitas; estado da loja oculto em telas pequenas | Navegação interna rolável com rodapé, alvos maiores, fechamento ao trocar rota, estado compacto, safe areas, popovers roláveis |
| Grids administrativos, lojista, CRM, estoque, despesas e notificações | Grids por largura de janela, não por largura útil após sidebar | Grids de métricas com auto-fit e minmax, tracks flexíveis e texto quebrável |
| Financeiro | Colunas rígidas e controles extensos | Histórico com colunas fluidas, navegação com área de toque maior, valores e chaves sem corte forçado; apuração não alterada |
| Garçom/cozinha/caixa | Colunas rígidas em modais e controles de paginação | Tracks flexíveis, contas em três colunas só em área mais larga; paginação com quebra |
| Pedidos e catálogo | Indicadores em colunas estreitas, campos e seletores com mínimos grandes | Indicadores fluidos e configuração do catálogo em múltiplas colunas apenas quando há espaço |
| Cardápio/checkout | Barra fixa do carrinho pode cobrir conteúdo; modais em viewport reduzida | Barra sticky no fluxo, valores quebráveis, diálogo ajustado à altura visível, rodapé sem sticky em telas muito baixas |
| WhatsApp | Duas colunas em notebooks/tablets com sidebar expandida; mensagens longas | Duas colunas a partir de 1280 CSS px, retorno no mobile/tablet, scroll até conversa ao selecionar, área de mensagens dinâmica e quebra de palavras. Mantida a lógica de rolagem e envio |
| Gráficos | Legendas apertadas e valores inacessíveis em muitos pontos | Altura adaptável, redução de marcações em mobile, detalhe textual expansível com todos os pontos, memoização da filtragem |
| Tabelas | Risco de overflow da página por tabela larga | Região rolável local, foco de teclado e nome acessível para consumo de IA; mantidas colunas e ações |
| Landing/auth | Botões e popovers rígidos | Quebra de linhas, popovers roláveis, telefone com teclado adequado em cadastro administrativo |
| PWA | Aviso de instalação fixo sobre ações/carrinho | Aviso em fluxo antes do conteúdo, sem sobreposição fixa; comportamento de instalação mantido |
| Acessibilidade | Elementos estreitos e teclado móvel | Safe areas, campos e controles com limites, alvos maiores para toque, observador visualViewport sem bloquear zoom, diálogos nativos e motion reduzido preservados |

## Evidências e testes

Ver `docs/rc3/RELATORIO-TESTES.md`, `docs/rc3/INVENTARIO.md`, `docs/rc3/inventario-original.json`, `docs/rc3/ARQUIVOS-MODIFICADOS.txt`. Capturas em `docs/rc3/evidencias/` são de um **ensaio isolado de CSS** com dados sintéticos explicitamente rotulados, não de rotas reais nem de dados de produção. O ensaio usa o CSS real de globals.css e substitutos mínimos de utilitários Tailwind; não valida compilação Tailwind 3, hidratação, APIs ou componentes React. Não foi possível obter capturas das páginas reais porque a instalação/build não concluiu.

## Publicação (somente após homologação)

1. Criar branch/preview separado do ambiente atual. Não resetar o MongoDB. Usar banco e contas de teste, nunca disparos reais em massa.
2. Node 22; executar na raiz `npm ci`, `npm run typecheck`, `npm run test --workspace @menu-flow/frontend`, `npm run test --workspace @menu-flow/backend`, `npm run build`, `node scripts/check-release.js`. Não publicar se qualquer gate falhar.
3. Publicar preview Vercel com variáveis atuais e backend de homologação; conferir a origem configurada no OneSignal. O backend não necessita atualização para estas mudanças; se pipeline atualizar ambos, o código backend permanece idêntico.
4. Executar matriz de rotas reais com `scripts/check-responsive-pages.py` (instruções no relatório). Validar fluxos de negócio manualmente com dados controlados, impressão, downloads, teclado iOS/Android, PWA instalado e navegadores físicos.
5. Comparar LCP/INP/CLS da RC2 e RC3 em condições iguais. Aprovar publicação somente depois de resolver falhas reais. Fazer rollback do frontend para RC2 caso haja regressão.

## Decisões e limites

- Não se criou versão mobile duplicada nem se ocultou a página com overflow-x hidden global. Tabelas largas mantêm rolagem local. Não foram convertidas todas as tabelas em cards.
- O aviso de instalação foi movido para o início do documento para evitar sobreposição; não modifica a possibilidade de instalar pelas abas existentes.
- Os ajustes de layout não resolvem pendências funcionais anteriores da RC2 nem a configuração externa do OneSignal. Não foi demonstrada conformidade integral com WCAG 2.2 AA, compatibilidade com todos os navegadores, nem melhora de Core Web Vitals.
- Inventário automatizado é de fontes, não uma auditoria visual individual concluída de cada fluxo. O aceite exige homologação real ainda pendente.
