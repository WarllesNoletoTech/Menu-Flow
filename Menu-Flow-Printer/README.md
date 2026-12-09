# Menu Flow Printer 2.0

Agente Windows PowerShell 5.1+ com impressora térmica RAW/ESC-POS instalada no Windows. Sem Node.js no computador do restaurante.

## Atualização e instalação

1. Pause o atendimento de teste e encerre todos os agentes antigos pelo ícone ao lado do relógio → **Sair**. Não deixe duas versões funcionando ao mesmo tempo.
2. Atualize o backend e frontend do Menu Flow. O Printer 2.0 usa a nova rota de reserva/início do backend; um backend antigo não autorizará o envio.
3. Execute `Instalar Menu Flow Printer.bat` nesta pasta. O instalador mantém a configuração em `%APPDATA%\MenuFlowPrinter\config.json` (URL, token e impressoras); não é necessário gerar outra chave se a anterior for válida.
4. Confirme a URL e as impressoras de cozinha, bar e caixa. Se utilizar a mesma impressora, escolha a mesma fila do Windows para os setores correspondentes e marque a opção de compartilhamento de produção quando aplicável.
5. No Menu Flow, abra Operação > Printer. Ative o Printer e selecione a largura de papel física (58 ou 80 mm). Esta largura é global por estabelecimento; os setores devem usar bobinas compatíveis. O seletor local determina a largura dos testes. Escolha a mesma largura nos dois lugares.
6. Ative os novos interruptores **Cardápio digital** e/ou **WhatsApp IA** quando desejar. Ambos vêm desligados para evitar impressões inesperadas nas lojas existentes. Ao aceitar pedidos dessas origens, o comprovante vai ao caixa e os itens vão aos setores habilitados; itens `NONE` não são enviados à produção. O fluxo de mesa/garçom e as demais configurações permanecem.

## Calibração obrigatória

- Confira o driver/modelo da impressora e a compatibilidade com RAW/ESC-POS, Font A de 12 × 24 pontos, 203 dpi e CP860. Não use uma impressora de 58 mm com configuração de 80 mm. Alguns modelos possuem área útil e tabelas de caracteres diferentes.
- Na janela do agente selecione a bobina dos testes locais e desmarque Modo de teste. Clique em Testar cozinha, Testar bar ou Testar caixa para a respectiva fila. O comprovante começa com uma régua `|123...|` com 30 (58 mm) ou 46 (80 mm) caracteres. As duas barras devem aparecer na mesma linha. Confira acentos, margens, valores, avanço e corte. Repita em cada impressora.
- Em 58 mm: 30 colunas, 360 pontos úteis, margem esquerda de 8 pontos, aproximadamente 45,0 mm de texto em 203 dpi.
- Em 80 mm: 46 colunas, 552 pontos úteis, margem esquerda de 12 pontos, aproximadamente 69,1 mm de texto em 203 dpi.
- Se o modelo não aceitar os comandos de área, margem, fonte, acentuação ou corte, ajuste o modelo/driver ou consulte suporte antes de liberar pedidos reais. O envio ao spooler não comprova a saída física do papel.
- Teste um pedido de cada origem com nome longo, observações, pizza meio a meio, adicionais, endereço, taxas, total e troco. Confira os comprovantes de cozinha, bar e caixa. Se houver divergência, não coloque o Printer em produção antes de corrigir.

## Modo de teste

Ative **Modo de teste**, salve e use os botões locais. A fila de produção fica pausada: não reserva, consome ou confirma pedidos reais. Prévias TXT/HTML e, quando o Edge estiver disponível, PDF ficam em `Documentos\Menu Flow Printer\Testes`. Desmarque e salve para voltar ao atendimento. A prévia usa página de largura explícita e altura calculada; PDF/HTML são aproximações da fonte térmica, não a saída do hardware.

## Fila e reimpressão

Antes de enviar ao spooler, o agente confirma a reserva por loja, dispositivo e tentativa. Depois de iniciar, uma falha de rede não gera reenvio automático do papel. A confirmação é registrada em `%APPDATA%\MenuFlowPrinter\ack-v2` e reenviada quando possível. Se o estado do envio for incerto, o trabalho aparece como erro para conferência. Arquivos `.review` nessa pasta são confirmações que exigem revisão. Nunca apague a fila do spooler ou a pasta de confirmações para forçar reimpressão sem verificar o papel.

No painel, o lojista pode reenviar um trabalho com falha mediante confirmação; será criada uma cópia identificada como REIMPRESSAO, sem alterar o trabalho anterior. O status "Enviado ao spooler" não garante que a impressora física tenha concluído a impressão. Trabalhos antigos podem exigir reimpressão manual. A reserva expirada antes do início pode ser recuperada; a expirada depois do início não é automaticamente reenviada.

A aceitação de pedidos digitais grava uma pendência no próprio pedido. Se a criação de trabalhos falhar, o agente conectado tenta recuperar periodicamente os pedidos aceitos/em preparo ainda elegíveis. Cada origem/setor usa chave de unicidade. Pedidos que já avançaram além da preparação não são recriados automaticamente por essa recuperação. A largura fica registrada no trabalho novo, preservando o layout original; configure antes de aceitar pedidos.

O protocolo antigo continua aceito por compatibilidade, mas não possui as garantias do protocolo de início. Atualize todos os agentes. O sistema não pode garantir exatamente uma impressão física em caso de queda de energia, falha de spooler, papel ou hardware. Testes locais em cada modelo são indispensáveis.
