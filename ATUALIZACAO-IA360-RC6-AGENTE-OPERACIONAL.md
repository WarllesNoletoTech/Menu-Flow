# Menu Flow IA 360 — RC6 / agente operacional

Base oficial: Menu-Flow-fase10-IA360-RC5.2-pizza-contextual.zip.

## Implementação
- O agente Responses API pode encadear até 8 chamadas por turno (7 ferramentas e resposta final), com replay cumulativo dos pares função/resultado, rejeição de call_id duplicado, contrato estrito, store=false e reserva de consumo por chamada. O caminho legado de duas chamadas permanece como opção.
- 11 ferramentas: consultar_cardapio, consultar_opcoes, consultar_loja, consultar_carrinho, adicionar_item, alterar_item, remover_item, limpar_carrinho, validar_carrinho, calcular_pedido e montar_pizza. As ferramentas de alteração atuam em cópia transitória da sessão, nunca diretamente em pedidos. O subtotal é calculado em centavos com applyAddonPricing (MAX/SUM), não inclui entrega, taxas ou descontos. O checkout oficial continua determinando o total definitivo.
- APPLY_DRAFT aplica uma proposta somente após reconsulta de produtos ativos da mesma loja e confirmação quando não houver evidência determinística suficiente. Compra exata por nome e quantidade, sem adicionais/observações, preservando as linhas existentes (ou substituição total expressamente solicitada), pode ser aplicada sem uma segunda confirmação de carrinho. Propostas ambíguas expiram em cinco minutos e são vinculadas ao fingerprint do carrinho; confirmação de proposta não é confirmação de compra. O pedido real continua exigindo resumo e autorização final do fluxo existente, com idempotência e validações já existentes.
- SHOW_CART / CLEAR_CART têm prioridade sobre perguntas pendentes; consulta apresenta também itens indisponíveis e linha em montagem separadamente. Limpeza explícita não cancela pedidos efetivados. Recuperação de itens indisponíveis exige autorização e preserva a linha de pizza em montagem. Aviso de pedido já feito pelo site não cria outro pedido.
- Reconhecimento de metades mesmo sem palavra pizza, exclusão de combo sem grupo de sabores da seleção de tamanho, tentativa de correspondência integral antes de separar barra, preservação de sabores e borda durante recuperação de rascunho antigo.
- Checkout, memória autorizada, recuperação web, anexos, confirmação de compra, regras de funcionamento e demais módulos existentes preservados. Frontend, financeiro, Rappidex, autenticação, esquemas e dependências não alterados.

## Configuração
As variáveis anteriores permanecem necessárias conforme a configuração da loja. Novas variáveis opcionais:
- WHATSAPP_AI_OPERATIONAL_AGENT=true (padrão; false desliga ferramentas operacionais e volta a duas chamadas; correções de carrinho/pizza permanecem).
- WHATSAPP_AI_AGENT_MAX_STEPS=8 (1 a 8; inclui resposta final; 1 desabilita chamadas de ferramentas).
- WHATSAPP_AI_AGENT_TIMEOUT_MS=12000 (1 a 20000 ms, limitado pelo orçamento de tempo restante; teto de 60 s de inferência, sujeito à latência de operações locais).
- WHATSAPP_AI_AGENT_OUTPUT_TOKENS=2400 (1 a 6000).
O modo operacional depende de IA-first, agente e piloto de pedidos ativos. Limites de uso por loja/conversa e tetos de modelos híbridos continuam em vigor; cada rodada consome uma chamada. Não aumente limites sem monitorar custos. Nenhuma migração obrigatória. Para rollback integral reimplantar a RC5.2; para desativar somente novas ferramentas, WHATSAPP_AI_OPERATIONAL_AGENT=false.

## Testes e limitações
1003 testes selecionados aprovados (990 regressões existentes + 13 novos testes), 0 falhas. 147 fontes TS transpiladas. Testes com dependências e respostas OpenAI/DB simulados, não tráfego real. npm ci --offline falhou com ENOTCACHED para @nestjs/cli; typecheck/build completo não homologado. O tsc sem dependências também não é um typecheck válido. Antes de produção, instalar dependências e executar npm run build e npm test, testar em loja isolada com catálogo real e confirmar logs e consumo.
Esta RC é uma etapa de migração, não uma substituição integral da máquina de estados. A resposta comercial continua em parte formatada localmente; ferramentas independentes de endereço, pagamento, histórico, envio de anexos e finalização não foram implementadas nesta RC (fluxos e intenções existentes mantidos). A IA pode propor mudanças com as ferramentas disponíveis, mas não há garantia de compreensão universal nem de que o modelo utilizará a ferramenta correta em produção. Algumas propostas complexas exigem revisão do cliente. Não alterei permissões de dados, nem dei acesso SQL/MongoDB irrestrito ao modelo.

Reproduzir validação offline: NODE_PATH=$(npm root -g) node docs/ia360/validar-offline.cjs
Log: docs/ia360/validacao-rc6.txt.
