# RC4.5 — Checkout natural no WhatsApp

Base integral: RC4.4 (hotfix de build e IA natural). Sem mudança de dependências, modelos, preços ou contrato de integração Rappidex.

- CEP opcional na coleta da IA e na criação de pedido de origem AI. Checkout WEB permanece com suas validações existentes; CEP fornecido espontaneamente é preservado se válido.
- Coleta progressiva de rua, número e bairro em qualquer sequência quando identificáveis; preserva campos anteriores, aceita referência/complemento e número ausente explicitamente declarado. Não inventa CEP, número ou bairro. Cidade/UF continuam vinculadas à loja, e a cobertura/taxa continuam validadas pelo backend.
- Solicita exclusivamente localização nativa no WhatsApp, opcional; continua aceitando links válidos se enviados espontaneamente. Coordenadas são convertidas pelo mecanismo existente em address.mapUrl, enviado ao Rappidex pelo contrato existente.
- Resposta de pagamento pode dispensar localização; confirmação de localização não é interpretada como confirmação do pedido. Pergunta crédito/débito se o cliente disser somente cartão. Aceita abreviações de cortesia em comandos. Números curtos durante coleta de endereço não acionam o menu fixo de atendimento humano ou rastreamento.
- Perguntas e expressões de incerteza comuns não viram campos de endereço. Não há garantia de interpretação de toda combinação arbitrária; entradas ambíguas ainda exigem esclarecimento. Não há chamada extra paga introduzida para essas regras.
- Exibição sem linha CEP vazia nos cards/tracking e mensagem WhatsApp do pedido.

## Validação
96/96 testes isolados de backend (incluindo endereço, linguagem e roteamento); 46/46 testes JS de frontend usando saída compilada anterior de bibliotecas idênticas (não são testes de interface); transpilação sintática 273 arquivos TS/TSX. Dois arquivos de teste de checkout/validação foram tentados e bloqueados por falta de @nestjs/common; não foram executados com dependências reais. Outros arquivos dependentes de NestJS também ficaram bloqueados durante tentativas. Build e typecheck integrais, MongoDB, Meta, Rappidex e áudio real ainda pendentes de homologação. O último print enviado na interrupção não estava disponível para inspeção neste ambiente, portanto o caso exato não foi reproduzido.

## Publicação
Atualizar backend Heroku e frontend Vercel após build e typecheck. Não atualizar o Rappidex nem resetar banco. Testar em estabelecimento de homologação: endereço em mensagens separadas, sem CEP, localização nativa ou recusada, forma de pagamento, resumo, confirmação, aceite e botão Ver no mapa. Não confirmar pedido sem autorização explícita e sem cotação válida.
