# Desempenho e escalabilidade do atendimento

Em 11 de dezembro de 2026, a matriz final incluiu uma loja com até 200 clientes e rajadas com até 1.000 lojas ativas. O banco e a fila do aplicativo eram reais. A decisão semântica e o transporte externo eram locais e simulados. Uma segunda medição usou os serviços reais do aplicativo para cotar e criar pedidos.

## Ambiente e método

Node 22.24.0, MongoDB 8.0.20 em replica set local de um nó, Linux com limite de quatro CPUs e 16 GiB. A matriz usa pool Mongo de 24 conexões no gerador. Cada cenário cria um banco temporário e o descarta. Os tempos são de relógio monotônico e os percentis usam nearest-rank. Há variabilidade de máquina, JIT, caches e concorrência com outras validações. Uma medição por célula não estabelece intervalo de confiança.

Cada loja foi criada, teve uma conexão habilitada e recebeu mensagens. Nas rajadas multi-loja, há um cliente por loja e mais um a cada dez lojas. No maior lote isso significa 1.000 lojas com tráfego, 1.100 conversas e 1.100 mensagens. Até 24 operações de entrada são emitidas em paralelo. Os workers do gerador são instâncias do serviço no mesmo processo. Um teste separado usou três processos reais para interrupção e recuperação.

A consulta sintética lê o catálogo da loja no Mongo, simula 8 ou 28 ms de decisão e 4 ms no envio. Áudio percorre a política de texto/humano. O teste confere destinatário, remetente, identidade de catálogo nas respostas de texto, estado final de cada mensagem e sobreposição de trabalho por conversa. As entradas de consulta normalmente passam pela barreira de pergunta do agrupador. A latência reportada termina quando o transporte simulado aceita a resposta, antes de entrega ou leitura no aparelho.

## Rajadas finais

Tempos em milissegundos. Pico é a quantidade de conversas simultaneamente dentro do processamento. A coluna de vazão inclui a drenagem de toda a rajada.

| Lojas | Conversas | Workers | Pico | ACK P95 | Média | P50 | P95 | P99 | Máx. | Respostas/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 5 | 1 | 4 | 28 | 191 | 180 | 233 | 233 | 233 | 21,40 |
| 1 | 10 | 1 | 4 | 16 | 150 | 146 | 197 | 197 | 197 | 50,72 |
| 1 | 25 | 1 | 4 | 75 | 405 | 434 | 606 | 613 | 613 | 40,75 |
| 1 | 50 | 1 | 4 | 55 | 415 | 437 | 623 | 660 | 660 | 71,34 |
| 1 | 100 | 1 | 4 | 62 | 689 | 638 | 1179 | 1211 | 1229 | 73,16 |
| 1 | 200 | 1 | 4 | 53 | 1374 | 1368 | 2326 | 2442 | 2460 | 72,67 |
| 10 | 11 | 1 | 4 | 21 | 152 | 141 | 268 | 268 | 268 | 40,98 |
| 25 | 28 | 1 | 4 | 67 | 435 | 406 | 718 | 788 | 788 | 35,55 |
| 50 | 55 | 2 | 7 | 57 | 386 | 365 | 652 | 675 | 675 | 77,15 |
| 100 | 110 | 2 | 7 | 74 | 987 | 930 | 1685 | 1761 | 1762 | 58,21 |
| 250 | 275 | 2 | 7 | 54 | 1997 | 1945 | 3829 | 3922 | 4041 | 64,68 |
| 500 | 550 | 2 | 8 | 59 | 4219 | 4044 | 7302 | 7793 | 7980 | 67,05 |
| 1000 | 1100 | 2 | 8 | 51 | 9321 | 8476 | 17154 | 18569 | 19183 | 56,28 |

## Comparação com o ZIP (7) recebido

Mesmo script, carga e banco local. P95 em milissegundos.

| Lojas | Clientes | P95 original | P95 final | Vazão original / final |
| --- | --- | --- | --- | --- |
| 1 | 5 | 222,99 | 232,68 | 22,32 / 21,40 |
| 1 | 25 | 550,27 | 605,72 | 43,83 / 40,75 |
| 25 | 28 | 781,13 | 717,96 | 33,09 / 35,55 |
| 100 | 110 | 1793,81 | 1684,71 | 55,55 / 58,21 |

Os resultados das rajadas variam por célula. O ganho mais diretamente atribuído à correção aparece no ensaio controlado que bloqueia o primeiro cliente por 300 ms. A última conversa de um grupo de 17 recebeu a resposta em **327,63 ms na base e 43,48 ms na revisão**. As respostas aceitas antes do cliente lento passaram de 15 para 16. Esse ensaio específico usou o adaptador de banco em memória do pacote original.

## Entrada contínua, excesso de demanda e resistência

O ensaio de entrada aberta agenda a chegada de 700 conversas por taxa, em 25 lojas. O contador de pendências na última entrada inclui conversas admitidas que ainda não tinham recebido a resposta. Todas foram drenadas. A seção usa a revisão com a nova fila. A checagem final de desligamento e o tratamento de 5xx foram acrescentados depois, fora do caminho ativo desse perfil.

| Oferta/s | Processadas/s | Média | P95 | P99 | Pendentes na última entrada |
| --- | --- | --- | --- | --- | --- |
| 25 | 24,95 | 141 | 335 | 480 | 4 |
| 50 | 49,91 | 280 | 1372 | 2117 | 3 |
| 75 | 72,68 | 338 | 852 | 1278 | 30 |
| 100 | 87,93 | 879 | 1566 | 1856 | 86 |

A 100/s houve acúmulo de 86 conversas na última entrada. A 50/s a vazão observada foi 49,91/s com 3 ainda em trânsito. Esses ensaios duraram segundos, não um turno de almoço inteiro. O limite sustentável da produção permanece indeterminado.

No ensaio mais longo, 10 lojas enviaram 2100 mensagens em 100 ondas espaçadas por dois segundos, por 198,3 s. Todas receberam uma resposta. Vazão observada de **10,59/s**, P95 497 ms, P99 738 ms e RSS máximo do processo de 216,3 MiB. O ensaio não mede vazamentos ao longo de horas. Na rajada de 1.000 lojas, o gargalo visível foi a espera entre a admissão e o atendimento. O P95 global ultrapassou o objetivo de 3 s de uma consulta simples.

Em outro ensaio, a loja mais movimentada concentrou 122 das 148 conversas. Seu P95 foi 2333 ms. As demais lojas tiveram P95 de 851 ms. Uma leitura indexada de cadastro em paralelo teve P95 de 5,69 ms. O comportamento simultâneo das rotas completas de caixa, cozinha, relatórios e impressora sob essa mesma demanda ainda precisa ser medido.

## Webhook HTTP e checkout com efeitos reais

Em 60 webhooks locais assinados, em grupos de 15, o ACK após persistência teve P95 de **69 ms**. Isso cumpre o alvo local de 500 ms. A medição usa a rota HTTP Nest, a validação de assinatura e o Mongo, sem latência da internet.

Foram preparados resumos válidos para retirada com Pix e um item de R$ 20,00. Cada cliente confirmou o pedido. A reentrega da mesma confirmação conservou a unicidade da entrada. O teste conferiu quantidade, telefone e total dos pedidos gravados. O tempo começa na confirmação do cliente, depois de o resumo estar preparado, e termina na aceitação da resposta pelo transporte local.

| Clientes | Pedidos | ACK P95 ms | Cotação P95 ms | Criação P95 ms | Confirmação P95 ms | Confirmação P99 ms |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 5 | 16 | 12 | 32 | 270 | 270 |
| 10 | 10 | 25 | 24 | 43 | 577 | 577 |
| 25 | 25 | 73 | 20 | 23 | 883 | 953 |

## Métricas de etapa e alcance

Os JSONL em `docs/auditoria-ia360/mongo/` contêm média, P50, P95, P99 e máximo das etapas instrumentadas. `ackToProcessMs` acompanha a espera do ACK até começar o processamento. `groupingDecisionMs` mede a execução do agrupador; o tempo de aguardar uma janela também aparece na fila. `processToDecisionMs` inclui a recuperação do contexto anterior à decisão sintética. `mongoCommandMs` considera comandos vistos pelo driver, inclusive amostragem. `catalogMs`, `simDecisionMs` e `simSendMs` separam catálogo, decisão simulada e transporte. `oldestPendingSampleMs` observa a idade da pendência mais antiga por amostragem. Algumas etapas são contidas em outras. Somar seus P95 não produz o P95 fim a fim.

Os lotes concluídos tiveram zero entradas ausentes, respostas duplicadas, destinatários divergentes, conflitos de processamento simultâneo da mesma conversa e timeouts do ensaio. A métrica de primeira resposta corresponde à resposta específica do cenário. O envio real, a transcrição de voz, a latência do modelo contratado e o tempo humano entre a primeira mensagem e a conclusão de uma compra continuam sem medição. O objetivo de 12 s para áudio transcrito está pendente.

## Planejamento e custos

Premissa de crescimento ilustrativa: dois clientes por loja enviando duas mensagens por minuto cada, uma chamada por mensagem, três segundos ocupando uma vaga do provedor e 3.000 tokens de entrada mais 300 de saída. Uma intenção local pode consumir zero chamadas. Uma conversa com ferramentas pode consumir várias. As quotas contratadas e a latência real precisam ser medidas antes de dimensionar réplicas.


| Lojas | Clientes ativos | Mensagens/s | Chamadas/min | Tokens/min | Vagas médias no provedor |
| --- | --- | --- | --- | --- | --- |
| 10 | 20 | 0,67 | 40 | 132000 | 2 |
| 50 | 100 | 3,33 | 200 | 660000 | 10 |
| 100 | 200 | 6,67 | 400 | 1320000 | 20 |
| 250 | 500 | 16,67 | 1000 | 3300000 | 50 |
| 500 | 1000 | 33,33 | 2000 | 6600000 | 100 |
| 1000 | 2000 | 66,67 | 4000 | 13200000 | 200 |

O ensaio não gerou despesa externa. Para estimar uma fatura, multiplique os tokens de entrada e saída pelas respectivas tarifas por milhão, some e divida por um milhão. Com as tarifas ilustrativas de entrada/saída usadas pelo código recebido (USD 0,10/0,50 para Luna, 2/10 para Sol e 8/40 para Astra), o exemplo resulta em USD 0,00045, 0,009 e 0,036 por chamada. Em Luna, 3.000 chamadas por loja/mês seriam USD 1,35. Dez chamadas por atendimento e conversão de metade dos atendimentos em pedidos corresponderiam a USD 0,0045 por atendimento e USD 0,009 por pedido. Câmbio, preços vigentes da conta, tráfego, Mongo, hospedagem e tarifas da Meta precisam de dados da instalação. Nenhum desses valores é despesa observada.

Para um piloto, 30% de folga sobre a menor capacidade verificada entre banco, provedor e fila é uma margem de planejamento. Se a idade da fila crescer sob taxa estável, identifique primeiro se há cooldown, esgotamento de vagas do modelo ou espera no Mongo. Escalar réplicas sem quota adicional pode piorar a disputa. O TTL de pausas distribuídas evita que todas reiniciem chamadas logo após um 429. A API ainda compartilha processo e banco com outros módulos. Separar workers passa a ter justificativa se medições das rotas comerciais indicarem contenção.

## Reprodução

Use Node 22 e um MongoDB local descartável em replica set inicializado. Na raiz do pacote, com `WHATSAPP_TEST_MONGODB_URI` definida para esse banco:

```bash
npm ci
for suite in WHATSAPP_AUDIT CRM SUPPORT ADMIN_ANALYTICS MERCHANT_OPERATIONS MERCHANT_TOOLS MERCHANT_OVERVIEW DEVELOPMENT_FEE; do
  export "${suite}_TEST_MONGODB_URI=$WHATSAPP_TEST_MONGODB_URI"
done
npm run test:ia360
npm run build
npm run typecheck
node scripts/carga-atendimento.cjs 1x5,1x10,1x25,1x50,1x100,1x200,10x1,25x1,50x1x2,100x1x2,250x1x2,500x1x2,1000x1x2
MF_BENCH_HOT_CLIENTS=120 node scripts/carga-atendimento.cjs 25x1x2
for rate in 25 50 75 100; do MF_BENCH_OPEN_RPS=$rate node scripts/carga-atendimento.cjs 25x1x2x25; done
MF_BENCH_INTERVAL_MS=2000 node scripts/carga-atendimento.cjs 10x2x2x100
node scripts/ia360/load.cjs --dist Menu-Flow-backend/dist --label local --suite residual --out /tmp/menu-flow-residual.json
(cd Menu-Flow-backend && MF_CHECKOUT_BENCH=1 MF_WEBHOOK_BENCH=1 node --test test/whatsapp.integration.test.js test/whatsapp-attendance.integration.test.js)
```

O formato da carga é lojas × clientes-base [× workers × ondas]. A URI utilizada nos ensaios foi `mongodb://127.0.0.1:27029/?replicaSet=menuFlowTest`. A execução em bases existentes de produção está fora deste procedimento. As agendas, o contrato e os resultados históricos do simulador em memória continuam em `scripts/ia360/` e `docs/auditoria-ia360/evidencias/`.
