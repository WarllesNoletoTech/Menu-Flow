# RC8.1 — Pizza inteira ou meio a meio

Base: Menu-Flow-RC8-IA-inteligencia-adaptativa.zip.

- Grupos de sabores de pizza com mínimo 1 e máximo 2 aceitam uma opção como pizza inteira. Não exigir a segunda. A rota local resolve escolhas inequívocas por nome ou número exibido, inclusive “só calabresa” e “inteira de calabresa”.
- Durante a escolha pendente, uma metade explicitamente solicitada fica preservada enquanto o cliente escolhe a outra ou decide por uma pizza inteira (“só esse”). Não cria pedido automaticamente.
- Instruções do agente e do interpretador explicitam a distinção entre mínimo e máximo.
- Cadastro padrão já possui mínimo 1, máximo 2 e preço pelo sabor mais caro. Não modifica registros existentes: caso a loja tenha configurado mínimo 2, editar o grupo para mínimo 1 no painel de catálogo. Não reduz mínimos obrigatórios de outros grupos.
- Preços, cálculo de adicionais, confirmação do cliente, Printer, Rappidex e financeiro preservados.

Validação: 1.137/1.137 casos offline de WhatsApp (8 novos), 41/41 de Printer/Rappidex. Transpilação sintática via harness; sem build completo ou testes reais Meta/OpenAI/Mongo. Atualizar backend somente após build/homologação.
