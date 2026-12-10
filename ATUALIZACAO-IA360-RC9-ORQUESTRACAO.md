# Menu Flow IA 360° RC9 — Orquestração unificada

Base: Menu-Flow-RC8.3-qualidade-atendimento.zip. Atualização incremental do núcleo WhatsApp, sem reescrita integral e sem mudança de contratos externos, front, Printer, Rappidex, cobrança ou esquema de banco.

## Objetivo

Separar a interpretação semântica do modelo das operações determinísticas do atendimento. A nova camada `whatsapp-orchestrator.ts` centraliza a decisão de desviar respostas locais inequívocas da primeira interpretação da OpenAI. O serviço existente continua responsável pelas ferramentas, estado persistido, catálogo, preços, regras de adicionais e checkout. Caminhos semânticos existentes continuam disponíveis para solicitações complexas.

## Alterações

- Respostas curtas de confirmação contextual (`s`, `ss`, `simm`) na proposta, oferta e checkout, sem interpretar essas palavras como autorização irrestrita de compra.
- Propostas pendentes sobrevivem a saudações, espera e perguntas; confirmação requer proposta válida e carrinho correspondente. O worker também protege a chave e cronologia da mensagem de confirmação. Uma revisão de segurança apresenta novamente a proposta e registra a nova chave; propostas antigas sem chave exigem nova revisão pelo worker.
- Caminho direto para pizza com sabor inequívoco e tamanho explicitamente informado no final da frase, como `uma pizza de calabresa tamanho p`, passando pelas regras de montagem e borda do catálogo. Respeita mínimos e máximos. Pedidos ambíguos usam os fluxos existentes.
- Escolha de outro endereço preserva carrinho, modalidade e pagamento e remove endereço/localização anteriores e cotação obsoleta. Retomada por saudação e pedido de finalizar devem respeitar a etapa pendente.
- Ofertas comerciais existentes continuam integradas; respostas locais inequívocas não precisam de interpretação semântica prévia.
- Falha de histórico opcional no preparo não impede informar endereço/pagamento atuais. Falhas do núcleo tentam recuperar o rascunho persistido sem repetir uma operação possivelmente executada. Caso haja envio de pedido com resultado incerto, continua exigida conferência humana para evitar duplicidade.
- Logs de rota de contingência e tipo de erro, sem imprimir conteúdo de mensagens, endereço ou chave da OpenAI.

## Implantação e rollback

Atualizar backend Heroku; front e outros componentes não mudaram. Não é necessária migração de banco. `WHATSAPP_AI_UNIFIED` é true por padrão, `false` desativa a nova camada de roteamento e recuperação (não equivale a rollback byte a byte; para rollback integral utilizar RC8.3). Preservar demais variáveis e configuração por loja. IA, piloto de pedidos, agente e memória/vendas continuam sujeitos às configurações existentes. Não habilitar recursos comerciais para lojas sem autorização. 

Antes de publicar, instalar as dependências com o lockfile e executar o build/typecheck. Rodar a validação offline e, em ambiente de homologação, testar com um número autorizado e catálogo real. Conversas antigas já transferidas à equipe podem precisar ser retomadas pelo painel ou comando `menu` (mecanismo existente); não liberar automaticamente chats em atendimento humano. Não reiniciar rascunhos em massa.

## Roteiro de homologação

1. Saudação; verificar envio dos anexos e catálogo.
2. `uma pizza de calabresa tamanho p`: conferir sabor e tamanho reais, escolha opcional de borda, sem confirmação redundante nesse caso literal.
3. `sem borda`, `s` na oferta de bebida (quando habilitada), `entrega`.
4. Se houver endereço anterior autorizado, `outro endereço`; verificar preservação dos itens e solicitação da nova rua.
5. `oi`, `finalizar` ainda sem endereço: deve retomar a etapa, sem criar pedido.
6. Informar rua/número/bairro, localização ou `sem localização`, `pix` (se ativo); conferir total, endereço e forma de pagamento.
7. Confirmar com `s` após receber resumo. Verificar pedido criado uma vez; repetir `s`, verificar ausência de novo pedido. Aceitar o pedido e verificar Printer e Rappidex conforme configuração.
8. Repetir com outro tipo de produto, dois sabores, grupo obrigatório, correção de endereço, pergunta durante checkout e transferência humana explícita. Testar falha do provedor em ambiente de homologação, não em operação real.

## Limites

A arquitetura foi consolidada incrementalmente, sem eliminar todas as rotas antigas. Não é treinamento do modelo. Não foram implementados novos painéis de aprendizado, validação universal de toda resposta gerada ou simulador gráfico de chats. O agrupamento temporal de mensagens da RC8.3 foi mantido. Os testes offline usam dependências, banco e provedor simulados. Não houve acesso à API real OpenAI, Meta, MongoDB ou Heroku; não houve deploy. O build completo não foi executado com sucesso (Nest CLI ausente). Não se pode garantir ausência de falhas futuras. Casos de indisponibilidade de banco/configuração/worker fora do núcleo ainda podem depender do mecanismo de contingência existente.
