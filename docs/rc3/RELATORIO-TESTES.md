# Relatório de validação RC3

Ambiente: Linux, Node 22.16.0, npm 10.9.2, TypeScript global 5.8.3, Chromium local headless via Python Playwright. Nenhum acesso a MongoDB, credenciais de homologação ou execução Next.js disponível. Não houve alteração de produção.

| Verificação | Resultado efetivo |
|---|---|
| npm ci offline | Falhou: ENOTCACHED (NestJS) |
| npm ci normal | Interrompido após 18 s (exit 124); instalação não concluída |
| Testes frontend configurados | 44/44 aprovados, usando tsc global e tipos Node disponíveis no ambiente temporário |
| Testes backend configurados | Comando falhou no build preparatório: nest não encontrado; suíte não executada |
| Typecheck raiz | Falhou por módulos React, Next e outras dependências ausentes; não é aprovação de tipagem |
| Build raiz | Falhou: next não encontrado; backend não chegou a executar neste comando |
| Script check-release.js | Falhou no primeiro gate de typecheck; demais gates não executados por esse script |
| Transpilação sintática TS/TSX | 268 arquivos, zero erros sintáticos; não equivale a typecheck |
| Ensaio isolado CSS / Chromium | 31/31 viewports, 248/248 verificações; inclui as 25 dimensões exigidas e seis adicionais |
| Auditoria de rotas reais | Não executada (sem servidor de homologação e sessões) |
| Capturas de rotas reais | Não geradas; 6 capturas de ensaio isolado disponíveis |
| Safari/WebKit, Firefox, Edge, Samsung Internet, Android/iOS físicos | Não executados |
| Zoom real 200%, modo standalone, teclado virtual real, telas dobráveis físicas, leitores de tela | Não executados |
| Fluxos de criação de pedidos, caixa, cozinha, impressão, PDF, estoque, fidelidade, integrações | Não homologados; 44 testes frontend existentes não equivalem a E2E |
| Core Web Vitals antes/depois | Não medidos. Metas: LCP <= 2,5s; INP <= 200ms; CLS <= 0,1 |

Arquivos `.log` registram os comandos realmente executados. Os logs de typecheck contêm erros em cascata decorrentes da instalação incompleta. O ensaio isolado usa globals.css real e utilitários estruturais mínimos próprios do fixture, não o CSS compilado do Next. Cada cenário testa largura do documento, tabela local, limites do diálogo, Escape, tema, largura em tema escuro, preservação de campo ao trocar dimensões e menu do fixture (desktop tratado como não aplicável ao drawer mobile). O JSON registra o resultado individual. Não se deve interpretar os 248 resultados como 248 testes de rotas ou funcionalidades de negócio.

## Reproduzir ensaio isolado

Instalar Python Playwright em ambiente próprio; possuir Chromium. Rodar `CHROMIUM_PATH=/usr/bin/chromium python scripts/check-responsive-css.py` (no Windows, ajustar caminho do executável). O script gera JSON e capturas em docs/rc3.

## Reproduzir auditoria de rotas reais

1. Em servidor isolado com dados de teste e backend compatível, preparar sessões por perfil via Playwright `storage_state` (arquivos privados fora do repositório; nunca commitar tokens). Exemplo: `MF_STATE_ADMIN`, `MF_STATE_LOJISTA`, `MF_STATE_GARCOM`, `MF_STATE_COZINHA`, `MF_STATE_CAIXA`, `MF_STATE_CLIENTE`. Contas de funcionários devem possuir permissões reais de teste.
2. Configurar `MF_STAGING_URL`, `MF_TEST_ENV_CONFIRMED=1`, `MF_TEST_SLUG`, `MF_TEST_RESTAURANT_ID`, `MF_TEST_TRACKING_PATH` (incluindo token de um pedido de teste). `MF_BROWSERS=chromium,firefox,webkit` se instalados; `MF_TEST_OUTPUT` escolhe destino. O script bloqueia domínio de produção conhecido. Não usar dados pessoais reais nas capturas.
3. Executar `python scripts/check-responsive-pages.py`. A matriz é somente leitura: verifica navegação, largura, erros JS, drawer quando disponível e captura as rotas; não confirma pagamentos nem cria pedidos. Falhas e omissões são registradas, não ignoradas como aprovação. Rotas proibidas para um perfil exigem conferir se a negativa é esperada.
4. Completar manualmente cenários funcionais por perfil: login/logout, rotação e zoom durante formulário, modais, carrinho/adicionais/pizza, cupom e checkout em ambiente de teste, acompanhamento, abrir mesa, enviar à cozinha, fechar conta e impressão, editar catálogo, relatórios e PDF, confirmação de cobrança e estorno, CRM, estoque, marketing/fidelidade, mensagens WhatsApp de teste, OneSignal e PWA. Conferir estados vazios, carregamento, falhas de API, textos grandes e listas extensas, navegação por teclado e leitor de tela. Comparar screenshots RC2/RC3 e verificar se ações não ficam encobertas.
5. Medir Core Web Vitals com Lighthouse/Web Vitals em preview RC2 e RC3 sob a mesma rede, hardware, viewport, dados e cache; INP requer interações representativas. Registrar resultados e variação, sem extrapolar o ensaio CSS.

**Aceite final: NÃO atingido.** Candidata à homologação; aprovação depende dos gates e verificações acima.
