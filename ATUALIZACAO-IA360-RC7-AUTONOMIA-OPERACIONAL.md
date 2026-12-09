# Menu Flow — IA 360 RC7 — Ampliação do agente operacional

Base: Menu-Flow-RC6.1-Printer-2.0.zip. Alterações circunscritas ao WhatsApp no backend e testes. Frontend, Printer 2.0, financeiro, Rappidex e demais módulos não foram modificados.

## Contrato do agente

As 11 ferramentas da RC6 continuam disponíveis. A RC7 acrescenta 11 ferramentas, com JSON Schema estrito:
- consultar_produto: detalhes do produto por ID já conhecido pelo agente.
- consultar_checkout: projeção do estado e dados faltantes, sem nome, telefone, endereço ou coordenadas.
- definir_entrega e definir_pagamento: propostas limitadas às escolhas comprovadas pela mensagem original, opções exibidas ou erro simples de digitação em contexto. Uma resposta pode fornecer ambas. O backend revalida disponibilidade antes de gravar.
- definir_endereco: usa o texto original no backend; não aceita endereço inventado como argumento. Endereço completo pode ser aplicado; fluxo local existente continua coletando campos parciais. Se houver endereço explícito com sufixo de pagamento reconhecido, ambos são aproveitados. Não envia os valores do endereço ao provedor.
- consultar_taxa_entrega: usa OrdersService.quote com dados suficientes, retorna valores oficiais; SHOW_QUOTE permite apresentar valores sem alterar carrinho ou autorizar pedido.
- consultar_historico: até cinco pedidos concluídos e indicador de pedido em andamento, sujeitos às permissões de memória, tipo de estabelecimento, período e opt-out existentes; restrito a pedidos IA associados à conversa e telefone. SHOW_HISTORY consulta sem criar carrinho. A recuperação de compra web continua exigindo o link privado e as verificações existentes.
- consultar_pedido: consulta status restrito ao pedido IA da conversa; resposta de status pode interromper checkout sem mudar o carrinho. A consulta por outros canais permanece no fluxo anterior.
- finalizar_pedido: consulta preços e prepara a revisão; não cria pedido. O modelo não pode autorizar pedido. O mecanismo existente de confirmação com resumo, fingerprint, expiração, chave idempotente e proteção de mensagem anterior permanece responsável pela criação real.
- enviar_cardapio: solicita MENU; a rotina existente do WhatsApp envia anexos cadastrados. Solicitações diretas continuam sendo atendidas por regra operacional.
- transferir_atendimento: solicita HUMAN; a camada de atendimento existente decide e efetiva a transferência.

Novas intenções: APPLY_CHECKOUT (aplica somente proposta ancorada no texto original), SHOW_QUOTE e SHOW_HISTORY (exigem resultado de ferramenta do backend). Dados, preços e regras continuam controlados pelos serviços da aplicação. O modelo não recebe acesso ao banco nem executa comandos arbitrários. Propostas de carrinho compostas podem reter modalidade/pagamento explícitos até confirmação. Uma confirmação de alteração do carrinho não autoriza envio do pedido.

## Implantação e rollback

Nenhuma nova dependência, variável obrigatória ou migração. Ativar backend no Heroku após build/homologação. Manter frontend e instalador Printer 2.0 existentes. WHATSAPP_AI_FULL_AGENT=true é padrão, desde que o agente operacional, IA-first e piloto estejam habilitados. Para desligar as novas ferramentas e intenções, usar WHATSAPP_AI_FULL_AGENT=false. O rollback integral consiste em voltar ao ZIP RC6.1 Printer 2.0. Os limites por turno (8 chamadas por padrão) e quotas existentes foram preservados; cada chamada conta no orçamento. Nenhuma chave nova.

## Testes reproduzíveis

Node 22 + TypeScript disponível globalmente: `NODE_PATH=$(npm root -g) node docs/ia360/validar-offline.cjs` — 1.113/1.113, 17 casos novos, 152 fontes backend transpiladas (não typecheck). O teste original de 11 ferramentas foi mantido no modo compatível. `NODE_PATH=$(npm root -g) node --test Menu-Flow-backend/test/printer-v2.offline.cjs Menu-Flow-backend/test/rappidex-status-sync.offline.cjs Menu-Flow-backend/test/rappidex-arrival-notice.offline.cjs` — 41/41. Total selecionado 1.154/1.154.

## Limites

Validação offline com mocks de OpenAI e MongoDB; não equivale à homologação real. npm ci offline falhou ENOTCACHED para @nestjs/cli 11.0.24; build completo e typecheck não executados. As ferramentas novas não substituem integralmente o orquestrador antigo: escolha parcial de adicionais, confirmação de dados de memória, troco e endereço fragmentado ainda usam mecanismos locais existentes. Respostas financeiras e operacionais são renderizadas pelo backend; não se permite texto livre do modelo afirmando operações executadas. A interpretação semântica real e a latência dependem do modelo/API e das quotas. Não há garantia de que o provedor sempre selecione a ferramenta correta. A ferramenta de consulta de histórico não libera compras web sem comprovação, nem amplia retenção ou permissões. Não foram realizados pedidos, impressão física ou entregas reais. Nenhuma mudança em regras comerciais.
