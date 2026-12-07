# Menu Flow — interpretação contextual do WhatsApp

Base: `Menu-Flow-whatsapp-atendimento-natural.zip`, última versão usada no teste de pedido enviado pelo usuário.

## Mudanças
- Mensagem de pedido enviado contém número, valor, aviso de aceite e link de acompanhamento, sem repetir o cardápio. O cardápio continua nas saudações e nas consultas pertinentes.
- Reconhecimento contextual de P/M/G/GG e nomes completos de tamanhos, incluindo tamanhos de vestuário. G corresponde a Grande, não a Gigante. Volumes (2 L/2000 ml) e pesos (1 kg/1000 g) são normalizados. Não presume uma opção que não consta no catálogo.
- Mostra as opções de tamanho reais, ordenadas, sem descartar a Grande só porque o modelo sugeriu três produtos. Até quatro opções visíveis por mensagem, com link do catálogo para as demais. O contexto mantém o tamanho escolhido enquanto coleta sabores ou outros atributos.
- Restringe candidatos do modelo à variante selecionada e valida os IDs e adicionais retornados. Se o modelo escolher outro tamanho, não modifica o carrinho; pede esclarecimento. O backend continua calculando preços e exige confirmação explícita do resumo.
- Instruções mais gerais para alimentação, vestuário, bebidas e varejo, com abreviações, linguagem coloquial, categorias, marcas e grupos do catálogo real. Busca considera termos originais e aliases comuns, como refri/refrigerante, Coca/Coca-Cola e x-burguer/hambúrguer. Não é uma busca semântica de catálogo ilimitado: interpretação de outras abreviações, marcas e erros de digitação depende do cadastro e do modelo.
- Perguntas de preço/disponibilidade não são autorização para adicionar itens. Respostas de contingência preservam o contexto de escolha. Mantidos os textos curtos, atendimento humano, avisos sonoros, checkout e taxas da versão anterior.

## Testes
60 testes selecionados de backend (incluindo mocks de NestJS, banco e OpenAI nos testes dos serviços) e 32 do frontend aprovados; 232 arquivos TS/TSX transpilados sem diagnósticos de sintaxe. Novos cenários: G versus GG, manutenção de variante na escolha de sabor, ordem das quatro opções, tamanhos de camisetas, volumes, pesos e ausência de link de cardápio após checkout.

Não foi executado build integral de NestJS/Next.js nem homologação com banco e API reais. Não há alteração de dependências, frontend, variáveis, banco ou regras comerciais. Nenhum deploy realizado.

## Implantação
Faça backup, valide build no ambiente com dependências instaladas e atualize somente o backend no Heroku. Não é necessário atualizar a Vercel nesta revisão. Mantenha as variáveis atuais e a IA ativada somente na loja de teste. Envie `começar de novo` para descartar o carrinho anterior (não cancela pedido já enviado). Teste pizza G, sabores, retirada/entrega, pagamento, nome, confirmação e total no painel. Depois homologue com os catálogos dos demais segmentos. Nunca considere Pix pago apenas por seleção da forma de pagamento.
