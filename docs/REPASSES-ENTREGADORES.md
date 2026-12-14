# Repasses agrupados por entregador — Menu Flow

## Operação
- Lojista > Entregadores > Financeiro. Escolher período. Cada entregador tem um cartão com entregas concluídas, diárias, total, pago e saldo pendente. O saldo considera todos os lançamentos do período, não só os 50 exibidos no extrato.
- Confirmar repasse gera uma prévia do valor e quantidade. Pagar o entregador fora do Menu Flow e marcar a confirmação explícita. Uma confirmação por entregador e período. Não há PIX automático.
- Extrato individual paginado, filtros de situação, histórico dos repasses em lote com paginação e PDF de cada registro. Repasse manual registrado não é comprovante bancário.
- Aba Relatórios: mesmos totais, PDF consolidado ou por motoboy, seção individual com totais e lançamentos; sem botões de pagamento. Relatórios de taxas excluem jobs de teste identificados. Financeiro não muda valores nem diárias, não reabre pagamentos e preserva registros históricos; motoboys continuam vendo ganhos/pagamentos.
- Período usa fuso da loja, por data de lançamento/conclusão, máximo um ano. Para confirmar lotes acima de 2.000 lançamentos, dividir o período. PDFs aceitam até 5.000 lançamentos. Financeiro tem confirmação por motoboy; não agrupa transferências de pessoas distintas.

## Segurança e consistência
- API restrita a RESTAURANT_ADMIN com JWT e escopo de loja. O seletor usa ID do motorista e não nome. Extrato/relatórios também incluem entregadores antigos com histórico.
- A prévia é vinculada ao tenant, motorista, intervalo e conjunto exato dos IDs, valores, datas e tipos. Hash SHA-256; não é autorização substituta do JWT. Confirmar exige a mesma contagem/valor/hash. Lançamento novo ou alterado invalida a prévia.
- Uma transação MongoDB marca apenas os IDs conferidos, grava recibo persistente e registra auditoria/notificação. Repetir a mesma confirmação retorna o recibo original; não marca lançamentos novos. Pagamentos antigos e rotas unitárias mantidos por compatibilidade. Novas cobranças não são geradas.
- Nenhuma variável nova, nenhuma migração destrutiva. Requer MongoDB com transações (Atlas já usado pelo projeto). Não modifica regras de repasse Rappidex nem módulo Logistics.
- PR independente da #87, baseada na main após #86. Não altera courier.service.ts. Validar os dois builds e os testes integrados com MERCHANT_OPERATIONS_TEST_MONGODB_URI antes de publicar. Testes unitários e integração real JWT/Mongo adicionados; ambiente sem DNS para baixar GitHub/dependências.
