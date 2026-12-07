# Menu Flow — fase 8.4 | Estabilidade, segurança e regressão

Base: Menu-Flow-fase8.3-consolidada.zip. A atualização é incremental e conserva os arquivos anteriores, inclusive hotfix OneSignal, banners e tela simplificada da taxa de desenvolvimento. Nenhuma alteração de preços, planos, permissões comerciais, schema de banco, variáveis de ambiente, configuração da IA, integrações externas ou identidade visual.

## Alterações

- `authenticated-request.ts`: descarta resultados de requisições cujo token deixou de ser o token da sessão original (STAFF/CUSTOMER). Um 401 atrasado não encerra uma nova sessão. O erro de sessão alterada não é tratado como 401 da nova conta.
- `AuthProvider.tsx`: revisões independentes para invalidar a validação de perfil anterior ao login/logout. Mantém sessões de cliente e operacional independentes.
- `orders.gateway.ts` + `socket-session.ts`: exige JWT com expiração válida e identidade atual; encerra a conexão no vencimento e revalida a associação do usuário à conta/loja a cada 60 segundos após o término da validação anterior. Falha de validação desconecta o socket por segurança. Timers são cancelados no disconnect. Eventos de clientes passam a ser apenas sinais de atualização; o painel de cliente existente recarrega via API autenticada. Payload operacional permanece igual para lojas/admin. O frontend descarta eventos de um token que deixou de ser o atual. Uma conexão encerrada pelo servidor pode exigir recarga do painel para voltar ao tempo real; as rotinas HTTP existentes não foram alteradas. A revogação de vínculo não é instantânea: há a janela de revalidação e a latência do banco.
- `weekly-fee.service.ts`: uma única referência de tempo para filtro, semana atual, prévia, resumo e classificação de cada linha, evitando inconsistências na mudança de competência. Isso não transforma as consultas paralelas em uma leitura transacional de snapshot; alterações concorrentes no banco ainda podem aparecer entre consultas.
- `WeeklyDevelopmentFee.tsx`: cancela requisições anteriores ao atualizar, ignora resultados obsoletos, evita polls sobrepostos ou em aba oculta, usa a consulta vigente após ação administrativa. Interface e filtros existentes do admin e visão simplificada do lojista preservados.

## Validação realizada neste ambiente

- Frontend: 44/44 testes executados, compilando as bibliotecas da suíte com o TypeScript global e tipos Node disponíveis. Inclui os 5 testes novos de respostas tardias e sessões independentes, e os testes anteriores do OneSignal.
- Backend: 75/75 testes selecionados executados sobre a transpilação local, incluindo 5 testes novos de monitoramento de socket, limites semanais, regras de cobrança, banners, lógica de IA, áudio e WhatsApp. Não equivale à suíte inteira. Em uma tentativa mais ampla, quatro arquivos de teste não carregaram por ausência de @nestjs/common (business-hours, order-whatsapp, report-whatsapp, whatsapp-human). Não houve falha de asserção nesses quatro arquivos: não foram executados.
- 244 arquivos TypeScript/TSX transpilados sem erros sintáticos. Transpilação não equivale a typecheck integral ou build Next/Nest.
- Testes adicionais de integração simulada do gateway e do relógio de apuração foram incluídos, mas dependem de NestJS e não foram executados neste ambiente.
- O registro npm não resolveu DNS; dependências completas não disponíveis. Build, typecheck integral, suites completas do backend, testes reais MongoDB/Heroku/Meta/OpenAI/OneSignal/Rappidex/iFood e carga em produção não foram homologados.

## Pontos pendentes de auditoria

A correção do domínio OneSignal continua dependente da configuração externa. A rotina anterior de logout do OneSignal precisa de revisão específica (usa o estado de inscrição após a limpeza da sessão, e o token fornecido não é utilizado); recomenda-se homologar troca de conta no mesmo navegador e avaliar verificação de identidade pelo provedor. Também permanece necessária a revisão da atomicidade das operações posteriores à criação do pedido (CRM, cupom, notificação) e do fechamento/repasse com MongoDB real em replica set. Não foram alteradas essas regras nem assumida sua segurança integral. A auditoria desta entrega é focal, não um pentest completo.

## Publicação e regressão antes de produção

Com Node 22, em ambiente de homologação: `npm ci`, `npm run typecheck`, `npm run test --workspace @menu-flow/frontend`, `npm run test --workspace @menu-flow/backend`, `npm run build`. Para suítes de integração MongoDB, usar exclusivamente banco descartável e as variáveis TEST_MONGODB_URI específicas indicadas nos arquivos de teste (nunca o banco de produção). Não são necessárias novas variáveis de ambiente nem migrações. Atualizar frontend e backend da mesma versão. Validar login/logout e troca de conta, pedidos em tempo real, alteração de vínculo/bloqueio com socket conectado, conclusão na virada de segunda para terça (Belém UTC-3), pagamento e PDF, banner desktop/mobile, notificações e integrações reais. Manter piloto de criação de pedidos IA desativado fora da homologação. Rollback de código: versão 8.3 consolidada, sem reset de banco.
