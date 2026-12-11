# Menu Flow IA 360 — estabilização de prioridade alta

> Validação posterior: consulte `RELATORIO-FASE1-MENU-FLOW.md` e `docs/validacao-fase1/`. Os resultados abaixo registram a execução histórica do hotfix; esta entrega inclui validação integral local e ajustes adicionais.

Base: Menu-Flow-IA-360-atualizado-623569d8475846a0803ba3eb68438c25.zip.
Escopo: sete ocorrências de prioridade alta da auditoria. Sem redesign, alterações intencionais de tarifas, meios de pagamento, modelos de IA ou remoção de módulos. Código original e produção não foram alterados.

## Correções

1. **Checkout:** assinatura SHA-256 do conteúdo da confirmação (origem, cliente, endereço, itens, adicionais, pagamento, cupom e preço confirmado). Repetição idêntica devolve o pedido original, sem recalcular ou duplicar. Divergência retorna HTTP 409, código CHECKOUT_KEY_CONFLICT. Pedidos anteriores sem assinatura não são considerados repetições verificadas; consulte os pedidos antes de liberar uma nova confirmação. A interface preserva a tentativa pendente e exige confirmação explícita para abandoná-la. O fluxo de mesas tem chaves próprias; o escopo desta correção é o checkout WEB/AI de OrdersService.create.
2. **Sessões:** versão de autenticação armazenada no usuário e incluída em novos JWTs. Mudança administrativa de senha e alteração de senha de funcionário/lojista incrementam a versão no mesmo comando de gravação. Guards obrigatórios e opcionais passam a exigir a versão correspondente. Conexões WebSocket são revalidadas na conexão e no monitor periódico existente (até 60 segundos). Usuários/tokens legados sem versão equivalem à versão zero; não há logout em massa nem revogação retroativa de alterações de senha anteriores ao hotfix.
3. **Rappidex:** intenção persistida no mesmo salvamento do aceite, antes de notificações. Liberação de pedido pronto também persistida; reconciliação recupera pedidos históricos elegíveis ainda em WAITING_ACCEPTANCE. A sincronização não deve encaminhar automaticamente pedidos explicitamente desvinculados ou em entrega manual.
4. **Fila Rappidex:** horário de nova tentativa por pedido, reserva atômica antes de chamadas externas, ordenação por vencimento, atraso progressivo de 1, 2, 4, 8, 16 e 30 minutos. Após oito tentativas rápidas, novas tentativas de recuperação ficam espaçadas em seis horas. Não há descarte silencioso. Confirme em homologação a idempotência do serviço remoto em caso de timeout ou resposta perdida; a reserva local não é garantia de exatamente uma execução externa.
5. **Mesas/comandas:** transferência, junção e troca de garçom passam a utilizar transação e bloqueio por versão da comanda; atualização de pedidos e auditoria na mesma transação. Validação de mesa repetida, origem e destino. Abertura, transferência, junção e atualização de mesa usam bloqueio por versão da mesa para evitar conflitos de desativação/ocupação. MongoDB deve suportar transações (replica set ou cluster compatível).
6. **Pedidos de funcionários:** todos os pedidos ativos são incluídos na listagem legada, com histórico terminal recente separado. Endpoint por grupos e páginas com contagens, ordenação estável e interface com paginação de 25 itens. Mantidas as regras existentes de transição de status e de aprovação de pedidos de mesa.
7. **Dependência MongoDB:** mitigação oficial para GHSA-qmhq-mh7j-xr7c (CVE-2026-126837). A versão do driver mantida pelo lockfile está na faixa afetada para descoberta SRV. A API e utilitários operacionais rejeitam URI mongodb+srv:// e exigem mongodb:// com hosts explícitos. Nenhum upgrade de versão principal foi aplicado ou simulado; o aviso de npm audit poderá continuar aparecendo. A migração definitiva para um driver corrigido e uma versão compatível do Mongoose permanece pendente de validação. Referência: https://github.com/advisories/GHSA-qmhq-mh7j-xr7c

## Atenção: antes de publicar

- Se MONGODB_URI no Heroku usar mongodb+srv://, **não publique antes de ajustar essa variável**. Obtenha do provedor a connection string padrão sem SRV com a lista de hosts explícita. Não basta trocar o prefixo; preserve usuário, senha, banco, TLS, replicaSet, authSource e demais opções aplicáveis. Não envie credenciais em conversas. Confira a conectividade e transações em homologação. A nova API não inicializa com URI SRV, por decisão de segurança (fail closed).
- Faça backup e utilize o mesmo código no backend e frontend. Evite versões antigas e novas da API atendendo simultaneamente, pois as antigas não verificam a versão da sessão nem a assinatura do checkout. Não é necessária uma migração destrutiva: os novos campos são opcionais ou têm valor padrão, e os índices devem ser criados/verificados em homologação.
- Execute em Node 22: `npm ci`, `npm run typecheck`, `npm run build`, `npm run test:ia360` e `npm audit`. Não considere os resultados parciais deste pacote como substitutos desses comandos. Se for necessário atualizar o driver, valide a compatibilidade com Mongoose/NestJS e as transações antes de publicar.
- Teste em ambiente dedicado: checkout repetido/alterado e legado, revogação de JWT antigo, transferências concorrentes e pagamento/fechamento, paginação de funcionário com mais de 200 pedidos, indisponibilidade/reinício e reconciliação do Rappidex, cancelamento durante sincronização e timeout remoto. Use lojas e entregas de teste.
- Não houve deploy, acesso à base de produção, chamada real ao Rappidex ou execução de pagamentos. Não altere o segredo JWT nem limpe coleções para instalar o hotfix.

## Evidências desta execução

- 320 arquivos TS/TSX transpilados sem diagnósticos sintáticos. Transpilação isolada, não typecheck/build oficial.
- 14 novos testes direcionados aprovados, executando código real dos serviços com repositórios e decoradores simulados.
- 43 testes offline existentes e 57 testes existentes de frontend aprovados.
- Backend tradicional: 785 aprovados, 61 falhas por MODULE_NOT_FOUND (NestJS/Mongoose), 5 ignorados.
- Total de aprovações nesta execução: 899 (885 existentes e 14 novos). A contagem agrega execuções distintas; não é uma nova certificação integral do conjunto histórico.
- Instalação npm bloqueada pela resolução DNS do registry; build, tipagem integral, integrações reais e testes de concorrência em MongoDB não validados.

Consulte RESULTADOS-TESTES-PRIORIDADE-ALTA.txt e ARQUIVOS-CORRIGIDOS-PRIORIDADE-ALTA.txt. O manifesto SHA-256 foi reconstruído sobre o pacote completo.
