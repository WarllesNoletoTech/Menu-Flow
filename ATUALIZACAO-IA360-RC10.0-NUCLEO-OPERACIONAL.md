# Menu Flow IA 360 — RC10.0 | Núcleo operacional

Base: Menu-Flow-RC9-IA-arquitetura-unificada.zip. Evolução incremental, sem reescrever o produto. A primeira etapa do roadmap concentra-se nas transições de confirmação e recuperação de pedidos.

## Alterações

- `whatsapp-operational-state.ts` concentra a classificação da decisão pendente: pedido em conferência, proposta do carrinho, alteração, adicionais, confirmação final. O worker consulta a mesma classificação para validar a resposta. Não é ainda uma máquina de estados integral de todos os fluxos.
- Propostas de edição de carrinho e adicionais passam a registrar a chave `bot:<mensagem>` correspondente, assim como propostas operacionais e resumo final. Se a pergunta não estiver vinculada ou a última pergunta for outra, reemite uma revisão validada em vez de aplicar a resposta. Não agrega mensagens durante proposta operacional.
- Números sem mensagem de saída localizada não avançam a escolha. A vinculação específica de todas as perguntas numéricas ainda depende da evolução do estado e fila; a proteção usa a última mensagem de saída e as verificações de horário existentes.
- `checkout-prewrite.ts` permite distinguir rejeições de validação explicitamente marcadas dentro de `OrdersService.create`, antes da gravação do pedido. Erros não marcados (inclusive HTTP 400 de origem incerta) não liberam uma confirmação em processamento. Em rejeição marcada, o serviço substitui o rascunho por compare-and-set da chave pendente, mantém os itens, recalcula o resumo e exige nova confirmação. A resposta original de checkout continua sendo lançada para os demais consumidores.
- Em caso de gravação incerta ou falha na resposta posterior à gravação, a recuperação procura o pedido por estabelecimento, telefone, origem AI e chave de idempotência específica da conversa. Não executa `create` outra vez. Caso encontre o pedido, recupera o número, valor, situação e link (se houver token), registra a confirmação e encerra o rascunho. Caso não encontre evidência, mantém a pendência; a ausência de um registro isoladamente não autoriza nova criação. A consulta é feita na próxima interação ou no tratamento de falha; não é uma varredura periódica.
- A recuperação de pendências não encaminha automaticamente ao humano nesses caminhos. O pedido incerto sem registro confirmado poderá exigir conferência humana, sem perda de itens. Se a sessão já estiver em atendimento humano, retome pelo painel antes de testar.
- Mantidos o fluxo de saudação, catálogo, memória, IA Vendedora, regras de pizza, Printer, Rappidex e financeiro. Não houve mudança no frontend nem novos campos obrigatórios do MongoDB.

## Deploy

1. Faça backup do banco e utilize um estabelecimento de homologação.
2. Instale as dependências e rode `npm run build` no backend; a aprovação do build é obrigatória antes de publicar. Atualize somente o backend, com as variáveis anteriores intactas.
3. `WHATSAPP_AI_OPERATIONAL_CORE=true` é opcional e vem habilitada por padrão. `false` desativa a maior parte do novo tratamento de confirmação/recuperação; não reverte toda a alteração (a proteção de agrupamento e refatoração de confirmação permanecem). Para rollback integral, volte ao pacote RC9 com cuidado para pedidos pendentes.
4. Teste uma compra real: produto, sabor/borda, oferta, entrega/retirada, novo endereço, pagamento e confirmação. Teste mudança de preço após o resumo, proposta de alteração seguida de pergunta e recuperação de erro. Confira o pedido no painel e a unicidade da chave.

## Limitações e próximos passos

- Não foi possível iniciar o `nest build` por falta do NestJS no ambiente; transpilação e testes usam stubs, não são verificação semântica completa. Não houve homologação com MongoDB, Meta ou OpenAI reais.
- O teste de rejeição usa a marca explícita em serviço simulado; a verificação do caminho real de OrdersService e seus efeitos em integrações deve ser feita no ambiente completo.
- A fila paralela por conversa, o outbox transacional e a retomada persistente de mutações ainda são RC10.1. A recuperação da RC10.0 evita nova criação quando o resultado é incerto, mas não garante recuperação de todos os efeitos secundários de um pedido gravado (por exemplo, CRM ou notificações após interrupção).
- A memória conversacional ampliada, validação geral de respostas e proteção adicional de dados permanecem nas etapas RC10.2 e RC10.4. Nenhuma promessa de atendimento sem erros ou zero duplicidades em produção.
