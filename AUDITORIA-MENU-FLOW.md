# Auditoria técnica do Menu Flow — revisão de segurança e integridade

Base: Menu-Flow-hotfix-build-login-whatsapp.zip (versão confirmada pelo usuário). A auditoria foi feita em uma cópia local. Nenhum deploy, acesso a banco real, alteração de dados, envio de WhatsApp ou consumo de OpenAI foi realizado.

## Resultado e escopo

Revisão estática direcionada aos módulos financeiros, autenticação, pedidos, WhatsApp, IA, Rappidex, impressora, caixa, mesas, suporte e frontend. O trabalho não constitui homologação completa nem auditoria exaustiva de todas as rotas. Foram feitas correções pontuais, mantendo o frontend original e o esquema de dados original. Não foram adicionadas dependências nem variáveis de ambiente.

## Achados corrigidos nesta versão

| Gravidade estimada | Achado no código anterior | Correção aplicada | Validação disponível |
|---|---|---|---|
| Alta | JWT de lojista/funcionário já emitido não consultava o bloqueio atual da loja. | JwtGuard consulta a existência da loja não bloqueada em cada requisição autenticada desses perfis. Cliente excluído também é recusado no guard opcional. | Sintaxe; testes de serviço adicionados, pendentes de dependências. |
| Alta | Cancelamento do cliente verificava PENDING antes de chamar um método que relia o pedido; aceite concorrente podia tornar o cancelamento indevido. | Exigir PENDING também na segunda leitura; o controle otimista já existente protege a gravação concorrente. DTO valida o motivo. | Sintaxe; teste de corrida adicionado, pendente. |
| Alta | Chave de idempotência de checkout podia devolver um pedido da mesma loja sem conferir telefone e origem, e a API truncava chaves longas. | Validar origem WEB/AI e telefone antes de devolver a confirmação anterior; recusar chave vazia, longa ou prefixo reservado wa-ai no checkout público. Preservar as chaves atuais da interface (UUID). | Sintaxe; teste de isolamento adicionado, pendente. |
| Alta | Webhook Rappidex podia aceitar/finalizar pedido PENDING ainda sem vínculo, apesar de a criação de entrega ocorrer após o aceite. | Recusar o evento para esse caso e rejeitar ID vazio ou status fora do contrato reconhecido. Preservar atualizações válidas de entregas existentes e fluxo já aceito. | Sintaxe; teste de serviço adicionado, pendente. |
| Alta | Agente Printer com chave válida não verificava bloqueio da loja. A confirmação tardia de falha podia reabrir impressão terminal. | Validar loja ativa; só confirmar trabalho reservado pelo dispositivo; atualizar condicionalmente por status, dispositivo e tentativa; terminal não é reaberto. | Sintaxe; dois testes adicionados, pendentes. |
| Média | Modelos antigos de faturamento podiam passar na validação mesmo com lacunas, sobreposição ou teto finito. | Validar cobertura completa de zero até faixa ilimitada e continuidade em centavos; manter a regra existente de fallback ao plano padrão para plano customizado inválido. | Testes de faixas executados e aprovados. |
| Média | Repasse podia ignorar pedidos antigos com data de recebimento explicitamente nula. Crédito podia ser marcado compensado sem referência. | Tratar campo nulo como não registrado; exigir referência para compensação negativa e centavos inteiros seguros. | Sintaxe; testes de serviço adicionados, pendentes. |
| Média | PDF semanal podia solicitar Pix para repasse pago, aberto, zero ou crédito negativo. | Remover instruções Pix desses casos; mostrar motivo correspondente. Não alterar PDF de mensalidade. | Novo teste de PDF executado e aprovado. |
| Média | Comandos convencionais podiam ser enviados à IA sem necessidade, gastando tokens e prejudicando a previsibilidade. | Responder comandos conhecidos sem inferência, após tratar comandos de carrinho em modo piloto; orientar quando carrinho está vazio. | Sintaxe; teste de comando adicionado, pendente. |
| Média | Mensagem repetida da Meta após interrupção antes de atualizar a conversa podia deixar a janela desatualizada. | Reconciliar lastIncomingAt ao detectar evento duplicado; não gerar nova resposta. Revalidar opt-out após processamento; aceitar status tardio de envio desconhecido quando metaId estiver disponível, sem regredir leitura/entrega. | Sintaxe; homologar webhooks reais. |

## Preservação das regras comerciais e operacionais

- Taxa global ajustável, ativação por estabelecimento, registro histórico por pedido, cobrança do consumidor e repasse semanal de terça a segunda continuam iguais. Valor não é recalculado retroativamente. Confirmação manual do efetivo recebimento continua necessária. Créditos negativos são compensados manualmente com referência, não abatidos automaticamente de outra fatura.
- Mensalidades e faixas atuais, login unificado, chamadas comerciais e botão flutuante do WhatsApp, central de suporte, cardápio e identidade visual permanecem como na base. Nenhum arquivo frontend foi modificado nesta revisão.
- WhatsApp continua com conexão manual exclusivamente pelo ADM, sem Embedded Signup; mecanismo de correção do erro 131030 preservado. Não mudar configuração da Meta nem Heroku/Vercel apenas por esta revisão.
- Não ativar o piloto de criação de pedidos por IA antes de homologação; manter WHATSAPP_AI_ORDER_PILOT=false.

## Riscos e pendências da auditoria

1. Crítico para homologação financeira: trocas simultâneas do plano padrão são feitas em operações separadas; verificar concorrência e evitar dois padrões ou nenhum padrão. Não foi alterado o mecanismo de persistência do plano nesta rodada. Modelos customizados antigos inválidos passam a seguir o fallback ao padrão, como já previsto; revisar contratos antes de emitir faturas.
2. Crítico: caixa e mesas possuem etapas financeiras em documentos distintos; testar pagamento, fechamento e sangria simultâneos, falha entre gravações, duplicação e estornos. Não foi reescrita a persistência desses módulos sem banco de teste.
3. Alto: o pedido web com cupom é criado antes da reserva/consumo definitivo do cupom. Verificar comportamento concorrente e recuperação após interrupção; eventual mudança transacional exige teste de integração.
4. Alto: os repasses usam transações MongoDB, que exigem replica set ou cluster compatível. Testar primeira cobrança, concorrência, virada da terça-feira, estorno, repasse zero/negativo e confirmação repetida. Não há prova de execução com MongoDB real.
5. Alto: o worker WhatsApp mantém lease por loja, processa sequencialmente e tem lote limitado. Testar saturação, expiração de lease, quedas, ordem de mensagens, limites de IA e múltiplos dynos. Não há garantia de escala nem limites de tokens absolutamente atômicos. A reconciliação de status sem metaId permanece pendente.
6. Alto: pedido IA ainda tem etapas estruturadas (endereço, pagamento e confirmação); verificar regras de pizza, adicionais, preço e disponibilidade mudando, perda de resposta, recuperação do carrinho, pausa humana e pedidos em duplicidade. A integração real não foi testada. A nova seleção de comandos conhecidos prioriza economia e mantém o menu convencional nessas solicitações; pedidos em linguagem natural seguem pela IA.
7. Segurança: o guard HTTP agora revalida bloqueio, mas conexões Socket.IO já abertas precisam de uma estratégia de revogação/revalidação de sessões para cessar imediatamente eventos após bloqueio. Rever também armazenamento de sessões no navegador e permissões por função no ambiente completo.
8. Impressão física: a nova proteção de confirmação não garante impressão física exatamente uma vez em caso de perda de resposta da impressora ou expiração do lease. Testar com agente Windows e duas estações.
9. iFood: não foi encontrado módulo direto de integração iFood no backend deste ZIP; a documentação INTEGRACAO_MENUFLOW_RAPPIDEX.md informa que a integração com Rappidex usa endpoints próprios. Auditoria da API iFood exige o projeto/serviço que a implementa. Não declarar integração iFood validada.
10. Suporte: revisão estática confirma escopo do lojista por restaurantId e status por administrador. Testes reais de isolamento, reabertura e interface continuam pendentes. Login e responsividade também precisam de validação no navegador.
11. Dependências e segurança de terceiros: não foi possível instalar dependências completas nem consultar vulnerabilidades do npm. Não afirmar que o sistema não tem vulnerabilidades.

## Testes realmente realizados

- Node.js v22.16.0, npm 10.9.2, TypeScript global.
- `npm test` no frontend: 32/32 passaram. O script compila os módulos de teste selecionados, não o frontend completo.
- Backend: transpilar sintaticamente fontes com `transpileModule`, depois executar `node --test test/{addon-pricing,billing-plan-selection,billing-rules,weekly-fee-logic,whatsapp-ai-logic,whatsapp.recipient,whatsapp.signup,whatsapp.manual-only,web-push-native}.test.js`: 48/48 passaram. Inclui testes legados de onboarding, embora a funcionalidade não esteja exposta. Os dois novos testes de validação de faixas e PDF foram efetivamente executados.
- Total: 80 testes executados, 80 passaram. A transpilação sintática de 232 arquivos TS/TSX não apresentou diagnóstico de sintaxe. Não equivale ao typecheck completo.
- Novos testes nos arquivos audit-guards.test.js (6 casos), checkout-development-fee.test.js, order-status-update.test.js e whatsapp.test.js (1 caso em cada): **9 novos casos pendentes** (dependem de NestJS/Mongoose). Não incluídos nos 80 aprovados.
- `npm ci --offline`: ENOTCACHED (Nest CLI ausente). Instalação online indisponível: registry.npmjs.org não resolve DNS. Tentativas de `npm run build --workspace @menu-flow/backend` e frontend falharam com nest/next not found. Nenhum build completo aprovado.
- Sem testes reais com MongoDB, Meta, OpenAI, Rappidex, iFood ou impressora; sem teste de carga. Não há autorização para produção nesta entrega.

## Como validar antes de publicar

Em uma cópia do projeto com Node 22 e acesso ao npm:

```bash
npm ci
npm run build --workspace @menu-flow/backend
npm run build --workspace @menu-flow/frontend
npm test --workspace @menu-flow/backend
npm test --workspace @menu-flow/frontend
```

Para os testes integrados, conferir variáveis `*_TEST_MONGODB_URI` e apontar exclusivamente a banco descartável (replica set para transações), nunca a base de produção. Alguns testes criam e removem bancos de teste. Conferir os requisitos no início de cada teste. Configurar as variáveis já existentes do projeto sem divulgar chaves. Manter piloto IA desligado e testar em loja de homologação. Após builds e regressões, validar manualmente login, taxa global, pagamentos e repasse, cancelamentos, webhook, impressão, suporte e os cenários de concorrência acima. Somente então autorizar deploy.

## Decisões de implementação

Correções conservadoras sem alteração de regras comerciais ou do frontend. O bloqueio do estabelecimento impede também requisições de usuários com JWT já emitido e agente de impressão; administrador geral continua com acesso. Evento desconhecido Rappidex passa a ser recusado; se o contrato externo introduzir novos status, atualizar o mapeamento após homologação. Não foram criados endpoints de conexão automática nem novas variáveis. Não resetar o banco.
