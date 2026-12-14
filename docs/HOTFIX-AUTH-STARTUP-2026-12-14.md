# Hotfix de login e disponibilidade

- Timeout de 15 segundos no login unificado, autenticação/cadastro do cliente e validação de sessão. Inclui leitura da resposta; cancelamento por desmontagem e liberação do formulário. Não reenviar automaticamente login nem cadastro, não apagar sessões em erro transitório. Mantém papéis, JWT, separação de sessões e validação do estabelecimento.
- Índices de Logistics operacional, sessões/fluxo legado e repasses agrupados: inicialização não bloqueante. Operações dependentes falham fechadas com 503 até índices prontos, inclusive índices únicos; retentativa sob demanda após 30 segundos. Não desabilitar constraints, apagar dados ou ignorar erro de índice.
- Recuperação de comandos Logistics passa a um worker separado de 15 segundos, sem travar a fila normal de três segundos. Mantém claims e idempotência; comandos de envio imediato permanecem como antes.
- GET /health verifica conexão e ping do MongoDB; retorna 200 quando acessível e 503 caso contrário. Não depende de Meta, iFood ou Rappidex. Não expõe informações sensíveis.
- Sem novas variáveis de ambiente nem alteração nas regras comerciais.

## Validação e implantação
Executar npm ci, npm run typecheck, npm run test --workspace @menu-flow/frontend, npm run test --workspace @menu-flow/backend e npm run build. Executar testes de integração em replica set MongoDB isolado com MERCHANT_OPERATIONS_TEST_MONGODB_URI; validar bootstrap real com iFood habilitado e com falha simulada de índice opcional. Testar /health, /auth/login e /auth/me para os perfis de administrador, lojista, funcionário, entregador e cliente. Validar entregas Logistics, repasses e WhatsApp. Usar ambiente de teste; nunca conectar CI ao banco de produção.
A causa exata da indisponibilidade em produção requer logs e confirmação do release implantado. Verificar FRONTEND_URL, NEXT_PUBLIC_API_URL e conexão do Atlas; não ampliar CORS indiscriminadamente. Não publicar sem builds e validação. Não há rollback automático.
