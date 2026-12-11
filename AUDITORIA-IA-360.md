# Auditoria de atendimento do Menu Flow

Revisão de 11 de dezembro de 2026 sobre o arquivo `Menu-Flow-main (7).zip`. SHA-256 da entrada: `1bffab9e30885b02d9f8b0b514e1010932fab7a314af4dd87ca0dbca88f6d180`.

**O backend passou na integração com MongoDB real.** A fila recuperou mensagens após interrupção de processo e o checkout gravou os 40 pedidos esperados. A homologação com o modelo e o WhatsApp da conta continua pendente. O ambiente não dispunha da chave, do modelo configurado e das quotas reais da conta. Todo transporte externo dos ensaios foi substituído por um simulador local.

## O que mudou nesta revisão

| Prioridade | Falha observada e causa | Mudança e evidência |
| --- | --- | --- |
| Alta | Uma instalação com várias réplicas podia continuar enviando requisições pela mesma credencial e modelo depois que outra réplica recebesse 429. A pausa só existia em memória. | A pré-consulta antes da reserva e a conferência imediatamente antes do HTTP leem uma pausa compartilhada no Mongo. Respostas 429 e 5xx estendem o prazo por conta e modelo. Atualização pelo maior prazo evita encurtamento em corrida. Dois serviços e dois transportes independentes comprovaram que o segundo faz zero chamadas durante a pausa. |
| Alta | “N quero mais o suco de uva não” podia escapar da rota de edição ou falhar ao identificar qual item retirar. | A normalização considera o contexto “n quero”. O segundo “não” é tratado como reforço na retirada. Um produto único pode ser retirado. Linhas repetidas e adicionais obrigatórios continuam exigindo desambiguação ou validação. |
| Alta | Uma falha HTTP 502 no envio era classificada como rejeição definitiva, mesmo quando o resultado no provedor era incerto. | O outbox marca a mensagem como `unknown`. Um teste com o serviço real e transporte simulado confirmou uma única tentativa, inclusive após outra rodada da fila. A reconciliação continua necessária. |
| Média | Com quatro vagas, uma resposta lenta segurava a reserva da loja após a página inicial de 16 conversas. A 17ª esperava apesar de haver vagas livres. | As vagas livres buscam outra página. Há uma consulta compartilhada por vez, até quatro páginas por reserva e 750 ms para iniciar páginas adicionais. Os limites de execução por conversa e o rodízio entre lojas são preservados. O teste de 20 clientes verifica que o último termina enquanto o primeiro ainda está bloqueado. |
| Média | Uma pausa explícita durante proposta de alteração podia disparar nova confirmação ou interpretação. | O serviço reconhece “calma, ainda tô escolhendo” antes do tratamento de propostas e preserva o rascunho. Uma frase mista como “calma, troca a grande pela pequena” segue o fluxo de interpretação. |
| Média | “Qnt tá a portuguesa?” não fazia a associação exata de preço com o produto cadastrado. | A busca nominal reconhece a construção e mantém a intenção de consulta. O teste cobre 15 catálogos, itens homônimos e produtos ausentes. |
| Média | Durante o desligamento, uma consulta de seleção já em andamento podia iniciar tarefas depois de o serviço ter aguardado as tarefas anteriores. | O encerramento espera a seleção em curso. A seleção verifica o estado antes de admitir novas lojas. Regressão com a consulta suspensa em um ponto controlado. |
| Desempenho | Despertares frequentes repetiam a varredura de envios antigos e consultavam a fila mesmo quando todas as vagas de lojas estavam ocupadas. | Reserva cheia retorna antes da consulta. A rotina de recuperação de envios parados mantém intervalo de dois segundos e a fila continua reagindo à persistência de uma mensagem. |

## Caminho da mensagem

1. O controlador valida o webhook e associa o número verificado à loja. O serviço grava a conversa e a entrada com chave única. Os testes HTTP avaliam o ACK após essa persistência.
2. O agrupamento preserva os originais, restringe o tamanho do turno e respeita barreiras de confirmação, privacidade e controle humano. A janela é configurável. O limite absoluto do agrupamento é 4,5 segundos.
3. O agendador distribui lojas, reserva cada loja no Mongo e paraleliza conversas. O dono do turno, sua validade, a revisão da automação e a revisão do estado protegem as gravações.
4. O serviço reconstrói o rascunho e as opções apresentadas, recupera histórico permitido e consulta produtos ativos da loja. Uma pergunta de preço ou um pedido de pausa pode ter resposta local. A interpretação livre usa o modelo configurado, as ferramentas permitidas e a validação do resultado.
5. A IA pode propor itens e alterações. O serviço de pedidos confere IDs, adicionais, disponibilidade, taxa, pagamento e preço em centavos. Uma confirmação precisa corresponder à revisão mostrada. A criação usa chave idempotente.
6. O resultado é registrado antes do despacho da saída. O worker revalida a posse e o modo humano. O identificador devolvido pela Meta indica aceitação. Entrega e leitura dependem de eventos posteriores.

O fluxo convencional, o modelo contratado e as regras de preço permaneceram nos módulos de origem. O caminho de áudio recebido continua pedindo texto ou transferindo para a equipe conforme a política existente. Os utilitários de transcrição encontrados no projeto não demonstram transcrição ativa no atendimento. Nenhum cache compartilhado de preço foi acrescentado. Histórico pessoal e rascunho seguem escopados por loja e conversa.

## Testes e qualidade

| Verificação | Pacote recebido | Revisão final |
| --- | ---: | ---: |
| Backend com as integrações de Mongo | 1.737 aprovados | 2.056 aprovados |
| Frontend | 57 aprovados | 57 aprovados |
| Impressão, Rappidex e harness de carga | 51 aprovados | 51 aprovados |
| Total | 1.845 aprovados | **2.164 aprovados, zero falhas e zero ignorados** |
| Builds Nest e Next | passaram | passaram |
| Tipagem de ambos os projetos | — | passou |

Na primeira rodada da base, o runner de backend informou 1.732 aprovados e uma suíte ignorada porque ela usa uma variável própria de Mongo. Ao fornecê-la, seus cinco testes passaram. A execução final forneceu todas as URIs desde o início. A suíte auxiliar foi executada após a compilação da API, pois o harness importa o código compilado. As execuções extras de carga e repetição não entram no total.

**Comparação de comportamento.** O mesmo conjunto de 313 verificações determinísticas passou de 276 para 313 aprovações. São 20 famílias de contratos de catálogo/carrinho em 15 contextos de loja, mais 13 regressões de linguagem e pausa. Incluem perguntas, correções, negações, produto ausente, linhas ambíguas e fragmentos. Esse resultado mede o comportamento local desses caminhos. O pacote também mantém 336 roteiros de avaliação conversacional, com 42 famílias em oito segmentos, e o protocolo de avaliação humana. Existem **zero avaliações de modelo real nesta revisão**. As metas de 98% em interpretação e contexto, 99% em produto e montagem e 95% em humanização seguem sem pontuação. Ironia, linguagem regional, referências históricas ambíguas e transcrição imperfeita precisam dessa amostragem.

**Revisão adicional.** Uma segunda passagem conferiu o contrato de desligamento, o tratamento de envio incerto e a recuperação com processos do sistema operacional. O teste interrompe um processo após a persistência do início do turno e antes do envio. Depois avança no banco de teste os dois prazos do processo morto, da loja e da conversa, e inicia dois consumidores. Oito entradas chegaram ao estado recebido e houve oito aceitações locais para oito destinatários. A passagem do prazo de cinco minutos foi simulada. A revisão técnica e os testes independentes do gerador de carga foram executados nesta sessão, sem parecer de um auditor humano externo.

O teste assinado de indisponibilidade de escrita confirma a resposta HTTP de erro e a recuperação após a reentrega. O teste de migração executou simulação e aplicação em uma base descartável, validou os índices e preservou pendências e saídas incertas. O replica set de um único nó permite testar transações e CAS. Ele não mede eleição, atraso de replicação ou perda de um nó em um cluster de produção.

## Limites e atualização

- A API e a fila dividem CPU e pool de banco. A nova pausa do provedor é compartilhada, mas os semáforos de chamadas e as reservas de orçamento em memória continuam por processo. A concorrência total das réplicas e dos testes do painel precisa caber nas quotas reais de RPM e TPM. Há uma pequena janela entre a última conferência e uma chamada externa já iniciada.
- Uma loja muito movimentada continua com uma reserva e um número limitado de vagas. O novo limite de páginas melhora a cauda medida. Não assegura latência fixa sob carga arbitrária. Os ensaios de carga mista de todos os painéis e os testes de duração de várias horas seguem pendentes.
- Eventos com a mesma marca de segundo da Meta não têm ordem causal garantida. Entregas de resultado ambíguo devem ser conciliadas no histórico antes de um reenvio. Monitorar idade das pendências e volume de itens com estado incerto ou falha.
- O inventário operacional anterior foi preservado. A suíte cobre garçom, pagamentos, caixa, estoque, impressão, faturamento e relatórios. O aplicativo de impressão para Windows não foi executado em impressora física.

Para atualizar em homologação, use Node 22, instale com `npm ci` e execute `npm run build` e `npm run typecheck`. A coleção nova `whatsapp_provider_pauses` contém o identificador derivado da credencial e do modelo e o prazo da pausa. O hash tem escopo técnico e não é registrado nos relatórios. O schema declara um índice TTL em `until`; se a instalação desabilitar a criação automática de índices, provisione esse índice com expiração de zero segundos. A consulta verifica o timestamp mesmo enquanto o coletor TTL ainda não passou.

Se a instalação veio de versão com o TTL antigo em `whatsappmessages.createdAt`, siga o procedimento herdado. Faça backup e veja o diagnóstico com `npm run check:whatsapp-retention` no ambiente escolhido. A aplicação explícita é `npm run migrate:whatsapp-retention`. A migração troca o índice antigo e preserva registros a conciliar. O simples envio do ZIP não executa nenhum desses comandos na loja. Os testes desta entrega usaram somente bases locais descartáveis.

O relatório de desempenho detalha as cargas e o custo estimado. O inventário fica em `docs/auditoria-ia360/ARQUIVOS-ALTERADOS.md`. Os relatórios recebidos com o ZIP (7) estão preservados em `docs/auditoria-ia360/historico/`.
