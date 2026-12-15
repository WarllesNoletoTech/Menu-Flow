# iFood: aplicativo compartilhado no ambiente de teste

## Configuração
No Heroku, defina IFOOD_PDV_ENABLED=true, IFOOD_LOGISTICS_ENABLED=true e os mesmos pares completos IFOOD_CLIENT_ID/IFOOD_CLIENT_SECRET e IFOOD_LOGISTICS_CLIENT_ID/IFOOD_LOGISTICS_CLIENT_SECRET. O modo é detectado automaticamente. Credenciais parcialmente coincidentes continuam bloqueadas; não há exposição de valores no painel.

Recomendação para o aplicativo de teste: IFOOD_EVENT_MODE=webhook e registrar somente /integrations/ifood/webhook no portal. O caminho Logistics legado também encaminha ao mesmo distribuidor quando compartilhado, com a mesma chave de assinatura. O PDV e Logistics persistem seus eventos de forma idempotente antes da resposta HTTP 200. A autorização de cada API continua sendo exigida. Não é necessário mudar Merchant ID.

## Recebimento
No modo compartilhado, o polling próprio de cada módulo é desativado. Caso IFOOD_EVENT_MODE=polling seja selecionado, um único consumidor consulta os merchants a cada 30 segundos, com reserva distribuída. A presença é limitada aos merchants com PDV explicitamente ativo; consultas Logistics-only usam excludeHeartbeat=true. Em webhook compartilhado, não há polling automático concorrente. Os IDs são confirmados apenas após o processamento durável pelos consumidores pertinentes. Não use simultaneamente polling externo para o mesmo aplicativo. O token é compartilhado entre os clientes do mesmo processo, com invalidação e rate limit; não são compartilhadas credenciais de aplicações diferentes.

## Produção
O modo compartilhado não permite ativar Logistics LIVE nem iniciar movimentação LIVE por esse vínculo. Mantenha identificação de teste e proteção financeira. Depois da homologação, cadastre os dois pares de credenciais distintos e configure as URLs /integrations/ifood/webhook (PDV) e /integrations/ifood/logistics/webhook (Logistics) nos respectivos aplicativos. Ative LIVE apenas quando autorizado e sem entregas pendentes incompatíveis. Não altere o webhook do Rappidex. Se o Rappidex usar o mesmo aplicativo de teste, é necessário coordenar a entrada/consumo entre os sistemas ou utilizar credenciais distintas antes de usar os dois simultaneamente. As reservas e o contrato de responsabilidade logística permanecem intactos.

## Validação
Execute CI com MongoDB isolado, verifique os dois modos e o fluxo de teste pelo iFood oficial. A compilação não confirma que o aplicativo possui todas as permissões. Nenhuma alteração de Heroku, Vercel, Atlas ou Rappidex é feita por esta mudança de código.
