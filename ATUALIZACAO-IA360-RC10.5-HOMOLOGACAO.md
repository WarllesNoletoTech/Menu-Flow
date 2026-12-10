# Menu Flow IA 360° RC10.5 — Candidato à homologação

Base exata: `Menu-Flow-RC10.4-seguranca-qualidade.zip`. Esta versão é uma revisão de prontidão e regressão, não uma certificação de produção.

## Correções verificadas
- A recuperação de um turno interrompido com MENU/inicio pode retomar uma conversa com opt-out ativo, sem reexecutar uma compra. Respeita conexão desabilitada, encerramento da sessão e atendimento humano ativo. Se houver resposta válida persistida, recupera a resposta original. Não retoma automaticamente uma conversa em atendimento humano quando o comando foi interrompido: nesse caso o cliente deve enviar MENU novamente.
- Exceções internas no serviço de IA, quando há diário do turno, seguem para a recuperação da fila em vez de transferir imediatamente o cliente ao atendente. O worker aplica a espera de recuperação já existente, consulta o pedido pendente pela chave original e recupera resposta persistida quando disponível. Não executa a compra novamente. Se a alteração ainda for incerta, preserva o estado registrado e solicita conferência. Sem diário, mantém contingência conservadora anterior.
- Seis novos testes de regressão. A seleção offline inclui mais cinco suítes já existentes: atendimento humano, hotfix RC4, saudações RC4.6, formatos de destinatário e signup. Não modifica a política de conexão manual.
- `scripts/check-rc105.cjs` fornece um gate explícito de validação offline ou homologação automatizada com dependências reais. Não é executado automaticamente no deploy.

## Passos antes da produção
1. Extraia em um checkout limpo; faça backup e preserve a RC10.4. Não use a base de produção para testes destrutivos.
2. Node 22: `npm ci` na raiz. O lockfile foi preservado. Execute `node scripts/check-rc105.cjs --offline`.
3. Configure `MENUFLOW_HOMOLOGATION_MONGODB_URI` com uma instância de MongoDB dedicada e descartável; confirme com `MENUFLOW_CONFIRM_DISPOSABLE_DB=true`. O script repassa essa URI somente para as variáveis das suítes de integração de teste. Não use credenciais ou instância de produção.
4. Execute `node scripts/check-rc105.cjs` (sem --offline). O gate exige typecheck de backend/frontend, testes das duas aplicações e builds. Revise falhas e eventuais skips; não considerar saída de testes simulados como homologação real. O script não instala dependências nem acessa deliberadamente a API real de WhatsApp/OpenAI.
5. Em uma implantação isolada, use uma loja e número de teste, catálogo de teste e dados sintéticos. Com credenciais de homologação, execute a matriz abaixo. Desabilite entregas/repasses externos reais ou utilize integração de teste autorizada. Não copie dados de consumidores reais para testes.

## Matriz de homologação manual (a executar, não resultados)
| Cenário | Resultado obrigatório |
|---|---|
| Portuguesa → tamanho P | Preservar sabor; perguntar só adicionais faltantes |
| Calabresa P → sem borda → s em oferta → entrega → outro endereço → oi → finalizar | Carrinho mantido; coletar dados faltantes sem transferência indevida |
| Rua e bairro juntos, número em outra mensagem | Extrair bairro cadastrado; não duplicar endereço |
| Mesmo endereço / outro endereço | Respeitar escolha e validar a área de entrega |
| Orçamento, consulta do total e recusa de oferta | Total real e sem insistência |
| Respostas numéricas consecutivas | Não interpretar como escolha de pergunta que ainda não foi enviada |
| Dois sabores, borda e taxa de entrega | Validar catálogo e cálculo financeiro no backend |
| Duas confirmações simultâneas | Um único pedido, um único repasse e impressão conforme configuração |
| Falha de preço ou disponibilidade antes de gravar | Preservar carrinho, apresentar nova revisão |
| Interrupção depois de gravar pedido | Recuperar pelo identificador original, sem novo pedido |
| Reinício após registrar resposta e antes de enviar | Recuperar resposta persistida; não reenviar às cegas se Meta já aceitou |
| MENU após SAIR e reinício | Retomar opt-out quando não houver atendimento humano ativo |
| Atendimento humano ativo | Resposta automática não retoma por conta própria |
| OpenAI 429/500/timeout | Recuperação segura, sem perder carrinho, registros sem segredos |
| Brinde, desconto e pagamento inventados em resposta simulada | Bloquear afirmações sem comprovação |
| 2 processos/dynos e várias conversas por loja | Uma execução por conversa, sem misturar dados nem duplicar pedidos |
| Printer 58/80 mm e Rappidex de teste | Impressão, status, taxas e integração preservados |

## Medição sugerida
Registrar amostra, quantidade de conversas, P50/P95 de latência por tipo de turno, chamadas OpenAI por pedido, custo por pedido, transferências por motivo, pedidos duplicados, falhas de fila e recuperação. Não registrar nomes, telefones ou endereços nos relatórios de desempenho. Comparar a mesma carga RC10.4/RC10.5. Não houve medição de produção nesta entrega.

## Implantação e rollback
Somente o backend mudou em runtime. Sem variáveis obrigatórias novas para produção, alteração de esquema ou migração planejada. As duas variáveis MENUFLOW_HOMOLOGATION_* são exclusivas do gate de teste. Frontend, Printer, Rappidex, catálogo e financeiro não foram modificados. Depois de cumprir os gates, deploy do backend em homologação e implantação gradual. Para rollback, redeploy da RC10.4; conferir turnos em processamento antes de interromper o worker. Não remover registros de idempotência ou reprocessar envios desconhecidos manualmente sem conferência.

## Limitações que impedem declarar versão estável
Instalação de dependências indisponível neste ambiente; cache local não contém NestJS. Builds backend/frontend e typecheck integral não concluídos. MongoDB real, OpenAI, WhatsApp, impressão física, Rappidex real e concorrência entre dynos não homologados. A fila ainda não tem outbox transacional integral, fencing de todas as gravações nem cotas distribuídas atômicas; recuperação pode exigir conferência. A retomada após falhas não garante ausência universal de erros ou alucinações. Não houve publicação em produção.
