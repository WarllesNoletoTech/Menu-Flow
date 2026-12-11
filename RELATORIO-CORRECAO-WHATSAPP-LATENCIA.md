# Menu Flow — correção de travamento e latência no WhatsApp

Data: 11/12/2026. Referência de horário: Brasília.

## Resultado da entrega

**A falha de endereço observada nos logs foi reproduzida e corrigida no código. A validação final passou: 2.256 testes, zero falhas e zero testes ignorados.** Também foram corrigidos o comando curto `carrinho`, o bloqueio de respostas manuais atrás de recuperação automática, a ocupação de vagas livres da fila e a distribuição de chamadas entre lojistas. A reserva de chamadas de IA passou a consultar os três campos de configuração em uma leitura fresca.

O pacote é baseado integralmente na versão da fase 1 e preserva suas correções. Esta entrega está validada localmente. Não foi publicada pelo assistente no Heroku ou na Vercel; o funcionamento com os provedores e a infraestrutura reais deve ser conferido após a publicação.

## 1. Diagnóstico confirmado

Nos logs enviados pelo usuário, em 11/12/2026 às 00:22:16 de Brasília, aparecem duas informações correlacionadas: `SOCIAL_RESUME tipo=TypeError` no atendimento da IA e `etapa=address tipo=TypeError` no worker. Os prints mostram interrupção na coleta do endereço, repetição da contingência após `carrinho` e entradas posteriores presas na fila. As requisições de consulta do painel retornaram HTTP 200; isso, por si só, não comprovava que o processamento assíncrono estivesse funcionando.

A reprodução utilizou o serviço real de IA, Mongoose e MongoDB local:

1. Havia um carrinho com pizza, sabores e bebida, na escolha de endereço anterior.
2. O cliente respondeu `outro`.
3. O serviço limpou o endereço parcial com `undefined` dentro de `aiDraft`, um campo `Mixed`.
4. Na gravação e releitura reais desse caminho, `addressPartial` voltou como `null`.
5. O helper `nextAddressField(address = {})` tentou acessar `address.street`. O valor padrão só cobria `undefined`, portanto `null` gerou `Cannot read properties of null (reading 'street')`.
6. A retomada por `oi`, a consulta de carrinho e a resposta de recuperação também podiam chegar ao mesmo helper e falhar novamente.

A reprodução com `oi` gerou a mesma combinação `SOCIAL_RESUME` e `TypeError` dos logs. Isso explica um caminho concreto para o ciclo de recuperação mostrado. Não foi necessário atribuir essa exceção à velocidade do modelo ou a uma indisponibilidade da Meta.

As verificações anteriores da fase 1 usavam estados que não reproduziam essa serialização específica. O teste novo grava e relê o documento no MongoDB antes de continuar a conversa. A evidência anterior está em `docs/validacao-latencia/reproducao-null-antes.log`.

## 2. Correções implementadas

### Endereço temporário vazio e recuperação

`nextAddressField` aceita ausência, `null`, primitivas, arrays e campos com tipos inesperados. Ele identifica o campo que ainda precisa ser informado. Não cria dados fictícios, não modifica itens e não altera cálculos de preço.

O tratamento vale também para rascunhos que já estão gravados com `addressPartial: null`. Não exige migração nem exclusão da conversa. A retomada continua usando o estado persistido e não reaplica uma compra interrompida.

### Comando exato `carrinho`

Durante a validação do texto exato dos prints, foi encontrado outro erro: `meu carrinho` era reconhecido, mas `carrinho`, sozinho, podia cair na coleta de rua. Foi acrescentado esse alias exato à consulta de carrinho.

O teste exige que a resposta apresente pizza, sabores e bebida, enquanto o endereço parcial continua inalterado. Consultar o carrinho não adiciona itens nem altera a rua.

### Resposta manual durante recuperação automática

Uma entrada já iniciada com nova tentativa futura podia bloquear a resposta enviada pelo atendente. A correção contempla os dois pontos necessários: o agendador admite a conversa quando há uma saída manual pronta e a seleção interna permite enviá-la antes da recuperação automática.

São preservados a ordem entre respostas manuais, o prazo de nova tentativa da própria saída, a pausa do robô e a prioridade de controles de parada/atendimento humano. Uma entrada interrompida não é reaplicada para liberar a resposta manual.

### Vagas livres na fila da mesma loja

O agendador anterior podia encerrar as vagas livres enquanto uma conversa lenta mantinha a reserva da loja. Uma mensagem nova ou um novo turno de outro cliente esperava a conversa lenta terminar. O teto de 64 admissões também podia segurar a 65ª conversa.

Agora os despertares avisam as lojas já em processamento. Vagas livres buscam novas conversas sob a mesma reserva, excluindo conversas que já estão sendo executadas.

Para que a reserva permaneça finita, o grupo original contém uma página — 16 conversas na configuração padrão. Enquanto existe trabalho desse grupo, as vagas podem receber outras páginas. Quando o último original termina, novas admissões cessam; o worker aguarda os trabalhos adicionais já iniciados e libera a reserva. Uma entrada contínua não transforma cada nova conversa em uma extensão permanente do grupo.

O limite de quatro conversas simultâneas por loja e os quatro passos por admissão foram mantidos. Quando um passo informa que não há trabalho executável, o worker aguarda outro despertar, mesmo que tenha progredido antes. Isso evita uma busca imediata desnecessária durante agrupamento ou espera de recuperação.

### Distribuição de chamadas entre lojistas

O limite do provedor apenas evitava o último lojista admitido. Duas lojas com muitas chamadas conseguiam alternar entre si e adiar uma terceira loja elegível.

O semáforo agora mantém uma rotação dos lojistas com chamadas aguardando, com ordem de chegada dentro de cada loja. Os limites globais, individuais e de pendências continuam iguais. Cancelamentos liberam a espera e não deixam capacidade presa.

No cenário de regressão com oito chamadas aguardando de cada uma de duas lojas e uma chamada de uma terceira, a terceira loja passou da 17ª para a 3ª admissão. Esse resultado mede a ordem de admissão; não mede latência da OpenAI.

### Uma leitura de configuração por reserva da IA

A primeira reserva consultava separadamente habilitação, orçamento e preferência de modelo. Agora esses campos são lidos juntos, com um novo snapshot para cada reserva, inclusive em continuações com ferramentas.

Não existe cache de autorização entre turnos. Os testes verificam desabilitação administrativa, redução de limite entre chamadas e mudança de preferência no turno seguinte. O modelo de uma sequência já iniciada continua seguindo a regra anterior.

No cenário semântico instrumentado, foram eliminadas duas operações de leitura: 26 operações passaram a 24, mantendo uma chamada ao provedor simulado. Com atraso artificial de 25 ms por operação de repositório, esse cenário passou de 615,9 ms para 571,4 ms. Essa medição usa doubles de repositório e não é um resultado de produção.

## 3. Comparação de tempo com MongoDB real

O benchmark executou o worker compilado, persistência e índices reais em MongoDB 7.0.16 local, replica set descartável e Node.js 22.24.0. O relógio e os timers da aplicação foram mantidos. As versões foram executadas separadamente, com a mesma configuração.

Parâmetros: três lojas por processo, quatro conversas por loja, agrupamento de 1.800 ms, uma interpretação lenta simulada de 5.000 ms, interpretações rápidas simuladas de 25 ms e aceitação simulada pela Meta de 10 ms. A varredura de segurança de dois segundos continuou ativa. O benchmark não chama `tick()` em um laço acelerado.

| Cenário controlado | Antes | Depois | Resultado funcional |
|---|---:|---:|---|
| Nova conversa enquanto outra da mesma loja está lenta | 5.086,41 ms | 1.899,34 ms | Respondeu antes da conversa lenta terminar |
| Novo turno de cliente já atendido, com outro cliente lento | 5.083,35 ms | 1.890,40 ms | O novo turno usou uma vaga livre |
| 65ª conversa da loja, desde o início da entrada do lote | 7.763,21 ms | 3.737,20 ms | Respondeu antes da conversa lenta terminar |
| Saída manual atrás de uma entrada com recuperação agendada para quatro segundos | 4.041,35 ms | 56,55 ms | Enviada antes do prazo de recuperação automática |

Também foram medidos uma saudação isolada, uma pergunta e dois fragmentos. Na versão corrigida, `oi` levou 1.883,30 ms; a pergunta reconhecida sem agrupamento levou 94,03 ms. Os fragmentos `quero uma pizza` e `grande`, enviados com intervalo de 200 ms, formaram um único turno e receberam resposta 2.089,09 ms depois do primeiro fragmento.

O agrupamento preservado explica parte da espera próxima de 1,8 segundo em textos elegíveis. Esses números não significam que uma chamada real à IA ou uma entrega real ao aparelho levará o mesmo tempo.

Nos sete cenários de cada versão: zero mensagens pendentes ao final, zero estados de envio falho/desconhecido, zero chaves duplicadas e zero execuções simultâneas duplicadas da mesma conversa. Os limites de concorrência foram respeitados.

### Limites da medição

- Cada cenário é uma amostra controlada, não um percentil de produção.
- A IA e a Meta foram simuladas. O benchmark da fila não mede catálogo, ferramentas, qualidade linguística, limites reais da conta nem tempo de rede desses provedores.
- O MongoDB é local. A latência do Atlas, a carga do Heroku e a entrega ao celular não estão reproduzidas.
- A limpeza periódica de sessões foi adiada para isolar o agendamento.
- A contagem de comandos MongoDB inclui consultas de observação e limpeza feitas pelo benchmark. Não deve ser interpretada como a quantidade de consultas do worker.
- Uma chamada já em execução na mesma conversa continua respeitando a ordem dos turnos. Trabalhos adicionais já admitidos podem manter a reserva até terminar.
- Em múltiplos processos, uma chegada recebida por outro processo pode depender da varredura periódica de dois segundos do processo que possui a reserva. O despertar rápido é local ao processo.

Os JSONs `queue-mongo-before.json` e `queue-mongo-after.json` registram os hashes dos workers efetivamente usados, os parâmetros e todas as medidas. A reprodução está documentada em `scripts/latency/README.md`.

## 4. Validação final

| Verificação | Resultado |
|---|---|
| Build do frontend | Aprovado |
| Build do backend final | Aprovado; recompilado pela suíte final |
| Tipagem do frontend e backend | Aprovada; backend conferido novamente após o último ajuste |
| Testes de backend | 2.111 aprovados |
| Testes de frontend | 57 aprovados |
| Testes offline e harness | 88 aprovados |
| Total da execução agregada final | 2.256 aprovados; zero falhas; zero ignorados |
| Benchmark nativo, antes/depois | Sete cenários por versão, integridade aprovada |

Os 21 testes adicionais cobrem persistência real de `null`, rua e bairro juntos, endereço completo, `oi`, `carrinho`, recuperação, preservação de itens/adicionais, configuração fresca por reserva, justiça entre lojas, cancelamentos, vagas livres, 65ª conversa, fechamento do grupo e prioridade de atendimento manual.

Na primeira execução agregada, uma regressão antiga detectou uma tentativa extra depois de um passo sem trabalho. O worker foi corrigido para aguardar novo despertar. A asserção antiga foi mantida; a execução final acima passou integralmente. As contagens finais não somam rodadas intermediárias.

## 5. Observação sobre o erro de envio do número de teste

O log também registra `131030` e uma tentativa com o formato brasileiro alternativo do destinatário. Essa é uma ocorrência no envio à Meta, distinta do `TypeError` reproduzido no endereço. O código existente só tenta a alternativa após recusa explícita e para remetente de teste configurado; não faz esse reenvio após timeout ambíguo.

Nos prints posteriores, as respostas manuais chegaram como lidas, enquanto uma nova entrada automática voltou a exibir erro interno. Isso reforça a necessidade de tratar os dois caminhos separadamente. A correção desta entrega não exige trocar token ou modelo por suposição. Se a recusa de envio continuar, confira o remetente e o destinatário na configuração de testes da Meta. O guia oficial apresenta os campos de origem e destino para o envio de teste: https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started

## 6. Aplicação e conferência após publicar

1. Publique o backend deste pacote no app Heroku `menuflow`, mantendo os requisitos de configuração da fase 1 descritos no README. As mudanças funcionais desta entrega estão no backend.
2. Aguarde o build e a nova versão iniciarem. Não é necessário apagar banco, conversa ou carrinho para tratar o endereço parcial nulo.
3. Se a conversa foi transferida para atendimento humano após esgotar as tentativas, devolva-a ao automático pelo painel.
4. Envie `carrinho`. Confira pizza, sabores e bebida. Em seguida, responda à pergunta de endereço pendente. Se necessário, envie novamente a rua/bairro e depois o número, pois uma mensagem que falhou antes da gravação não deve ser presumida como salva.
5. Teste a sequência `outro` → `graciliano ramos aripuana` → número em uma conversa de teste. A resposta esperada após rua/bairro é a solicitação do número; depois, o fluxo segue para localização e pagamento conforme a configuração da loja.
6. Confira que não reaparece `SOCIAL_RESUME tipo=TypeError` nem o erro de leitura de `street`. Complete uma compra de teste e confirme o registro único do pedido no painel.

Mensagens antigas que esgotaram a recuperação não são reaplicadas automaticamente. Isso preserva a proteção contra ações e pedidos duplicados. A conferência da publicação e do comportamento real permanece necessária: esta entrega contém código e evidência local, não uma alteração já aplicada ao ambiente do usuário.

## 7. Base, arquivos e evidências

- Base: `Menu-Flow-IA-360-fase1-validacao-e-correcoes.zip`.
- SHA-256 da base: `f814d8f6140a4d7fbbce130667ad0717eeee2f67eefbb9148c02593c89e3b79f`.
- As dependências e o lockfile permanecem os mesmos da fase 1.
- `ARQUIVOS-CORRECAO-WHATSAPP.txt` identifica alterações e adições desta entrega.
- `MANIFESTO-SHA256.txt` contém os hashes dos arquivos do ZIP; CRC e hashes foram conferidos após empacotar.
- `docs/validacao-latencia/RESULTADOS.json` contém as contagens da rodada final e as medidas comparáveis.
- Logs de build, tipagem, suíte final, reprodução e benchmark acompanham o pacote.

Os relatórios anteriores foram preservados como histórico. Para o diagnóstico do incidente de WhatsApp e o estado desta atualização, prevalece este relatório.
