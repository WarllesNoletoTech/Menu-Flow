# Menu Flow RC8.3 — Qualidade contextual do atendimento

Base: Menu-Flow-RC8.2-IA-vendedora-contextual.zip. Atualização restrita ao backend WhatsApp e testes. Não altera schemas, regras de preço, cobrança, Printer, Rappidex, frontend ou variáveis de ambiente.

## Alterações
- Reconhece um sabor isolado que corresponde exatamente a um único adicional de sabor no catálogo ativo do estabelecimento. Mantém o sabor no rascunho ao perguntar tamanho e aplica-o quando o tamanho é escolhido. Também aceita sabor seguido de tamanho em um turno agrupado por quebra de linha. Produto independente com nome correspondente tem precedência; não infere sabor a partir de dúvida, negação ou edição. Respeita mínimo e máximo reais de cada grupo. Nenhuma autorização de pedido é antecipada.
- A escolha exata sabor/tamanho é resolvida localmente, evitando chamadas ao modelo nesses cenários; a janela existente de agrupamento de mensagens não foi ampliada. Números antecipados continuam impedidos de selecionar uma nova pergunta; apenas o aviso foi reescrito.
- Extrai sufixo de bairro somente quando corresponde a zona ativa específica do próprio estabelecimento (até 500 zonas consultadas). Prioriza correspondência mais longa; não remove o nome inteiro da rua e mantém bairro explicitamente rotulado. Caso não encontre bairro cadastrado, mantém coleta convencional. A API de checkout ainda valida cobertura, tarifa e preços. Endereços históricos não são migrados.
- IA vendedora favorece refrigerante para pizzas, considerando tamanho, preço e preferências. Água continua elegível, principalmente quando é favorita/prioritária ou única opção. Não há criação de produtos, descontos ou preços. Oferta opcional única preservada.
- Resumo de pizza identifica adicionais por grupo (por exemplo, Sabores e Borda).
- Corrige nomes de novos arquivos enviados quando a codificação UTF-8 foi interpretada como Latin-1 de forma reversível, antes da sanitização. Nomes antigos já corrompidos com underscores não podem ser recuperados de maneira confiável: remover e reenviar o arquivo original, se desejado.

## Validação
Executar com Node 22 e TypeScript instalado: `NODE_PATH=$(npm root -g) node docs/ia360/validar-offline.cjs` (harness isolado com dependências simuladas; Windows deve configurar NODE_PATH conforme o ambiente). A suíte passou a incluir testes de upload e resiliência. Na RC8.2 essa suíte ampliada tinha uma falha de expectativa textual antiga ("2 a 2"), já substituída por seleção parcial progressiva na RC8. O teste foi atualizado para verificar mensagem de falta de um sabor, preservação real da seleção e conclusão com dois sabores obrigatórios. O teste de segurança de número antecipado continua verificando que não chama a IA e não altera o pedido; foi ajustado somente para a nova mensagem. Não foram suprimidos testes.

## Implantação
Atualizar somente o backend Menu Flow no Heroku; não há migração manual nem novas variáveis. Confirmar build NestJS em ambiente com dependências. Homologar via WhatsApp: sabor antes de tamanho, pizza inteira, escolha numérica antecipada, endereço rua+bairro, sugestão de bebida, resumo com borda separada e confirmação final. A escolha do tamanho depende do catálogo real e a oferta depende dos produtos elegíveis. Rollback: restaurar a RC8.2. Não há alterações em servidores ou registros de produção nesta entrega.

## Limites
Testes offline, sem API real Meta/OpenAI, MongoDB real ou medição de latência em produção. Build integral tentou rodar e falhou por `nest: not found`; transpilação não é typecheck completo. Não há garantia de interpretação de todas as combinações ou redução universal de tempo de resposta.
