# Menu Flow — refinamento visual transversal

## Cobertura
A folha visual compartilhada é carregada no layout raiz. Abrange as rotas de Admin, Lojista, Funcionários e área privada de Cliente pelo DashboardShell, além do portal de lojas, login/cadastro, cardápio público e app de entregadores. Componentes reutilizados (painéis, indicadores, badges, tabelas, gráficos, estados de carregamento, formulários e diálogos) recebem um tratamento consistente. PDV/iFood, entregas e Integrações têm ajustes explícitos nos componentes. Não é uma reescrita individual de todas as telas.

## Decisões visuais
Preservar grafite, esmeralda, lima, fontes, logotipo, tema claro/escuro e cores semânticas. Hierarquia de títulos mais precisa, bordas suaves, sombras discretas, menus com seleção diferenciada, gráficos com gradiente e área de série baseada nos valores existentes. Login, cabeçalhos e navegação do entregador ganham acabamento próprio. Sem imagens ou bibliotecas novas.

## Movimento e performance
Transições de 140–200 ms e animação de opacidade de 180 ms apenas em navegação de painéis e troca de seção do entregador. Sem remontar componentes, travar botões, aguardar animação para operar, observar mutações de pedidos ou animar layout. Modais nativos mantêm abertura/fechamento e controle de scroll; preservados sticky, safe-area, teclado e áreas de toque. Respeita prefers-reduced-motion e impressão. Hover de elevação apenas em superfícies clicáveis com ponteiro preciso. Dados, permissões e integrações não são alterados.

## Validação
Quatro testes unitários/contratuais para movimento, cancelamento, preferência do usuário e stylesheet. A jornada de Chrome verifica CSS e redução de movimento, mantendo os testes de overflow. Opcionalmente, definir MF_VISUAL_FULL_AUDIT=1 ao executar scripts/evolution/verify.sh em ambiente local descartável para capturar todas as rotas de navegação dos perfis Admin, Lojista, Gerente e Cliente. Essa varredura não clica em ações operacionais. Rodar CI, builds e inspecionar capturas reais em desktop e mobile antes de publicar. O commit não confirma QA visual de todas as abas nem desempenho real em produção.
