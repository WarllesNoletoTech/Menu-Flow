# Menu Flow — atualização das etapas 3 a 6 e melhorias adicionais

Base: `Menu-Flow-main (3)(1).zip` (etapas 1 e 2 previamente implementadas). Não foi feito deploy e nenhum banco real foi acessado. Esta é uma versão candidata a homologação, não uma versão certificada para produção.

## O que mudou

- Login principal `/login` unificado: o servidor autentica e informa o perfil; redirecionamento restrito ao painel do perfil. Sessões de equipe e cliente continuam independentes. Cadastro de cliente acessível separadamente. Os links comerciais usam `NEXT_PUBLIC_MENU_FLOW_WHATSAPP`, com alternativa para a área de contato se não configurado.
- Marca pública e metadados: Menu Flow, sem o sufixo 2.0. Botão flutuante de demonstração na página inicial. O número comercial deve ser configurado no Vercel, não é o número de teste da Meta.
- Suporte: `/empresa/suporte` (formulário, categoria, assunto, descrição, histórico, respostas) e `/admin/suporte` (todos os chamados, filtros, respostas, status). API autenticada `/support/tickets`; o backend aplica escopo da loja e bloqueia clientes e funcionários. Status: aberto, em atendimento, resolvido. Limite de 200 respostas por chamado; reabertura pelo admin. Não há notificação por e-mail/push, anexos ou SLA nesta versão.
- Etapa 3: repasse independente da mensalidade na aba Assinatura/Mensalidades; semana terça 00:00 até terça seguinte 00:00 exclusiva (Belém); vencimento até o final da terça seguinte. Cada pedido mantém seu valor de taxa original. Recebimento explícito, lançamento de ajuste por estorno integral, confirmação de repasse pelo admin, PDF e link de cobrança WhatsApp. O status do fechamento é derivado do calendário e os lançamentos persistem no MongoDB, sem depender de cron. O sistema atual não tem comprovação universal de pagamento do consumidor; o lojista ou admin deve confirmar o recebimento real, e o pedido deve estar concluído. Não confundir forma de pagamento com confirmação de pagamento. Lançamentos são na semana da confirmação ou estorno. O repasse não é um Pix automático. As transações exigem MongoDB replica set/Atlas; não use um servidor standalone. O documento de repasse contém as entradas; testar volume antes de uso em grande escala. A confirmação de estorno é administrativa e não executa transferência ao cliente. Ainda não há integração de conciliação com adquirentes, filtros de cidade/estado completos, nem auditoria financeira integrada validada.
- Etapa 4: respostas convencionais melhoradas, saudação por horário/nome, palavras-chave, aviso de loja fechada, opção 5 de acompanhamento do pedido mais recente associado ao telefone exato e à loja. Mantém opções 1–4, MENU e SAIR. Modo convencional não chama a OpenAI. Ainda usa menu em texto, não botões/listas interativas.
- Etapas 5 e 6: integração inicial com OpenAI Responses API, sem SDK adicional, leitura limitada do catálogo por loja, saídas estruturadas, validação de IDs e quantidades, contexto curto, limites de chamadas por loja/dia/mês/conversa, timeout, uso estimado de tokens e custos. Não envia credenciais nem identificadores explícitos de cliente ao modelo; redige identificadores comuns, mas é necessário avaliar privacidade de mensagens livres. O backend decide preços e executa o checkout existente com origem AI, não o modelo. Carrinho persistente, complementos conforme catálogo, entrega/retirada, pagamento, troco, resumo, código explícito de confirmação de 10 minutos e chave de idempotência. A seleção dos itens é interpretada pela IA, mas o endereço, pagamento e confirmação usam comandos estruturados. Valida novamente a cotação antes de criar. Em caso de resultado incerto, encaminha para conferência humana. A criação de pedidos pela IA é piloto, desativada por padrão, e requer homologação. A interface administrativa mostra estimativas do mês; valores sem confirmação/preço são incompletos. Não há testes reais de OpenAI/Meta, nem validação de ponta a ponta de pizzas complexas, pagamentos, concorrência entre processos, Rappidex, impressão e custos. Modelo e limites são configurados no Heroku (não por interface global nesta versão). A conversão exata por conversa e a renovação de credenciais continuam fora do escopo concluído.
- Conexão do WhatsApp permanece manual exclusivamente pelo administrador; preservados os webhooks e a lógica de fallback 131030 para remetentes de teste. Não foi reintroduzido Embedded Signup.

## Configurar

Vercel (Production, frontend): `NEXT_PUBLIC_MENU_FLOW_WHATSAPP` com o telefone comercial real, DDI 55 e DDD, apenas dígitos. Faça novo build após alterar. Sem o número, o CTA aponta para a seção de contato.

Heroku (backend, apenas quando desejar testar IA):
- `OPENAI_API_KEY` — segredo do projeto OpenAI; nunca incluir no frontend.
- `WHATSAPP_AI_MODEL` — ID de um modelo disponível na sua conta com Structured Outputs na Responses API. Confirme disponibilidade antes de definir.
- `WHATSAPP_AI_ORDER_PILOT=false` — manter false até homologar; true somente em ambiente de testes isolado inicialmente.
- `WHATSAPP_AI_DAILY_CALLS=200`, `WHATSAPP_AI_MONTHLY_CALLS=3000`, `WHATSAPP_AI_CONVERSATION_CALLS=20` — limites conservadores de chamadas por loja e por conversa, não tetos absolutos de gastos. Há reserva persistente por mensagem; testar com vários dynos.
- `WHATSAPP_AI_INPUT_USD_PER_MILLION`, `WHATSAPP_AI_OUTPUT_USD_PER_MILLION`, `WHATSAPP_AI_USD_BRL` — tarifas reais e câmbio para a estimativa (não invente valores; configure conforme o modelo). Se ausentes, custos ficam não precificados.
- Manter todas as variáveis atuais do WhatsApp, MongoDB, JWT e frontend. Não alterar a chave de criptografia.
- Habilitar IA apenas em loja de demonstração pelo admin. Sem chave/modelo, o robô usa regras convencionais. Não resetar o banco.

## Homologação

1. Criar branch separada e usar cópia de banco de testes com acesso restrito. Instalar dependências com `npm ci` na raiz (Node 22). Executar `npm run typecheck`, `npm run build`, `npm test --workspace @menu-flow/frontend` e `npm test --workspace @menu-flow/backend`. Não promover se houver erro.
2. Verificar login dos quatro perfis, retorno protegido e logout independente. Conferir CTA em desktop/celular. Criar chamado em loja A, tentar abrir como B, responder como administrador, fechar e verificar histórico.
3. Testar dois estabelecimentos, alteração da taxa global durante a semana, pedidos concluídos pagos/não pagos, cancelamentos, estorno posterior, duplicidade e concorrência, virada da terça, PDF/Pix, mensalidade separada. Testar transações com replica set e volumes maiores.
4. Testar bot convencional sem chave OpenAI, opções 1–5, pausa e atendimento humano, mais de um telefone autorizado na Meta e isolamento.
5. Testar IA apenas em homologação com modelo válido, consultas, limite/timeout, isolamento, tentativas de manipulação, carrinho, preço alterado, confirmação duplicada, endereço e forma de pagamento, pizzas/adicionais, pedido criado uma única vez, impressão, Rappidex e relatórios. Validar que custos de conversas abandonadas aparecem nos indicadores. Manter piloto desligado em produção até finalizar.
6. `SUPPORT_TEST_MONGODB_URI` permite executar o novo teste integrado de suporte em banco descartável (database temporário). Use também as variáveis de teste já documentadas no projeto para WhatsApp e taxas. Não apontar para banco de produção.

## Verificações efetivamente executadas neste ambiente

- Transpilação/sintaxe isolada de 227 arquivos TS/TSX: zero diagnósticos de sintaxe. Não equivale a typecheck ou build completo.
- 46 testes unitários aprovados (frontend, separação/roteamento de sessões, regras de semana, regras de validação/custo IA, fallback de destinatário 131030). Um novo teste integrado de suporte foi ignorado porque não há URI MongoDB de testes. Demais testes de backend que requerem Nest/Mongoose não foram executados.
- Tentativa de instalar dependências falhou: cache npm sem os pacotes necessários; binários `nest` e `next` indisponíveis. Ambos os builds completos foram tentados e falharam por essa ausência. Não foram executados testes E2E, testes de carga ou API real, nem houve deploy.
- O arquivo `RELATORIO-TESTES-ATUALIZACAO.txt` contém a saída do runner de testes isolados.
