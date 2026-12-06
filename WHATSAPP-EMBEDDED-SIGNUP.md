# Menu Flow — conexão autônoma do WhatsApp

## Escopo
Base: Menu-Flow-WhatsApp-automacao-destinatarios.zip. Mantém a conexão manual e a correção de destinatários de teste 131030. Implementa Embedded Signup v5 (com leitura de eventos v4), conexão individual por lojista, verificação server-side, assinatura da WABA e suporte às novas mensagens originadas pelo app WhatsApp Business (Coexistence). O robô existente continua sendo o menu de opções; IA generativa, criação de pedidos pela IA e taxa de R$ 1,00 não estão implementadas nesta atualização.

## Configuração única na Meta
1. Use o aplicativo que já enviou e recebeu mensagens (App ID 1917255289443088, confirme no painel). Conclua Business Verification, Tech Provider / Access Verification, App Review e acesso avançado a whatsapp_business_management e whatsapp_business_messaging. Em desenvolvimento, restrinja testes às contas e papéis autorizados pela Meta.
2. No app, acesse Facebook Login for Business / Configurações ou WhatsApp / Embedded Signup Builder. Crie uma configuração da modalidade WhatsApp Embedded Signup, selecionando apenas WhatsApp e as permissões de gestão e mensagens. Use token de integração empresarial (Business Integration System User) conforme opção disponível. Copie o ID da configuração (não confundir com App ID, WABA ID ou Phone Number ID).
3. Nas configurações do aplicativo e do Facebook Login for Business, habilite login via SDK JavaScript, autorize a origem HTTPS `https://www.menuflowapps.com` e também `https://menuflowapps.com` se o frontend atender nesse domínio. Se houver exigência de URI OAuth, use a URL real do painel `https://www.menuflowapps.com/empresa/whatsapp` conforme configuração do Builder. Confira a configuração de lançamento v5 no Builder. O código usa a janela do SDK, não um callback de redirecionamento OAuth próprio.
4. Mantenha a callback HTTPS de produção já validada `https://menuflow-4b754a422fe3.herokuapp.com/whatsapp/webhook` (confirme domínio atual). Assine `messages` e `smb_message_echoes` no objeto whatsapp_business_account do aplicativo; a assinatura da WABA do cliente é feita automaticamente pelo backend. Não altere o Verify Token já validado. Configure campos adicionais exigidos pela Meta para Coexistence, conforme documentação atual; este release não importa histórico nem contatos antigos e não processa eventos de offboarding automaticamente.
5. A Meta pode exigir forma de pagamento do lojista, PIN, confirmação por SMS ou QR no WhatsApp Business e verificação da empresa. O software não contorna nenhuma dessas etapas. A disponibilidade de Coexistence é determinada pela Meta.

## Heroku
Adicione duas Config Vars **globais**, uma única vez:

```env
WHATSAPP_APP_ID=1917255289443088
WHATSAPP_EMBEDDED_SIGNUP_CONFIG_ID=<ID gerado no Embedded Signup Builder>
```

Mantenha as variáveis existentes `WHATSAPP_APP_SECRET` (do mesmo App ID), `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_ENCRYPTION_KEY`, `WHATSAPP_GRAPH_VERSION` (versão válida da Graph API), `WHATSAPP_PUBLIC_MENU_URL` e a configuração de CORS/FRONTEND_URL. Não troque a chave de criptografia, pois ela protege os tokens já salvos. A configuração de fallback do nono dígito dos remetentes de teste permanece a mesma. Não cadastre números comerciais em WHATSAPP_TEST_PHONE_NUMBER_IDS.

Não é necessário adicionar variáveis no Vercel: App ID, Config ID e versão pública são retornados pelo GET /whatsapp/settings autenticado. App Secret e access tokens ficam exclusivamente no backend. Sem as duas novas variáveis, o fluxo manual continua disponível.

## Deploy
Atualize o repositório com o ZIP e execute o pipeline normal de Heroku **e Vercel** (ambos têm alterações). Antes de promover para produção, execute em ambiente com acesso ao npm:

```sh
npm ci
npm run typecheck
npm run build
npm run test --workspace @menu-flow/backend
npm run test --workspace @menu-flow/frontend
```

Para o teste integrado, configure `WHATSAPP_TEST_MONGODB_URI` apontando para um MongoDB descartável: a suíte cria e remove um banco isolado. Nunca use o banco de produção. Faça backup normal do banco antes do deploy; os campos novos são opcionais e não exigem reset/migração de dados.

## Fluxo do lojista
- Entrar no painel de empresa, abrir WhatsApp, clicar em Conectar meu WhatsApp.
- Para registrar um número novo na Cloud API, marcar a opção correspondente e escolher PIN de seis dígitos, guardando-o com segurança. Para Coexistence, seguir as instruções no app existente sem escolher registro de número novo.
- A janela da Meta coleta autorização e os IDs. O backend troca o code por token, valida app/scopes, verifica se o telefone pertence à WABA e confirma o modo de coexistência. Reserva o Phone Number ID com índice único antes de registrar/assinar; não permite duplicação de números entre lojas. Registra números novos somente quando não estão em coexistência. Salva token criptografado e a assinatura da WABA.
- Ativar o atendimento automático na aba Respostas automáticas. Confirmar recebimento e envio com um cliente real. No modo de coexistência, enviar uma resposta pelo aplicativo WhatsApp Business: o echo deve aparecer no painel e pausar o robô nessa conversa. Retomar pelo painel ou comando MENU do cliente.
- A conexão de um segundo lojista usa a mesma configuração da Meta e o mesmo webhook, mas credenciais e conversas isoladas por restaurante. Nenhuma variável adicional por loja.
- Desconectar do Menu Flow encerra a integração local e cancela pendências; não remove o número, não desregistra a Cloud API, não revoga permissões ou altera a assinatura de uma WABA compartilhada. Para revogar, usar a Meta ou, no Coexistence, o menu de plataforma empresarial no WhatsApp Business. Para os números previamente vinculados manualmente, o administrador continua podendo desconectá-los.

## Validação e limites
- 10 testes unitários novos do backend + 5 do frontend e 12 regressões da correção 131030 aprovados em compilação isolada (27 no total).
- 7 arquivos TypeScript/TSX alterados/criados verificados por transpilação de sintaxe; teste integrado adicional escrito para dois lojistas, autorização, isolamento e echoes, mas não executado.
- npm indisponível por erro de DNS (EAI_AGAIN); build completo, typecheck global, MongoDB e Meta real não validados neste ambiente. A aprovação da Meta e o funcionamento em produção não são garantidos pelo ZIP.
- Mantém um número por loja, não importa histórico/contatos anteriores, não automatiza offboarding remoto, não implementa modelos de mensagens nem IA ou taxa por pedido. Mensagens não textuais são registradas como aviso, sem mídia. A janela de 24h segue as regras já implementadas.
- Se o fluxo Meta falhar após uma operação externa já ter sido aplicada, consulte a conta na Meta e repita o cadastro com novo código; não há rollback de operações externas. Se a requisição exceder o timeout do Heroku, atualize o painel para conferir a situação antes de repetir. Em caso de reserva interrompida do número, o administrador pode liberar a conexão após expirar o lease (3 min).
- Antes de liberar a clientes, testar 2 lojas reais e diferentes, fluxo de coexistência, fluxo número novo, concorrência, cancelamento, revogação, renovação e pagamento. Verificar os requisitos atuais de Coexistence (inclusive política de histórico e notificações da Meta), e documentar os dados na política de privacidade.

## Referências
- https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/
- https://developers.facebook.com/docs/development/release/tech-providers/
- https://omni.z-api.io/academy/articles/whatsapp-embedded-signup-v5-migration/
- https://docs.360dialog.com/partner/onboarding/whatsapp-coexistence/coexistence-webhooks
