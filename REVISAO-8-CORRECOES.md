# Menu Flow — revisão das oito ocorrências

Base: pacote `Menu-Flow-atualizado-8-correcoes-a705164329b24a67bc3e71bff660ee2c.zip` enviado nesta conversa. Alterações localizadas, sem redesign, sem atualização de dependências e sem alteração intencional das regras comerciais existentes. Não houve acesso, deploy ou alterações no banco de produção.

## Alterações

1. **Comanda encerrada:** a inclusão de pedidos do garçom e o encerramento disputam o mesmo documento de comanda dentro de transações MongoDB. O estado é verificado antes da gravação e os efeitos externos são emitidos após commit. Pagamento e fechamento também utilizam esse ponto de sincronização.
2. **Cancelamento concorrente com pagamento:** o cancelamento de pedido de mesa, inclusive pela rota geral de pedidos, bloqueia a mesma comanda e verifica pagamentos antes de alterar o consumo. O recálculo dos totais e o evento de cancelamento participam da transação.
3. **Duplicação do pedido do garçom:** UUID de idempotência persistido no navegador, associado ao estabelecimento, comanda, operador e conteúdo do carrinho; repetição da mesma operação recupera o resultado, sem novo pedido ou impressão. Conteúdo diferente com a mesma chave é rejeitado. Um pedido novo e intencional usa nova chave.
4. **Estoque:** novas movimentações são persistidas em uma coleção separada, sem o teto de 10 mil registros. O histórico legado continua legível, incluindo suas chaves de idempotência. Histórico recente reúne as duas origens; baixa, estorno, movimentações manuais e compras usam o novo registro.
5. **Impressão:** falhas recebem data de próxima tentativa e atraso progressivo (2 a 30 minutos). A seleção prioriza operações elegíveis, inclusive as ainda não tentadas. A janela original de recuperação de 12 horas foi mantida.
6. **Mensalidades:** reconciliação no início do serviço e periodicamente, buscando competências encerradas desde a data inicial de faturamento (ou criação do estabelecimento) que ainda não possuam fatura. Preserva a lógica vigente de geração e evita recriar faturas existentes. Se não houver data inicial nem de criação, usa o mês anterior como limite de segurança. A emissão retrospectiva usa as configurações disponíveis hoje: valores de planos históricos não foram reconstruídos.
7. **Caixa:** interface permite retomar lançamento pendente com valor, observação, forma de pagamento e chave originais; aplica a mesma recuperação aos pedidos pendentes. Persistência em sessionStorage, permitindo recarregar a mesma aba. Não garante recuperação depois de encerrar a aba ou limpar o armazenamento do navegador.
8. **Cancelamentos no financeiro:** resumo contabiliza pela data de cancelamento/recusa, em vez da data de criação, alinhando o critério com o relatório financeiro.

## Validação realizada nesta sessão

- Frontend: `npm test --workspace @menu-flow/frontend`: 57 aprovados, 0 reprovados.
- Backend: 760 aprovados, 0 reprovados, em 27 arquivos selecionados por não dependerem de pacotes externos, após transpilar com TypeScript disponível e `--noCheck`. A relação de arquivos e a saída estão em `docs/validacao-8-correcoes/`.
- Total efetivamente aprovado: 817 testes. Não é a suíte integral de 1.735 testes informada na revisão anterior.
- A instalação das dependências do projeto (`npm ci`) não foi concluída. A resolução DNS do registry.npmjs.org falhou neste ambiente. O teste integral do backend parou no comando `nest build` (NestJS ausente); o build do frontend parou no comando `next build` (Next.js ausente). A transpiração sem typecheck não substitui os builds oficiais.
- Novos cenários de integração foram escritos, incluindo concorrência real de pedidos/fechamento, cancelamento/pagamento, idempotência, estoque com 10 mil registros, fila de impressão, recuperação de competências e mudança de dia. Não puderam ser executados com MongoDB nesta sessão. Portanto, as correções estão implementadas, mas ainda não homologadas para produção.

## Homologação antes de publicar

1. Fazer backup e usar ambiente de homologação com MongoDB replica set (transações habilitadas). Garantir criação dos índices únicos de pedidos e da nova coleção `MerchantStockMovement` (`merchantstockmovements`), além dos índices de recuperação de impressões.
2. Revisar as datas de início de faturamento e os valores históricos de mensalidades antes de habilitar a reconciliação. Se necessário, manter `BILLING_AUTOMATION_ENABLED=false` durante a conferência. Não foram geradas faturas no banco de produção.
3. Com Node.js 22 e acesso ao registry, executar na raiz:

```sh
npm ci
npm run test --workspace @menu-flow/backend
npm run test --workspace @menu-flow/frontend
npm run typecheck
npm run build
```

Para as integrações modificadas, configurar `MERCHANT_OPERATIONS_TEST_MONGODB_URI` e `MERCHANT_TOOLS_TEST_MONGODB_URI` apontando para MongoDB de testes, nunca produção. Configurar também as demais variáveis de teste de integração conforme os arquivos da suíte. Conferir testes pulados, e exigir execução dos cenários de concorrência.

4. Publicar frontend e backend em conjunto: a API de pedidos do garçom passa a exigir `Idempotency-Key` UUID v4; clientes antigos precisam atualizar. Verificar pedidos, cozinha, impressão e caixa após deploy.
5. A nova coleção de movimentações não exige copiar o histórico legado. Versões antigas do backend não conhecem a nova coleção; rollback após novas movimentações exige avaliação de compatibilidade e do histórico, não restauração cega.
6. Não foram reparados automaticamente dados inconsistentes já existentes. Auditar separadamente comandas fechadas com saldo, pagamentos sem consumo, pedidos duplicados e divergências históricas de estoque/faturamento antes de ajustes financeiros.

## Arquivos de código e testes alterados

- `Menu-Flow-backend/src/billing/billing.service.ts`
- `Menu-Flow-backend/src/common/schemas.ts`
- `Menu-Flow-backend/src/merchant-tools/merchant-operations.controller.ts`
- `Menu-Flow-backend/src/merchant-tools/merchant-operations.service.ts`
- `Menu-Flow-backend/src/merchant-tools/merchant-tools.controller.ts`
- `Menu-Flow-backend/src/merchant-tools/merchant-tools.module.ts`
- `Menu-Flow-backend/src/merchant-tools/merchant-tools.schemas.ts`
- `Menu-Flow-backend/src/orders/order-metrics.service.ts`
- `Menu-Flow-backend/src/orders/orders.controller.ts`
- `Menu-Flow-backend/src/orders/orders.service.ts`
- `Menu-Flow-backend/src/printer/printer.service.ts`
- `Menu-Flow-backend/src/tables/tables.controller.ts`
- `Menu-Flow-backend/src/tables/tables.service.ts`
- `Menu-Flow-backend/test/checkout-cash-consistency.integration.test.js`
- `Menu-Flow-backend/test/merchant-operations.integration.test.js`
- `Menu-Flow-frontend/components/tables/TablesWorkspace.tsx`
- `Menu-Flow-frontend/lib/financial-operation.ts`
- `Menu-Flow-frontend/test/financial-operation.test.js`
- `Menu-Flow-backend/src/billing/monthly-reconciliation.ts`
- `Menu-Flow-backend/src/common/table-totals.ts`
- `Menu-Flow-backend/src/merchant-tools/stock-movement-ledger.ts`
- `Menu-Flow-backend/test/operational-reconciliation.test.js`
- `REVISAO-8-CORRECOES.md`
