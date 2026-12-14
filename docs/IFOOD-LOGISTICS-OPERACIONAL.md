# iFood Logistics no Menu Flow

Consulte o [relatório de validação e implantação](pdv-logistics-360/README.md) antes de ativar o ambiente real. A autorização oficial das operações precisa ser confirmada para o aplicativo e o estabelecimento.

## Ativação da loja

1. Em **Administração → Integrações → iFood Logistics**, escolha o estabelecimento e confira o Merchant ID. Reutilize o cadastro se já existir. Uma mudança de merchant exige conciliar e encerrar as operações anteriores.
2. Confira o aplicativo correto e a assinatura do [webhook Logistics](https://menuflow-4b754a422fe3.herokuapp.com/integrations/ifood/logistics/webhook). Use o ambiente isolado somente com pedidos oficialmente identificados para teste. A escolha de produção requer aprovação e autorização da loja no iFood. A confirmação no formulário não concede escopos.
3. Selecione a modalidade e configure a liberação da frota própria. Operação independente de iFood com frota própria exige [prova de exclusividade](pdv-logistics-360/README.md#exclusividade-independente) ou reserva válida por pedido. O vínculo com Rappidex é conferido por loja. Credenciais globais não escolhem a modalidade.
4. Ative o PDV e a gestão comercial somente quando autorizados. O [webhook PDV](https://menuflow-4b754a422fe3.herokuapp.com/integrations/ifood/webhook) e o Widget têm configurações próprias. Não é necessário abrir uma sessão técnica para receber pedidos.
5. Confira a origem do evento, a autorização de detalhes e a data de ativação com um novo pedido elegível. Um token válido, sozinho, não comprova a permissão para consultar o pedido.

## Operação pelo PDV

O lojista acompanha os pedidos elegíveis em **Pedidos**. Na ausência de gestão comercial, use o Gestor iFood para aceitar e preparar. A confirmação oficial atualiza o painel. O entregador só pode assumir depois de pronto e com responsabilidade comprovada. A liberação manual da frota própria também está no cartão do pedido.

A entrega atribuída segue a sequência exibida no painel do entregador. Em caso de timeout após envio, aguarde a evidência oficial e confira a conciliação antes de qualquer nova tentativa. O código do cliente é informado no momento da validação. O sistema não registra esse código em banco.

## Diagnóstico

Na aba de Integrações, compare a última entrada, a última importação, as pendências e o vínculo de cada aplicativo. Quando a fila recebe eventos e o painel permanece vazio, confira a consulta de detalhes, ambiente, data de ativação, merchant e status. Se o cartão indicar responsabilidade pendente, confirme a exclusividade ou a entrega remota antes de liberar. Não tente resolver uma pendência trocando a modalidade de uma corrida em andamento.
