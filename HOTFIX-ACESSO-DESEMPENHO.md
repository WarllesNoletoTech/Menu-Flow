# Hotfix — acesso e desempenho do Menu Flow

Base: Menu-Flow-auditoria-correcoes.zip. Não houve acesso ao ambiente de produção, ao banco real ou aos logs do Heroku.

## Diagnóstico
- A auditoria anterior passou a injetar RestaurantModel no JwtGuard. TablesModule usa o guard e não importava AuthModule nem declarava RestaurantModel. Isso pode impedir o bootstrap da aplicação NestJS. A causa em produção deve ser confirmada nos logs.
- O EmpresaProvider vinculava sua função request ao pathname, recriando a função de carregamento, disparando consultas de contexto e remontagens em cada navegação.
- As duas consultas de autorização do JwtGuard eram sequenciais. Falhas de banco eram tratadas como credenciais inválidas (401), causando perda de sessão.

## Alterações
- Importação explícita de AuthModule nos módulos tables, printer, cash-register e notifications.
- Consultas de usuário e estabelecimento em paralelo, sem cache entre requisições; preserva bloqueio imediato, validação de papel, tenant e usuários excluídos.
- Erros de banco retornam 503 nos guards, sem remover a sessão como se o token fosse inválido.
- Carregamento de contexto do lojista independente da mudança de pathname; continua carregando na alteração do usuário/estabelecimento e nas atualizações explícitas.
- Novos testes de regressão em test/audit-guards.test.js e script de verificação isolada scripts/check-hotfix-auth.cjs.

## Validação executada
- npm test no frontend: 32/32 aprovados.
- Script isolado com transpileModule e dependências Nest simuladas: 6/6 verificações aprovadas (4 comportamentais e 2 estáticas).
- Análise de sintaxe TypeScript: 232 arquivos, zero erros de parsing.
- NÃO executados: build completo, inicialização real do NestJS, integração MongoDB, benchmark de desempenho, testes no site publicado. DNS indisponível para consulta direta ao Heroku. Os novos testes do backend que requerem NestJS não foram executados na suíte integrada.

## Publicação e diagnóstico
1. Validar primeiro com npm ci, npm run build e npm test --workspace @menu-flow/backend, em ambiente separado. Atualizar backend e frontend após validação.
2. Verificar logs do Heroku (More > View logs): procurar Nest can't resolve dependencies of the JwtGuard, RestaurantModel, H10, H12, erros MongoDB e mensagem de inicialização bem-sucedida.
3. FRONTEND_URL no Heroku deve permitir as origens realmente utilizadas: https://menuflowapps.com,https://www.menuflowapps.com (preservar quaisquer outras origens autorizadas necessárias). Sem barras finais. Não usar wildcard.
4. NEXT_PUBLIC_API_URL no Vercel deve apontar ao backend correto; comparar com URL do app Heroku. Se alterada, requer novo deploy frontend.
5. Testar login lojista e GET /restaurants/me; em DevTools Network verificar status e duração. Abrir outras abas do painel, conferir pedidos, mesas e caixa. Se persistir, fornecer logs, status HTTP e tempos.
6. Caso produção esteja fora do ar, considerar rollback da última release comprovadamente funcional do backend e, se necessário, frontend, verificando compatibilidade das alterações e preservando dados. Não resetar o banco. Não apagar variáveis. Não ativar piloto de pedidos IA durante a investigação.

Não foram modificadas regras de mensalidade, repasse, WhatsApp, IA ou Rappidex; não houve deploy.
