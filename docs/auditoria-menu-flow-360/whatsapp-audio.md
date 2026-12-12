# Áudio na IA do WhatsApp

O Menu Flow recebe notas de voz, transcreve em português e responde por texto. A versão anterior encaminhava todo áudio para uma resposta fixa. A transcrição é opcional e começa desligada para todas as lojas, inclusive as que já usam IA.

## Ativação

1. Após a revisão, atualize o backend no Heroku e o painel na Vercel. Não há variável nova na Vercel nem migração de dados. O MongoDB precisa suportar transações, como no restante da fila.
2. No Heroku, mantenha a chave `OPENAI_API_KEY`, o modelo de texto `WHATSAPP_AI_MODEL` e a conexão da Meta já configurados. O projeto da API precisa de acesso ao modelo de transcrição e saldo disponível. O token da loja deve conseguir consultar a mídia do número cadastrado.
3. Configure o backend conforme o bloco abaixo. Use a cotação de orçamento em reais por dólar com ponto decimal. O valor 5.50 serve apenas de exemplo. A cotação também é usada para estimar a IA de texto.
4. Confira se o WhatsApp e o autoatendimento da loja estão ativos e se a IA está habilitada no cadastro do estabelecimento. O piloto de pedidos continua independente e requer `WHATSAPP_AI_ORDER_PILOT=true` para montar e enviar pedidos.
5. Em **Administração → WhatsApp** (`/admin/whatsapp`), selecione a loja e abra **Controle de consumo da IA → Áudios do WhatsApp**. Marque **Transcrever áudios desta loja e responder por texto**, defina um limite mensal em reais e clique em **Salvar limites e modelo**. Só o administrador geral pode alterar esses controles.

```env
WHATSAPP_AI_AUDIO_ENABLED=true
WHATSAPP_AI_AUDIO_MODEL=gpt-transcribe
WHATSAPP_AI_AUDIO_MAX_SECONDS=120
WHATSAPP_AI_USD_BRL=5.50
```

Para pausar uma loja, desmarque a opção ou salve R$ 0. Para pausar todas, defina `WHATSAPP_AI_AUDIO_ENABLED=false`. A pausa preserva o saldo já reservado no mês e o atendimento por texto. Reativar a opção não reprocessa áudios antigos.

## Consumo e privacidade

- O servidor valida o formato Ogg/Opus, o limite de 4 MiB e a duração configurada de 1 a 120 segundos. Uma nota acima do limite precisa ser reenviada em partes.
- O valor reservado usa a duração do áudio em minutos, o preço do modelo em dólares e a cotação configurada. Com [gpt-transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe/) a US$ 0,0045 por minuto e câmbio de R$ 5,50, dez minutos custam cerca de R$ 0,25 em transcrições. Revise tarifas e câmbio periodicamente.
- O teto controla o **custo estimado de transcrição por loja**. A fatura real pode variar. A interpretação do texto, eventuais tarifas da Meta e tributos ficam fora desse valor. Cada tentativa reservada conta também nos limites gerais de chamadas por dia, mês e conversa.
- Uma transação no MongoDB reserva o valor antes da chamada paga e registra a chave única da mensagem. Se não houver saldo suficiente para o áudio inteiro, o cliente pode continuar por texto. Falhas de resultado incerto conservam a reserva para evitar gasto duplicado. O mês segue o horário de Belém.
- A mídia é baixada da Meta com o token do número da loja e enviada à OpenAI. O Menu Flow não salva o arquivo de voz. A transcrição fica no histórico com a mesma política das mensagens. Informe os clientes sobre esse tratamento e o canal de atendimento humano.
- A [API de transcrição](https://developers.openai.com/api/docs/guides/speech-to-text/) recebe termos do cardápio ativo da própria loja. A transcrição pode errar nomes, negações e números. Diante de indícios de fala incompreensível, a IA pede nova mensagem e mantém o carrinho. Duas falhas consecutivas encaminham à equipe. A IA apresenta o resumo antes do envio e exige confirmação escrita.

## Diagnóstico real e recuperação de downloads Ogg

- Em **Administração → WhatsApp**, o botão **Testar transcrição de áudio** faz uma chamada real à OpenAI, com uma amostra sintética em português (não utiliza dados de clientes). Esta operação consome créditos e é limitada a três chamadas por minuto por administrador. O resultado distingue configuração incompleta, falha HTTP e transcrição da amostra. **Não testa a obtenção de mídias pela Meta**.
- Em caso de arquivo Ogg incompleto (tamanho divergente dos metadados, cabeçalho/corpo truncado ou falta da página final), o download da Meta é repetido no máximo uma vez, antes de qualquer chamada paga. Formatos incompatíveis e páginas estruturalmente inválidas não são repetidos.
- Logs de `invalid_ogg` passam a incluir somente um motivo técnico, como `media_size_mismatch` ou `truncated_page_body`, sem registrar a gravação, a transcrição ou credenciais.
- Um áudio legítimo que continue falhando após a segunda tentativa precisa ser analisado em homologação usando uma captura consentida; esta mudança não declara corrigidos todos os erros de mídia. O cliente pode continuar por texto ou atendimento humano. O carrinho não é alterado por falha de transcrição.
- Após o deploy do backend e frontend, habilite `WHATSAPP_AI_AUDIO_ENABLED=true` e configure o orçamento por loja no painel; o PR não altera variáveis privadas do Heroku.

## Atualização rápida de conversas (auditoria 12/12/2026)

- O painel do lojista consulta mudanças na conversa a cada 2,5 s **somente enquanto a aba de mensagens estiver visível**. O primeiro acesso carrega até 100 mensagens e os seguintes usam um cursor para pedir apenas mensagens novas ou mudanças de status.
- O endpoint `GET /whatsapp/conversations/:id?since=<ISO>` é retrocompatível: sem cursor, com cursor inválido ou com mais de 100 mudanças em uma rodada, retorna o histórico completo. Após dois minutos de inatividade do cursor, um snapshot completo também garante sincronização.
- O novo índice por estabelecimento, conversa e `updatedAt` mantém a consulta incremental eficiente. O frontend mescla as mensagens por identificador, preservando a ordem e o limite das últimas 100.
- A espera padrão de agrupamento de mensagens de texto foi reduzida de 1.800 para 1.200 ms. A variável opcional `WHATSAPP_AI_BURST_MS` ainda aceita de 0 a 3.000 ms. Intervalos grandes entre mensagens fragmentadas podem resultar em turnos separados; o carrinho e as regras de pedido continuam protegidos.
- A falha de áudio agora registra o código de configuração efetivo (`missing_ai`, `missing_exchange`, `audio_text_only`) ou `missing_media_id`, permitindo distinguir configuração global, mídia da Meta e chamada paga da OpenAI.
- Não foram executadas chamadas reais à Meta/OpenAI nem testes de carga em produção. Depois de publicar, validar `npm run build`, `npm run typecheck`, os testes unitários e ao menos duas lojas atendendo simultaneamente.

## Validação

O teste local usou MongoDB isolado, um arquivo Ogg/Opus sintético e respostas simuladas da Meta e da OpenAI. Foram aprovados 2.298 testes de backend, 109 de frontend e 88 cenários offline com `npm run test:ia360`. As compilações e `npm run typecheck` passaram. Em navegador com API simulada, a ativação e o salvamento de R$ 10,35 foram verificados em larguras de 390 e 1.366 pixels. A precisão da fala real precisa de validação no número de teste.

### Roteiro de homologação com uma loja

Use um número autorizado e dados fictícios. As chamadas reais consomem saldo. Ajuste os exemplos ao cardápio da loja.

1. Envie “Quero dois X-Tudo e uma Coca de um litro, para retirada, no Pix”. Compare a transcrição no histórico com os itens, as quantidades e o pagamento do resumo.
2. Peça “Uma pizza grande, metade calabresa e metade frango” e depois “Sem borda”. Confira os dois sabores e a ausência de cobrança por borda.
3. Diga “São duas, corrige, é uma só”. Teste também um número de endereço e um áudio com ruído. Confira cada detalhe antes de confirmar. Se houver erro, corrija por texto e registre a divergência sem dados pessoais.
4. Responda “sim” por voz. O pedido deve aguardar a confirmação por escrito. Só conclua o fluxo em ambiente autorizado para pedidos de teste.
5. Confira o consumo da loja. Pause o áudio e valide que um novo envio pede texto sem nova transcrição. Verifique que o consumo da outra loja não mudou.
