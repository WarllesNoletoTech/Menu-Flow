# Menu Flow 10.0 RC4.11.1 — Cardápio após a saudação

Base: RC4.11-finalizacao-natural-aprendizado. Candidata a homologação.

## Configuração pelo lojista
1. WhatsApp → Respostas automáticas → Cardápio após a saudação.
2. Escolher PDF ou imagem (JPG/PNG) e informar a URL HTTPS pública direta do arquivo, sem login. O cardápio deve estar hospedado e atualizado pelo estabelecimento. Não gera PDF ou imagem do catálogo automaticamente; não faz upload de arquivo local. A seleção "Não enviar arquivo" desativa o segundo envio. Lojas existentes permanecem desativadas até salvar a configuração.
3. Salvar configurações. Em uma nova conversa de teste, enviar "Oi" e conferir a saudação e o arquivo. A saudação atual e o link do cardápio digital permanecem intactos.

A URL é enviada à Meta, que obtém o arquivo; o backend não baixa nem segue links externos para verificar seu conteúdo. São aceitos links HTTPS com host de domínio, sem credenciais, fragmento ou porta não padrão; extensões explícitas incompatíveis são rejeitadas. Use PDF até 100 MB ou imagem JPG/PNG até 5 MB conforme os limites do serviço. Não usar URL privada, assinada de curta duração ou página de visualização. O tipo e a disponibilidade efetivos do conteúdo são validados pela Meta no envio; o cadastro não verifica o conteúdo ou o tamanho real. Atualize o arquivo quando o catálogo mudar.

## Implementação
- Opção por estabelecimento persistida em WhatsappConnection, campos opcionais. PATCH protegido pelos guards e validação de DTO existentes.
- Marca o envio somente nas saudações efetivas: robô convencional, saudação fixa da IA ou intenção GREETING interpretada em atendimento sem escolha/carrinho ativo. Não envia arquivo nas retomadas contextuais de checkout.
- A saudação permanece texto; a mídia é uma segunda mensagem nativa do Cloud API (`image.link` ou `document.link` e filename `Cardapio.pdf`). A fila grava um registro separado antes de enviar a saudação, com chave determinística derivada do pai. Só tenta enviar a mídia após confirmação da Meta (sent, delivered, read). A mídia é enviada imediatamente após o texto quando possível; recuperação do registro pendente pela fila existente após interrupção. Sem garantia de ordem de entrega no aparelho da Meta. Envio incerto não é repetido automaticamente, conforme a política anterior. A confirmação de um pedido ignora a linha de mídia ao localizar a última pergunta do bot. Guardas existentes de opt-out, sessão, número, bloqueio, janela e atendimento humano são aplicados.
- Falha do arquivo fica registrada no histórico como mensagem separada; não invalida a saudação já aceita. Um erro ao criar a linha de mídia registra aviso sem bloquear a saudação. A alteração da configuração cancela um arquivo pendente que já não coincide com a configuração carregada pelo worker. A configuração é um snapshot do lease; alterações simultâneas durante uma chamada já iniciada não podem cancelá-la retroativamente.
- Corrigida uma descrição antiga no painel do lojista que ainda mencionava transcrição de áudio, para refletir a política RC4.11. Nenhuma chamada nova à OpenAI. Sem alteração de preços, carrinho, checkout, memória, Rappidex e Printer.

## Testes realizados
- 503 testes selecionados WhatsApp passaram com os serviços de NestJS/Mongoose e provedores simulados (incluindo novos testes de envio nativo, recuperação, falha isolada, separação de loja/conversa, URLs e gatilho de saudação). O harness em docs/rc4.11.1 substitui dependências externas apenas no ensaio. Após compilar o backend, o comando isolado usado foi `cd Menu-Flow-backend; ls test/whatsapp*.test.js | grep -vE 'integration|manual-only|signup|/whatsapp\.test\.js' | xargs node --require ../docs/rc4.11.1/harness-simulado.cjs --test`. Esses quatro arquivos foram excluídos do ensaio selecionado por escopo/dependências; não se afirma aprovação da suíte completa. Teste anterior com whatsapp.test.js não carregou class-validator neste ambiente.
- 51 testes JavaScript do frontend passaram, com TypeScript global e tipos Node locais.
- 283 fontes TS/TSX transpiladas sem erros sintáticos. Tipagem estrita do helper novo `whatsapp-greeting-menu.ts` aprovada isoladamente. Não equivale a typecheck integral.
- `npm ci --offline` falhou por ausência de @nestjs/cli no cache. Builds integrais não passaram, por dependências ausentes. Não houve deploy nem chamadas reais à Meta/OpenAI/MongoDB. A interface não foi testada em navegador real. A entrega e a leitura do arquivo no WhatsApp precisam de homologação real.

## Publicação
Atualizar backend no Heroku primeiro (validar build), depois frontend na Vercel. Nenhuma dependência nova, variável obrigatória, reset de banco ou migração manual. Configurar o arquivo na loja de teste após publicar. Conferir imagem, PDF, URL indisponível, nova saudação, atendimento humano, retorno de pedido e confirmação. Fontes do contrato da API: https://www.postman.com/meta/whatsapp-business-platform/request/zdgzfmt/send-document-message-by-url e https://whatsapp.github.io/WhatsApp-Nodejs-SDK/api-reference/types/DocumentMediaObject/.
