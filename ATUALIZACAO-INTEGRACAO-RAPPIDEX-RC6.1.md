# Atualização pontual: Menu Flow RC6.1 ↔ Rappidex

Base: os dois ZIPs anexados pelo proprietário. Escopo: vínculo por empresa no Rappidex, cards com endereço/localização e código curto dos novos pedidos Menu Flow. A correção das rotas de liberação/cancelamento e do horário do callback é parte estritamente necessária da integração existente. Sem mudanças em IA, impressão, taxas, financeiro, horários de funcionamento, iFood, layouts gerais ou regras de distribuição.

## Implantação

1. Faça backup dos bancos e versões atuais. Valide builds completos em homologação (`npm ci`, `npm run build` nos projetos; Menu Flow usa workspaces no diretório raiz).
2. Configure nos backends (nunca no frontend):

Menu Flow:
```
RAPPIDEX_API_URL=https://BACKEND-RAPPIDEX
RAPPIDEX_INTEGRATION_SECRET=SEGREDO_COMPARTILHADO
```
Rappidex:
```
MENUFLOW_API_URL=https://BACKEND-MENU-FLOW
MENUFLOW_INTEGRATION_SECRET=SEGREDO_COMPARTILHADO
```
Use a URL real do backend Rappidex (não o Vercel frontend); `/api` é acrescentado pelo Menu Flow. A URL do Menu Flow deve ser a raiz do backend, sem `/api`, pois as rotas Menu Flow não têm esse prefixo. O segredo deve ser forte e idêntico nos dois backends. Não é necessário alterar variáveis da IA.
3. Atualize o backend Rappidex. No diretório do backend Rappidex, com `MONGODB_URI` correto e acesso à base, rode primeiro `npm run check:menuflow-integration` e depois `npm run migrate:menuflow-integration`. O script verifica duplicatas, remove somente campos de vínculo vazios e cria índices únicos parciais nas coleções `user_entity` e `delivery_entity` (nomes padrão das entidades atuais). Confirme estes nomes na base real. Se houver duplicatas, interrompa e regularize manualmente, sem apagar pedidos. A unicidade dos índices deve estar confirmada antes de ligar a integração em produção.
4. Atualize o frontend Rappidex e o backend Menu Flow. O frontend Menu Flow não foi alterado.
5. Menu Flow → Administração → Integrações: habilite Rappidex para a loja e copie o ID do estabelecimento. Rappidex → Empresas Cadastradas → Integração Menu Flow: marque Usar integração Menu Flow, cole o ID e salve pelo botão próprio. É independente da integração iFood e seus créditos.
6. Realize pedido de entrega de teste, aceite no Menu Flow, confira Aguardando liberação no Rappidex, confira endereço e mapa, marque pronto ou libere pelo Rappidex, atribua e simule o ciclo de entrega em homologação. Confirme espelhamento de status. Confira que retirada não é importada. Sem localização enviada, o card oferece busca pelo endereço, não uma coordenada inventada. Como no iFood, os detalhes pessoais permanecem ocultos na lista de entregas livres antes da atribuição.

## Numeração

`Menu-0001`, `Menu-0002`, etc. O `#` é acrescentado nas interfaces que já exibem esse prefixo e no card Rappidex; não é armazenado no código nem no link. Sequência global em coleção MongoDB `menu_flow_order_counters`, documento `_id: orders`, com `$inc` atômico. Não reinicia por dia ou loja, não sobrescreve identificadores antigos e cresce para cinco dígitos após 9999. A unicidade existente de orderNumber e os tokens privados de acompanhamento são preservados. Falhas antes da criação podem gerar saltos na sequência, não duplicação. Não exclua a coleção do contador durante rollback.

## Testes executados

- 9 testes offline específicos Rappidex: importação com endereço/GPS, deduplicação, liberação pelos dois identificadores, isolamento do iFood, cancelamento com bloqueio de atribuição, UTC do callback, mapa seguro, vínculo independente e permissões. 9/9.
- 3 testes Menu Flow do contador: sequência/100 reservas simuladas/limite 9999, retry de duplicidade e resultado inválido. 3/3.
- 493 arquivos TS/TSX transpilados sem erros sintáticos (não é typecheck completo).
- A suíte antiga `qa-offline.cjs` do Rappidex apresentou 13 aprovados e 13 reprovados tanto no ZIP original quanto no alterado; a lista de falhas foi idêntica. Não foram modificadas as rotinas fora do escopo para resolvê-las.
- Dependências completas dos projetos não estão instaladas no ambiente. Builds completos, MongoDB real, HTTP real e homologação do fluxo ponta a ponta ainda não executados. Não foi feito deploy ou alteração em produção.

## Rollback

Desative o vínculo Menu Flow no painel Rappidex e no Menu Flow, restaure os códigos dos ZIPs originais e reimplante. Não apague o contador, pedidos, vínculos ou tokens. Os códigos novos já persistidos continuam sendo strings, como os anteriores. Preserve os índices únicos após verificar compatibilidade; não restaure os bancos por cima de pedidos novos. Não é necessário mudar credenciais para rollback.
