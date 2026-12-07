# Menu Flow — evolução da IA (piloto)

Base: Menu-Flow-IA-resiliente-audio-escolhas.zip. Esta atualização é incremental, não uma reescrita da plataforma.

## Atualização
1. Faça backup do MongoDB e registre as releases atuais do Heroku e Vercel. Use uma branch de homologação.
2. Atualize backend e frontend juntos. Instale as dependências conforme os lockfiles existentes e execute os builds integrais antes de publicar.
3. Não é necessária nova variável de ambiente nem reset do banco. Os campos novos são opcionais e aditivos. Não foram executadas migrações no banco real.
4. No ADM > WhatsApp, selecione a loja de teste e salve as liberações de memória, vendas e personalização. As três liberações começam desativadas. A IA principal e o piloto de checkout continuam sujeitos à configuração existente.
5. No lojista > WhatsApp > Inteligência artificial, configure identidade, memória, sugestões, FAQ e prévia. Salve. A prévia é determinística e somente de leitura; não chama a OpenAI.
6. Valide com uma loja de teste: texto, áudio, catálogo, pedido concluído, consentimento, repetição, endereço, revogação, oferta aceita/recusada, mudança de preço, atendimento humano e isolamento entre lojas.

## Implementação e decisões
- Memória por conversa/loja/telefone, mediante autorização expressa ("pode lembrar meus pedidos"). Consulta somente pedidos AI concluídos dentro da janela de 30/60/90/180 dias. Sem cópia permanente do endereço para outra base. A preferência de pagamento é indicação, não seleção. Endereço anterior depende de autorização; tarifa atual recalculada no checkout. "Esqueça meus dados" revoga a personalização e impede consultas a pedidos anteriores ao corte; registros comerciais não são apagados por essa ação. Retenção aqui é janela de consulta, não exclusão física dos pedidos.
- Repetição do último pedido com IDs, quantidades e adicionais atuais; observações antigas não são copiadas. Solicitações por datas/hábito pedem esclarecimento em vez de substituir silenciosamente pelo último pedido. Sem ranking de favoritos ou histórico de compras de outros canais.
- Uma oferta opcional por checkout. Seleção conservadora de bebidas não alcoólicas, sobremesas e acompanhamentos, e acessórios prioritários de roupas. Oferta de produto sem grupos de adicionais. Outros segmentos continuam usando o atendimento existente, sem recomendação automática nova. Não há upsell de tamanho, combos inteligentes ou sugestão de complementos nesta fase. Aceitação exige resposta contextual e preço ainda válido.
- Configuração do lojista com nome, saudação, tom, emojis, FAQ exato, prioridades e exclusões de produtos; instruções livres limitadas a regras reconhecidas de formalidade/emojis. A prévia não é um simulador completo do modelo. FAQ não substitui os dados dinâmicos.
- Métricas nos últimos 30 dias: ofertas geradas, aceitas, recusadas, indisponíveis, pedidos e ticket dos concluídos; valor bruto de uma unidade sugerida mantida em pedido concluído (não mede lucro ou incremento causal). Eventos dependem de mensagens registradas. Não há funil completo de conversão e abandono.
- Aprimoramento pontual na normalização de consultas de preço e medidas. Transcrição mantém o endpoint/modelo e formato existentes, adiciona indicação de português. Preserva os mecanismos de escolha, contexto, contingência e checkout da base. Não foi implementada uma nova arquitetura de busca semântica nem paginação completa de escolhas.
- As regras comerciais e demais módulos não foram reescritos. Checkout continua responsável pelos valores e confirmação. Alterações em OrdersService e schema registram o identificador de item sugerido para métricas.

## Validação realizada em ambiente local
- 82/82 testes selecionados de backend: arquivos whatsapp-personalization, whatsapp-ai-checkout, whatsapp-ai-logic, whatsapp-ai-provider, whatsapp-ai-service, whatsapp-audio-session, whatsapp-resilience, whatsapp.recipient. Serviços e dependências Nest/Mongo simulados. 11 novos testes de personalização/memória/vendas.
- 34/34 testes do frontend (npm test).
- 239 arquivos TS/TSX transpilados sem erro sintático. Não equivale a checagem integral de tipos.
- 6 módulos auxiliares de WhatsApp passaram em tsc --strict --noEmit isoladamente, com contrato de checkout simulado.
- Bloqueio: npm install não concluiu (EAI_AGAIN para registry.npmjs.org; Exit handler never called). Builds reais tentados: nest: not found e next: not found. Suite integral do backend não executada; whatsapp.test.js depende de NestJS ausente. Não houve acesso às APIs reais, MongoDB ou navegador para homologação. Não se declara build integral aprovado ou áudio real corrigido.

## Pendências para homologação comercial
Build e typecheck completos, testes reais Meta/OpenAI/MongoDB, isolamento e concorrência em banco real, métricas de agregação, testes ponta a ponta no navegador, privacidade e retenção operacional, avaliação de áudio por sotaques e cenários de catálogos reais. Evoluções ainda pendentes: favoritos/frequência, busca de histórico por data, repetição com alterações em uma frase, recomendações baseadas em histórico e catálogo amplo, configurações avançadas de intensidade, FAQ semântica, simulador de IA completo sem efeitos reais, funil e testes end-to-end.

## Rollback
Desative as três novas liberações; para regressão de infraestrutura, retorne os dois deployments à release anterior estável. Não exclua os novos campos nem pedidos já criados. Verifique em homologação a compatibilidade antes de promover. Nenhum deploy foi executado nesta entrega.
