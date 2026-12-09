# RC8.2 — IA Vendedora contextual

Base: Menu-Flow-RC8.1-pizza-um-ou-dois-sabores.zip (714 arquivos).

## Alterações
- A recomendação não é bloqueada pelo preenchimento de modalidade/pagamento. Inclusões não destrutivas do agente preservam o estado comercial e permitem a primeira oferta. Correções de carrinho mantêm a política conservadora de não insistir.
- Ranqueamento determinístico de complementos do catálogo ativo do estabelecimento: tipo de refeição, família de produtos já presentes, complementos explicitamente descritos em combos, tamanhos de bebidas (quando identificáveis), quantidades, preço relativo ao subtotal-base dos produtos, favoritos autorizados e prioridades do lojista. Consultas separadas por categoria e IDs prioritários evitam concentração em uma única categoria. As consultas continuam limitadas pelo catálogo existente; não há garantia de cobertura exaustiva de todos os produtos.
- Uma tentativa comercial por carrinho em montagem; suprime ofertas por sinais explícitos de recusa, limite de gasto, pressa ou restrições alimentares detectadas. Não confunde “só calabresa” com recusa de venda. Não interpreta orçamento como preço total calculado e não promete adequação a alergias.
- Aceitação explícita, consulta novamente ao catálogo, validação de preço, disponibilidade, loja aberta e complementaridade. Aceite da oferta não cria pedido; o resumo e a confirmação final permanecem obrigatórios.
- Falha da consulta de recomendações não bloqueia o checkout. Preferências comerciais salvas são respeitadas também quando a personalização de tom está desabilitada; permissões de edição existentes continuam intactas.
- Mantém eventos comerciais OFFERED/ACCEPTED/DECLINED/UNAVAILABLE e indicadores existentes. Sem novas chamadas à API do modelo para ranquear complementos.

## Escopo
Complementos simples (sem grupos de adicionais) de restaurantes e acessórios prioritários de lojas de roupas, mantendo os tipos de estabelecimento suportados. Combos existentes são examinados apenas para evitar repetir complementos; não cria, substitui ou promove combos completos ou tamanhos de pratos automaticamente. Não calcula margem de lucro, não cria descontos, não faz campanhas externas e não oferece recuperação proativa de carrinhos. A classificação é heurística sobre nomes, categorias e descrições cadastrados, não um modelo treinado; produtos mal cadastrados podem não ser recomendados. Um limite explícito de gasto desativa oferta em vez de estimar orçamento sem taxas. Mantém regras de pizza inteira/meio a meio, Printer 2.0, Rappidex, frontend e financeiro.

## Implantação e validação
Atualizar apenas backend Heroku, após build/homologação. Nenhuma nova variável ou migração. Habilitar IA e recurso de vendas para o estabelecimento e manter sugestões ativas nas preferências. Para interromper ofertas, desabilitar recurso comercial; para rollback de código, retornar à RC8.1.

Testes offline: NODE_PATH=$(npm root -g) node docs/ia360/validar-offline.cjs (na raiz do projeto); a partir do backend, NODE_PATH=$(npm root -g) node --test test/printer-v2.offline.cjs test/rappidex-status-sync.offline.cjs test/rappidex-arrival-notice.offline.cjs. 1154 testes IA (17 novos) e 41 Printer/Rappidex, todos aprovados. 153 fontes TS transpiladas. Build NestJS tentado, bloqueado por dependências ausentes (`nest: not found`). Sem homologação de produção, MongoDB real ou WhatsApp real.

Cenários para homologação: pizza grande com uma escolha de sabor; hambúrguer; combo com bebida e acompanhamento; pedido de hambúrguer, retirada e Pix em uma mensagem; recusa explícita; alteração de preço entre oferta e aceite; conferir que a confirmação final mostra valores reais e que o pedido só é criado após autorização.
