# Menu Flow — auditoria da IA e dos atendimentos

**Data:** 11/12/2026, horário de Brasília.  
**Resultado:** correções implementadas e validadas localmente; publicação em produção pendente.  
**Base:** `Menu-Flow-IA-360-correcao-travamento-e-latencia.zip`.  
**SHA-256 da base:** `59fd811d5a14b3e95b8662214e3fc0e0a8de9cd9c4c890a3c720da10dd1c8164`.

Os links de evidências e caminhos de código deste relatório se referem aos arquivos incluídos no ZIP completo.

## 1. Resultado da revisão

A revisão confirmou falhas no tratamento de perguntas, no pagamento em dinheiro, no controle do atendimento humano e na retomada de mensagens interrompidas. O pacote corrige esses caminhos e preserva as correções anteriores de endereço, carrinho, segurança e latência.

O resultado final foi **2299 testes aprovados, zero falhas e zero testes ignorados**, além dos builds de frontend e backend e da verificação de tipos. Foram acrescentados **43 testes** à suíte da versão anterior. Os testes com MongoDB usaram schemas reais e bancos descartáveis; os cenários de dinheiro também exercitaram a cotação e a criação transacional reais de pedidos. Os provedores externos foram substituídos por respostas controladas.

Isso comprova os cenários descritos neste relatório. A avaliação não atribui uma taxa de acerto ao modelo real e não mede a latência atual do Heroku, da OpenAI ou da Meta.

## 2. Defeitos confirmados e correções

### 2.1. Alta — a falta de resposta sobre troco podia virar “sem troco”

Ao escolher dinheiro, o rascunho registra que falta responder sobre troco. Esse rascunho é persistido em um campo `Mixed`: um valor opcional `undefined` podia voltar do banco como `null`. A preparação só verificava `undefined`, enquanto a montagem do checkout convertia a ausência para `false`.

Foram reproduzidos os seguintes caminhos:

- `retirada → dinheiro → resumo → sim`: podia criar o pedido sem o cliente responder se precisava de troco.
- Informar uma quantia insuficiente, receber a solicitação de correção e enviar `resumo → sim`: podia abandonar a escolha rejeitada e seguir como “sem troco”.
- Confirmar um resumo antigo persistido com `needsChange: null`: o serviço real de pedidos criou um pedido sintético no banco isolado antes da correção.

Agora somente `true` ou `false` explícitos resolvem essa pergunta. A preparação e a confirmação verificam a escolha; quando há troco, o valor deve ser inteiro e suficiente para o total atualizado. Um resumo antigo inválido volta à coleta de troco antes de reservar ou criar o pedido. A resposta explícita “sem troco” continua válida.

A resposta simples “sim” ou “s” na pergunta sobre troco também passou a pedir **“Para quanto precisa de troco?”** localmente, sem acionar o modelo e sem autorizar a compra.

Prova: [reprodução anterior com checkout real](docs/auditoria-atendimentos/commercial-cash-regression-before.log) e teste `Menu-Flow-backend/test/audit-ai-commercial-state.integration.test.js`.

### 2.2. Alta — perguntas podiam ser consumidas como decisões comerciais

Alguns caminhos legados usavam o texto depois de uma normalização que removia o ponto de interrogação. A resposta do modelo podia ser apenas de esclarecimento, mas uma etapa posterior do backend ainda interpretava a mensagem como escolha ou autorização.

| Mensagem / contexto | Comportamento anterior confirmado | Comportamento corrigido |
|---|---|---|
| `sim?` diante de proposta de remoção | Aplicava a remoção, podendo esvaziar o carrinho | Mantém a proposta e explica o que está pendente |
| `1?`, `entrega?`, `retirada?` | Escolhia a modalidade | Apresenta as modalidades sem escolher |
| `pix?`, `dinheiro?` | Alterava o pagamento | Informa as formas cadastradas sem alterar a escolha |
| `Calabresa?` | Selecionava o sabor | Mostra as opções sem completar a seleção |
| `sem borda?` | Concluía a linha e adicionava a pizza | Mantém a linha em montagem |
| `sim?` diante de oferta | Incluía o produto | Mantém a oferta pendente |
| `cancelar o pedido?`, `desistir?`, `novo pedido?` | Apagava o carrinho em montagem | Responde preservando o rascunho |
| `mesmo endereço?` | Podia reutilizar o endereço anterior | Mantém a escolha de endereço pendente |
| `repete o de sempre?`, `penúltimo?` | Alterava o atendimento a partir do histórico | Não restaura o pedido por uma pergunta |

Os helpers de seleção passaram a distinguir perguntas antes de normalizar o texto. Uma barreira no serviço fica depois das consultas e propostas validadas, mas antes das transições legadas que alteram o pedido. As respostas usam o contexto e as opções existentes; propostas pendentes não são descartadas.

**Pedidos educados continuam funcionando.** “Pode adicionar Água mineral?”, “Pode trocar Suco de laranja por Água mineral?” e “Pode colocar Catupiry?” podem gerar propostas revisáveis quando o catálogo e o plano permitem. A confirmação posterior aplica a proposta; a pergunta não aplica silenciosamente a alteração. O controle de adicional também verifica que repetir “sim” não duplica o item.

O `?` dentro de uma URL de mapa reconhecida por `incomingMap()` continua sendo tratado como parte da URL. A exceção não libera links arbitrários. Os fluxos completos de localização existentes foram incluídos na regressão.

O corpus com persistência contém **20 entradas interrogativas**: as 20 alteravam estado na base anterior e nenhuma alterou esse estado após a correção. São casos de regressão escolhidos para verificar os limites do backend, não uma amostra estatística de todas as mensagens possíveis.

Provas: [estados anteriores](docs/auditoria-atendimentos/interpretation-mongo-before.json), [estados corrigidos](docs/auditoria-atendimentos/interpretation-mongo-after.json) e `Menu-Flow-backend/test/whatsapp-interpretation-mongo.integration.test.js`.

### 2.3. Alta — pergunta sobre memória podia substituir uma objeção anterior

“Ativar memória?” podia ser reconhecido como permissão para reutilizar o histórico, inclusive quando havia uma objeção persistida. A verificação de interrogação agora acontece antes da concessão de permissão. A pergunta não modifica os registros de autorização; o comando explícito continua funcionando.

O teste compara o estado persistido antes e depois, confirma que a objeção permanece e verifica o comando positivo sem interrogação. Esse caso também está identificado no corpus como `memory_permission`.

### 2.4. Alta — pedido de atendente podia se perder após interrupção

Quando a entrada já tinha sido marcada como iniciada, mas o registro durável da resposta ainda não existia, a recuperação podia concluir o processamento sem ativar o atendimento humano. O cliente recebia uma contingência genérica no lugar do encaminhamento solicitado.

A recuperação agora reconhece o pedido explícito de atendente, usa a mensagem configurada da loja e registra o encaminhamento. Esse caminho não chama o modelo nem repete uma operação comercial. O teste usa dois workers, verifica uma única resposta e confirma a preservação do carrinho.

### 2.5. Alta — encaminhamento antigo podia sobrescrever “Devolver ao automático”

Foi reproduzida uma corrida entre o registro da resposta de encaminhamento e a ação do lojista de devolver a conversa ao automático. A resposta antiga podia ser cancelada, mas o campo `human` voltava indevidamente a `true`.

Os caminhos de encaminhamento normal, áudio, recuperação e reparo passaram a usar uma condição comum de escrita: revisão esperada, proprietário válido do turno, sessão aberta, ausência de opt-out e inexistência de uma retomada posterior à chegada daquela mensagem. Uma resposta de encaminhamento que perdeu a validade é cancelada.

### 2.6. Alta — a recuperação esgotada ainda permitia uma escrita antiga

O último tratamento de erro tinha um encaminhamento independente das guardas anteriores. Foi reproduzido o esgotamento sobrescrevendo uma retomada do operador e um worker antigo encerrando a entrada após a troca de proprietário.

O tratamento de erro verifica a propriedade persistida antes de registrar falha ou concluir a entrada. O encaminhamento por esgotamento usa a revisão real da conversa e a mesma proteção contra retomadas posteriores. Um atendimento humano já assumido não recebe uma nova solicitação pendente por essa tentativa antiga.

O controle positivo começou na revisão 7 e terminou na revisão 8 com encaminhamento legítimo. Os controles de concorrência preservaram a retomada e o novo proprietário.

Provas das três correções de retomada: [reproduções iniciais](docs/auditoria-atendimentos/worker-probes-before.log), [reprodução de esgotamento](docs/auditoria-atendimentos/exhausted-recovery-before.log) e `Menu-Flow-backend/test/audit-ia-worker-controls.integration.test.js`.

### 2.7. Alta — repetição de resposta manual podia reaplicar o atendimento humano

O endpoint de resposta manual alterava a conversa antes de verificar se a chave da mensagem já havia sido aceita. Isso permitia três problemas: um retry posterior desfazia a devolução ao automático, uma colisão de chave com outro texto descartava silenciosamente a nova resposta e a mesma chave em outra conversa podia pausar essa outra conversa sem criar sua mensagem.

Agora a mensagem e a mudança de atendimento são gravadas na mesma transação. Uma repetição idêntica confirma a operação original sem reaplicar a mudança. Outra conversa ou outro texto com a mesma chave recebe conflito `409`. Duas solicitações idênticas concorrentes produzem uma saída e uma alteração da revisão.

Também foram injetadas falhas na gravação da mensagem e na atualização da conversa. O Mongo reverteu a operação inteira, e uma nova tentativa com a mesma chave funcionou. Uma repetição não força novo envio de mensagem já falhada ou de resultado incerto.

Prova: [reprodução anterior](docs/auditoria-atendimentos/manual-replay-before.log) e `Menu-Flow-backend/test/audit-ia-manual-replay.integration.test.js`.

### 2.8. Alta — resposta humana podia aguardar uma saída automática antiga

A versão anterior já permitia resposta manual durante a espera de uma entrada interrompida. Ainda havia bloqueio quando a primeira mensagem pendente era uma saída automática com retentativa futura.

A seleção da fila permite que a resposta manual pronta avance nesse caso. A ordem das próprias respostas manuais e suas retentativas continuam respeitadas; STOP mantém prioridade. A resposta automática obsoleta permanece sujeita às guardas de revisão e é cancelada quando volta a ser considerada.

O cenário com dois workers confirma envio manual único, ausência de execução da IA e cancelamento da saída automática antiga.

### 2.9. Média — limite do provedor podia ser esquecido se o corpo da resposta demorasse

Uma resposta HTTP 429 com `Retry-After: 120` só registrava a pausa depois da leitura do JSON. Se a leitura demorasse até o timeout, a próxima chamada voltava a tentar HTTP sem respeitar a pausa já informada nos cabeçalhos.

A pausa de 429/5xx agora é registrada e persistida assim que os cabeçalhos chegam. Foram testados corpo pendente, corpo interrompido e cancelamento do solicitante. A chamada seguinte respeita a pausa, os slots são liberados e não há repetição automática da operação.

Prova: [reprodução de helpers e provedor](docs/auditoria-atendimentos/helper-provider-before.log) e `Menu-Flow-backend/test/whatsapp-provider-http-errors.test.js`. O transporte desses testes é simulado, sem HTTP externo.

### 2.10. Média — uma consulta antiga podia sobrescrever o estado recente no painel

Na inspeção do frontend, as consultas periódicas de histórico e lista não tinham controle de ordem. Um GET iniciado antes de “Assumir atendimento”, “Devolver ao automático” ou de um envio podia terminar depois da atualização e colocar uma visão antiga na tela.

A página reutiliza o `RequestSequencer` existente, invalida consultas anteriores ao iniciar a ação e pausa o polling correspondente durante a alteração. As consultas periódicas não se sobrepõem para o mesmo recurso. A troca de conversa mantém a verificação de identidade, e erros de consultas invalidadas também são ignorados.

Esse ajuste teve revisão de código, verificação de tipos, build de frontend e a suíte existente do frontend. Não foi feito teste visual em navegador autenticado de produção.

### 2.11. Média — pergunta curta podia ser agrupada com a escolha seguinte

O agrupador verificava o ponto de interrogação depois de normalizar o comando. `Calabresa?`, `Calabresa？` e `sim？` podiam ser unidos à mensagem seguinte e aguardar a janela de agrupamento. Isso confundia a separação entre uma consulta e uma escolha posterior, além de acrescentar espera.

A verificação agora usa o texto original. A pergunta funciona como barreira, é selecionada sozinha sem esperar o agrupamento e deixa a mensagem seguinte para outro turno. Pedidos fragmentados comuns continuam sendo agrupados. Essa mudança remove a espera configurada de até 1.800 ms para essas perguntas; não é uma medição de ganho em produção.

Provas: [agrupamento anterior](docs/auditoria-atendimentos/burst-question-before.json), [agrupamento corrigido](docs/auditoria-atendimentos/burst-question-after.json) e o controle acrescentado a `Menu-Flow-backend/test/whatsapp-interpretation-safety.test.js`.

## 3. Cobertura executada

| Camada | Validação | Resultado final |
|---|---|---:|
| Backend | Testes unitários, de serviço e de integração com os ambientes de Mongo exigidos disponíveis | 2154 aprovados |
| Frontend | Helpers e fluxos cobertos pela suíte existente | 57 aprovados |
| Harness e cenários offline | Orquestração, concorrência, invariantes e simulações da suíte IA360 | 88 aprovados |
| Total | Suíte `test:ia360` | **2299 aprovados; 0 falhas; 0 ignorados** |
| Tipos | Frontend e backend | Aprovados |
| Builds | Next.js e NestJS | Aprovados |
| Fila com temporizadores nativos e Mongo real | Sete cenários do benchmark existente | Aprovados |

Ambiente: **Node 22.24.0, npm 10.9.9 e MongoDB 7.0.16 em replica set local isolado**. Dependências e lockfile foram preservados. O runtime e o banco são ferramentas locais de validação e não integram o ZIP.

As regressões abrangem catálogo e IDs de produtos/adicionais, quantidades e pizza meio a meio, propostas e confirmações, endereço e mapa, pagamento e troco, idempotência de pedidos, interrupções, transferência humana, mensagens simultâneas, ordenação, retenção, isolamento de lojas, argumentos inválidos de ferramentas, texto livre não verificado, limites e cancelamento de chamadas. As suítes gerais também foram executadas para detectar efeitos nas demais áreas do sistema.

Os testes do modelo usam saídas controladas para provocar os caminhos do backend. Eles verificam as proteções contra uma interpretação inadequada e não representam uma avaliação probabilística da compreensão do modelo real.

Logs finais: [tipos](docs/auditoria-atendimentos/typecheck-final.log), [backend](docs/auditoria-atendimentos/backend-build.log), [frontend](docs/auditoria-atendimentos/frontend-build.log) e [suíte completa](docs/auditoria-atendimentos/test-ia360-final.log).

## 4. Latência e mensagens simultâneas

O benchmark da fila foi repetido porque a prioridade manual e as guardas do worker mudaram. Ele usa o recebimento, a persistência, as travas, o agrupamento e a saída reais do sistema, com Mongo local. A IA foi simulada em 25 ms para respostas rápidas e 5.000 ms para a lenta; a Meta foi simulada em 10 ms. O agrupamento permaneceu em 1.800 ms e o limite por loja em quatro conversas simultâneas.

| Cenário controlado | Tempo observado |
|---|---:|
| Mensagem rápida chegando durante outra conversa lenta | 115,29 ms |
| Continuação de uma conversa durante outra lenta | 102,68 ms |
| Última conversa rápida em lote de 65, desde o início do lote | 2642,37 ms |
| Resposta manual com uma recuperação anterior em espera | 67,18 ms |
| Saudação simples, com agrupamento padrão | 1907,01 ms |
| Pergunta reconhecida, sem agrupamento | 102,76 ms |
| Pedido em dois fragmentos, desde o primeiro fragmento | 2124,31 ms |

Os sete cenários terminaram sem mensagens pendentes, falhadas ou de envio incerto, sem execução duplicada da mesma conversa e sem duplicação de chaves. Respostas rápidas puderam terminar antes da conversa lenta; a resposta manual não aguardou a recuperação antiga.

Nos cenários de chegada tardia, continuação e 65 conversas, as mensagens sintéticas terminam em `?`. A nova barreira do agrupador permite processá-las sem a espera aplicada a fragmentos de pedido. A saudação simples e o pedido dividido em duas mensagens continuam exercitando a janela normal de agrupamento.

Esses valores são amostras controladas, não p95/p99, capacidade de produção ou promessa de tempo ao cliente. A contagem de comandos Mongo do benchmark também inclui as consultas que observam a execução; não deve ser usada isoladamente como custo do worker.

Dados completos: [queue-mongo-final.json](docs/auditoria-atendimentos/queue-mongo-final.json). Os resultados comparativos anteriores de latência permanecem em `docs/validacao-latencia/` como histórico; não foram apresentados como novas medições de produção.

## 5. O que continua dependendo de validação real

- **Publicação:** este trabalho produziu e verificou o código; não publicou backend nem frontend.
- **Tempo de resposta real:** depende de Heroku, banco remoto, modelo, Meta e concorrência real. Não houve medição desses provedores nesta revisão.
- **Qualidade de linguagem do modelo:** a naturalidade, a compreensão de variações não cobertas e a taxa de esclarecimentos precisam de avaliação com conversas e o modelo configurado. Os testes não justificam uma nota percentual de “inteligência”.
- **Áudio e imagem:** a política ativa desta versão pede texto ao receber áudio e encaminha à equipe se houver outro áudio consecutivo; imagens recebidas também são encaminhadas. Esta auditoria não ativou compreensão de áudio/imagem. A existência de utilitários de transcrição não significa que esse fluxo esteja ativo.
- **Simulador do painel:** continua sendo parcial. Não substitui uma conversa completa com checkout, entrega e recebimento no WhatsApp.

## 6. Publicação e conferência prática

O ZIP é completo e parte da última correção de travamento e latência. Ele inclui frontend, backend, testes, relatórios anteriores, relatório atual e manifesto de integridade. Não inclui `node_modules`, builds gerados, executáveis do banco ou credenciais.

1. Publicar o **backend** atualizado no Heroku, usando o build de produção do projeto. O Mongo precisa continuar atendendo ao requisito de replica set já utilizado pelos pedidos. O envio manual agora também grava mensagem e pausa da automação em transação.
2. Publicar o **frontend** atualizado na Vercel para aplicar o controle das consultas do painel.
3. No atendimento de teste, repetir o pedido de pizza, trocar o endereço, consultar `carrinho` e retomar a conversa. As correções anteriores de endereço nulo continuam incluídas.
4. Durante uma proposta, enviar `sim?`; conferir que nada foi alterado. Depois enviar `sim` e conferir a aplicação única.
5. Escolher dinheiro, enviar `resumo` antes de responder sobre troco e conferir que a pergunta continua pendente. Testar um valor insuficiente e depois um valor válido ou “sem troco”. Confirmar a existência de um único pedido.
6. Assumir o atendimento, responder manualmente e devolver ao automático. Conferir o modo no painel e a resposta posterior do robô.

Não é necessário apagar o banco, excluir conversas nem executar migração de dados para estes ajustes. Rascunhos antigos sem resposta válida sobre troco são tratados pelo código atualizado. Uma conversa já assumida pela equipe continua dependendo da ação normal de devolução ao automático.

## 7. Rastreabilidade do pacote

`ARQUIVOS-AUDITORIA-IA-ATENDIMENTOS.txt` relaciona arquivos alterados e adicionados em relação à base. `MANIFESTO-SHA256.txt` contém os hashes dos arquivos entregues. O empacotamento valida o CRC do ZIP, a preservação dos arquivos da base e cada hash do manifesto.

`docs/auditoria-atendimentos/RESULTADOS.json` consolida os contadores, o ambiente, as provas anteriores, os limites e o resultado final. `docs/auditoria-atendimentos/ALTERACOES-CODIGO.diff` permite revisar as mudanças de código sem comparar manualmente os dois arquivos ZIP.
