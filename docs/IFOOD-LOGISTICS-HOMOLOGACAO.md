# Menu Flow Logistics — ambiente funcional de teste (rascunho)
Base: 2ba75b53aa6b8ba085348d0d8cd0af524ef20c86. Não substitui o PDV homologado. Esta fase implementa um fluxo separado para pedidos oficiais de teste, NÃO habilita Logistics para corridas comerciais. Produção permanece no fluxo anterior até integração com courier_jobs, repasses, reserva bilateral e testes reais.

## Configuração (após revisão, builds e testes)
- Somente três novas variáveis: IFOOD_LOGISTICS_ENABLED=true, IFOOD_LOGISTICS_CLIENT_ID e IFOOD_LOGISTICS_CLIENT_SECRET do aplicativo Logistics de teste.
- RAPPIDEX_API_URL e RAPPIDEX_INTEGRATION_SECRET existentes continuam necessários para a integração; não são novas configurações.
- Admin geral > Integrações > iFood > iFood Logistics · Configuração da homologação.
- Selecione uma loja exclusivamente de teste, com merchant vinculado ao PDV e modalidade OWN, e um funcionário COURIER ativo da mesma loja, com perfil/telefone válidos e sem corrida em andamento.
- Confirme o uso exclusivo para teste e inicie a sessão. O servidor registra a data UTC automaticamente. Uma única sessão fica ativa por aplicação; o estado é persistido no MongoDB e compartilhado por todos os dynos.
- Não é preciso cadastrar IFOOD_LOGISTICS_TEST_MERCHANT_ID, IFOOD_LOGISTICS_TEST_DRIVER_ID ou IFOOD_LOGISTICS_TEST_SINCE. A seleção não cria allowlist global: a flag oficial test/isTest continua obrigatória e o Rappidex precisa retornar recibo positivo de isolamento. A allowlist existente dos testes PDV pode permanecer como antes.
- URL do webhook: https://menuflow-4b754a422fe3.herokuapp.com/integrations/ifood/logistics/webhook. Assinatura HMAC SHA256 com Client Secret Logistics, HTTP 202 após persistência.
- Não modificar IFOOD_CLIENT_ID/SECRET ou webhook do PDV. Pedidos próprios criados no merchant exclusivo durante a sessão têm despacho reservado ao Logistics, inclusive após encerramento, para impedir despacho duplo. Pedidos anteriores e outras lojas não entram nessa reserva.
- Encerrar a sessão pelo mesmo painel. Sessões com operação iniciada ou pendente sem evento terminal não podem ser encerradas; não há finalização automática. Histórico de sessão persistido, sem TTL. Não desative o recurso nem troque credenciais com operações pendentes.
- Migração: se o fluxo anterior por variáveis já tiver sido usado, conclua/cancele os pedidos e desative a sessão anterior antes de publicar esta versão. Não há migração automática de sessões antigas; a criação de nova sessão fica bloqueada enquanto houver operações antigas sem estado terminal. Depois remova as três antigas variáveis TEST_ se cadastradas.
- Não há corridas reais, repasses ou notificações no workspace de homologação.

## Evidências
1. Integrações > iFood Logistics: testar OAuth e acesso Merchant; autorização de cada operação é comprovada no teste real, não pelo token.
2. Gerar pedido oficial, receber eventos no webhook e consultar detalhes Logistics. Flag oficial isTest/test deve ser verdadeira.
3. Atribuir motoboy de teste (lojista ou aceite no painel do motoboy).
4. Login do motoboy: indo à origem, chegou, retirada/despacho (pedido pronto, janela agendada respeitada), chegada no destino.
5. Após DELIVERY_DROP_CODE_REQUESTED, testar código incorreto e correto informado pelo iFood. Nunca inventar códigos.
6. Capturar HTTP e eventos confirmatórios reais; CONCLUDED não é prova de código validado.
7. Aguardar confirmação antes de cada operação. 202 não avança etapa. 409, timeout e 5xx ficam bloqueados para conciliação; não reenviar automaticamente. 429 respeita Retry-After; token independente renovado uma vez após 401.
8. Confirmar ausência de corrida Rappidex ativa e de lançamentos financeiros/notificações reais.

## Limitações e validação pendente
Fluxo próprio comercial, eventos de transportador iFood na interface PDV, reassociação/troca de entregador e recuperação operacional de resultado ambíguo ainda precisam ser integrados. Não há fallback polling Logistics nesta fase. Confirmar os nomes dos eventos e formato de resposta de código com a API real; não contornar a confirmação caso um evento não chegue. Não há certificação de homologação até os testes com iFood e aprovação formal.
Referências: https://developer.ifood.com.br/en-US/docs/food/guides/modules/logistics/homologation ; https://developer.ifood.com.br/en-US/docs/guides/modules/logistics/details/ ; https://developer.ifood.com.br/en-US/docs/food/guides/modules/events/webhook-request
