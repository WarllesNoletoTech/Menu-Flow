# Ensaios reproduzíveis da auditoria IA 360

## O que executa código real

`load.cjs` instancia `WhatsappService` compilado e executa os métodos de recebimento, fila, reserva por loja, seleção por conversa, agrupamento, processamento e criação/envio da resposta. O mesmo script pode apontar para uma compilação original e uma atualizada. As varreduras de encerramento de sessão são adiadas no fixture para isolar o agendamento de mensagens; a limitação de admissão do provedor tem testes separados, pois ai.respond é substituído aqui. **Somente o banco, `ai.respond` e transporte Meta são simulados.** O banco de teste implementa filtros/atualizações usados pelo serviço, unicidade e compare-and-set atômico em um processo. Ele não substitui MongoDB real, réplica, discos ou testes distribuídos em processos/máquinas independentes.

O transporte só aceita tokens e destinatários sintéticos. `global.fetch` é substituído por uma função que recusa qualquer rede. Nenhum teste deste diretório usa uma chave real, cria um pedido real ou gera chamadas pagas. A suíte principal de regressão do projeto deve ser executada separadamente.

`harness.test.cjs` verifica o contrato do adaptador e os fluxos reais de falha de persistência, webhook duplicado/fora de ordem, materialização interrompida de resposta e envio de resultado ambíguo. Não apresenta o double como evidência de durabilidade física.

## Preparação

A partir da raiz do projeto, com Node 22:

```bash
npm ci
npm run build --workspace @menu-flow/backend
node --test scripts/ia360/harness.test.cjs
```

Para comparar versões, compile e conserve a pasta `Menu-Flow-backend/dist` de cada versão em diretórios separados, sem sobrescrever a anterior. Se colocar a compilação fora do projeto, use `NODE_PATH` apontando para `node_modules` do projeto para resolver as dependências reais. Nenhuma versão reduzida de Nest ou Mongoose é fornecida como se fosse build integral.

## Matriz de carga

```bash
node scripts/ia360/load.cjs --dist Menu-Flow-backend/dist --label atualizado --suite full --out docs/auditoria-ia360/evidencias/performance-updated.json
```

A matriz inclui:

- Uma loja com 5, 10, 25, 50, 100 e 200 clientes.
- 10, 25, 50, 100, 250, 500 e 1.000 lojas, com 2 clientes em cada loja.
- Uma loja com 200 clientes competindo com 20 lojas com 2 clientes.
- Uma conversa com provedor lento, enquanto outras conversas são processadas.
- Duas instâncias do serviço compartilhando o double, com webhooks duplicados.
- Rajadas de quatro mensagens por cliente, incluindo um timestamp anterior.
- Agendamento manual com cadência de 2 segundos, para comparação controlada.
- `native-scheduler`, que inicia o serviço com `onModuleInit` e usa os timers/wake reais de cada versão.

Nos demais cenários, `tick` é chamado a cada 10 ms para possibilitar a matriz grande em ambiente local. O `burstMs` de 50 ms no ensaio de fragmentos também é uma configuração de teste. **Esses cenários acelerados não equivalem à latência ou capacidade de produção.** O resultado guarda a configuração de cada caso.

As mensagens simples, contextuais e complexas determinam apenas o atraso do provedor simulado. Não medem interpretação, montagem de pedido ou qualidade de linguagem. O perfil de áudio executa a política vigente de solicitar texto/encaminhar; não realiza transcrição.

Atalhos: `--suite smoke` executa três verificações rápidas, `--suite fairness` executa dois casos de concorrência e `--suite native` mede somente o agendador real. `--suite residual` mede 17 clientes na mesma loja, com o primeiro lento, para mostrar o efeito residual do lote limitado a 16 cabeças no padrão atualizado. Esse ensaio é salvo separadamente quando for executado depois de atualizar dependências, preservando a matriz original.

```bash
node scripts/ia360/compare.cjs docs/auditoria-ia360/evidencias/performance-baseline.json docs/auditoria-ia360/evidencias/performance-updated.json docs/auditoria-ia360/evidencias/performance-comparison.json
```

O comparador só marca como diretamente comparáveis os cenários com configurações iguais. Uma execução por cenário tem ruído de agendamento/GC; diferenças pequenas não devem ser interpretadas como ganho ou regressão estatisticamente comprovada.

## Carga progressiva, pico, recuperação e ensaio sustentado curto

```bash
node scripts/ia360/stress.cjs --dist Menu-Flow-backend/dist --phase 2 --soak 20 --rate 250 --out docs/auditoria-ia360/evidencias/stress-updated.json
```

A mesma instância recebe fases com oferta de 20, 60, 120 e 240 mensagens/segundo, depois um pico de 300 mensagens, recuperação da fila e oferta de 250 mensagens/segundo por 20 segundos. O gerador informa a taxa realmente admitida; ela pode ser menor que a oferecida. A meta de 5.000 mensagens nessa última fase não é forçada adicionando mensagens depois do período medido.

O relatório inclui pendências ao final de cada fase, idade máxima da fila, tempo de escoamento, latências, memória e atraso do event loop. Crescimento da fila invalida uma alegação de taxa sustentável. O double conserva todos os documentos, portanto o crescimento de memória inclui dados sintéticos retidos e não comprova vazamento da aplicação. Um ensaio de dezenas de segundos é curto: não certifica estabilidade por horas.

O ensaio adicional de 180 segundos pode ser reproduzido separadamente:

```bash
node scripts/ia360/stress.cjs --dist Menu-Flow-backend/dist --phase 1 --soak 180 --rate 50 --out docs/auditoria-ia360/evidencias/resistance-180s-updated.json
```

A taxa de 50/s foi escolhida abaixo dos 250/s que acumularam fila no ensaio curto. O relatório registra o crescimento tardio da fila; nem esse ensaio comprova capacidade sustentável por tempo indefinido. O log emite progresso a cada 30 segundos. Não execute builds ou outra carga de CPU simultaneamente quando comparar medições.

O teste usa timer acelerado e uma única VM. Falhas de disco/MongoDB, repartição da rede, autoscaling e limites reais de provedores devem ser testados separadamente em homologação.

## Corpus e avaliação conversacional

```bash
node scripts/ia360/conversation-cases.cjs docs/auditoria-ia360/conversational-cases.jsonl --template docs/auditoria-ia360/real-results-BLANK.jsonl
```

Esse comando gera e valida a estrutura de 336 casos: 42 famílias em oito catálogos, 360 turnos inicialmente definidos e oito agendas explícitas de concorrência. As duas famílias adicionais cobrem orçamento sem compra e confirmação interrompida com barreira determinística antes de criar pedido. O arquivo preenchível começa com `mode: NOT_EXECUTED`, notas e observações vazias. Ele é recusado pelo agregador até receber evidências reais e revisão. O protocolo completo fica em `docs/auditoria-ia360/AVALIACAO-CONVERSACIONAL.md`.

```bash
node scripts/ia360/score-conversations.cjs resultados-revisados.jsonl resumo-avaliacao.json
```

Nunca transforme um resultado simulado ou a validação do corpus em percentual de inteligência do modelo.

## Definições das medidas

| Campo | Significado |
| --- | --- |
| `webhookHandler` | Tempo do método `receive` até terminar as operações do double. Exclui HTTP e persistência física. |
| `queueUntilOperation` | Recebimento da mensagem até entrar no processamento; pode incluir agrupamento e agendamento. |
| `simulatedAi` | Tempo observado no provedor substituto, incluindo atraso configurado e event loop. |
| `simulatedTransport` | Tempo observado no transporte substituto. Não é recebimento/leitura pelo cliente. |
| `operation` | Processamento de uma entrada, incluindo chamadas e escrita da resposta simuladas. |
| `receiveUntilUsefulReply` | Entrada aceita até transporte sintético aceitar a resposta associada. Fragmentos do grupo compartilham a resposta do grupo. |
| `durationMs` | Até a última operação concluída. Não inclui o tempo adicional do monitor para perceber que terminou. |
| `harnessWallDurationMs` | Duração total do gerador/monitor, incluindo o último intervalo de polling. |
| `peakAiConversations` | Maior número de chamadas ao provedor simulado ativas ao mesmo tempo. |
| `activeTenants` | Lojas às quais o gerador enviou trabalho; não equivale a clientes conectados ou lojas cadastradas. |
| `missingPersistedInputs` | Entradas únicas admitidas que faltam no armazenamento simulado. |
| `unprocessedInputs` | Entradas presentes cujo estado final não é `received`. |
| `duplicateExecution` | Execuções concorrentes na mesma conversa ou reenvio de uma mesma chave observados pelo harness. Não é uma prova geral sobre pagamentos. |
| `crossTenantMismatch` | Divergência loja/conversa/resposta sintética no processamento observado. |

Média, mediana, P95, P99 e máximo usam as amostras registradas; o percentil é o método nearest-rank. As métricas de produção acrescentadas ao sistema têm escopo próprio e não são substituídas por estes resultados locais.
