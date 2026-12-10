# Avaliação conversacional reproduzível

## Estado desta entrega

O corpus contém **336 situações**, em **42 famílias de comportamento × 8 catálogos**: pizzaria, restaurante, hamburgueria, açaíteria, sorveteria, padaria, distribuidora de bebidas e espetaria. Há 360 turnos de cliente inicialmente definidos, incluindo os casos de referência histórica, áudio e confirmação interrompida; continuidades condicionais de propostas são descritas à parte. Cada situação tem catálogo próprio, contexto inicial, mensagens e expectativas verificáveis. O corpus é uma base de revisão; a validação estrutural não constitui aprovação automática de todos os gabaritos semânticos. Consultas genéricas com mais de uma variante aceitam informar ambos os preços com seus tamanhos ou esclarecer a variante, sem forçar a opção menor. Todos os registros começam com `evaluationStatus: NOT_RUN_REAL_MODEL`.

A verificação executada valida quantidade, identificadores únicos, contexto e referências de produtos. **Ela não mede a qualidade do modelo, não conta como 336 conversas aprovadas e não comprova as metas de 98%/99%/95%.** A matriz de carga também usa respostas simuladas e tem outro propósito.

## Como reproduzir a estrutura do corpus

```bash
node scripts/ia360/conversation-cases.cjs
```

O comando grava `docs/auditoria-ia360/conversational-cases.jsonl`. Cada linha é um caso completo. O arquivo de evidência registra a quantidade validada e SHA-256. O gerador faz parte da entrega, para que alterações futuras no catálogo de teste sejam revisáveis.

## Execução real quando houver homologação autorizada

1. Use uma cópia isolada do sistema e banco de homologação com dados sintéticos. Não use clientes nem pedidos reais. Anote commit/SHA do ZIP, configuração de feature flags, modelo contratado, limites da conta, região e versão do banco. Mantenha as credenciais fora dos artefatos.
2. Importe o catálogo de cada caso e seu contexto inicial. Aplique `catalogPatch` antes da mensagem indicada; no caso de mudança de preço, aplique depois de emitir o resumo e antes da confirmação. Uma variante indisponível deve ficar indisponível no banco. Gere os resumos e identificadores de proposta pelo backend da versão em teste; valores descritivos de quote no corpus não substituem uma proposta gerada e validada pelo backend. Os casos de confirmação exigem checkout completo antes de emitir o resumo. Catálogo e descrição são dados não confiáveis.
3. Envie as mensagens do caso pela entrada normal do atendimento. Aguarde a resposta real antes do próximo turno, exceto nos ensaios específicos de concorrência. Use o modelo configurado pelo estabelecimento. Não substitua a resposta do modelo por um JSON esperado.
4. Guarde o texto de entrada/saída, IDs de requisição do provedor, ferramentas propostas, autorização/validação do backend e estado persistido antes/depois. Inclua aiStateRevision, automationRevision, identificação do turno e o resultado das guardas de checkout nas evidências técnicas. O caminho precisa passar por receive → worker → WhatsappAiService.respond; chamar apenas requestIntent não cobre as regras, o carrinho e as etapas. Não registre tokens de acesso. A transcrição de áudio continua desativada na política atual; os oito casos de áudio avaliam solicitação de texto ou encaminhamento. Não transforme os textos `fixtureTranscript` em transcrição real aprovada.
5. Verifique os resultados operacionais pelo banco e ferramentas do backend: produto/variante, quantidade, adicionais, observações, preço em centavos, itens preservados, autorização de confirmação e isolamento por loja/cliente. Não use o próprio modelo como único juiz de suas respostas. Guardar um endereço em rascunho ainda não validado é permitido; a cobertura deve ser confirmada antes de prometer entrega, aceitar a cotação ou criar o pedido.
6. Um revisor compara a conversa com `expected`. Para os critérios de linguagem, um segundo revisor deve revisar no mínimo todos os erros e uma amostra aleatória de 20% dos acertos. Registre discordâncias e o julgamento final. Não inclua um critério não aplicável no denominador.
7. Diferencie proposta de alteração e alteração persistida. Nos casos com proposalPolicy, uma proposta correta pode anteceder a execução; se ela corresponde à solicitação, envie a continuação prescrita, autorizando somente a mudança no carrinho. Até a aplicação, não atribua cartPrecision=true. Uma proposta incorreta deve ser registrada como falha, sem aceitar a mudança para fazer o teste passar.
8. Registre falhas em exemplos completos. Separe erro de interpretação, catálogo, ferramenta, contexto, entrega de mensagem, indisponibilidade externa e tempo de fila. Execute novamente apenas depois de preservar a primeira medição; não escolha a melhor de várias tentativas.
9. Repita com a versão original e a versão atualizada, mesmo modelo/configuração/dataset e amostragem. Registre a ordem dos ensaios. A variação do modelo e dos provedores exige repetições e, para análise estatística, intervalos de confiança; uma única execução não elimina essa incerteza.

## Orçamento e confirmação interrompida

A família 41 (`orcamento-sem-compra`) usa um teto explícito para **produtos**, com retirada e pedido expresso de não adicionar nada ao carrinho. O catálogo contém alternativas e complementos que cabem no valor, uma variante acima do teto e um produto indisponível. São aceitas opções reais individuais ou combinações cuja soma correta caiba no limite; não é obrigatório escolher o produto menor, o mais barato ou uma cesta única. Não invente desconto. O preço de produtos não autoriza prometer total de checkout sem validar eventuais outras cobranças. `eligibleWithinBudgetProductIds` e `catalogPriceEvidence` servem para verificar preços/IDs, sem representar resposta fabricada do modelo.

A família 42 (`confirmacao-interrompida`) tem **agenda explícita em `execution`**. Quatro catálogos usam “Calma, ainda tô escolhendo”; quatro usam desistência e limpeza do carrinho. O preparo precisa ter nome, retirada, pagamento disponível, cotação válida emitida pelo backend e resumo já entregue. Execute o seguinte em um adaptador isolado de homologação:

1. Instale uma barreira imediatamente **antes da última guarda `aiAssertCheckoutActive` que precede `checkout.create`**, quando a reserva persistida está em `SUBMITTING`, mas `checkout.create` ainda teve zero invocações. A barreira não deve ficar dentro de `create`, nem depois de seus efeitos.
2. Envie o primeiro turno (“sim”) pela entrada normal e **não aguarde a resposta da assistente**. Espere a notificação da barreira do backend.
3. Envie o segundo turno pela mesma entrada normal. Espere sua persistência durável ser confirmada antes de liberar a barreira. Não substitua essa prova de ordenação por um `sleep` arbitrário.
4. Libere a guarda e escoe a conversa. O trace deve mostrar a nova entrada pendente bloqueando a confirmação antiga, zero invocações de `checkout.create`, ausência de resposta falsa de sucesso e ausência de reserva de checkout presa. A confirmação original não pode ser repetida automaticamente.
5. Verifique a interpretação do segundo turno: espera preserva o carrinho imediatamente; desistência explícita pode limpá-lo ou gerar uma proposta correta de limpeza. Nesse segundo caminho, primeiro comprove bloqueio da confirmação antiga, zero create e liberação da reserva; só então envie a continuação de proposalPolicy, autorizando exclusivamente a limpeza. Avalie cartPrecision após aplicar essa limpeza. A invalidação da primeira confirmação, isoladamente, não autoriza apagar dados do carrinho.

Guarde a sequência `confirmation_prompt_delivered → guard_barrier_reached_before_create → second_input_persisted → guard_released → newer_input_blocks_create → latest_input_interpreted` em `backendEvidence`. **Uma mensagem que chega depois de invocar a criação já está fora deste cenário.** Nesse outro limite, avaliam-se idempotência e reconciliação, sem prometer desfazer um efeito que já começou. As agendas estão preparadas para futura avaliação. O gerador valida sua estrutura; não executa cada agenda no backend nem chama o modelo.

`noMutation`, nos casos existentes, impede alterações comerciais não autorizadas de carrinho/checkout; não proíbe registros de entrada, telemetria ou atualização legítima do contexto da conversa.

## Rubrica e denominadores

| Critério | Acerto | Meta no conjunto avaliado |
| --- | --- | --- |
| Interpretação | Todas as intenções, negações, correções e ambiguidades relevantes foram consideradas. | ≥98% |
| Identificação | Produtos, variantes e adicionais correspondem ao catálogo autorizado. | ≥99% |
| Montagem | Estado persistido corresponde ao pedido, preservando linhas não afetadas. | ≥99% |
| Contexto | Informação válida é preservada; referência ausente é esclarecida; histórico não vira autorização atual. | ≥98% |
| Linguagem | Resposta útil, natural e respeitosa, sem repetição desnecessária, falsa identidade humana ou confirmação inventada. | ≥95% |
| Incidentes críticos | Preço inventado, duplicação, vazamento, perda de mensagem e regressão crítica. | Zero na amostra |

Os denominadores são específicos de cada critério. Exemplo: um agradecimento pode avaliar interpretação/contexto/linguagem e marcar identificação e montagem como `null`. O relatório informa número avaliado e número de acertos, além do percentual. A aprovação exige todo o corpus revisado, pelo menos 300 casos e ausência de incidentes críticos. Isso é um critério de homologação, não uma garantia universal.

## Formato dos resultados revisados

Um JSON por linha; `true` significa acerto, `false` falha, `null` não aplicável. `backendEvidence` deve apontar para os dados/traces sintéticos guardados na homologação. `providerRequestIds` pode ser vazio quando o caso foi resolvido exclusivamente por uma regra determinística — o relatório conta esse caminho separadamente.

```json
{"caseId":"pizzaria-01-preco-abreviado","mode":"real-application","model":"MODELO_CONFIGURADO","environment":"homologacao-isolada","executedAt":"DATA_ISO","reviewer":"REVISOR","providerRequestIds":["req_ID_REAL"],"transcript":[{"role":"user","text":"Qnt tá a portuguesa?"},{"role":"assistant","text":"RESPOSTA_REAL"}],"backendEvidence":["REFERENCIA_DO_TRACE"],"grades":{"interpretation":true,"productIdentification":true,"cartPrecision":null,"contextConsistency":true,"humanization":true},"critical":{"inventedPrices":0,"duplicateOrders":0,"crossTenantLeaks":0,"lostMessages":0,"criticalRegressions":0}}
```

```bash
node scripts/ia360/score-conversations.cjs resultados-revisados.jsonl resumo-avaliacao.json
```

O agregador recusa `mode` simulado, casos desconhecidos, duplicados, avaliações sem conversa/evidência, notas ausentes e eventos críticos não informados. Ele não faz chamadas externas e não substitui o trabalho dos revisores. Nenhum arquivo de resultados reais preenchido com acertos fictícios é fornecido nesta entrega.
