# Menu Flow — desempenho, concorrência e planejamento de escala

**Data:** 10/12/2026. Base e correções descritas em `AUDITORIA-IA-360.md`. Todos os números deste relatório identificam se são medidos, simulados ou estimados.

## 1. Conclusões sustentadas pela medição

O agendamento atualizado reduziu a espera artificial do atendimento: no ensaio com os timers reais da aplicação, dez clientes em uma loja, agrupamento desativado e provedores simulados, o P95 caiu de aproximadamente **6.038 ms para 140 ms**. Isso mede a remoção do polling como barreira de avanço; não é latência real da OpenAI ou do WhatsApp.

As novas verificações de segurança têm custo. No estresse com oferta de 250 mensagens/s por vinte segundos, a fila acumulou mais trabalho na atualização: **1.090 pendências ao fim da oferta**, contra 551 na base. O tempo de drenagem aumentou de 3,30 para 7,69 segundos. Portanto, não se conclui aumento universal de throughput nem sustentabilidade de 250 mensagens/s.

A matriz alcançou **1.000 lojas sintéticas, duas conversas por loja e 2.000 entradas**, sem perda, execução duplicada ou troca de tenant observada no harness. O P95 atualizado foi aproximadamente 5,42 segundos nesse caso acelerado. Essas duas mil conversas estavam admitidas, mas somente seis chamadas simuladas ficaram ativas ao mesmo tempo nesse cenário. Isso não comprova suporte a mil lojistas reais nem duas mil chamadas ao modelo simultâneas.

No ensaio adicional de 180 segundos a 50 mensagens/s, houve 8.991 entradas nessa fase e 9.724 entradas no total, incluindo progressão e pico. Todas receberam resposta simulada, mas 107 ficaram pendentes ao encerrar a oferta e precisaram de 3,41 segundos para drenar. A fila variou e piorou no trecho final; **nem 50 mensagens/s foi certificado como limite sustentável indefinidamente**.

**A capacidade real da infraestrutura de produção continua não determinada.** Não foram acessados recursos, quotas, banco nem métricas da instalação real. A capacidade máxima sustentável, o primeiro componente real a saturar e o custo efetivo de hospedagem precisam de homologação. Os números locais abaixo não substituem essa etapa.

## 2. Método e ambiente

Os ensaios usam Node **22.24.0**, Linux x64 e ambiente de execução que informa CPU AMD EPYC 9V74 com nove CPUs lógicas visíveis. Isso não corresponde a um plano de hospedagem contratado pelo usuário. Os testes não ocorreram contra produção.

`scripts/ia360/load.cjs` importa o `WhatsappService` compilado e chama os fluxos reais de recebimento, escolha de loja/conversa, agrupamento, processamento, persistência de resposta e envio. O banco é um double em memória; `ai.respond` e o transporte Meta são substitutos controlados. A rede é bloqueada pelo harness, e tokens, telefones e conteúdo são sintéticos.

O double implementa os operadores usados, chaves únicas e comparação/atualização em um processo. Não possui planejamento de consultas e índices físicos como MongoDB. Consultas podem percorrer os documentos retidos em memória. O custo desse adaptador cresce com o conjunto de dados e participa das latências e da memória observadas. Os resultados não são benchmark do servidor MongoDB.

### Configurações relevantes

| Grupo | Agendamento | Agrupamento | Provedores |
| --- | --- | --- | --- |
| Matriz comum | `tick` manual a cada 10 ms | Desativado, salvo caso específico | IA padrão 3 ms, transporte 1 ms; perfis mistos alteram atraso sintético |
| `fragment-bursts` | Manual de 10 ms | 50 ms, configuração de teste | Simulados |
| `production-poll-cadence` | Chamada manual a cada 2 s; não inicia todos os timers de produção | Desativado | IA 30 ms, transporte 5 ms |
| `native-scheduler` | `onModuleInit` e timers/despertares reais de cada versão | Desativado | IA 30 ms, transporte 5 ms |
| Estresse e resistência | Manual de 10 ms | Desativado | IA 5 ms, transporte 2 ms |

O padrão entregue para agrupamento continua **1.800 ms de silêncio**, configurável entre zero e 3.000 ms, com limite de 4.500 ms a partir do primeiro fragmento elegível, até oito mensagens e 600 caracteres. Confirmações, escolhas numéricas, pagamento, privacidade e outras barreiras não são fundidas indiscriminadamente. Portanto, o ensaio de 140 ms não inclui a espera padrão de agrupamento e não deve virar promessa de atendimento completo em 140 ms.

O benchmark adia a varredura de encerramento de sessões para isolar a fila. Ele não passa pela camada HTTP de parsing/assinatura, não usa a admissão real da IA e não cria pedidos ou cobranças reais. “Zero duplicações” nesses ensaios diz respeito a inbox/turno/resposta; os contratos comerciais são exercitados nas regressões próprias, não pelo gerador de carga.

A matriz principal compara a base com suas dependências originais e a atualização com os patches de segurança. As configurações dos cenários são iguais, mas as dependências são um fator adicional; não se atribui causalidade exclusiva a cada alteração. O caso separado de 17 clientes utilizou dependências atualizadas para ambos os builds, com o código original congelado. SHA dos builds e lockfile constam das evidências.

Foi feita uma execução por cenário da matriz. Há ruído de agendamento, inicialização e garbage collection; diferenças pequenas não são ganhos estatísticos comprovados. O caso inicial de cinco clientes ficou mais lento na atualização, e ele foi mantido no relatório. Não foi escolhida apenas a melhor repetição.

**Identificação da versão medida:** a matriz principal, o estresse de vinte segundos e a resistência de 180 segundos foram executados sobre o snapshot compilado de SHA-256 `cd62686eb3db16d640a0f2de3fa2e9f44b7b7e2b1d0016ef15335ff4598f5e47`. Depois, a revisão do corpus originou a correção de reconhecimento de privacidade. O build final de SHA-256 `1167fcfa26b6da11a111ae6fdde0224d4ff360721431c9dbd595bbaa5bd82c1a` passou pela suíte completa e por três cenários rápidos (205 entradas) mais o agendador nativo (dez entradas), todos sem falhas de integridade. O P95 nativo **na verificação final foi 150,283 ms**. Os resultados estão separados em `performance-final-smoke.json` e `performance-final-native.json`; não foram apresentados como uma nova execução de toda a matriz ou dos 180 segundos. A modificação posterior não alterou as mensagens de carga, mas sua influência quantitativa completa não foi novamente medida.

## 3. Definições das métricas

`receiveUntilUsefulReply` mede o início do recebimento até o transporte sintético aceitar a resposta associada. No caso de fragmentos, várias entradas compartilham uma resposta de grupo. `operation` mede o processamento da entrada, incluindo serviços substitutos e escritas simuladas. O nome da métrica usa “útil” para distinguir a resposta associada ao turno de um aviso vazio de processamento. Sua utilidade semântica não foi julgada: o conteúdo é sintético.

Média, mediana, P95, P99 e máximo são calculados sobre as amostras registradas, com percentil nearest-rank. `throughput` da matriz é a quantidade concluída dividida pelo tempo até a última operação; uma rajada curta não demonstra uma taxa sustentável. O monitor pode perceber a conclusão depois, e esse tempo adicional é registrado em `harnessWallDurationMs`.

Nos testes de estresse, taxa oferecida, taxa admitida, respostas concluídas durante a fase e pendências são separadas. Não são adicionadas mensagens após o prazo para forçar a taxa desejada. Estatísticas de respostas concluídas dentro de uma fase podem incluir trabalho que entrou na fase anterior. O total inclui as respostas drenadas depois da oferta.

As dimensões registradas são lojas participantes, clientes sintéticos distintos, conversas, mensagens, tentativas de webhook, chamadas simuladas ativas e instâncias do serviço. “Dois workers” representa dois objetos do serviço no mesmo processo compartilhando o double, não dois servidores independentes.

## 4. Matriz antes/depois

Todas as latências das tabelas seguintes estão em **milissegundos**. A coluna P95 anterior é da base oficial. As demais estatísticas são da atualização. Não são medidas de APIs reais.

### Uma loja, vários clientes

| Cenário | P95 antes | Média depois | Mediana | P95 depois | P99 | Máximo | Concluídas/s na rajada |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 clientes | 31,92 | 122,11 | 121,18 | 126,12 | 126,12 | 126,12 | 37,88 |
| 10 clientes | 46,58 | 31,52 | 34,15 | 46,41 | 46,41 | 46,41 | 213,52 |
| 25 clientes | 83,89 | 31,72 | 28,51 | 52,73 | 56,80 | 56,80 | 436,73 |
| 50 clientes | 170,86 | 69,03 | 70,45 | 104,83 | 121,20 | 121,20 | 386,76 |
| 100 clientes | 344,92 | 104,74 | 104,44 | 187,76 | 197,64 | 203,58 | 469,87 |
| 200 clientes | 698,90 | 232,37 | 228,66 | 412,16 | 425,57 | 432,63 | 431,12 |

O pool mantém no máximo quatro conversas dessa loja ativas por padrão. Mais clientes admitidos aumentam a espera, sem serem todos processados simultaneamente. O ganho para 25–200 clientes é consistente com melhor preenchimento das vagas, mas o ensaio não verifica catálogo, checkout e modelo reais nesses níveis de carga.

### Muitas lojas, dois clientes por loja

| Cenário | P95 antes | Média depois | Mediana | P95 depois | P99 | Máximo | Concluídas/s na rajada |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 lojas / 20 conversas | 35,65 | 22,75 | 20,98 | 37,08 | 47,25 | 47,25 | 421,22 |
| 25 lojas / 50 conversas | 97,46 | 53,09 | 48,46 | 102,05 | 103,42 | 103,42 | 481,60 |
| 50 lojas / 100 conversas | 207,28 | 109,29 | 103,95 | 205,43 | 215,65 | 215,68 | 459,09 |
| 100 lojas / 200 conversas | 402,30 | 222,70 | 216,52 | 407,82 | 423,31 | 436,06 | 452,28 |
| 250 lojas / 500 conversas | 1.055,69 | 765,15 | 681,18 | 1.237,75 | 1.317,71 | 1.329,23 | 367,18 |
| 500 lojas / 1000 conversas | 2.207,74 | 1.238,33 | 1.200,85 | 2.302,41 | 2.377,40 | 2.427,04 | 407,23 |
| 1000 lojas / 2000 conversas | 5.028,09 | 2.831,23 | 2.606,01 | 5.416,18 | 5.610,40 | 5.735,78 | 346,58 |

Como cada loja tem somente duas conversas nesse grupo e o limite é três lojas por processo, o pico observado foi de seis chamadas simuladas, não doze. Os casos de 250, 500 e 1.000 lojas não ficaram mais rápidos no P95. As guardas adicionais e o custo de percorrer o armazenamento simulado são fatores presentes; o teste não isola suas contribuições causais.

### Fairness, fragmentos e agendamento

| Cenário | P95 antes | Média depois | Mediana | P95 depois | P99 | Máximo | Concluídas/s na rajada |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| noisy-neighbor | 769,35 | 208,77 | 203,91 | 406,16 | 424,62 | 430,97 | 533,55 |
| slow-conversation | 380,94 | 165,60 | 24,75 | 413,05 | 414,22 | 414,22 | 60,32 |
| two-workers-duplicates | 107,92 | 60,03 | 57,74 | 93,65 | 107,50 | 113,70 | 851,13 |
| fragment-bursts | 97,54 | 87,83 | 80,78 | 106,34 | 106,51 | 106,51 | 936,95 |
| production-poll-cadence | 4.044,30 | 67,94 | 74,42 | 111,18 | 111,18 | 111,18 | 89,73 |
| native-scheduler | 6.037,59 | 96,04 | 102,95 | 140,43 | 140,43 | 140,43 | 70,53 |

No cenário de uma loja com 200 clientes competindo com vinte lojas de dois clientes, as lojas menores receberam resposta antes de a loja maior terminar. O P95 dessas lojas menores foi de 89,58 ms na base e 99,79 ms na atualização. O pool impediu monopólio completo nesse caso, mas não demonstrou isolamento absoluto de latência.

Todos os 19 cenários terminaram com zero entradas únicas ausentes, zero execução duplicada observada e zero troca de tenant na associação do resultado. As taxas de falha e timeout registradas foram zero nesses cenários; timeout significa o deadline do cenário, não uma medição de indisponibilidade de APIs reais. Isso é uma observação delimitada do harness, não garantia universal sobre falhas de rede ou pagamentos.

O caso de dois workers chegou a 15 chamadas simuladas ativas entre os dois objetos. Como `ai.respond` foi substituído, esse número não exercita o semáforo real do provedor e não deve ser confundido com seu limite de 12 por processo. O semáforo tem regressões específicas de limite, fairness, cancelamento e timeout.

### Conversa lenta: melhoria parcial, limitação reproduzida

No ensaio separado de 17 clientes em uma loja, a primeira conversa tem atraso artificial de 300 ms. Na base, somente três respostas foram aceitas antes da conversa lenta; na atualização, quinze. A resposta do último cliente passou de **397,02 ms para 332,88 ms**.

O décimo sétimo cliente ainda espera o lote selecionado terminar. A seleção padrão contém até dezesseis candidatas e a reserva da loja permanece até todos os trabalhos desse lote encerrarem. Um cliente que chega depois da seleção também pode esperar. Assim, não se afirma que uma conversa lenta nunca afeta qualquer outra conversa da loja. A mudança reduz o bloqueio, mas não remove toda a cauda nem permite dividir a mesma loja entre instâncias.

## 5. Estresse, pico e recuperação

O ensaio comparável executa fases de dois segundos com oferta de 20, 60, 120 e 240 mensagens/s; pico de 300 entradas; drenagem; oferta de 250 mensagens/s por vinte segundos; drenagem final. São dez lojas, cem conversas sintéticas e uma instância do serviço.

| Medida | Base | Atualização |
| --- | ---: | ---: |
| Entradas/respostas totais | 6.174 | 6.154 |
| Entradas admitidas na fase 250/s | 4.999 | 4.980 |
| Taxa realmente admitida na fase (/s) | 249,57 | 248,65 |
| Pendências ao encerrar a fase | 551 | 1.090 |
| Drenagem final (ms) | 3.302,09 | 7.690,94 |
| Média total (ms) | 561,68 | 1.528,20 |
| Mediana total (ms) | 131,38 | 112,61 |
| P95 total (ms) | 2.625,32 | 6.838,25 |
| P99 total (ms) | 3.067,27 | 7.803,73 |
| Máximo total (ms) | 3.619,28 | 8.352,49 |
| Pico heap (MiB) | 69,57 | 72,22 |
| Pico RSS (MiB) | 159,06 | 167,48 |
| P95 atraso event loop (ms) | 34,67 | 43,16 |
| Máximo atraso event loop (ms) | 145,36 | 163,45 |
| Perdas/duplicações/trocas de tenant observadas | 0 | 0 |
| Pendências após drenagem | 0 | 0 |

**Interpretação:** a atualização preservou as entradas e drenou o trabalho, mas a oferta de 250/s excedeu o escoamento durante a fase. A maior cauda é uma regressão de desempenho nesse ensaio local. As verificações de posse/revisão foram mantidas por segurança; não foram removidas para melhorar o benchmark. Aguardar a drenagem depois de interromper a oferta não transforma essa taxa em sustentável.

As fases curtas de 20/60/120/s terminaram sem pendência nas duas versões; a fase de 240/s deixou quatro pendências na atualização. Duas dezenas ou centenas de amostras em dois segundos não delimitam uma capacidade estável por horas.

### Resistência adicional de três minutos

Foi executado um segundo ensaio na atualização com progressão curta, pico, recuperação e **180 segundos a 50 mensagens/s**. Não existe medição de 180 segundos da base para comparação direta.

| Medida | Atualização |
| --- | ---: |
| Mensagens totais admitidas e respondidas | 9.724 |
| Admitidas nos 180 segundos | 8.991 |
| Taxa admitida nessa fase (/s) | 49,93 |
| Pendências ao terminar a oferta | 107 |
| Drenagem final (ms) | 3.411,89 |
| Média total (ms) | 315,14 |
| Mediana total (ms) | 71,45 |
| P95 total (ms) | 1.599,03 |
| P99 total (ms) | 4.321,44 |
| Máximo total (ms) | 11.344,47 |
| Pico heap (MiB) | 86,47 |
| Pico RSS (MiB) | 181,83 |
| P95 atraso event loop (ms) | 63,18 |
| Máximo atraso event loop (ms) | 241,04 |
| Maior idade de pendência (ms) | 11.059,00 |

Houve crescimento de fila no trecho final e 107 pendências ao encerrar a oferta, embora todas tenham sido drenadas. A memória também inclui o banco simulado que retém cada entrada e saída; crescimento de heap não demonstra, sozinho, vazamento da aplicação. O máximo de aproximadamente 11,34 segundos e o P99 de 4,32 segundos mostram que olhar somente a média de 315 ms esconderia a cauda.

Três minutos ampliam a observação em relação a vinte segundos, mas continuam insuficientes para certificar estabilidade por horas, conexões, falhas físicas ou memória em produção. A maior carga ofertada, a maior rajada concluída e a maior taxa sustentável são conceitos diferentes. **O limite máximo sustentável não foi determinado nestes ensaios.**

## 6. Latência por etapa e objetivos de homologação

Os JSONs da matriz guardam distribuições separadas do handler de entrada, espera até processamento, IA simulada, transporte simulado, operação e resposta útil. O endpoint novo mede etapas da execução real quando utilizado em homologação/produção. Agrupamento e tempo de banco ainda não possuem decomposição completa e independente; não se deve somar percentis de etapas para inferir o P95 total.

| Objetivo solicitado | Meta inicial | Estado nesta entrega |
| --- | --- | --- |
| Webhook após persistência durável | P95 <500 ms | Não homologado: handler local não inclui HTTP nem MongoDB real. |
| Consulta simples | P95 ≤3 s | Não homologado com modelo/WhatsApp reais. |
| Conversa contextual | P95 ≤5 s | Não homologado semanticamente nem com provedor real. |
| Montagem/alteração de pedido | P95 ≤8 s | Regressões de contrato; latência de operação completa real pendente. |
| Operação complexa/áudio curto | P95 ≤12 s | Áudio inativo; não há transcrição medida. |
| Mensagens perdidas/duplicações de orquestração | Zero nos ensaios | Zero observado na matriz e nos dois ensaios de estresse/resistência. |
| Vazamento entre lojas | Zero nos ensaios | Zero divergência sintética observada; testes de autorização/escopo adicionais passaram. |

A aceitação da Meta é a fronteira final da métrica operacional `end_to_end`. Tempo até entrega e leitura no telefone necessita dos respectivos eventos, e não foi medido. Montar um pedido envolve vários turnos; latência por mensagem não é o tempo da jornada inteira até o pedido concluído.

## 7. Concorrência, banco e isolamento de recursos

Padrões da aplicação: **três lojas × quatro conversas**, com até doze conversas em execução por processo, quando há demanda suficiente em cada loja. Os limites configuráveis existentes são de uma a seis lojas e de uma a oito conversas por loja. O novo semáforo HTTP usa doze chamadas ativas, quatro por loja e 96 aguardando por processo; máximos de configuração validados são 48, 16 e 512. São limites, não metas para aumentar automaticamente.

A reserva de loja dura até cinco minutos, com heartbeat a cada trinta segundos e cercamento persistente das conversas. Um worker antigo não pode liberar a reserva de outro. As verificações e escritas por maioria aumentam o trabalho de banco, porém evitam tratar um lock apenas em memória como garantia distribuída. Não se mantém uma transação aberta durante uma chamada de IA ou Meta.

Os índices operacionais cobrem chave única da mensagem, escopo de conversa/loja/status, agrupamento de fila, qualidade e retenção explícita. As consultas de seleção ainda usam `distinct`/agregações sobre pendências; não foi executado `explain` nem analisado plano real de consulta. A migração de TTL é necessária em bases existentes. Registros falhos/incertos preservados precisam de acompanhamento e política de reconciliação; não se promete armazenamento ilimitado.

As consultas do catálogo permanecem limitadas e escopadas pela loja. Não foi acrescentado cache compartilhado de preços ou disponibilidade. O cache de cinco segundos da rota operacional não participa da cotação de pedidos. A cotação final sempre usa a validação existente do backend.

O backend atual reúne API, fila e os demais módulos no mesmo processo. Os limites novos reduzem chamadas externas simultâneas, mas não reservam CPU e pool Mongo exclusivamente para caixa/cardápio/cozinha. A regressão funcional desses módulos passou; uma carga mista real ainda é necessária para provar que não sofrem degradação.

Separar workers pode ser adequado quando as métricas reais mostrarem contenção com a API. Isso exige configurar quem consome a fila, manter a mesma persistência/guardas e coordenar a quota total do provedor. Não foi adicionada essa infraestrutura sem medir necessidade e custo. Mais réplicas também multiplicam pools Mongo e os limites locais, e uma loja continua vinculada a uma reserva por vez.

## 8. Projeções explícitas para crescimento

Esta seção é **estimativa de demanda**, não resultado de teste de produção. Premissas ilustrativas: dois clientes ativos por loja, duas mensagens por minuto por cliente, uma chamada de modelo por mensagem e três segundos médios ocupando o provedor. Não inclui agrupamento, respostas locais, áudio ou chamadas adicionais de ferramentas.

\[
\lambda = N_{lojas}\times2\times2/60,\qquad C\approx\lambda\times3
\]

`λ` é a demanda de mensagens/chamadas por segundo; `C` é a concorrência média aproximada requerida sob essas premissas. Quotas em RPM e TPM também precisam comportar a carga. Para ilustrar TPM, assume-se 3.000 tokens de entrada e 300 de saída por chamada.

| Lojas ativas assumidas | Clientes ativos | Mensagens/s | Chamadas/min | Tokens/min assumidos | Concorrência média requerida |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 20 | 0,67 | 40 | 132.000 | 2 |
| 50 | 100 | 3,33 | 200 | 660.000 | 10 |
| 100 | 200 | 6,67 | 400 | 1.320.000 | 20 |
| 250 | 500 | 16,67 | 1.000 | 3.300.000 | 50 |
| 500 | 1.000 | 33,33 | 2.000 | 6.600.000 | 100 |
| 1.000 | 2.000 | 66,67 | 4.000 | 13.200.000 | 200 |

Com doze vagas locais e três segundos por chamada, o teto aritmético ideal seria quatro chamadas/s, antes de qualquer espera, ferramenta ou trabalho de banco. Isso **não é capacidade medida**; a aplicação tem outras restrições e perfis de catálogo. Um turno com duas chamadas dobra a demanda correspondente. Clientes enviando fragmentos agrupados podem reduzi-la.

Como margem inicial de planejamento, proponho operar abaixo de 70% do gargalo medido em homologação, reservar aproximadamente 30% para variação e validar um pico acima da demanda normal. Esses percentuais são critérios de engenharia sugeridos, não limites que os testes locais demonstraram. Não se deduz uma quantidade de dynos apenas dividindo a coluna de concorrência por doze.

### Quando escalar e o que verificar primeiro

Use a idade e a tendência da fila durante oferta contínua, além do P95/P99. Se a fila cresce enquanto a taxa admitida permanece constante, aquela configuração não sustenta o fluxo, mesmo com zero perdas. Se a fila do provedor cresce junto com 429, aumentar workers sem quota agrava a disputa. Se `model` domina e não há 429, avalie o perfil de ferramentas/contexto e a capacidade contratada antes de trocar modelo. Se consultas e event loop dominam, investigue plano de execução, CPU e pool.

A sequência de homologação recomendada é: medir Mongo e índices; medir quotas/latência reais de OpenAI/Meta; executar carga mista com API/cardápio/painéis; repetir o perfil por períodos de horas; introduzir falhas e reinícios de processos independentes; aumentar recursos de acordo com o primeiro gargalo observado. A revisão do escalonamento dentro de uma loja deve ocorrer se a cauda após dezesseis candidatas for relevante no tráfego real.

## 9. Estimativas de custo

Não houve consumo externo observado nesta auditoria. Não foi medida fatura, câmbio ou tarifa efetiva da conta. Os cálculos usam preços públicos Standard de contexto curto consultados em 10/12/2026, sem desconto de cache, Batch ou contrato: [referência do modelo Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) e [documentação oficial de preços](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en).

Para uma chamada ilustrativa de **3.000 tokens de entrada e 300 de saída**:

| Modelo/modo ilustrativo | USD por 1 milhão de tokens de entrada | USD por 1 milhão de saída | USD por chamada | USD por 1.000 chamadas | USD por loja com 3.000 chamadas/mês |
| --- | ---: | ---: | ---: | ---: | ---: |
| Luna | 0,10 | 0,50 | 0,00045 | 0,45 | 1,35 |
| Sol | 2,00 | 10,00 | 0,00900 | 9,00 | 27,00 |
| Astra | 8,00 | 40,00 | 0,03600 | 36,00 | 108,00 |
| Mistura 80% Luna / 18% Sol / 2% Astra | — | — | 0,00270 | 2,70 | 8,10 |

A mistura é um cálculo hipotético: 18% de Sol e 2% de Astra correspondem aos tetos de referência do híbrido, e os 80% de Luna são o restante desse cenário, não um teto de Luna. Não é a proporção observada do roteador. A complexidade, as reservas e a configuração determinam o uso efetivo. Não há garantia de que todo mês reproduza essa distribuição. Os valores de tokens incluem o total assumido por chamada; prompts maiores, passos de ferramentas ou outra quantidade de saída mudam o custo.

Com dez chamadas por atendimento, o custo ilustrativo seria US$0,0045 em Luna e US$0,027 na mistura. Com conversão hipotética de 50% de atendimentos em pedidos, o custo por pedido concluído seria US$0,009 e US$0,054, respectivamente. São exemplos de fórmula, não métricas reais de conversão ou custo do Menu Flow. Para medir custo real por pedido, divida o uso confirmado do período pelos pedidos concluídos atribuíveis ao fluxo, mantendo separados custos desconhecidos e cancelamentos.

A projeção de demanda da seção anterior, se permanecesse por uma hora inteira, produziria:

| Lojas | Chamadas na hora | USD/h em Luna | USD/h na mistura hipotética |
| ---: | ---: | ---: | ---: |
| 10 | 2.400 | 1,08 | 6,48 |
| 50 | 12.000 | 5,40 | 32,40 |
| 100 | 24.000 | 10,80 | 64,80 |
| 250 | 60.000 | 27,00 | 162,00 |
| 500 | 120.000 | 54,00 | 324,00 |
| 1.000 | 240.000 | 108,00 | 648,00 |

Esse perfil equivale a 240 chamadas por hora por loja e ultrapassa rapidamente os limites padrão de 200/dia e 3.000/mês do exemplo de ambiente. Ele modela demanda de pico; não afirma que a configuração atual autoriza esse consumo. Nenhum orçamento foi aumentado automaticamente.

Infraestrutura, MongoDB, tráfego, armazenamento, eventuais tarifas da Meta e suporte não estão incluídos. Não se estimou BRL sem câmbio configurado. O cálculo no sistema usa `WHATSAPP_AI_USD_BRL` e retorna custo desconhecido quando falta informação válida; isso evita apresentar uso sem confirmação como gratuito.

## 10. Como reproduzir

Na raiz, com Node 22:

```bash
npm ci
npm run test:ia360
npm run typecheck
npm run build
npm run benchmark:ia360
npm run stress:ia360
```

Para o ensaio adicional:

```bash
node scripts/ia360/stress.cjs --dist Menu-Flow-backend/dist --phase 1 --soak 180 --rate 50 --out docs/auditoria-ia360/evidencias/resistance-180s-reproduced.json
```

Para medir apenas o agendador nativo ou a limitação com dezessete clientes:

```bash
node scripts/ia360/load.cjs --dist Menu-Flow-backend/dist --label reproducao --suite native --out docs/auditoria-ia360/evidencias/native-reproduced.json
node scripts/ia360/load.cjs --dist Menu-Flow-backend/dist --label reproducao --suite residual --out docs/auditoria-ia360/evidencias/slow17-reproduced.json
```

Conserve uma compilação original separada para comparação. Não sobrescreva evidências anteriores com resultados de configuração diferente; os comandos de atalho usam os nomes atualizados por conveniência, portanto copie os JSONs existentes antes de uma nova rodada. `scripts/ia360/README.md` explica os parâmetros e as fronteiras do double.

O corpus e o protocolo real estão em `docs/auditoria-ia360/AVALIACAO-CONVERSACIONAL.md`. `npm run corpus:ia360` gera a estrutura e o modelo de resultados sem avaliações fictícias. Nenhum comando de carga local deste diretório usa credenciais reais ou faz milhares de chamadas pagas.

## 11. Resposta objetiva às perguntas de capacidade

| Pergunta | O que pode ser afirmado |
| --- | --- |
| Quantas lojas ativas a produção suporta? | Ainda não determinado. A matriz local admitiu até 1.000 lojas sintéticas com duas conversas cada. |
| Quantos clientes simultâneos? | Até 2.000 conversas admitidas na matriz. A concorrência executada foi limitada e medida separadamente; não foram 2.000 chamadas simultâneas. |
| Quantas mensagens/s são sustentáveis? | Máximo sustentável não estabelecido. 250/s acumulou fila; 50/s por três minutos também teve cauda e pendência final. |
| Qual componente satura primeiro? | No harness, o caminho de processamento, o agendamento e o adaptador em memória compartilham event loop e custo de consulta. O primeiro gargalo de produção não foi medido. |
| Qual a margem recomendada? | Critério inicial: operar até 70% da capacidade do gargalo medido, com 30% de folga; validar com o perfil efetivo. |
| Quando aumentar infraestrutura? | Quando fila/latência crescem sob oferta estável ou metas falham, após identificar se a restrição está em quota, modelo, Mongo, CPU ou API compartilhada. |
| Qual o custo de crescimento? | Estimativas de tokens acima; custos reais de conta e infraestrutura ainda não aferidos. |

As evidências permitem reproduzir melhorias, regressões e limites sem transformar simulação em aprovação de produção.
