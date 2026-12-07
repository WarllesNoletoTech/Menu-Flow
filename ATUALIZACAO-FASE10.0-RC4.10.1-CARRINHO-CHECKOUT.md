# Menu Flow 10.0 RC4.10.1 — agente, carrinho e checkout

Base integral: RC4.10. Hotfix do backend, sem alteração de frontend, Printer, dependências ou contratos de integração.

## Mudanças
- Operações de substituição e remoção validadas pelo backend; pedidos de troca não são tratados como pesquisa para acrescentar novos produtos. Preserva itens não envolvidos e sabores obrigatórios. Alterações ambíguas propostas pelo agente EDIT_CART exigem confirmação; não é uma ferramenta de escrita irrestrita. A ação estruturada é limitada a uma linha por operação.
- Correções/reclamações entram em revisão do carrinho, não em seleção de entrega. Resposta de esclarecimento preserva a etapa. Uma nova escolha invalida a cotação anterior; respostas desconhecidas ao resumo não o descartam. Aceita S/Sim e solicitação explícita de finalizar no contexto da confirmação; se não há resumo válido, apresenta novo resumo. Mantém as validações prévias de envio e preço.
- Proteção de respostas numéricas e confirmações contra prompts ainda não enviados e mensagens com timestamp anterior ao prompt, quando esses dados estão disponíveis. Isso reduz o risco de aplicar números à próxima etapa, mas não resolve ambiguidades sem informação temporal suficiente.
- Melhor interpretação de sabor e tamanho e de adicional com número e nome; remove convite legado de consentimento da saudação personalizada. Memória automática da RC4.10 continua sujeita às configurações e ao esquecimento.
- Mantidos modelos híbridos, controles de consumo, regras de preço, endereço/localização, Rappidex e fluxo de confirmação. Não corrige retroativamente carrinhos ou pedidos já existentes; revisar resumo antes do envio.

## Validação
460 testes selecionados passaram em ambiente com dependências, banco e provedor simulados (16 adicionais à RC4.10). A regressão inclui troca de bebida, retirada de borda, confirmação S/Sim, prevenção de envio duplicado no cenário simulado, proposta de alteração e respostas numéricas antecipadas. Dados de endereço de teste fictícios. 139 arquivos TS transpilados sem erros sintáticos; checagem estrita isolada dos auxiliares aprovada. Não equivale a typecheck integral. A instalação offline falhou por ENOTCACHED no Nest CLI e o build não iniciou (`nest: not found`). Produção, OpenAI real, MongoDB real e áudio não homologados. Não é uma IA irrestrita ou idêntica ao ChatGPT.

## Deploy
Substituir arquivos do backend a partir do ZIP; executar npm ci e npm run build no ambiente com dependências; rodar os testes reais e validar em loja de teste antes de liberar. Se frontend RC4.10 já publicado, não precisa republicar. Sem novas variáveis ou migração manual. Não resetar banco. Usar rollback do Heroku se necessário.

Logs finais e inventário em docs/rc4.10.1. Teste simulado: após transpilação, dentro do backend, `node --require ../docs/rc4.10/dependencias-simuladas.cjs --test test/whatsapp-*.test.js test/whatsapp.manual-only.test.js test/whatsapp.recipient.test.js test/whatsapp.signup.test.js`.
