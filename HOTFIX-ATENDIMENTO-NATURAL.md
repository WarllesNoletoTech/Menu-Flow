# Menu Flow — atendimento WhatsApp natural

Base: Menu-Flow-hotfix-diagnostico-IA.zip.

## Mudanças
- Novos padrões curtos para todas as lojas, convencionais e com IA. A IA se identifica como IA; as lojas convencionais se identificam como assistente virtual. Saudação, entrega e transferência têm padrões preenchidos no painel. Textos legados ficam preservados no banco, mas não são mais usados até a loja salvar novos textos curtos. As mensagens personalizadas novas continuam editáveis (160 caracteres, sem URL externa inserida nos campos de resposta).
- URL única por loja, composta a partir do domínio configurado e slug. As variantes conhecidas `menuflowapps.com` e `menuflowexpress.vercel.app` são convertidas para `https://www.menuflowapps.com`. Não há atualização destrutiva do banco. Prévia automática do link desativada nos envios de WhatsApp.
- Pedidos em linguagem natural: nome sem prefixo, endereço em perguntas sucessivas, pagamento e troco sem comandos, confirmação explícita por sim/pode enviar. Identificador aleatório interno preservado para idempotência; não aparece na conversa. Confirmação exige cotação vigente e validação de preços pelo backend. A opção antiga de confirmação por código continua aceita para compatibilidade com mensagens anteriores.
- Busca com categoria, contexto do pedido e tamanho; correção explícita (pizza, não esfiha) remove a categoria rejeitada do carrinho, mantendo os outros itens. Listas até quatro produtos; uma escolha por vez; até cinco adicionais como exemplos. O cardápio completo permanece acessível pelo link, e o cliente pode escrever qualquer sabor disponível.
- Alerta visual e sonoro de atendimento humano da versão anterior preservado. Solicitação natural de atendente reconhecida. Durante a coleta do número da casa ou do troco, uma resposta numérica curta é interpretada nesse contexto, não como opção de menu.
- A função de abrir novo pedido aceita expressões como 'novo pedido' sem apagar uma confirmação em processamento.

## Validação
- 54 testes selecionados de backend aprovados (serviços de IA com mocks de banco e API quando aplicável); 32 testes de frontend aprovados.
- 232 arquivos TS/TSX transpilados sem diagnóstico de sintaxe. Não equivale a build/typecheck integral do NestJS/Next.js.
- O ambiente continua sem dependências completas para executar build e testes de integração com MongoDB, Meta e OpenAI reais. Nenhum deploy realizado.

## Implantação
1. Faça backup e valide `npm ci`, `npm run build` e `npm test` antes de publicar.
2. Atualize o backend e frontend a partir do ZIP; não apague o banco. Mantenha `WHATSAPP_PUBLIC_MENU_URL=https://www.menuflowapps.com`.
3. Mantenha IA habilitada somente na loja de homologação. `WHATSAPP_AI_ORDER_PILOT=true` somente quando for testar a criação de pedidos; flag global.
4. Teste saudação, pizza calabresa, tamanho, retirada/entrega, Pix/dinheiro, nome, confirmação, pedido no painel e atendimento humano com som habilitado.
5. Confira as taxas e o total no painel. Pix não é considerado pago só pela escolha do método. A IA não controla preços.
