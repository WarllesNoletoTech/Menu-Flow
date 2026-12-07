# Menu Flow — Áudio, encerramento e rolagem do WhatsApp

Base: Menu-Flow-whatsapp-interpretacao-inteligente.zip.

## Instalação
Atualizar backend (Heroku) e frontend (Vercel). Não há dependências novas ou reset/migração destrutiva do banco. Os novos campos são opcionais e os índices são criados pelo módulo. A chave existente precisa da permissão Audio = Request; manter Responses = Write. O modelo de transcrição é gpt-transcribe, separado do WHATSAPP_AI_MODEL. Não precisa criar variáveis novas. Manter WHATSAPP_AI_ORDER_PILOT=true apenas durante a homologação controlada das lojas com IA habilitada.

## Áudio
- Recebe notas de voz Ogg/Opus, baixa a mídia da Meta com token do estabelecimento, valida origem HTTPS, formato e duração (até 120 s e 4 MiB). Sem armazenamento do binário em disco ou banco pelo Menu Flow. Envia para /v1/audio/transcriptions e encaminha a transcrição ao fluxo existente de texto; não modifica cálculos, validação do carrinho ou confirmação de pedido.
- O painel mostra a transcrição e seu estado. Áudios não suportados, falhas de transcrição, IA desabilitada ou limites atingidos seguem atendimento humano conforme modo de conversa. Respostas continuam em texto. A mídia original continua acessível no WhatsApp, quando disponível; não há player de áudio novo no Menu Flow.
- Cada transcrição conta como uma chamada nos limites já existentes, além da inferência quando necessária. Estimativa de áudio: US$ 0,0045/min (https://developers.openai.com/api/docs/models/gpt-transcribe), convertida pelo WHATSAPP_AI_USD_BRL. Consumo real pode diferir e chamadas sem confirmação são registradas separadamente. Falhas não repetem automaticamente uma requisição de cobrança incerta.

## Encerramento
- O worker do WhatsApp verifica periodicamente as conversas. Após 60 min sem mensagem do cliente, encerra atendimento sem pedido ativo, descarta o carrinho não confirmado e retira solicitação humana pendente. Não envia mensagem automática de despedida, não cancela pedidos nem exclui histórico. O prazo pode ter atraso conforme fila/worker.
- Pedidos gerados pela IA nesta conversa ficam vinculados até todos terem status terminal. COMPLETED representa retirada/entrega efetivada; READY ainda não encerra. CANCELLED/REJECTED também encerram se não houver outra compra em andamento. Não encerra confirmação incerta ou um novo carrinho em andamento por causa de um pedido anterior. Pedidos IA antigos em andamento podem ser descobertos pelo identificador existente; compras antigas já concluídas não são vinculadas retroativamente.
- Nova mensagem do cliente reabre a conversa automaticamente; se o cliente optou por sair (SAIR), respeita a pausa até MENU. Atendimento fechado tem etiqueta e filtro Encerradas no painel. Histórico segue retenção de 30 dias existente.

## Rolagem
- Abre a conversa na última mensagem; acompanha novas mensagens enquanto o lojista estiver próximo ao final. Se estiver lendo histórico, não força rolagem; aparece botão Novas mensagens. Ao enviar uma resposta, retorna ao final.
- Não altera página inteira nem reordena mensagens.

## Validação local e pendências
- 81 testes selecionados do backend aprovados (serviços Nest/DB/API simulados quando aplicável); 34 testes do frontend aprovados, inclusive limiar de rolagem. 235 arquivos TS/TSX transpilados sem erros de sintaxe. Leitura de um Ogg/Opus real de 2 s validada localmente.
- Build completo indisponível: nest/next e demais dependências ausentes no ambiente; testes HTTP/MongoDB não executados por falta de @nestjs/core, class-validator e banco de teste. Transcrição real na OpenAI, download Meta, fechamento automático com MongoDB e rolagem no navegador ainda precisam de homologação.
- Testar primeiro em Sabor da Praça Teste: áudio curto + texto + confirmação do resumo; verificar pedido no painel; testar retirada, conclusão e reabertura, inatividade após 1h, áudio maior que 2min e leitura do histórico com novas mensagens. Não ativar para outras lojas antes da homologação.
