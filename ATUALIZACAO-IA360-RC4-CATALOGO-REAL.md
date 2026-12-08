# Menu Flow IA 360 — RC4 Catálogo real

Base: Menu-Flow-fase10-IA360-RC3-IA-primeiro.zip. Não houve deploy.

## Problema e alteração
O cardápio público (CatalogService.publicMenu) normaliza referências de categoria legadas armazenadas como strings. A IA utilizava diretamente o filtro categoryId $in, sujeito à conversão de tipos do Mongoose e à comparação BSON estrita, podendo excluir produtos válidos com categoryId string. A busca da IA agora normaliza categoryId para string dentro da consulta MongoDB, antes da ordenação e limite de resultados; aplica o mesmo filtro a busca exata, busca por categoria, contexto e carrinho. Continua exigindo restaurantId correto, produto disponível e não arquivado, categoria ativa e não arquivada. Não reativa produtos nem altera cadastros.

A IA já utilizava exclusivamente produtos estruturados do banco, não as imagens enviadas ao cliente. O agente já traz essa instrução; a RC4 a torna explícita também no interpretador sem ferramentas. Os anexos da saudação e a política de envio inicial da RC3 foram mantidos. Nenhuma imagem foi usada para cadastrar produtos ou preços. O fluxo de finalização usa o checkout existente e preço oficial, com confirmação antes de gravar o pedido. Foi acrescentado log de diagnóstico sem texto do cliente, apenas loja, quantidade de candidatos e estado do piloto.

## Validação
887 testes selecionados aprovados, 0 falhas; 3 novos cenários: X-Tudo com categoria legada e resposta do modelo CLARIFY, seguindo até pedido confirmado em checkout simulado; coexistência de referências de categoria em tipos diferentes e exclusão de produtos inativos/externos; preço cadastrado entregue ao agente sem conteúdo de imagem. Os mocks de consulta foram adaptados para avaliar o novo predicado $expr/$convert. 146 fontes TypeScript transpiladas para verificação sintática. Não foi realizado build completo, typecheck, consulta a MongoDB real, nem chamada às APIs reais. A hipótese de incompatibilidade de tipos não está confirmada no banco de produção. O desempenho da consulta $expr em grandes catálogos deve ser avaliado em homologação.

## Implantação
Sem novas dependências, migrações ou variáveis obrigatórias. Manter OPENAI_API_KEY, WHATSAPP_AI_MODEL válido, WHATSAPP_AI_ORDER_PILOT=true, WHATSAPP_AI_FIRST=true (padrão) e WHATSAPP_AI_AGENT_ENABLED=true (padrão). Habilitar IA no estabelecimento. Verificar produtos reais na loja: nome, preço, categoria ativa e disponibilidade. Imagens isoladas não criam produtos. Implantar backend em homologação, executar build e testes com dependências reais. Testar nova sessão, evitando pedidos reais; a saudação com anexos só é disparada no início de uma sessão elegível, e não a cada cumprimento. Conferir logs do Heroku se continuar sem localizar. Rollback: restaurar RC3.
