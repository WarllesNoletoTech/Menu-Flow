# Notas de desempenho — evidências medidas

## Escopo e limites

Executado com Node **22.24.0**. A matriz usa o serviço WhatsApp real compilado; banco, IA e transporte Meta são doubles em memória. Não houve chamada paga. O agendador é manual a cada **10 ms**, exceto `production-poll-cadence` (**2 s**) e `native-scheduler` (timers reais de cada versão). O agrupamento do cenário de fragmentos usa 50 ms. Não se mediu MongoDB real, rede HTTP, OpenAI/Meta reais nem transcrição de áudio. A política de áudio vigente solicita texto/encaminhamento.

O tempo de resposta abaixo vai da admissão no método `receive` à aceitação da resposta pelo transporte sintético. A utilidade semântica não foi avaliada. Os nomes das métricas nos JSON mantêm `receiveUntilUsefulReply`, mas não comprovam qualidade real da resposta. Primeira resposta útil real e SLOs de produção permanecem sem medição.

A matriz principal compara o código original/dependências originais com código e dependências corrigidos. Os SHA-256 do lock diferem; por isso não se atribui toda diferença exclusivamente ao agendador. É uma execução por cenário, sujeita a JIT, GC e variação do host. O ensaio adicional `slow17` usa **as mesmas dependências corrigidas nas duas versões do código**.

Os manifests `build-baseline-manifest.json` e `build-measured-updated-manifest.json` identificam os JavaScript compilados medidos. Após a correção posterior do parser de privacidade, o build final foi verificado separadamente com três casos smoke (205 entradas) e o agendador nativo (10 entradas), todos sem perda, duplicação ou divergência no harness. O P95 nativo final foi **150,283 ms**. `performance-final-smoke.json`, `performance-final-native.json` e `build-final-release-manifest.json` preservam essa verificação. Não se rebatizou a matriz completa/180s anterior como uma nova execução integral da última compilação.

## Matriz principal — 19 cenários por versão

| Cenário | Entradas | P95 antes (ms) | P95 depois (ms) | P99 depois (ms) | Mensagens/s depois |
| --- | ---: | ---: | ---: | ---: | ---: |
| one-tenant-5-clients | 5 | 31.919 | 126.124 | 126.124 | 37.885 |
| one-tenant-10-clients | 10 | 46.581 | 46.412 | 46.412 | 213.518 |
| one-tenant-25-clients | 25 | 83.889 | 52.734 | 56.801 | 436.731 |
| one-tenant-50-clients | 50 | 170.860 | 104.829 | 121.203 | 386.758 |
| one-tenant-100-clients | 100 | 344.920 | 187.763 | 197.643 | 469.870 |
| one-tenant-200-clients | 200 | 698.896 | 412.162 | 425.572 | 431.122 |
| multi-10-tenants-2-clients | 20 | 35.649 | 37.077 | 47.254 | 421.224 |
| multi-25-tenants-2-clients | 50 | 97.463 | 102.045 | 103.422 | 481.601 |
| multi-50-tenants-2-clients | 100 | 207.282 | 205.434 | 215.647 | 459.092 |
| multi-100-tenants-2-clients | 200 | 402.297 | 407.817 | 423.307 | 452.280 |
| multi-250-tenants-2-clients | 500 | 1055.689 | 1237.754 | 1317.710 | 367.184 |
| multi-500-tenants-2-clients | 1000 | 2207.743 | 2302.407 | 2377.402 | 407.230 |
| multi-1000-tenants-2-clients | 2000 | 5028.090 | 5416.184 | 5610.398 | 346.584 |
| noisy-neighbor | 240 | 769.353 | 406.156 | 424.616 | 533.552 |
| slow-conversation | 25 | 380.945 | 413.047 | 414.220 | 60.318 |
| two-workers-duplicates | 100 | 107.919 | 93.646 | 107.502 | 851.130 |
| fragment-bursts | 100 | 97.542 | 106.339 | 106.509 | 936.949 |
| production-poll-cadence | 10 | 4044.302 | 111.176 | 111.176 | 89.729 |
| native-scheduler | 10 | 6037.594 | 140.429 | 140.429 | 70.528 |

**Integridade no harness:** 4.745 entradas na matriz atualizada, com zero entradas ausentes/não processadas, duplicações observadas, divergências de tenant e mensagens em estado failed/unknown. Todos os casos escoaram a fila. Esses contadores referem-se aos cenários e doubles testados; não são garantia geral de entrega exatamente uma vez, de pagamentos ou de durabilidade física.

### Interpretação das mudanças

- **Espera de agendamento:** o P95 do agendador nativo caiu de **6.037,594 ms para 140,429 ms** com 10 clientes, IA simulada de 30 ms e transporte de 5 ms. Wake coalescido e lote maior evitam esperar o polling de 2 segundos entre pequenos grupos. Não significa que uma chamada real de modelo leva 140 ms.
- **Uma loja com carga maior:** em 200 clientes, o P95 passou de 698,896 ms para 412,162 ms. As mesmas quatro chamadas por loja podem atender mais cabeças no lote; o teto de concorrência não foi aumentado nesse cenário.
- **Custo e resultados desfavoráveis preservados:** no cenário de 1.000 lojas/2.000 conversas, P95 subiu de 5.028,090 ms para 5.416,184 ms e throughput caiu de 372,899 para 346,584 entradas/s. O caso inicial de cinco clientes também piorou (31,919 → 126,124 ms). Não se omitem esses resultados nem se conclui ganho universal. Dependências, consultas extras, JIT/GC e custo do double impedem atribuição causal isolada.
- **Noisy neighbor:** as 20 lojas pequenas responderam antes de a loja com 200 clientes terminar em ambas as versões. P95 somente dessas lojas pequenas: 89,581 → 99,794 ms. O P95 total melhorou principalmente porque a loja de volume alto drenou mais rápido; isso não comprova melhora na latência de todas as lojas pequenas.
- **Consultas adicionais observadas:** no caso nativo, as chamadas ao double de banco passaram de 285 para 425. Há mais verificações de propriedade/revisão do turno. A latência de um banco remoto real não pode ser obtida a partir dos tempos síncronos desse double.

## Residual de conversa lenta — 17 clientes, dependências iguais

| Medida | Código original | Código atualizado |
| --- | ---: | ---: |
| Média (ms) | 308.184 | 71.230 |
| Mediana (ms) | 368.285 | 38.591 |
| P95/P99 (ms) | 397.021 | 332.880 |
| Respostas aceitas antes do cliente lento | 3 | 15 |
| Resposta do 17º cliente (ms) | 397.021 | 332.880 |

O primeiro cliente tem atraso simulado de 300 ms. A versão atual atende 15 outros antes dele terminar, contra três no original. **O 17º ainda espera a conclusão do lote limitado a 16 cabeças.** A melhoria da mediana não elimina essa cauda. Não se declarou paralelismo ilimitado nem resolução de todo bloqueio causado por conversa lenta.

## Carga progressiva, pico e 20 segundos a 250 mensagens/s

| Medida | Antes | Depois |
| --- | ---: | ---: |
| Entradas totais admitidas | 6174 | 6154 |
| Respostas aceitas totais | 6174 | 6154 |
| P95 geral (ms) | 2625.323 | 6838.253 |
| P99 geral (ms) | 3067.267 | 7803.734 |
| Entradas na fase de 20 s | 4999 | 4980 |
| Pendentes ao fim da fase | 551 | 1090 |
| Drenagem após fase (ms) | 3302.089 | 7690.938 |
| Pico de heap (MiB) | 69.565 | 72.215 |
| Pico de RSS (MiB) | 159.062 | 167.477 |

O alvo oferecido de 5.000 entradas em 20 s e o volume realmente admitido são distintos. **250/s não foi sustentável no ensaio**, pois ambas as versões acumularam fila e a atual acumulou mais. O escoamento final não transforma uma taxa sobrecarregada em capacidade sustentável. Não houve perda, duplicação observada ou divergência de tenant, e a fila final foi zero. O double faz varreduras em documentos retidos; sua degradação não é uma medição do planejador/índices do MongoDB.

## Resistência local adicional — 180 segundos a 50 mensagens/s

- Fase sustentada: **8.991 entradas** em 180.077 s; taxa admitida 49.929/s.
- Encerramento da fase: **107 pendentes**; drenagem em **3.412 s**.
- Incluindo progressão e pico: **9.724 entradas e 9.724 respostas**, sem perdas/duplicações/divergências/failed/unknown observados; fila final zero.
- Latência geral: média **315.137 ms**, mediana **71.449 ms**, P95 **1599.034 ms**, P99 **4321.437 ms**, máximo **11344.468 ms**.
- Pico de heap **86.475 MiB**, RSS **181.832 MiB**, atraso P95 do event loop **63.177 ms**.

A fila ficou pequena em amostras intermediárias (1, 2, 2, 11 e 6 pendentes em aproximadamente 30, 60, 90, 120 e 150 s) e subiu no trecho final. **Não certifica 50/s por tempo indefinido.** O banco de teste reteve mais de 19 mil documentos; crescimento da memória inclui esses documentos e não prova vazamento. Três minutos locais não substituem horas de resistência, falha de Mongo/replica, processos em máquinas separadas nem produção.

## Capacidade, custos e qualidade que continuam sem comprovação

Não foi possível determinar capacidade máxima sustentável da infraestrutura implantada, quotas da conta/modelo, preços efetivamente cobrados, latências reais de banco/provedores nem nota de inteligência. As métricas da matriz acelerada não devem ser convertidas em “suporta mil lojistas em produção”. Os 336 casos conversacionais são um corpus estruturado (42 famílias × oito catálogos), **zero avaliações reais do modelo**. O arquivo preenchível não contém notas fabricadas.

Os scripts e os JSON preservam médias, medianas, P95/P99, máximos, contadores, dimensões, taxas efetivamente admitidas e limitações. Para comparar qualidade real, use o protocolo e colete backend/transcript/provedor reais em homologação autorizada. Para capacidade real, execute banco e provedores com latências/quotas reais, meça estabilidade da fila ao longo do tempo e reserve margem sobre a taxa sustentável medida.
