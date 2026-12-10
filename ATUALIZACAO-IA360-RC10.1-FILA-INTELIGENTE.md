# Menu Flow IA 360 — RC10.1: fila inteligente e recuperação de respostas

Base: `Menu-Flow-RC10.0-nucleo-operacional.zip`. Alterações restritas ao backend do WhatsApp, documentação, configurações de exemplo e testes. Frontend, Printer 2.0, Rappidex, financeiro e regras comerciais não foram alterados.

## Fluxo
- A descoberta da fila continua a cada 2 s; o timer não aguarda o término de todas as lojas antes de voltar a descobrir trabalho.
- Por processo: até 3 lojas simultâneas por padrão, com até 4 conversas em paralelo por loja. Configuração opcional `WHATSAPP_QUEUE_TENANTS` (1–6), `WHATSAPP_QUEUE_CONVERSATIONS` (1–8). Valores fora da faixa usam o padrão. Até 12 conversas concorrentes na configuração padrão. São limites de tarefas, não garantia de vazão ou latência, nem limites globais entre dynos.
- Cada loja conserva a reserva exclusiva no MongoDB, com identificador aleatório de proprietário (`leaseOwner`), duração de 300 s e renovação a cada 30 s. O dono antigo não pode remover a reserva de outro dono. Ao perder a renovação, não são iniciados novos turnos daquela reserva; operações já em andamento não podem ser canceladas com garantia. Uma parada abrupta pode exigir aguardar até 5 minutos desde a última renovação. Recomenda-se começar com um dyno e validar a concorrência real antes de escalar.
- O escalonador seleciona uma cabeça de fila por conversa, dando preferência às conversas com trabalho mais antigo. O mesmo cliente não é atendido em paralelo dentro da reserva. Cada conversa pode processar até quatro passos sequenciais por rodada, permitindo materializar e enviar a própria resposta sem aguardar outra conversa lenta. Novas conversas da mesma loja podem aguardar a próxima rodada quando o lote atual ainda está ocupado. Entre lojas, novos slots liberados podem ser preenchidos no próximo tick. Rotação de lojas evita selecionar sempre os primeiros IDs.
- Respostas já enfileiradas têm preferência sobre entradas posteriores, salvo um turno interrompido ou comandos explícitos de controle no início da fila. A proteção RC10.0 de confirmação/numeração permanece ativa. Não reagrupa uma entrada cujo processamento já foi iniciado.
- Um erro transitório num turno mantém a entrada pendente com espera de 10 s antes de recuperação; a mesma conversa não avança sobre a entrada em espera. Agrupamentos comprovadamente inválidos antes de iniciar o turno são marcados como falha para conferência, preservando a lógica de validação.

## Diário durável de processamento
1. Depois de preparar um lote de mensagens, grava `turnStartedAt` na entrada por atualização condicional.
2. Executa o fluxo existente da IA/robô. Antes de criar a resposta de saída, grava `turnReply` na entrada. A saída ainda usa a chave única `bot:<chave de entrada>`.
3. Se a execução parar após gravar `turnReply`, a recuperação materializa a mesma resposta, sem repetir o turno ou chamar a OpenAI. Se já existe uma saída, não cria outra. Mantém os controles de atendimento humano, opt-out, número vinculado, loja bloqueada e janela de mensagens.
4. Se houve interrupção antes do diário da resposta, o resultado da mutação é incerto. Não reexecuta o pedido/carrinho. Tenta recuperar um pedido pendente pelo identificador original (somente leitura/acknowledgement), ou envia aviso neutro para conferir carrinho/status. Não cria novo pedido automaticamente. Um envio à Meta sem confirmação continua `unknown`, sem reenvio cego.
5. Depois de concluir a entrada, remove o payload temporário do diário; os metadados internos não são retornados normalmente pela API.

**Limites:** o diário não é uma outbox transacional do MongoDB. Alterações no carrinho, pedido, diário de entrada e linha de saída ainda não são um único commit. Uma queda antes de salvar o diário pode exigir que o cliente revise o estado, inclusive quando a mensagem ainda não tinha sido executada. Não há garantia exactly-once de efeitos externos. O controle de admissão/cotas da IA existente é preservado; a reserva por loja ajuda a serializar processamento entre dynos, mas não substitui uma cota global transacional nem fencing integral de operações em curso. Não houve testes com MongoDB real, múltiplos dynos, Meta real ou OpenAI real.

## Implantação
1. Backup do MongoDB e validação do build completo em ambiente de homologação (`npm run build` na raiz/backend conforme configuração da instalação).
2. Atualizar somente backend Heroku. Não atualizar Printer, Rappidex ou frontend para esta etapa.
3. Campos opcionais e um índice aditivo de mensagens; o processo de inicialização usa os mecanismos de índices já existentes. Nenhuma migração manual planejada; conferir criação de índice e logs antes de liberar tráfego.
4. Manter variáveis anteriores, especialmente `WHATSAPP_AI_OPERATIONAL_CORE=true`. A nova fila vem habilitada por padrão. Pode iniciar com `WHATSAPP_QUEUE_TENANTS=1` e `WHATSAPP_QUEUE_CONVERSATIONS=2` em dyno menor, aumentando após medir CPU, memória, consultas e erros Meta/OpenAI.
5. Homologar dois clientes da mesma loja e dois de lojas diferentes; pedido simples e complexo, mensagens consecutivas, `s`/`2`, entrega/retirada, saudação e anexos, confirmação e acompanhamento, modo humano e SAIR. Conferir que pedidos e ofertas não foram duplicados. Testar parada e reinício em banco descartável, incluindo resposta persistida, envio Meta incerto e pedido criado antes da resposta. Medir tempo real e uso do dyno.
6. Se houver problema, usar `WHATSAPP_AI_QUEUE_V2=false` no Heroku e reiniciar. O escalonador anterior da RC10.0 continua no código e respeita entradas que já possuem diário. Não voltar diretamente a um ZIP anterior enquanto houver entradas interrompidas da RC10.1: ele não reconhece os metadados de recuperação. Antes de uma reversão binária, conferir pendências e saídas `unknown`.

## Próximas etapas
RC10.2: memória conversacional estruturada e interpretação contextual. Ainda pendentes: máquina de estados integral, outbox transacional/fencing completo, cotas distribuídas atômicas, testes de carga e homologação real. Não habilita áudio nem altera regras de IA vendedora.
