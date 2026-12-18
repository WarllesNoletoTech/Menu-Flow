# Central iFood — dois aplicativos em produção

## Aplicativos e vínculos
- PDV: pedidos, operação da loja (Merchant), catálogo (Catalog) e integração de widget. Cada capacidade precisa estar autorizada no iFood.
- Logistics: entregas próprias de pedidos autorizados. O aplicativo já tem credenciais próprias previstas no backend.
- **Client ID e Client Secret identificam o aplicativo. Merchant ID identifica a loja.** O vínculo atual compartilha o Merchant ID da mesma loja entre os dois aplicativos. Não cadastrar um ID de uma loja diferente no lugar do outro; isso quebraria a conciliação de pedidos. Duas lojas distintas devem ter vínculos próprios no Menu Flow.
- O sistema continua permitindo o modo TEST compartilhado para homologação. Não habilite LIVE com pares iguais ou parcialmente coincidentes.

## Passos de ativação pós-aprovação
1. No servidor backend (Heroku), configure IFOOD_PDV_ENABLED=true e IFOOD_CLIENT_ID / IFOOD_CLIENT_SECRET com o aplicativo PDV. Configure IFOOD_LOGISTICS_ENABLED=true e IFOOD_LOGISTICS_CLIENT_ID / IFOOD_LOGISTICS_CLIENT_SECRET com o aplicativo Logistics separado. Não enviar segredos ao navegador, commit ou log.
2. Para webhook, revise IFOOD_EVENT_MODE=webhook e a chave de assinatura PDV opcional IFOOD_WEBHOOK_SECRET; a assinatura Logistics independente utiliza seu Client Secret conforme implementação atual. No portal de cada aplicativo configure apenas a URL correspondente do backend: /integrations/ifood/webhook e /integrations/ifood/logistics/webhook. Verifique as autorizações reais antes de operar.
3. Administração > Integrações > iFood: confirme que ambos aplicativos estão configurados e independentes. Selecione o estabelecimento em foco. Em Vínculos e pedidos, confirme o Merchant ID e habilite PDV de acordo com a autorização. Em Entregas, confira o mesmo estabelecimento, teste a conexão e ative LIVE somente após a autorização oficial. O modo TEST não deve ser usado para corridas de produção.
4. Em Lojas e horários e Cardápio, revise separadamente as permissões do aplicativo PDV; Logistics aprovado não libera automaticamente essas APIs. Widget tem configuração própria.
5. Revise o responsável pela entrega de cada loja. deliveredBy=IFOOD permanece com iFood; entrega própria segue Rappidex ou equipe própria de acordo com o vínculo e as reservas. Não ative LIVE com pedidos pendentes incompatíveis, e não troque vínculos durante uma corrida ativa.
6. Valide pedidos de teste, eventos, pausas, catálogo, entrega própria com e sem Rappidex, código correto e incorreto, duplicidade, cancelamento e conciliação. Depois monitore fila, erros e último evento por loja.

## Painéis
- Admin: apenas uma entrada iFood, com foco de estabelecimento compartilhado e atalhos para vínculos/pedidos, entregas, lojas/horários, cardápio e widget.
- Lojista: Cardápio alterna entre Menu Flow e iFood; Integrações direciona para tarefas do dia a dia; Entregadores agrupa operação, histórico e gestão.
- Funcionários: permissões existentes não mudam (inclusive pausa e gestão de entregas). Verifique os fluxos com cada perfil autorizado.
- A migração não modifica automaticamente credenciais, Merchant IDs, registros de entrega nem configurações de produção.
