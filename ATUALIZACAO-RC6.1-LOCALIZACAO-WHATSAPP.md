# Menu Flow RC6.1 — tratamento de localização do WhatsApp

Base: `Menu-Flow-RC6.1-integracao-Rappidex.zip` (versão com memória persistente, numeração Menu-0001 e integração Rappidex). O Rappidex não foi modificado.

## Comportamento
- A pergunta de localização orienta o envio da localização atual/fixa, não do compartilhamento em tempo real.
- Eventos de localização sem coordenadas válidas, ou com marcador explícito de localização ao vivo, recebem orientação para enviar um ponto fixo. Coordenadas inválidas não são gravadas no endereço.
- Eventos genéricos `unsupported`/`unknown` (e mensagens legadas não classificadas) recebem essa orientação somente quando o carrinho de entrega está efetivamente esperando localização, com endereço já preenchido e sem confirmação em processamento. O texto não afirma que o conteúdo era localização em tempo real, pois o evento genérico não permite identificá-lo. Outros tipos conhecidos de mídia e atendimentos fora desta situação conservam o tratamento anterior.
- Não há transferência humana automática nesses casos de recuperação. O carrinho, endereço e etapa permanecem intactos. A fila mantém deduplicação por ID da mensagem e respeita loja, janela de atendimento, pausa e atendimento humano.
- Cliente pode responder `sem localização`, `só o endereço`, `não consigo mandar minha localização`, `pode seguir sem localização`, etc. O backend prossegue com a preparação do pedido e revalida o carrinho, endereço, taxa e confirmação; não cria pedido automaticamente. A opção de localização continua facultativa. A memória previamente autorizada permanece sujeita às regras de consentimento existentes.
- Coordenadas fixas válidas e links de mapa continuam pelo fluxo existente, inclusive a integração Rappidex e o reaproveitamento autorizado de endereço. Sem GPS, o Rappidex utiliza a busca pelo endereço conforme a versão anterior.

## Arquivos
- `Menu-Flow-backend/src/whatsapp/whatsapp-location.ts` (novo)
- `Menu-Flow-backend/src/whatsapp/whatsapp-address.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-ai.service.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp.service.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp.schemas.ts` (novos valores opcionais de incomingKind, sem migração)
- `Menu-Flow-backend/test/whatsapp-location-recovery.test.js` (novo)
- `Menu-Flow-backend/test/whatsapp-ai-checkout.test.js`
- `docs/ia360/validar-offline.cjs` (inclui os novos testes e regressões de fila/áudio)
- `docs/ia360/validacao-rc6.1-localizacao.txt`

## Validação
`NODE_PATH=$(npm root -g) node docs/ia360/validar-offline.cjs`: 1.096 testes selecionados aprovados, zero falhas, 149 fontes TS transpiladas sintaticamente. Inclui 10 novos testes, e regressões adicionais de fila e áudio. Testes com dependências e serviços simulados, sem mensagens ou pedidos reais. `npm run build` no backend falhou porque o Nest CLI não está instalado neste ambiente (`nest: not found`). Build completo, typecheck e homologação Meta/MongoDB/Rappidex não foram realizados. O tratamento depende da Meta entregar um evento de mensagem; não pode responder a eventos que nunca chegam ao webhook. Não implementa rastreamento em tempo real ou botão nativo de solicitação de localização; mantém o envio textual para preservar a fila existente.

## Implantação e rollback
Não há variáveis novas, dependências, migração ou mudanças de frontend. Atualize somente o backend Menu Flow após o build de homologação. Teste numa loja de teste com entrega: solicite localização, envie localização em tempo real (verifique se Meta entrega evento), envie localização atual ou responda sem localização, confirme os valores e finalize; confira endereço/mapa no Rappidex após o aceite/liberação. Se necessário, reimplante o ZIP base, sem excluir pedidos ou contadores. Os novos valores incomingKind são opcionais; mensagens antigas pendentes com tipo não suportado mantêm o comportamento anterior na versão base. Não houve deploy.
