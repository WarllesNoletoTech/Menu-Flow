# Menu Flow IA 360 — RC1 (candidata parcial à homologação)

Base: `Menu-Flow-fase10.0-RC4.11.3-agente-catalogo-inteligente (1).zip`. Esta entrega implementa um subconjunto do plano IA 360; não equivale à conclusão dos 32 requisitos.

## Alterações implementadas
- `whatsapp-intelligence.ts`: interpretação local de modalidade e pagamento combinados, dinheiro e valor de troco, referência ao endereço anterior (sujeita à política de memória existente), separação conservadora de pedidos com quantidades explícitas e dados de checkout em sufixo. Não usa o modelo para interpretar dados financeiros definitivos.
- `whatsapp-ai.service.ts`: valida disponibilidade de entrega/retirada e meio de pagamento cadastrado; processa pedidos compostos de nomes exatos e sem grupos de opções de modo atômico no carrinho, com escopo de loja. Quando o atalho não é seguro, permanece o fluxo original. A cotação é refeita e exige confirmação contextual; nenhum atalho cria pedido diretamente. Resumo informa o valor de troco a partir do total cotado. A validação do carrinho verifica a soma por assinatura de produto/adicionais/observação, evitando que uma única linha satisfaça indevidamente duas linhas anteriores.
- `whatsapp-quality.ts`, `whatsapp-language.ts`, `whatsapp-ai.logic.ts`: variantes de confirmação curta e normalização de gírias, incluindo `pd mandar`, `isso msm`, `aq`, `ksa`, `xt` e `litrão`. Aliases de catálogo ajudam na recuperação lexical, não autorizam substituição por conta própria. Confirmações permanecem condicionadas à etapa e controles existentes.
- `whatsapp-agent.ts`: orientações adicionais de preservação de linhas, observações individuais e pedidos compostos. Contratos do agente, modelos, orçamento e limite de chamadas foram preservados.
- `.env.example`: `WHATSAPP_AI_CONTEXTUAL_CHECKOUT=true` (padrão ativo, somente com piloto de pedidos habilitado); `false` desativa atalhos novos, não as correções gerais de linguagem e integridade do carrinho.
- `test/whatsapp-intelligence.test.js` e `test/whatsapp-rc49-agent.test.js`: novos testes locais.
- `docs/ia360/`: reprodução e logs da avaliação offline.

## Arquitetura efetivamente existente/evoluída
WhatsApp → fila e contexto existentes → orquestração híbrida (nova interpretação determinística de declarações completas + agente Responses API de leitura e interpretação) → catálogo filtrado por estabelecimento → carrinho estruturado → cotação oficial e validações do backend → confirmação vinculada à revisão → criação idempotente existente → resposta natural. Não foram acrescentados acessos arbitrários ao banco pelo modelo. O frontend, impressão, integrações Rappidex e demais módulos permanecem como na base.

## Resultados observados
- 524 casos novos parametrizados de linguagem/checkout/carrinho, todos aprovados; são principalmente combinações de frases, valores e métodos, e não 524 conversas reais distintas.
- 3 testes novos de serviço com fixture simulada: pedido e pagamento/retirada em um turno, dinheiro e troco sem repetição, isolamento de produto de outra loja.
- 873 testes selecionados aprovados no total (incluem os 527 novos), sem falhas. A execução usa transpilações TypeScript e mocks de dependências de NestJS/Mongoose, além de fixtures existentes; não é a suíte integral com dependências reais.
- 146 fontes TypeScript transpiladas sem diagnósticos sintáticos. Não equivale a `tsc --noEmit` nem build.
- `npm ci --offline --ignore-scripts` falhou (ENOTCACHED para @nestjs/cli); `npm run build --workspace @menu-flow/backend` falhou (nest ausente). Não houve chamadas reais à OpenAI/Meta/MongoDB/Rappidex nem deploy.
- Reproduzir a avaliação isolada com Node 22 e TypeScript disponível: `NODE_PATH=$(npm root -g) node docs/ia360/validar-offline.cjs` (Linux/macOS). Os stubs são exclusivos dessa validação; nunca utilizá-los em produção.

## Limitações e requisitos não concluídos
Não foi realizada auditoria exaustiva de todo o frontend/backend. O atalho de pedido composto exige nomes comerciais inequívocos e produtos sem grupos de opções; personalizações complexas e referências como “mais um desse sem tomate” continuam no fluxo anterior do agente e precisam de avaliação real. Mensagens arbitrárias contendo endereço completo, produtos e pagamento ainda não são integralmente resolvidas pela nova camada. O bairro continua obrigatório pelas regras atuais de checkout; não foi alterado. Não há nova busca por embeddings, transcrição de áudio ou visão de imagens; o fluxo textual/encaminhamento de áudio da RC4.11.3 foi mantido, pois reativar a integração sem validação real poderia causar regressão. Não foram implementados novos painéis, métricas de satisfação, aprendizados supervisionados ou política de retenção além das existentes; nem testes reais de carga, concorrência distribuída ou E2E com fornecedores. Não foi demonstrada taxa de 98% de interpretação real, ausência universal de duplicidades ou 100% de correção em produção. As metas de qualidade e o diálogo de referência são requisitos de homologação, não resultados certificados.

## Implantação, homologação e rollback
Nenhuma dependência ou migração nova. Manter as variáveis e segredos atuais. Em ambiente isolado: `npm ci`, `npm run typecheck`, `npm run build`, `npm test --workspace @menu-flow/backend`. Validar modelos, limites, catálogo real, pagamento, endereços, confirmação, reenvios e integração Rappidex em ambiente de testes. Usar número e banco de homologação; não usar pedidos reais. Ativar gradualmente após os testes. Se necessário, desabilitar atalhos com `WHATSAPP_AI_CONTEXTUAL_CHECKOUT=false`, ou restaurar a RC4.11.3/rollback do release Heroku para reverter todas as alterações. Não foi feita alteração no deploy do usuário.
