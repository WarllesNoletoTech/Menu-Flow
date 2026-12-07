# Hotfix OneSignal — fase 8.1

Base: Menu-Flow-fase8-financeiro-banners-notificacoes(1).zip.

## Diagnóstico
A mensagem `SDK already initialized` indica uma chamada repetida ao init do SDK. O código anterior mantinha as Promises em escopo de módulo e apagava a Promise de inicialização quando init falhava. O SDK pode já ter marcado a inicialização como iniciada mesmo quando uma etapa posterior falha. A nova tentativa podia mascarar o erro original. A origem exata da primeira falha em produção não foi confirmada no console do navegador.

## Alterações
- `Menu-Flow-frontend/lib/onesignal.ts`: Promises de carregamento e inicialização compartilhadas por todo o documento via window; chamadas concorrentes e módulos distintos usam a mesma inicialização. Uma falha no download do script pode ser tentada novamente. Uma falha no init é preservada e solicita recarregar a página, sem executar init novamente no mesmo documento. Nenhum erro de init é tratado como sucesso.
- `Menu-Flow-frontend/package.json`: inclui onesignal.ts na compilação dos testes.
- `Menu-Flow-frontend/test/onesignal-initialization.test.js`: regressões de concorrência, falha inicial, retry de download, falha de operação e falso sucesso.

Não foram alterados backend, banco, dependências, credenciais, service worker, identidade visual, regras comerciais ou fluxos das demais funcionalidades.

## Testes
39/39 testes frontend passaram, incluindo 5 novos testes com SDK e DOM simulados. Compilação TypeScript das bibliotecas abrangidas pela suíte executada com TypeScript 5.8.3, Node 22.16.0 e tipos Node disponíveis no ambiente. Build completo Next.js, teste com SDK real, envio real de push e homologação no navegador não executados; dependências completas e ambiente de produção não disponíveis. Nenhum deploy realizado.

## Publicação e homologação
1. Substitua os arquivos alterados no repositório e publique o frontend na Vercel. Não é necessário publicar o backend para este hotfix.
2. Abra https://menuflowapps.com/admin/notificacoes em uma aba normal e use Ctrl+Shift+R. Não limpe os dados do site nem remova as inscrições existentes inicialmente.
3. Clique em Ativar neste dispositivo e autorize a permissão caso solicitada.
4. Verifique se a inscrição foi confirmada e use Testar notificação. Repita em conta de lojista e em outro navegador/dispositivo.
5. Caso apareça uma mensagem diferente, capture o erro original e o console do navegador (F12), removendo tokens/credenciais de qualquer captura compartilhada.
