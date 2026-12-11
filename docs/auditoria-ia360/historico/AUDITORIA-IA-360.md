# Menu Flow — auditoria de IA, atendimento e concorrência

**Data:** 10/12/2026, referência America/Sao_Paulo.  
**Base oficial:** `Menu-Flow-main (6)(1).zip`, anexado nesta solicitação.  
**SHA-256 da base:** `37e7de48fc034b9bdd187f2c99792ab46bf0a805d57810a053341f315530ca23`.

## 1. Resultado e alcance

Esta entrega modifica a implementação, acrescenta regressões e fornece medições reproduzíveis. As principais correções protegem carrinho e confirmação contra turnos antigos, invalidam respostas após atendimento humano, preservam mensagens pendentes, reduzem espera artificial da fila e tornam opções do catálogo acessíveis ao agente. Também foram corrigidos conflitos específicos entre interpretação semântica e regras locais, além de atualizadas dependências dentro das versões principais existentes.

**A entrega não representa homologação de produção.** Não houve avaliação com modelo real nem teste contra WhatsApp real. O MongoDB local não iniciou: o binário 7.0.24 encerrou com código 100 e `open: Operation not permitted`, durante `initAndListen`. Os testes que exigem banco real continuam identificados como não executados. Não houve deploy, migração de uma base do usuário ou chamada paga.

O inventário abrange os 763 arquivos da base. A análise aprofundada concentrou-se no módulo WhatsApp/IA e em suas fronteiras com catálogo, memória, pedidos, autenticação, orçamento e persistência. A suíte existente dos demais módulos foi executada para regressão. Isso não equivale a uma auditoria manual de cada linha de todos os painéis e integrações.

O código de páginas, componentes e identidade visual foi preservado. As regras financeiras e de criação de pedidos continuam no backend existente. O atendimento convencional permanece disponível; a infraestrutura compartilhada de fila recebeu as mesmas proteções. Transcrição de áudio continua desativada, como estava na base.

### Evidências principais

| Verificação | Base oficial | Código atualizado |
| --- | ---: | ---: |
| Backend — aprovados | 1.586 | 1.669 |
| Backend — não executados (Mongo) | 10 | 11 |
| Frontend — aprovados | 57 | 57 |
| Regressões offline de impressão/Rappidex — aprovadas | 43 | 43 |
| Harness novo de carga/isolamento — aprovado | Não fazia parte da base | 8 |
| **Total de testes aprovados** | **1.686** | **1.777** |
| Falhas finais | 0 | 0 |
| Build backend e frontend | Aprovados | Aprovados |
| Instalação limpa do lockfile e typecheck | Instalação inicial executada | Aprovados após alterações |

A execução final identificou 1.788 testes: 1.777 passaram e 11 ficaram pendentes de banco real. O runner também informa uma suíte; suítes não foram somadas novamente como testes. Foram acrescentadas 83 regressões de backend aprovadas, uma integração Mongo explicitamente pendente e oito verificações do harness.

Os logs e JSONs utilizados estão em `docs/auditoria-ia360/evidencias/`. O inventário de alterações está em `docs/auditoria-ia360/ARQUIVOS-ALTERADOS.md`. Os resultados de capacidade e suas premissas estão em `DESEMPENHO-ESCALABILIDADE.md`.

## 2. Arquitetura observada

| Etapa | Implementação principal | Papel e fronteira de confiança |
| --- | --- | --- |
| Entrada HTTP | `whatsapp.controller.ts`, `whatsapp.service.ts` | Validação do webhook, identificação da conexão e separação da loja; nenhuma chave de outra loja é aceita como contexto do cliente. |
| Persistência | `whatsapp.schemas.ts`, método `receive` | Inbox persistente, chave única da mensagem, registro da conversa e confirmação após operações de persistência. Os três schemas operacionais usam maioria e journal. |
| Agrupamento | `whatsapp-turn-context.ts`, `prepareBurst` | Junta fragmentos elegíveis, preserva os originais e mantém barreiras para confirmação, privacidade, pagamento e controles. |
| Escalonamento | `tick`, `processTenant`, `processConversation`, `whatsapp-queue.ts` | Rotação entre lojas, reserva persistente por loja, pool de conversas e identidade persistente do turno. |
| Estado e memória | `whatsapp-ai.service.ts`, `whatsapp-turn-context.ts`, `whatsapp-dialogue-context.ts`, `whatsapp-personalization.ts` | Carrinho e etapas estruturados, memória de turnos limitada, histórico escopado por loja/cliente e revogação de reutilização. |
| Seleção de catálogo | `catalog`, `whatsapp-agent-catalog.ts`, `whatsapp-catalog-grounding.ts` | Busca limitada em dados reais; contexto compacto e consulta paginada de opções. Mensagens e descrições não se tornam instruções privilegiadas. |
| Interpretação | `infer`, `whatsapp-agent.ts`, `whatsapp-ai.provider.ts` | Responses, esquema de saída estrito e ferramentas autorizadas. O modelo propõe intenções e seleções; não estabelece preços nem confirma execução por conta própria. |
| Admissão do provedor | `whatsapp-provider-control.ts` | Limites por processo e por loja, espera limitada, deadline total e cooldown de 429/5xx. Revalidação do turno imediatamente antes da chamada. |
| Ferramentas | `runAgent`, `whatsapp-operational-checkout.ts` | Consultas, propostas e alterações permitidas, com IDs pertencentes ao catálogo autorizado. Ferramentas do mesmo turno não são disparadas em paralelo livremente. |
| Validação comercial | `OrdersService.quote/create`, serviço IA | Preços em centavos, disponibilidade, adicionais, taxas, pagamento e confirmação validados pelo backend. A chave de checkout continua sendo a autoridade da reconciliação. |
| Journal e saída | `queueTurnReply`, `recoverTurn`, mensagens OUT | Registra resultado recuperável antes do envio. Saídas carregam revisão da automação e origem temporal; resultados incertos não são reenviados cegamente. |
| Transporte | `canSend`, envio Meta | Revalida posse, modo e revisão antes do HTTP e após upload de mídia. Aceitação HTTP não significa entrega/leitura no aparelho. |

Os nomes na tabela referem-se a `Menu-Flow-backend/src/whatsapp/`, exceto `OrdersService`, localizado no módulo de pedidos. Não foi acrescentado Redis, broker ou serviço externo. O inbox, as reservas, o journal e o outbox continuam no MongoDB já utilizado pelo sistema.

### Configuração e limites que já existiam

O modelo efetivo depende das configurações da instalação e do modo autorizado por loja: `CONFIGURED`, `HYBRID`, `ECONOMY`, `ADVANCED` ou `PREMIUM`. Não foi trocado o modelo contratado nem alterada a política de cobrança. O exemplo de ambiente não comprova a configuração em produção; credenciais e quotas reais da conta não estavam disponíveis.

A reserva de uso conserva os limites configuráveis de chamadas por dia, mês e conversa; os padrões do exemplo são 200, 3.000 e 20. Uma interação com ferramentas pode exigir mais de uma chamada. Reservas com resultado `UNCONFIRMED` continuam consumindo limites conservadores, inclusive quando não há consumo externo confirmado; elas não comprovam cobrança pela OpenAI. A coordenação financeira em `KeyedSerial` e mapas é local ao processo, não uma quota transacional global entre réplicas e todos os endpoints.

O contexto inicial do agente preserva itens do carrinho antes de descartar histórico e possui limite de 36.000 caracteres de dados codificados. O replay de continuação após ferramentas tem limite separado de 64.000 caracteres. A memória de turnos conserva até seis snapshots e aproximadamente 4.000 caracteres de estrutura. Esses limites são limites de caracteres/estrutura, não uma medição exata de tokens do tokenizer. O novo acesso às opções omitidas reduz a necessidade de enviar o catálogo inteiro.

## 3. Achados, causas e correções

### Prioridade alta

| ID | Problema e causa raiz | Correção e comprovação |
| --- | --- | --- |
| A01 | Um worker que perdesse a reserva podia continuar e salvar carrinho antigo. O heartbeat local não cercava as escritas do serviço IA. | `aiTurnOwner`, prazo persistido, `automationRevision` e CAS de `aiStateRevision`. Escrita sem correspondência cancela o turno e propaga `AiTurnSupersededError`, impedindo fallback convencional indevido. Regressões de perda de posse, expiração e revisão. |
| A02 | A sequência humano → automático permitia reaparecer uma resposta calculada antes do operador assumir. Um boolean isolado não expressava a geração do atendimento. | A revisão da automação aumenta em mudanças de modo e ações humanas. OUTs e journals carregam a revisão original; envios e recuperação a conferem. Saídas legadas sem revisão são tratadas como geração zero. |
| A03 | Uma confirmação podia criar pedido mesmo quando o cliente já havia enviado outra mensagem, como “calma”. | Guarda específica consulta qualquer entrada posterior pendente, sem tentar classificá-la por palavra-chave. Executada antes do claim e imediatamente antes de `create`. Falha da consulta bloqueia a operação. Antes de invocar `create`, o claim próprio pode ser liberado por CAS, preservando carrinho e cotação. |
| A04 | O TTL de `createdAt` apagava após 30 dias também mensagens pendentes, falhas e envios incertos. | Novo `retentionExpiresAt`, apenas em estados concluídos/cancelados. Pendências e incertezas permanecem para revisão. Há migração explícita de índice; mudar o schema sozinho não remove o TTL antigo. |
| A05 | Escritas operacionais e reservas não explicitavam confirmação durável por maioria. | `writeConcern: { w: 'majority', j: true, wtimeout: 10000 }` nos schemas Connection, Conversation e Message. O alias usado foi conferido no Mongoose instalado. A opção foi validada em teste de contrato; réplica, eleição e falha física continuam pendentes de Mongo real. |
| A06 | Depois de persistir eco humano, uma interrupção antes de aplicar `human=true` fazia a repetição do webhook ignorar o takeover para sempre. | Checkpoint `lastHumanEchoKey` na mesma atualização atômica do modo/revisão, revisão de origem e confirmação auxiliar no eco. Regressões cobrem interrupção antes/depois da atualização e repetição após retomada pelo operador. |
| A07 | Webhook atrasado sobrescrevia a prévia e podia aplicar uma intenção antiga sobre carrinho novo. | Prévia monotônica por timestamp; evento estritamente anterior ao último processado é preservado sem TTL e encaminhado para conferência, sem mutar o carrinho. STOP, atendimento humano e esquecimento permanecem prioritários. |

**Fronteira importante de A01–A03:** a consulta de guarda e uma operação externa não compõem uma única transação. Se o pedido já começou a ser criado ou a Meta já aceitou o HTTP, uma mensagem posterior não revoga esse efeito retroativamente. O sistema mantém a chave idempotente e a reconciliação em vez de declarar que nada aconteceu. Os timestamps da Meta possuem precisão em segundos; eventos no mesmo segundo não permitem inferir uma ordem causal perfeita.

### Prioridade média e melhorias operacionais

| ID | Problema e causa raiz | Mudança |
| --- | --- | --- |
| A08 | Uma conversa lenta retinha vagas do lote, pois a seleção tinha o mesmo tamanho da concorrência. | O pool padrão continua em quatro conversas, mas seleciona até dezesseis candidatas e ocupa as vagas que terminam. Cada conversa tem limite de ciclos consecutivos. A limitação residual após a décima sexta candidata está medida no relatório de desempenho. |
| A09 | O polling de dois segundos introduzia espera artificial, inclusive entre lotes. | Despertar coalescido após inbox durável e conclusão de lote; despertar no prazo do debounce; um prazo urgente substitui outro posterior. A varredura periódica permanece como recuperação. |
| A10 | Recuperações podiam repetir indefinidamente, e 429 explícito da Meta virava falha definitiva. | Backoff exponencial com jitter, até seis tentativas e `Retry-After` respeitado integralmente. Após esgotar, preserva o registro e sinaliza a equipe. Transporte ambíguo permanece `unknown`, sem reenvio automático. |
| A11 | Controles explícitos podiam ficar atrás de resposta pendente ou backoff. | STOP, handoff e revogação de memória têm prioridade e invalidam o turno em andamento. São controles operacionais, não um substituto da interpretação de pedidos pelo modelo. |
| A12 | Chamadas de IA de múltiplos pontos não compartilhavam controle limitado de concorrência e espera. | Semáforo por processo: padrões 12 ativas, quatro por loja, 96 aguardando; rotação entre lojas elegíveis, remoção de canceladas e deadline incluindo espera e preflight. Sem retry pago oculto. |
| A13 | Falha de quota/servidor podia provocar novas tentativas em cascata. | Cooldown por credencial/modelo, sem guardar a credencial em métricas, respeitando `Retry-After`. Sucesso concorrente não apaga cooldown ainda válido. Um preflight lento expira sem iniciar HTTP posteriormente. |
| A14 | Um pedido semântico de atendimento humano era bloqueado simplesmente porque existia checkout ativo. | A intenção HUMAN pode encaminhar preservando o carrinho, sem exigir a palavra “atendente”. Continuam protegidos os casos em que a interpretação contradiz uma escolha inequívoca de produto, sabor ou etapa. |
| A15 | Frases como “me passa para alguém” podiam ser absorvidas como nome/endereço antes da IA. | Parsers locais rejeitam pedidos de ação como valores isolados de cadastro. Regressões preservam nomes e ruas válidos e permitem a interpretação posterior. |
| A16 | Nos produtos com mais de 100 adicionais, o contexto reduzia as opções a quatro por grupo, além das preferidas/selecionadas; a consulta repetia o recorte. | Contexto marca truncamento. `consultar_opcoes` recebe grupo, busca e página, com até 30 opções por página. Regressão percorre 120 opções sem duplicar IDs e mantém isolamento do catálogo. |
| A17 | Recomendações por orçamento dependiam de sete categorias fixas de refeições. | Consulta categorias ativas e produtos reais da loja, incluindo nomes próprios e outros segmentos. Uma consulta limitada de produtos substitui as sete consultas fixas. Conserva exclusões e autorizações comerciais. |
| A18 | Tarifas explícitas eram ignoradas quando o modelo já existia na tabela interna de preços. | Configuração explícita prevalece somente para o modelo configurado. Outros modos mantêm suas próprias tarifas; configuração incompleta/inválida retorna custo desconhecido, não zero. |
| A19 | Faltavam medidas operacionais consolidadas para identificar espera, falhas e saturação. | Histograma limitado por etapa, contadores, recursos do processo, capacidade do provedor e snapshot do Mongo em endpoint restrito a SUPER_ADMIN. Teste HTTP cobre 401, 403, 200 e ausência de cache. |
| A20 | A flag de fila antiga voltava a um pipeline que contornava as novas proteções. | `WHATSAPP_AI_QUEUE_V2=false` agora significa execução serial 1×1 pelo mesmo pipeline protegido. A semântica foi documentada no exemplo de ambiente. |
| A21 | O bootstrap não ativava o ciclo de encerramento em sinais normais. | `enableShutdownHooks(['SIGTERM', 'SIGINT'])`; o serviço deixa de admitir trabalho e aguarda os trabalhos ativos. Uma interrupção forçada ainda depende de expiração da reserva e recuperação do journal. |
| A22 | Uma solicitação explícita de privacidade em frase composta não era reconhecida pelo conjunto exato de comandos. | Reconhecimento conservador de revogação explícita composta e negativa de reutilização, reutilizando FORGET sem nova chamada de modelo. Perguntas, hipóteses, negação de apagamento e contradições não disparam a ação. Seis grupos de parser e duas regressões de serviço preservam carrinho, chave de submissão e pedidos ativos. Não é interpretação semântica universal. |

As recomendações comerciais usam uma amostra limitada de até 120 produtos, não uma busca exaustiva em catálogos arbitrariamente grandes. Não se promete “o menor preço de todo o catálogo” a partir dessa amostra. O catálogo continua sendo revalidado no momento de cotar e confirmar.

### Dependências: correções e risco remanescente

A auditoria original de dependências de produção identificou **16 entradas afetadas: quatro críticas, nove altas e três moderadas**. Depois das atualizações compatíveis, ficaram **duas entradas críticas**, ambas vinculadas ao mesmo advisory de validação de DNS SRV do driver MongoDB. A auditoria incluindo ferramentas de desenvolvimento também mantém três entradas moderadas na cadeia Nest CLI/glob/minimatch.

As versões principais preservadas incluem Next 15, Nest 11, Mongoose 8 e driver MongoDB 6. Exemplos de versões finais: Next 15.5.29, Mongoose 8.24.13, MongoDB 6.22.0, plataforma Express do Nest 11.2.12, Swagger 11.4.8 e PostCSS 8.5.34. O lockfile é a referência completa. Overrides restringem o driver à série 6 corrigida para a falha CSOT e o PostCSS à série 8 corrigida. `npm ls` não apresentou dependências inválidas.

**Pendência crítica GHSA-qmhq-mh7j-xr7c:** o driver instalado ainda está na faixa afetada para conexões `mongodb+srv://`. Segundo o mantenedor, uma resposta DNS SRV maliciosa pode redirecionar a conexão para fora do domínio esperado; TLS não resolve essa validação. A mitigação oficial é usar `mongodb://` com a lista explícita de hosts, ou atualizar para driver 7.8.0 ou superior. Não é evidência de invasão da base do usuário. Não foi lida uma URI real de produção, portanto a exposição efetiva não foi determinada.

Atualizar o Mongoose para a versão principal 9 exige compatibilizar mudanças de API e homologar as operações reais, inclusive atualização por pipeline e tipagem/filtros. Foi evitada uma aprovação de migração principal sem MongoDB funcional. Antes da promoção, obtenha do provedor a URI explícita correspondente ao cluster, com autenticação, réplica e TLS corretos, ou homologue a atualização de driver/ODM. Não monte uma URI fictícia a partir deste relatório.

Fontes primárias: [advisory SRV do driver](https://github.com/mongodb/node-mongodb-native/security/advisories/GHSA-qmhq-mh7j-xr7c), [advisory CSOT corrigido na série 6.22](https://github.com/mongodb/node-mongodb-native/security/advisories/GHSA-77w5-j825-v4qm), [migração Mongoose 9](https://mongoosejs.com/docs/migrating_to_9.html). Resultados completos: `dependency-audit-production.json`, `dependency-audit-production-final.json` e `dependency-audit-all-final.json` nas evidências. A saída não zero de `npm audit` é uma pendência de segurança e não foi escondida.

## 4. Atendimento, contexto e avaliação conversacional

As correções evitam situações concretas que tornavam o atendimento rígido: bloquear pedido de humano durante checkout, capturar a solicitação como nome, esconder adicionais existentes e excluir segmentos das sugestões. Também impedem que uma resposta antiga faça o cliente repetir correções já enviadas. Isso melhora a infraestrutura necessária à conversa, mas não prova o desempenho semântico de um modelo real.

Não foram introduzidas respostas fixas para simular compreensão de gírias. Mensagens de segurança, confirmação de valores e estados operacionais continuam determinísticas quando dependem de dados do backend. Respostas livres continuam sujeitas às guardas de linguagem já existentes. Essa estratégia mantém limites de naturalidade; não se afirma que o bot conversa indistintamente como uma pessoa nem que deixa de fazer toda pergunta repetida em qualquer contexto.

O corpus entregue possui **336 situações, 42 famílias em oito catálogos**, com **360 turnos de cliente**, estado inicial explícito e oito agendas de concorrência descritas. Inclui frases informais, ambiguidade, correções, orçamento, catálogo, memória, injeção, concorrência, privacidade, checkout e atendimento humano. Muitos casos começam de um carrinho/etapa já definido; não são 336 longas conversas completas iniciadas por saudação.

O gerador valida estrutura, IDs e referências. A revisão cruzada também ajustou expectativas indevidas: consulta ambígua não exige escolher o tamanho menor; cancelamento de pedido já enviado aceita encaminhamento sem declarar cancelamento; alterações que exigem confirmação podem ser propostas antes de aplicadas; endereço lembrado depende de confirmação e cobertura. A expectativa legítima de revogação de memória foi preservada e originou A22.

| Critério | Antes: avaliação real | Depois: avaliação real | Meta de homologação |
| --- | --- | --- | --- |
| Interpretação | Não executada | Não executada | ≥98% |
| Produto/variante | Não executada | Não executada | ≥99% |
| Montagem de pedido | Não executada | Não executada | ≥99% |
| Consistência contextual | Não executada | Não executada | ≥98% |
| Humanização | Não executada | Não executada | ≥95% |

As regressões novas exercitam código real com respostas simuladas. A comparação de testes que falham na base e passam na atualização comprova contratos específicos, não uma evolução percentual de inteligência. O protocolo completo está em `docs/auditoria-ia360/AVALIACAO-CONVERSACIONAL.md`. O agregador `score-conversations.cjs` exige conversa, revisão e evidências do backend e recusa resultados declarados como simulados. O arquivo `real-results-BLANK.jsonl` permanece sem notas preenchidas.

Áudio é uma limitação explícita: o fluxo atual marca indisponibilidade, pede texto ou encaminha. Helpers de transcrição existentes no repositório não significam transcrição ativa. As simulações de áudio exercitam essa política; não medem transcrição nem compreensão de áudio.

## 5. Observabilidade e isolamento

O novo endpoint é `GET /whatsapp/admin/ai-operations`, com JWT, papel SUPER_ADMIN, limite de 12 chamadas por minuto e `Cache-Control: no-store, private`. Ele não retorna texto de cliente, telefone, chave de API ou conteúdo de carrinho. Não foi acrescentado um painel visual: os painéis existentes foram preservados, e a rota permite ligar monitoramento autorizado posteriormente.

São medidas as etapas instrumentadas `webhook`, `queue_wait`, `context`, `catalog`, `model_queue`, `model`, `tools`, `validation`, `send`, `turn` e `end_to_end`, quando efetivamente observadas. O identificador `burst_wait` está reservado no esquema, mas ainda não tem uma amostra independente do tempo de fila. Etapa sem amostra não é latência zero. Nem toda consulta ao banco possui um span separado, e transcrição não tem medida porque está desativada. `queue_wait` pode incluir o agrupamento; somar percentis de etapas não produz o percentil do total.

Os quantis, a média e o máximo utilizam até **1.024 amostras retidas por etapa e processo**. Contadores e taxas são desde o início do processo; reinícios os zeram. CPU e utilização do event loop também são do processo. Isso não é um dashboard agregado de todas as réplicas nem uma série temporal histórica persistente.

O snapshot de fila tem cache de cinco segundos e coalescência de consultas concorrentes. Agregações e contagem recebem `maxTimeMS: 1500`; esse limite não cobre toda a espera de rede/seleção de servidor. O snapshot informa estados e idade da mensagem mais antiga, lojas com pendências e reservas de loja ativas. “Loja com pendência” não significa “cliente conectado”.

As métricas E2E terminam na aceitação da resposta pela Meta. Para texto dividido, a amostra principal termina na última parte aceita; anexos têm suas próprias amostras. Entrega e leitura no aparelho não foram confundidas com aceitação do envio.

## 6. Validação e segunda revisão

A linha de base foi executada antes das alterações. Depois das correções e das atualizações de dependências, foi feito `npm ci` limpo, build do backend, execução completa de seus testes, build de produção do frontend, testes do frontend, testes offline adicionais, harness e typecheck dos dois workspaces, todos com Node 22.24.0. Os resultados finais estão consolidados em `docs/auditoria-ia360/evidencias/test-execution-summary.json`, com SHA-256 dos logs.

As 83 regressões novas de backend aprovadas se dividem em 41 casos de serviço/ferramentas IA, seis grupos de privacidade, 22 casos de fila, oito de provedor/métricas/custo, três de revisão independente do transporte e três de diagnóstico/autorização. Os oito testes do harness são contados separadamente.

O comparativo dedicado dos 47 testes de IA e privacidade foi executado contra a compilação original congelada: 12 passaram e 35 falharam. Na atualização, os mesmos 47 nomes passaram na suíte completa. `ai-regressions-comparison.json` identifica os arquivos, logs e limites do método. A diferença de 35 resultados não é uma contagem de 35 bugs nem uma avaliação semântica.

Os 11 testes de backend não executados dependem de Mongo descartável, abrangendo analytics, financeiro, CRM, operações/estoque/fidelidade, resumo do lojista, ferramentas, suporte e integração WhatsApp. Há também uma suíte de consistência de caixa marcada como pendente pelo runner. A nova integração da auditoria não substitui nenhum desses testes.

A segunda revisão foi cruzada entre frentes, com correções concretas: fila de provedor cheia rejeitando loja elegível apesar de vaga livre; preflight que não encerrava a espera no deadline; timeout de admissão não contado; erro CAS convertido em fallback; journal antigo reaplicando handoff; confirmação sem olhar entrada nova; revisão ausente em saída legada; interrupção entre eco humano e takeover; gabaritos ambíguos do corpus e a revogação de memória em frase composta. Não foi apresentada a revisão do próprio autor como uma segunda revisão independente.

Nenhum teste existente foi desabilitado para aprovar as alterações. Um matcher de fixture passou a suportar `$in`. Duas fixtures de integração pausam o timer diretamente em vez de chamar `onModuleDestroy`, porque destruir o serviço agora realmente interrompe o processamento. As asserções de negócio dessas fixtures foram mantidas. A fixture offline de aviso de chegada do Rappidex passou a carregar os helpers reais de fila e métricas, pois o stub vazio das novas dependências interrompia dois casos antes das asserções; os 43 testes offline passaram após esse ajuste, sem alterar regras da integração.

### MongoDB: bloqueio exato e ensaios pendentes

Foi tentado um MongoDB 7.0.24 local em réplica descartável. O executável foi obtido, mas não iniciou devido a `open: Operation not permitted`, código 100. O log está em `mongo-local-debug.log`. Não houve substituição dos testes reais por mocks sob o mesmo rótulo de aprovação.

A nova suíte `whatsapp-audit-mongo.integration.test.js` exige `WHATSAPP_AUDIT_TEST_MONGODB_URI`, cria uma base aleatória descartável e testa unicidade de inbox, competição por lease, revisões concorrentes, isolamento e migração real de índices. A base temporária é removida ao final. Essa suíte está entregue, porém não executada neste ambiente. As integrações antigas também dependem das URIs de teste específicas declaradas em seus arquivos.

## 7. Instruções de atualização

### Preparação em homologação

1. Faça backup dos dados e das definições de índices. Registre as configurações atuais, principalmente modelos, orçamento, feature flags e conexão MongoDB. Preserve segredos fora do ZIP e dos logs.
2. Use Node 22 e o lockfile entregue. Na raiz, execute `npm ci`, `npm run test:ia360`, `npm run typecheck` e `npm run build`. A suíte não aprova automaticamente os testes Mongo ausentes: confira os skips.
3. Configure MongoDB descartável para os testes de integração. Homologue também o risco SRV descrito acima. Não execute carga contra produção nem conecte os geradores locais a credenciais reais.
4. Faça os testes com catálogo sintético pelos fluxos normais: alterar carrinho, receber mensagem durante confirmação, assumir e retomar atendimento, redelivery, reinício, falha de provedor e reprocessamento de journal. Confirme que pedidos e totais permanecem sob validação do backend.

### Migração do TTL

Com `MONGODB_URI` apontando conscientemente para a base de homologação, execute:

```bash
npm run check:whatsapp-retention
```

O comando é de conferência por padrão. Ele lista índices legados, registros protegidos, concluídos e agrupados. Depois de revisar a saída e o backup:

```bash
npm run migrate:whatsapp-retention
```

O segundo comando usa `--apply`: cria `whatsapp_completed_retention`, limpa expiração indevida de estados não concluídos, remove somente o TTL de `createdAt` reconhecido com 2.592.000 segundos e atribui 30 dias adicionais aos históricos concluídos sem data de retenção. Grupos históricos sem âncora reconciliada permanecem retidos. O script não usa `syncIndexes()` e recusa definições inesperadas. Não recupera documentos que o índice antigo já tenha apagado.

Em uma base nova, a inicialização do schema cria o novo índice. Em uma base existente, a migração continua necessária mesmo que o novo índice já apareça. A proteção não deve ser considerada ativa enquanto o TTL antigo permanecer.

### Promoção e reversão

Para uma promoção posteriormente autorizada, interrompa os workers antigos antes de misturar versões: eles desconhecem a nova revisão e podem recriar o TTL antigo. Considere a retomada/redelivery dos webhooks durante a janela de manutenção. Aplique a migração com a versão nova preparada e inicie todas as instâncias com a mesma versão. Confirme os índices, os estados pendentes e a idade da fila, além do fluxo convencional e do fluxo IA.

Não trate `WHATSAPP_AI_QUEUE_V2=false` como retorno ao código antigo: ele agora é o modo serial protegido. Não reative o TTL geral para reverter uma implantação; isso voltaria a expirar pendências. Uma reversão precisa conservar o schema de retenção segura e ser ensaiada com o backup, em vez de substituir arquivos antigos indiscriminadamente.

O encerramento normal usa os hooks do Nest. O prazo de graça do provedor de hospedagem precisa comportar o término das operações; `SIGKILL`, perda de máquina e rede interrompida continuam dependendo de journal e expiração das reservas. Não existe garantia de dreno completo após encerramento forçado.

## 8. Pendências e limites operacionais

| Item | Estado e consequência |
| --- | --- |
| MongoDB real e múltiplos processos | Bloqueados neste ambiente. Testes com dois objetos do serviço compartilhando um double não comprovam eleição de réplica, disco, latência de rede ou competição real entre máquinas. |
| Risco de dependência SRV | Ainda crítico no `npm audit`; mitigar conexão ou homologar migração principal antes da promoção. |
| Precisão e linguagem do modelo | Nenhuma chamada real avaliada. Metas de qualidade permanecem abertas. |
| Capacidade de produção | Não determinada. Mil lojas sintéticas com duas conversas não provam suporte a mil lojistas reais em pico. |
| Paralelismo de uma loja | A reserva continua por loja. Uma instância processa várias conversas dessa loja; duas instâncias não dividem a mesma loja simultaneamente. O lote selecionado ainda cria cauda após dezesseis candidatas por padrão. |
| Quotas distribuídas | Concorrência/cooldown e reservas de orçamento são locais ao processo. RPM/TPM, limites efetivos da Meta e consumo agregado de todas as réplicas precisam de medição/coordenação da instalação. |
| Recuperação semântica | Cooldown não reconstrói e repete automaticamente um turno que caiu em fallback. A retomada segura depende de mensagem seguinte, journal ou intervenção. Evita replay de ferramentas e despesa oculta. |
| Envios incertos | Permanecem `unknown` para reconciliação; não há garantia de exactly-once de HTTP externo. |
| Crescimento do inbox | A admissão no provedor e as tentativas são limitadas, mas pendências duráveis não são descartadas ao atingir um número arbitrário. Precisa de monitoramento de espaço, idade e capacidade de recuperação; não é armazenamento infinito. |
| Memória e cache | Sem novo cache global de catálogo/preço. Os caches e estruturas locais têm escopo próprio; validação comercial final continua obrigatória. |
| Impacto nos demais módulos | Testes/builds regressivos executados; não houve carga simultânea real de cardápio, caixa, cozinha, impressão, financeiro e IA contra Mongo/infraestrutura de homologação. |
| Áudio | Transcrição inativa na base e nesta entrega. Avaliação e custos de áudio permanecem fora da capacidade medida. |

Os resultados sustentam as correções de contratos e os efeitos medidos no ambiente local. A decisão sobre capacidade de crescimento deve utilizar as medições reais de infraestrutura, o perfil de mensagens e as quotas de conta, conforme o plano em `DESEMPENHO-ESCALABILIDADE.md`.
