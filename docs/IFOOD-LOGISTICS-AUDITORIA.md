# Auditoria Logistics — etapa inicial, não homologável ainda
Base Menu Flow f73195644ed76f925b022d6716988d3d2f486189. Rappidex 2e75ec53dffe3d1a0b813b7e1d8da0e2e6d31214.
Referência: https://developer.ifood.com.br/en-US/docs/food/guides/modules/logistics/homologation
Esta PR classifica responsabilidade para diagnóstico e reforça a recusa de liberação remota quando há intake local ou resposta sem vínculo. Não é uma implementação integral do protocolo Logistics.
Pendências bloqueantes: contrato de reserva bilateral atômica, credenciais Logistics separadas, detalhes Logistics, ingestão dos eventos ADR/GTO/AAO/AAD e DELIVERY_DROP_CODE_REQUESTED, outbox durável para as seis operações, validação real de código, interface motoboy e diagnóstico, isolamento específico dos testes Logistics e testes integrados. Preservar PDV atual.
Não ativar credenciais novas nem iniciar homologação Logistics a partir desta PR isolada.
