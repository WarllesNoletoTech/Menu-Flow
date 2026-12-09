# Menu Flow Printer 2.0 — evolução da versão vigente

Base exata: `Menu-Flow-aba-mensalidade-taxa-desenvolvimento.zip`.

Alterações: impressão automática opt-in ao aceitar pedidos WEB e IA; comprovante digital com origem, telefone, endereço, observações, sabores, adicionais, taxas, total e troco; roteamento por setor; largura 58/80 mm registrada por trabalho; proteção contra retomada de um envio já iniciado; confirmação persistente no agente; recuperação de criação de trabalhos com pendência no pedido; reimpressão explícita de falhas pelo lojista; modo de teste local isolado; calibração e layout térmico; fallback browser dimensionado; instalador evita execução simultânea com agente antigo.

A interface financeira, IA, Rappidex, taxas e regras comerciais não foram alteradas. Não há novas dependências, variáveis de ambiente nem migração manual obrigatória. Os novos campos MongoDB são opcionais/default; preservam os registros existentes. Os dois interruptores de impressão digital são inicialmente desligados para evitar impressão inesperada. É necessário atualizar frontend, backend e agente Windows, encerrar o agente antigo, manter a configuração de largura compatível com o papel e validar cada impressora. Consulte `Menu-Flow-Printer/README.md`.

## Verificação executada
- 23 testes específicos offline do Printer, com o código real TypeScript e dependências MongoDB/Nest simuladas.
- 18 testes offline existentes de sincronização e notificação Rappidex.
- Total: 41 testes aprovados, zero reprovados nessa seleção.
- 292 fontes TS/TSX verificadas sintaticamente, zero erros de parsing.
- Não executados: build completo, typecheck com dependências reais, execução do PowerShell no Windows, API de spooler, impressora física, PDF Edge. A geometria da fonte ESC/POS foi testada matematicamente para 203 dpi (Font A de 12 pontos); modelos e drivers podem variar. Não é certificação de impressão física.

## Rollback
Desative as duas opções novas no painel, feche o agente e preserve os trabalhos/acknowledgements para conferência. Faça backup, restaure o frontend/backend/Printer do pacote base como conjunto. Não reenvie trabalhos cujo resultado físico esteja incerto. A versão antiga não entende a nova confirmação de início; evite sua execução paralela e revise trabalhos pendentes antes de retomar a operação.
