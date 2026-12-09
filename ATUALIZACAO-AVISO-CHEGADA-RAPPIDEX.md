# Menu Flow RC6.1 — aviso WhatsApp de chegada ao destino

Base: `Menu-Flow-RC6.1-status-Rappidex.zip`. O Rappidex não precisa de atualização adicional, desde que já esteja usando a versão `Rappidex-status-Menu-Flow.zip`.

## Comportamento

- O callback autenticado e validado do Rappidex com status `CHEGOU_DESTINO` registra `rappidexArrivalAt` no pedido, salva o status e publica a atualização existente. Depois enfileira uma mensagem OUT de regra com chave `rappidex-arrival:<id do pedido>`.
- A mensagem contém o número do pedido e avisa que o entregador chegou. Não envia endereço, coordenadas ou token público. Não utiliza a OpenAI.
- O envio reutiliza a fila e as credenciais do WhatsApp do estabelecimento. A chave única e a reivindicação atômica do envio evitam duplicidade por reentrega do webhook. Uma falha de banco durante a inclusão na fila retorna erro ao Rappidex para que a retentativa de callback possa recuperar o envio mesmo depois de o status ter sido salvo. Não há reenvio cego após resultado incerto da Meta.
- Se o aviso ainda não foi enviado e o pedido foi concluído/cancelado, o worker descarta a mensagem. Para evitar notificações obsoletas, a chegada expira após 15 minutos. Não é reenviado por uma mudança para `AGUARDANDO_CODIGO` se já existe registro de saída.
- A sessão do robô pode estar encerrada, sem ser reaberta pelo aviso. Continuam valendo o bloqueio da loja, o WhatsApp habilitado e conectado, o opt-out, a janela de 24 horas desde a última mensagem recebida, a verificação da identidade da loja e do número.
- Pedido IA: exige identificação da conversa original pelo vínculo `wa-ai`. Pedido WEB: exige conversa existente com número brasileiro correspondente e dentro da janela. Não dispara mensagens para números sem conversa correspondente. Não há suporte a templates aprovados fora da janela; nesses casos somente o acompanhamento/status existente continua. O telefone informado no pedido web é um destinatário declarado no checkout, não prova independente de identidade; não são enviados dados privados do pedido.
- O campo novo é opcional; não é necessária migração de dados. Pedidos históricos não recebem avisos retroativos automaticamente. Não são necessárias novas variáveis nem novos pacotes.

## Arquivos alterados

- `Menu-Flow-backend/src/common/schemas.ts`: campo opcional `rappidexArrivalAt`.
- `Menu-Flow-backend/src/integrations/integrations.module.ts`: registro do serviço e modelos já existentes.
- `Menu-Flow-backend/src/integrations/rappidex.service.ts`: disparo após persistência e retentativa em webhook duplicado.
- `Menu-Flow-backend/src/integrations/rappidex-arrival-notice.service.ts`: novo serviço de enfileiramento.
- `Menu-Flow-backend/src/whatsapp/whatsapp.service.ts`: verificação de validade antes do envio e exceção controlada para sessão encerrada.
- `Menu-Flow-backend/test/rappidex-arrival-notice.offline.cjs`: 11 novos testes offline.

## Validação

Em `Menu-Flow-backend`, com TypeScript disponível: `node --test test/rappidex-arrival-notice.offline.cjs test/rappidex-status-sync.offline.cjs` (18/18 aprovados, dos quais 11 novos). Os testes executam classes de produção transpiladas com serviços simulados. A verificação sintática de 150 fontes TS do backend não encontrou erros. Não foi possível executar o build completo (`nest: not found`, dependências ausentes), nem validar MongoDB/Meta/Rappidex reais. Não foram enviadas mensagens reais.

## Implantação e rollback

Atualizar apenas o backend Menu Flow, mantendo as variáveis existentes. Fazer o teste em estabelecimento habilitado com conversa WhatsApp recente, pedido de entrega aceito, liberação, atribuição, coleta e chegada ao destino. Conferir o painel, acompanhamento, histórico WhatsApp, um único aviso e a conclusão. Para rollback, reimplantar o ZIP base; o campo opcional não interfere no código anterior. Se houver avisos pendentes na fila durante rollback, cancelar administrativamente esses registros antes de reimplantar a versão anterior para evitar que a verificação de validade do novo worker seja ignorada.
