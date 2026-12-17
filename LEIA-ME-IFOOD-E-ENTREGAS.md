# Menu Flow • Entregas e homologação iFood

## Publicação

O ZIP contém o projeto completo na raiz. Publique primeiro Menu-Flow-backend e depois Menu-Flow-frontend. Atualize as telas abertas antes de testar. Os novos campos dos documentos são opcionais e o backend cria o índice de ocorrências ao iniciar. A rotina de entrega continua precisando de um MongoDB com suporte a transações. Mantenha as credenciais no ambiente de cada serviço.

## Troca de motoboy e aviso à loja

Use duas contas de entregador ativas e disponíveis na mesma loja, com frota própria habilitada. Cada uma precisa ter vaga e uma regra de repasse válida. Se os nomes coincidirem, confira a placa ou o final do identificador.

1. No aplicativo do motoboy, abra **Minhas entregas → Informar problema**, descreva a situação e toque em **Avisar loja**. Evite dados pessoais e códigos de entrega no texto.
2. Abra **Pedidos** como lojista. O aviso aparece acima dos grupos, mesmo se o pedido estiver fora da página ou do filtro. Ele também aparece no cartão do pedido e em **Entregadores → Entregas em andamento**. Funcionários com acesso à visualização de pedidos podem ler os relatos.
3. Use **Atender ocorrência → Trocar motoboy** no aviso ou **Trocar motoboy** diretamente no cartão. A troca também funciona sem um problema registrado. Confira o substituto, o repasse e o motivo. Depois da retirada, confirme somente quando o pedido já estiver com quem vai continuar a entrega.
4. A corrida deve sair da conta anterior e aparecer na conta do substituto na mesma etapa. A troca conserva o prazo, o código exigido e o intervalo entre tentativas. A corrida concluída usa o cadastro do novo motoboy. Para repasse manual, informe um novo valor. Pedidos oficiais de teste ficam sem repasse.
5. Como lojista, clique em **Marcar como resolvido** e registre a solução se desejar. A resolução retira o alerta das duas telas e mantém o histórico. A troca, a conclusão e o cancelamento da entrega não encerram o relato automaticamente. Se houver mais de um relato, o aviso exibe o mais recente e os anteriores ficam em **Histórico**.

Em caso de queda do canal de atualização, a aba Pedidos visível volta a consultar o painel de entregas a cada 20 segundos. Se dois operadores tentarem mudar a mesma entrega, vale a primeira operação confirmada. Reabra a troca para conferir os dados atuais.

### Limite da troca no iFood

A função é para entregas próprias gerenciadas pelo Menu Flow. Corridas do Rappidex e entregas feitas pela frota do iFood seguem sob a gestão desses serviços.

Se o envio inicial falhou antes da atribuição, o novo motoboy pode confirmar a atribuição no iFood após a espera indicada. Quando o iFood já confirmou a atribuição, a troca é interna e o nome vinculado no iFood permanece o original. O sistema não repete assignDriver. A tela avisa antes da confirmação. A troca fica bloqueada durante uma operação pendente, na verificação final e após o encerramento. Ainda é possível informar problemas em uma corrida ativa enquanto se aguarda a confirmação externa.

Consulte o [guia oficial de Logistics](https://developer.ifood.com.br/en-US/docs/food/guides/modules/logistics/introduction) para os retornos 202 e 409. Se houver divergência, confira os eventos no Gestor e na Central de evidências antes de prosseguir.

## Três gravações de Merchant

Abra **Administração → Integrações → iFood Merchant → Menu Flow PDV → Listar lojas**. Confira o aplicativo e a loja de teste antes de fazer alterações reais. Abra **Roteiro de homologação Merchant** para ver o Client ID, a identificação da loja e os horários das operações recentes em Brasília. Anote os dados antes de mudar de loja ou fechar a página.

| Vídeo | Ações no Menu Flow | Conferência externa |
| --- | --- | --- |
| 1. Informações | Mostre todas as lojas vinculadas, selecione a de teste, abra os dados completos e os detalhes da disponibilidade. | Mostre a mesma loja no Portal do Parceiro. |
| 2. Interrupção | Consulte a disponibilidade, cadastre a pausa de 30 minutos e aguarde o início no minuto seguinte. Clique em Listar pausas com a pausa ativa. Remova a pausa de teste, confira a lista e consulte a disponibilidade novamente. | Mostre a criação, a pausa ativa e sua remoção no Portal do Parceiro. A reabertura depende das demais condições da loja. |
| 3. Horários | Com o roteiro aberto, consulte a agenda e clique em Preencher sábado e domingo. Confira os demais dias, salve, confirme e clique de novo em Consultar horários. | Mostre a semana atualizada no Portal do Parceiro. |

O atalho preenche sábado das 10h às 19h e domingo das 9h às 12h, das 13h às 16h e das 17h às 23h. Ele altera só o formulário. O envio substitui a agenda semanal. Registre a semana original antes de editar. Se o iFood devolver turnos diferentes, consulte os horários e confira o Portal antes de repetir a alteração.

Envie os três links individuais, a data e a hora de cada gravação, o fuso e o client_id efetivamente usado. No **Developer Portal → Logs da API → HTTP Requests**, selecione o aplicativo e o período das gravações, busque, baixe os arquivos e anexe os logs ao chamado. Confira se os links permitem a reprodução. Os vídeos vão por link.

## Conferência de Logistics

Em **Administração → Integrações → iFood Logistics**, consulte a Central de evidências técnicas. Confira os eventos, os horários em Brasília e o aplicativo atual. O filtro por pedido usa até oito caracteres finais do UUID, que pode diferir do número curto mostrado na tela. Os indicadores e o JSON acompanham o filtro. Registros sem referência de pedido, como autenticação, reaparecem ao limpar o filtro. O laboratório isolado e o JSON local não substituem os logs oficiais do Developer Portal.

No aplicativo independente com polling habilitado, a consulta ocorre a cada 30 segundos em modo polling. Em modo webhook, a conferência periódica continua a cada cinco minutos. O aplicativo compartilhado mantém seu consumidor único. Não altere as credenciais para fazer a troca de motoboy.

## Escopo da validação local

Foram exercitados os componentes em navegador, os comandos autenticados, o isolamento entre lojas, o recebimento do relato por socket, o histórico, a concorrência, o repasse, as pausas e a semana da homologação. Os testes do provedor usaram respostas simuladas. A conferência no aplicativo oficial de teste e no Portal do Parceiro, as gravações e a obtenção dos logs do Developer Portal continuam necessárias.
