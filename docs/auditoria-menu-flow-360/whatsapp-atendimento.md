# Atendimento do WhatsApp no Menu Flow

Revisão de 12 de dezembro de 2026 sobre a base `b913eaf` do monorepositório Menu-Flow. Complementa a [auditoria do sistema](README.md). O foco foi a conversa que passa da IA para uma pessoa e a segurança do pedido quando o cliente muda de ideia.

## O que foi reproduzido

| Situação | Comportamento anterior | Comportamento verificado após a correção |
|---|---|---|
| “Me transfere pro atendente” e “Oi, quero falar com uma pessoa de verdade” | O reconhecimento local falhava e o cliente dependia da interpretação do modelo. | A fila reconhece o pedido, descarta a resposta atrasada da IA e deixa a conversa com a equipe. A mensagem personalizada da loja tem prioridade. |
| “Não quero falar com um atendente” | Uma classificação equivocada podia desviar o atendimento. | A recusa isolada mantém o fluxo automático sem chamar o modelo. Uma menção ao gerente ou um pedido para quatro pessoas também fica fora do atalho de atendimento humano. |
| “Não, muda só o refrigerante” e depois “sim” | No serviço de IA, com o modelo pedindo esclarecimento, o resumo anterior continuava válido e o segundo turno pôde criar uma compra simulada. A fila também verifica qual pergunta foi entregue. | O serviço pede qual bebida sai e qual entra. A revisão anterior perde a validade e o carrinho permanece. A troca exata por Fanta gera novo resumo com diferença de R$ 5,00 no catálogo de teste. Só a confirmação seguinte cria o pedido. |
| “A outra é sem queijo” | A pergunta genérica do modelo podia manter o resumo pronto para envio. | A IA pede que a pessoa identifique o item. Nenhum ingrediente é retirado por suposição. |
| “Qnt fica duas dessas?” e “Tem como dividir o sabor?” | A resposta voltava a pedir confirmação da compra. | O assistente pede a identificação do produto ou consulta os limites do grupo de sabores quando há uma única pizza identificável no carrinho. |
| “Meu pedido chegou errado” | A reclamação podia ser tratada como ajuste do carrinho atual. | O assistente registra o encaminhamento para a equipe e preserva o carrinho. O texto padrão acolhe o cliente sem prometer estorno, prazo ou reenvio. “Meu pedido tá errado” durante a montagem continua no fluxo de revisão. |
| Novo “oi” sem IA na mesma sessão | A apresentação e os anexos podiam voltar a cada saudação. | O bot responde brevemente. O cliente ainda pode pedir o cardápio. A saudação padrão da loja pausada evita convidar o cliente a pedir naquele momento. |
| Resposta “4” durante outra pergunta | O atalho de atendimento humano podia interromper a pergunta anterior antes de verificar o contexto. | A fila aguarda o turno anterior e confere a pergunta em aberto. O menu inicial mantém o atalho para a equipe. |
| Reserva de atendente expirada | A interface oferecia devolver a conversa à automação, mesmo sem reserva ativa. | O painel oferece assumir a conversa. O servidor mantém a exclusividade da reserva e oculta a identificação do operador na resposta do histórico. |

## Como verificar

- Executar `MONGOD_BINARY=/caminho/para/mongod node scripts/phase1/with-local-mongo.cjs npm run test:ia360` com banco descartável. A execução local usou Node 22.24.0 e MongoDB 8.0.16. Os 2.482 testes passaram, sendo 2.285 no backend, 109 no frontend e 88 nas verificações adicionais. Nenhum foi ignorado.
- Executar `npm run typecheck` e `npm run build -w @menu-flow/frontend`. Ambos passaram.
- As regressões estão em `whatsapp-human.test.js`, `whatsapp-queue-audit.test.js`, `whatsapp-rc49-agent.test.js` e `audit-ia-manual-replay.integration.test.js`. A fila foi exercitada com webhooks repetidos, chegada durante a resposta da IA e retomada por outro processo simulado. A disputa entre operadores foi verificada com MongoDB local.
- Em Chromium com API simulada, a página `/empresa/whatsapp` bloqueou a resposta para quem não detinha a reserva. Com reserva vencida, em larguras de 390 e 1.366 pixels, o clique em **Assumir atendimento** enviou uma única requisição com `human: true`. O botão de devolução apareceu após a atualização do histórico.

## Limites e validação em piloto

Os serviços da Meta e da OpenAI foram simulados. Os testes exercitam a lógica do Menu Flow e não medem a precisão do modelo em conversas reais. Frases fora das regras locais ainda dependem da configuração da loja e da interpretação do modelo. A transcrição permanece indisponível. O primeiro áudio pede uma mensagem escrita e um segundo áudio consecutivo distinto aciona a equipe.

Para validar em uma loja de teste, conferir a notificação na conta do atendente, a chegada de uma mensagem durante o atendimento manual, a devolução explícita ao automático e a revisão de uma troca de produto antes de confirmar. Verificar a entrega e a leitura no WhatsApp de teste. Não houve alteração de credenciais, variáveis de ambiente persistentes, preços ou estrutura do banco. A reversão pode ser feita revertendo o commit da PR.
