# iFood Logistics no fluxo normal do Menu Flow

## Configuração
- As credenciais permanecem independentes: IFOOD_PDV_ENABLED, IFOOD_CLIENT_ID/SECRET, IFOOD_EVENT_MODE existentes; IFOOD_LOGISTICS_ENABLED=true, IFOOD_LOGISTICS_CLIENT_ID/SECRET do aplicativo de teste. Sem novas variáveis.
- Admin > Integrações contém abas iFood PDV, iFood Logistics e Widget iFood. O Merchant ID é um vínculo comum; PDV e Widget podem ser habilitados separadamente.
- Habilite PDV para o merchant exclusivo de teste. Na aba iFood Logistics, selecione a loja e salve Aplicativo de teste. A configuração é permanente; não há sessão, data manual ou seleção prévia de motoboy.
- O PDV continua recebendo e preparando pedidos. Autorize o mesmo merchant de teste nos aplicativos apropriados. Webhook Logistics: https://menuflow-4b754a422fe3.herokuapp.com/integrations/ifood/logistics/webhook (Client Secret Logistics). Não alterar webhook PDV. Diagnóstico Logistics usa OAuth e detalhes Logistics, não Merchant.
- Geração de pedidos novos após ativação evita apropriação de pedidos antigos. Somente test/isTest oficial e recibo positivo de isolamento Rappidex permitem o fluxo de teste. Habilite entregadores próprios e disponibilidade do motoboy conforme operação normal.
- Após homologação e troca coordenada de credenciais, o superadmin pode selecionar produção mediante confirmação e autorização de gestão da loja real. Não ativar produção com credenciais de teste.

## Operação
- Aceitar, preparar e marcar pronto no PDV. A fila Entregadores normal disponibiliza a corrida local se for a responsabilidade confirmada; a Rappidex continua responsável por pedidos realmente vinculados, o iFood por deliveredBy=IFOOD, e retirada não gera corrida.
- O lojista libera/atribui ou o motoboy aceita. A atribuição envia assignDriver. Botões do motoboy enviam goingToOrigin, arrivedAtOrigin, dispatch, arrivedAtDestination, verifyDeliveryCode. Não se repete atribuição oficial; etapa avança somente por evento verificado. HTTP 202 é recebido, não concluído. O código é fornecido pelo cliente, nunca gravado em banco.
- O financeiro, relatórios de ganhos e notificações reais ignoram jobs de teste. Jobs reais exigem validação oficial e conclusão antes de lançar repasse. Pedido concluído fora da operação sem motoboy sai da fila sem repasse. Pedidos atribuídos com evidência insuficiente permanecem para conferência.
- Comandos sem envio após interrupção podem ser recuperados pelo worker. Após reserva de envio, resposta ambígua permanece bloqueada até evidência oficial; não há replay cego. Erros 429 respeitam Retry-After.
- O antigo fluxo só fica visível se houver sessão anterior ativa, para encerramento seguro. Iniciar novas sessões antigas é proibido. Não transferir pedidos antigos em andamento nem desabilitar o vínculo antes de concluir a operação.

## Limitações
- As APIs reais precisam confirmar nomes dos eventos, payloads de detalhes e resposta positiva de código. Sem fallback polling Logistics nesta mudança: configure o webhook. PDV continua sua modalidade existente.
- Não modificar o Merchant nem forçar status de entrega. Se a API Logistics não receber eventos, a operação ficará aguardando confirmação. O diagnóstico registra o último evento e autorização de detalhes; não substitui homologação oficial.
- A integração real entre PDV e aplicativo Logistics de teste depende das permissões dos aplicativos para o mesmo merchant. Ainda não foi testada em produção.
- Validar builds de backend/frontend e testes integrados com MongoDB e API iFood antes do merge/deploy. O acesso direto a GitHub está indisponível por DNS neste ambiente.
