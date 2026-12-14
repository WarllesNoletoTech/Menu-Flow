# Menu Flow Logistics — ambiente funcional de teste (rascunho)
Base: 2ba75b53aa6b8ba085348d0d8cd0af524ef20c86. Não substitui o PDV homologado. Esta fase implementa um fluxo separado para pedidos oficiais de teste, NÃO habilita Logistics para corridas comerciais. Produção permanece no fluxo anterior até integração com courier_jobs, repasses, reserva bilateral e testes reais.

## Configuração (após revisão, builds e testes)
- IFOOD_LOGISTICS_ENABLED=true, IFOOD_LOGISTICS_CLIENT_ID e IFOOD_LOGISTICS_CLIENT_SECRET: novo app Logistics.
- IFOOD_LOGISTICS_TEST_MERCHANT_ID: merchant exclusivamente de teste; incluir em IFOOD_HOMOLOGATION_MERCHANT_IDS no Menu Flow e Rappidex.
- IFOOD_LOGISTICS_TEST_DRIVER_ID: ObjectId de funcionário COURIER ativo da loja, nome e telefone válidos.
- IFOOD_LOGISTICS_TEST_SINCE: timestamp ISO em UTC do início da sessão (não reutilizar pedidos antigos).
- RAPPIDEX_API_URL e RAPPIDEX_INTEGRATION_SECRET existentes; isolamento depende de resposta positiva e exata da integração.
- Loja de teste: vínculo PDV ativo anterior à sessão, modo OWN. Não cadastrar merchant real nessas variáveis.
- URL do novo webhook: https://menuflow-4b754a422fe3.herokuapp.com/integrations/ifood/logistics/webhook (confirmar prefixo de API do ambiente). Assinatura HMAC SHA256 com Client Secret Logistics, HTTP 202 após persistência conforme documentação de eventos.
- Não modificar IFOOD_CLIENT_ID/SECRET, webhook ou app PDV. O despacho PDV é bloqueado somente para merchant exclusivo de teste Logistics durante a sessão.
- Não desligar a flag ou alterar a sessão enquanto houver pedidos Logistics ativos/ambíguos. Nenhum efeito em corrida real, repasse, WhatsApp ou OneSignal.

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
