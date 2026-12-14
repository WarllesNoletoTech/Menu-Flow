# Roteamento automático — revisão dos vínculos
Base Menu Flow 586346a5c6a7b1774ed34855389e9c241713dd95. Rappidex PR #18.
- A fonte de verdade da habilitação é a Rappidex; consulta autenticada em POST /api/integrations/menuflow/companies/status, limitada a 50 lojas.
- Com o transporte Rappidex configurado, a escolha manual local deixa de dirigir novos pedidos de delivery. Cardápio, WhatsApp e manual consultam a Rappidex no aceite através da criação idempotente. A Rappidex reserva responsabilidade por pedido. Somente recibo local exato permite OWN_PENDING; o worker concilia OWN se o plano permitir, senão MANUAL.
- iFood deliveredBy=IFOOD nunca entra no fluxo local. Para MERCHANT, a habilitação native iFood Logistics é consultada separadamente; ausência de link sem recibo exato não libera local. Reserva remota persistente evita importação dupla após ativação futura. O fluxo oficial PDV de testes e sessão Logistics isolada são preservados.
- Corridas atribuídas e vínculos existentes não são transferidos automaticamente. Pedidos antigos sem vínculo inequívoco são reconferidos. Erros de rede, 404, respostas inválidas, estabelecimento bloqueado ou vínculos duplicados não significam ausência.
- A configuração de preferências não modifica a habilitação Rappidex. Marcador persistente reprograma conciliação. O código que gravava preferência e flag local em transação separada foi removido no modo automático; causa exata do HTTP 500 de produção depende do stack trace.
- Sem qualquer configuração de transporte, o fluxo legado é preservado. Não alterar os segredos e URLs existentes.
- Deploy recomendado: Rappidex primeiro (PR #18), depois Menu Flow; pausar mudanças de configuração e revisar corridas abertas durante a troca de versões. Sem deploy automático.
- O módulo Logistics comercial dos motoboys próprios ainda depende da adequação anterior: pedidos iFood que exigem código oficial permanecem bloqueados para validação segura, sem simular conclusão. A sessão de homologação continua separada. Não anunciar homologação comercial completa.
- Testes de regressão novos e testes existentes devem ser executados com dependências e MongoDB de teste; revisão em rascunho.

- Consulta STATUS não reserva por padrão. Somente pedido próprio aceito e gerenciado pelo Menu Flow pode solicitar reserveLocal; a Rappidex confirma a ausência e grava a reserva.
- Validação isolada do helper rappidex-binding.ts e seu arquivo de testes: hashes Git conferidos (d44be4f598310ca602a4119ab62b5ad1dd36a3d5 e 4a1836980ee58d09e5e3d2b07706441c08adeb8a), compilação TypeScript strict e 4/4 testes Node aprovados. Clone integral não disponível (DNS GitHub bloqueado no ambiente); não implica aprovação de build ou integração.
