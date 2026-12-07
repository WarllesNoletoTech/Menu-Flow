# Menu Flow 10.0 RC4.3 — IA híbrida

Base: Menu-Flow-fase10.0-RC4.2-endereco-localizacao.zip. Esta entrega é candidata à homologação; não é certificação de produção.

## Alterações
- Seleção de modelo por estabelecimento no painel Super Admin > WhatsApp > Estabelecimento > Controle de consumo da IA.
- CONFIGURED mantém WHATSAPP_AI_MODEL (padrão retrocompatível para lojas existentes); ECONOMY usa GPT-6 Luna; HYBRID usa Luna/Sol/Astra; ADVANCED usa Sol; PREMIUM usa Astra. As duas últimas opções usam o modelo fixo em todas as inferências pagas e podem elevar muito o custo.
- O modo híbrido classifica localmente a complexidade da mensagem. Casos simples usam Luna; múltiplas intenções/correções ou pedidos com sabores compostos podem usar Sol; correções mais complexas podem usar Astra. Não é um sorteio nem uma segunda chamada ao provedor. As porcentagens são tetos, não uma meta obrigatória.
- Em modo híbrido, após a nova reserva, Sol <= floor(18% das reservas mensais de texto/simulador), Astra <= floor(2%). Chamadas sem confirmação também contam, áudio não entra no denominador. Primeiro uso possível de Sol: sexta reserva; de Astra: quinquagésima. Se não houver cota, usa modelo inferior; se uma loja já ultrapassou a proporção por ter usado modo fixo, o híbrido não aumenta essa categoria até que a proporção permita. Limites gerais já existentes continuam incluindo áudio e simulador. Não há retentativa paga automática após erro do provedor.
- Seleção e reserva realizadas no mesmo serializador local da RC4. Os tetos NÃO são uma trava distribuída entre múltiplos dynos. A troca de modo não cancela chamadas em andamento.
- Relatório mensal por modelo, tokens, quantidade, custo estimado e chamadas sem custo confirmado. Os registros antigos não são recalculados. Preço padrão de referência (USD por milhão entrada/saída): Luna 0,10/0,50; Sol 2/10; Astra 8/40. Para outros IDs, continuam as variáveis WHATSAPP_AI_INPUT_USD_PER_MILLION e WHATSAPP_AI_OUTPUT_USD_PER_MILLION. WHATSAPP_AI_USD_BRL deve estar preenchida para custo em reais. Estimativa sem descontos de cache, sem impostos, custos de Meta ou hospedagem. Não é uma fatura ou teto monetário.
- Todos os modelos mantêm resposta JSON estrita, store:false, teto de saída de 1800 tokens, timeout existente de 18 segundos e validação pelo backend. Luna usa reasoning none; Sol/Astra usam low. A instrução foi reforçada para correções e pedidos com múltiplas intenções. Não houve alteração da máquina de estados do checkout, preços, endereços, localização, Rappidex, OneSignal, transcrição ou regras financeiras.

## Publicação
1. Homologar a instalação e o release: npm ci; node scripts/check-release.js.
2. Publicar backend Heroku primeiro; depois frontend Vercel. Não exige reset/migração manual do MongoDB. Campo opcional aiModelMode na coleção existente.
3. Manter OPENAI_API_KEY e WHATSAPP_AI_MODEL=gpt-6-luna (ou o ID existente). Não colocar chave no frontend. Configurar WHATSAPP_AI_USD_BRL com câmbio de referência, se desejar custo em reais. Não há variável nova obrigatória.
4. Confirmar na conta/projeto OpenAI acesso a gpt-6-luna, gpt-6.2-sol, gpt-6.2-astra. Diagnóstico geral existente testa o modelo do servidor; o simulador da loja usa o modo selecionado e a mesma cota. Ativar Híbrido inicialmente em uma loja teste. Salvar limites e modelo; conferir Consumo por modelo. Para testar cada modelo imediatamente, selecionar temporariamente o modo fixo correspondente no ambiente de teste, ciente do custo, e restaurar Híbrido. Não habilitar piloto de pedido fora da autorização existente.
5. Testar pedidos simples, troca de bebida, pizza com dois sabores, endereço, mapa Rappidex, áudio e rejeições da API. Acesso à API real e transcrição de voz ainda não validados nesta entrega.

## Testes efetivamente executados
- Backend: 39/39 testes selecionados (9 novos), com transpilações locais e mocks HTTP. Inclui 500 reservas simuladas para os tetos percentuais; não são 500 conversas reais.
- Frontend: 46/46 testes JavaScript existentes com arquivos emitidos pelo tsc. O comando npm test completo falhou antes da etapa node --test por ausência dos tipos Node. Isso não equivale a typecheck aprovado.
- Transpilação sintática: 272 TS/TSX, sem diagnósticos de erro. Não substitui build ou tipagem integral.
- npm ci --offline bloqueado: pacote @nestjs/cli não disponível no cache. Script check-release.js interrompido na primeira etapa (typecheck frontend; dependências React/Next/lucide ausentes). Builds completos, testes NestJS/MongoDB e testes reais da API não executados.
- A classificação de complexidade é heurística; não garante interpretação sem erros. Homologar qualidade, latência e custos reais antes de liberar amplamente. O hotfix de endereço e o diagnóstico de áudio da RC4.2/RC4.1 continuam preservados, sem garantia de resolução da falha real de áudio.

## Referências oficiais consultadas em 07/12/2026
- https://developers.openai.com/api/docs/models/gpt-6-luna
- https://developers.openai.com/api/docs/models/gpt-6.2-sol
- https://developers.openai.com/api/docs/models/gpt-6.2-astra
- https://developers.openai.com/api/docs/pricing
