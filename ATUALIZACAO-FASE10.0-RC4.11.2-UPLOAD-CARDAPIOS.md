# Menu Flow 10.0 RC4.11.2 — Upload de múltiplos cardápios

Base: RC4.11.1-cardapio-saudacao. Candidata à homologação.

## Configuração
- Super Admin → WhatsApp → selecionar estabelecimento → Limite de cardápios na saudação. Inteiro entre 0 e 10, padrão 3; zero desativa envio. Limite individual, validado pelo backend. Ao reduzir, somente os primeiros dentro do limite serão enviados; arquivos excedentes permanecem armazenados. Pode remover arquivos para liberar espaço.
- Lojista → WhatsApp → Respostas automáticas → Cardápios após a saudação. Com WhatsApp conectado, selecionar um ou vários PDF/JPG/PNG do dispositivo. Uploads individuais sequenciais, com retorno do número de arquivos efetivamente salvos se algum falhar. Não requer URL, Cloudinary ou salvar o formulário de mensagens. Remoção individual. Envio na ordem de cadastro, sem editor de ordem nesta versão.
- Limites de upload definidos nesta implementação: 5 MiB por arquivo e 10 MiB de bytes enviados por loja, além do limite de quantidade. Validação de extensão, MIME, assinatura básica e tamanho. Não equivale à análise completa de arquivos nem a antivírus. Links legados permanecem utilizáveis e contam no limite de quantidade; não entram no limite de armazenamento de bytes.

## Técnica
- Dados em WhatsappConnection, metadados separados dos bytes em base64 (campo select:false). Limite total deixa margem para o teto de 16 MiB do documento MongoDB. Não cria URL pública. Upload autenticado por restaurante, exclusão igualmente restrita. Limite só editável por super admin. Controle otimista por revisão protege uploads, remoções e alterações de limite concorrentes. Cada arquivo é uma operação independente, não há transação de lote inteiro.
- Envia a saudação como texto, seguida de uma mensagem nativa por arquivo; arquivos enviados por upload multipart para endpoint /{phone-number-id}/media da Meta e enviados por ID. Upload de mídia é repetido em cada nova saudação (não há cache de IDs nesta versão). Validação do número, loja, arquivo ativo e limite antes de buscar bytes. Sem chamadas adicionais à OpenAI.
- A fila usa uma linha persistida por arquivo, chave determinística por posição e associação ao texto pai. Tenta envio em sequência após o texto aceito, com orçamento de tempo; pendentes retomam pela fila. Envio incerto não é repetido automaticamente. Não há garantia de entrega/ordem no aparelho. A configuração concorrente não cancela envio que já tenha sido iniciado. Falha isolada não cancela saudação nem os demais arquivos. Não envia cardápios em retomada de pedido.
- Configuração de link legado permanece no backend para compatibilidade com RC4.11.1; depois de materializada lista, usar interface nova. Nenhuma alteração em agente, checkout, áudio, preços ou integrações.

## Validação
- 515 testes selecionados WhatsApp aprovados (12 adicionais em relação à RC4.11.1). Banco/Meta/Nest/Mongoose simulados conforme harness em docs/rc4.11.1. Comando: `cd Menu-Flow-backend; ls test/whatsapp*.test.js | grep -vE 'integration|manual-only|signup|/whatsapp\\.test\\.js' | xargs node --require ../docs/rc4.11.1/harness-simulado.cjs --test`.
- 51 testes JS frontend aprovados usando compilador global e tipos Node locais. 283 fontes TS/TSX transpiladas sem erros sintáticos; helper novo validado isoladamente com TypeScript estrito. Não é typecheck integral.
- npm ci offline falhou por ausência de @nestjs/cli no cache. Builds completos falharam por dependências ausentes. Sem validação real do multipart do Nest, persistência MongoDB, envio à Meta, navegador ou deploy.

## Publicação
Atualizar Heroku primeiro, Vercel depois. Sem nova dependência ou variável obrigatória, migração manual ou reset. Homologar com estabelecimento de teste: ajustar limite, subir PDF e imagens reais, reduzir limite, remover arquivo, confirmar histórico, testar saudação e retomada de pedido. Conferir armazenamento do MongoDB em escala e custo/tráfego de upload repetido.
