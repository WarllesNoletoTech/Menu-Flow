# Menu Flow — autoatendimento por WhatsApp

## O que esta versão entrega

Cada estabelecimento tem uma conexão e uma caixa de conversas próprias. O cliente escreve no WhatsApp da loja e recebe seu link de cardápio, com opções para horários/endereço, entrega/retirada e atendimento humano. O lojista pode personalizar a saudação e as informações complementares.

- **Administrador → WhatsApp** (`/admin/whatsapp`): conecta o Phone Number ID e token oficial da Meta, valida o acesso ao número e permite desconectar.
- **Lojista → WhatsApp** (`/empresa/whatsapp`): ativa/pausa o robô, configura respostas e atende conversas por texto.
- A opção 4 pausa o robô e deixa a conversa marcada como atendimento humano no painel. A equipe deve acompanhar essa tela; não há notificação push específica de WhatsApp nesta versão.
- MENU retoma o automático; SAIR pausa respostas. O lojista não pode contornar a pausa solicitada pelo cliente.
- Respostas manuais ficam limitadas às 24 horas da última mensagem recebida do cliente. O servidor verifica novamente a janela antes de enviar.
- A primeira mensagem e a opção 1 enviam o link público correto da loja. Horários, endereço e formas de atendimento vêm dos dados do próprio Menu Flow.

## Ativação: etapa obrigatória antes de funcionar em produção

O código está implementado, mas as contas/números da Meta não foram conectados nem houve envio real durante o desenvolvimento.

### 1. Preparar a Meta

Crie/configure um aplicativo com WhatsApp Business Platform, uma conta WhatsApp Business (WABA) e um número registrado para Cloud API. Comece com o número de teste da Meta e seus destinatários autorizados. Para operar números de empresas clientes, conclua as verificações, acesso às contas e revisão de permissões exigidos pela Meta para seu cenário. Não presuma que o modo de desenvolvimento atende empresas externas.

Esta versão usa **somente conexão manual pelo administrador**. O login guiado Embedded Signup e as rotas de conexão/desconexão do lojista foram removidos. O lojista mantém o controle de respostas automáticas e das conversas, sem acesso a credenciais. As conexões já salvas são preservadas; não há migração ou limpeza do banco. Para manter um número que já usa o aplicativo WhatsApp Business, confirme a elegibilidade e configure o fluxo oficial de coexistência antes de cadastrá-lo aqui. A integração de um número novo, já registrado na Cloud API, pode ser feita diretamente pelo painel administrativo.

Referências oficiais:
- https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started
- https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview
- https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users
- https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview

### 2. Configurar o servidor da API

Mantenha as variáveis já usadas pelo projeto e adicione:

| Variável | Valor |
| --- | --- |
| `WHATSAPP_APP_SECRET` | Segredo do aplicativo Meta que assina os callbacks de todas as lojas. |
| `WHATSAPP_VERIFY_TOKEN` | Valor aleatório escolhido por você, também usado na configuração do webhook. |
| `WHATSAPP_ENCRYPTION_KEY` | Chave secreta de 32 bytes, codificada em 64 caracteres hexadecimais. |
| `WHATSAPP_GRAPH_VERSION` | Versão suportada pelo seu aplicativo, no formato `vNN.0` (exemplo: `v25.0`). |
| `WHATSAPP_PUBLIC_MENU_URL` | Origem pública do site Menu Flow, por exemplo `https://menuflowexpress.vercel.app`, sem slug da loja. |

Gere a chave uma vez:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Guarde a chave fora do código e mantenha uma cópia segura. Trocá-la sem recriptografar os tokens exige recadastrar os tokens de todas as lojas. Nunca use variáveis `NEXT_PUBLIC_*` para segredos. Os tokens são inseridos apenas no formulário administrativo e armazenados com AES-256-GCM em coleção separada dos dados públicos da loja.

### Erro 131030 no número de teste brasileiro

O tratamento do nono dígito é automático para os remetentes de teste configurados. Não é necessário cadastrar cada destinatário no Heroku. A lista de destinatários autorizados continua sendo controlada pela Meta; esta correção não contorna essa exigência.

- **Instalação existente:** mantenha `WHATSAPP_TEST_BR_RECIPIENTS` como está. Se `WHATSAPP_TEST_PHONE_NUMBER_IDS` não existir, o backend extrai os IDs dos remetentes de teste das entradas válidas da configuração antiga (`PHONE_NUMBER_ID:NUMERO_COM_9`). O número do cliente nessa variável deixa de limitar o fallback.
- **Configuração nova ou troca de remetente de teste:** defina `WHATSAPP_TEST_PHONE_NUMBER_IDS` com os Phone Number IDs de teste, separados por vírgula, somente dígitos. A configuração nova tem precedência sobre a antiga. Nunca inclua números remetentes de produção.
- **Desativar:** configure `WHATSAPP_TEST_PHONE_NUMBER_IDS` com valor vazio (se o ambiente não mantiver variáveis vazias, remova ambas as configurações).

O backend mantém o identificador original do webhook e tenta enviar normalmente. Apenas se a Meta rejeitar explicitamente com HTTP 4xx e código 131030, o remetente estiver habilitado para testes e o destinatário brasileiro tiver formato compatível com celular sem o nono dígito, tenta uma única vez a forma alternativa. Se a Meta recusar novamente, a falha é exibida normalmente. Não há alteração do histórico, migração de banco, reenvio de mensagens antigas, mudança de destinatário em números de produção ou tentativa alternativa em caso de timeout, erro de autenticação ou outro erro. A regra vale para mensagens manuais e automáticas. Após o deploy, envie MENU de dois ou mais celulares autorizados na Meta e confirme as respostas no celular e o status no painel.

### 3. Configurar recebimento de mensagens

Na Meta, use `https://SUA-API/whatsapp/webhook` como URL de callback e o mesmo valor de `WHATSAPP_VERIFY_TOKEN`. Assine o campo `messages`. Para números já habilitados oficialmente em coexistência, mantenha também `smb_message_echoes`: mensagens enviadas pelo aplicativo comercial são registradas e pausam o robô na conversa. Esta versão não habilita coexistência nem importa histórico; a Meta precisa fornecer os eventos ao webhook. Cada WABA precisa estar inscrita no aplicativo que entrega esse webhook. A assinatura da WABA e o registro do número são feitos na Meta; o botão “Validar e conectar” somente confirma acesso ao Phone Number ID e salva o vínculo no Menu Flow.

Todos os números cadastrados nesta instalação devem usar o aplicativo correspondente a `WHATSAPP_APP_SECRET`. O servidor rejeita POSTs sem assinatura válida. GET de verificação retorna o desafio como texto.

### 4. Conectar uma loja

1. Abra **Administrador → WhatsApp**, selecione a loja e preencha o Phone Number ID (não é o telefone com DDD) e o token de sistema autorizado.
2. Valide/conecte. O mesmo Phone Number ID não pode pertencer a duas lojas.
3. Confirme webhook, assinatura da WABA, registro do número e permissões no painel Meta.
4. Entre como lojista em **WhatsApp → Respostas automáticas**, revise os dados e ative o robô.
5. Envie “Oi” a partir de outro WhatsApp, confira o link da loja e teste as opções 1, 2, 3 e 4, atendimento manual, MENU e SAIR.
6. Repita com uma segunda loja e confirme que cada uma recebe somente suas próprias conversas.

Para trocar o número, desconecte o atual primeiro. A desconexão no Menu Flow cancela mensagens pendentes, mas não remove a conta ou a assinatura do aplicativo na Meta. Conversas antigas ficam visíveis; não podem enviar usando o novo número.

## Publicação

Na raiz do projeto:

```sh
npm ci
npm run typecheck
npm run build
```

Publique o frontend e o backend nos serviços que já utiliza. As novas coleções são `whatsappconnections`, `whatsappconversations` e `whatsappmessages`; não há migração de documentos de pedidos ou cobranças. Os índices únicos precisam existir — o módulo aguarda a inicialização dos modelos. Se você desabilitar `autoIndex` no Mongo/Mongoose, crie previamente os índices definidos em `whatsapp.schemas.ts`.

O backend precisa permanecer em execução para processar a fila (intervalo de 2 segundos). Um serviço suspenso ou com escala zero atrasa as respostas. Há exclusão temporária por loja para impedir processamento simultâneo em múltiplas instâncias; mensagens aguardam no Mongo e resistem a reinícios.

## Entrega, histórico e limites desta versão

- O painel distingue fila, enviada à Meta, entregue, lida, falhou e envio sem confirmação.
- Falha de rede após uma tentativa de envio não dispara reenvio automático: o provedor pode já ter aceitado a mensagem. Confirme a conversa antes de mandar novamente.
- Cada callback tem chave única; callbacks repetidos não criam novas respostas. Uma falha de banco antes da persistência retorna erro para permitir reentrega pela Meta.
- Histórico: até 100 conversas na lista e até 100 mensagens recentes por conversa. Conteúdos de mensagens são removidos por índice TTL após aproximadamente 30 dias; os metadados da conversa (nome, telefone e última prévia) permanecem no cadastro.
- Áudio, imagem e outros anexos não são baixados ou reproduzidos: aparece um aviso e o robô solicita atendimento humano. O humano pode pedir que o cliente escreva a solicitação; o acesso pelo aplicativo depende da coexistência previamente configurada.
- Somente mensagens de texto. Não há IA, campanhas, modelos pagos, aviso automático de status, acompanhamento de pedido ou sincronização de mensagens enviadas pelo aplicativo do celular. Nesta versão a equipe deve responder pelo painel para que o histórico e a pausa do robô sejam consistentes.
- A integração existente com o Rappidex continua no módulo próprio. Este robô envia o cardápio e informações da loja; não cria entregas nem modifica pedidos.
- O volume deve ser acompanhado no piloto: a fila processa uma mensagem por loja em cada rodada; para grandes volumes, evolua o worker e o monitoramento antes de ampliar a operação.

## Cobrança

O fluxo prioriza respostas a clientes que iniciaram a conversa, dentro da janela de atendimento. Verifique as regras e tarifas vigentes em https://whatsappbusiness.com/pt-br/products/platform-pricing/ . Hospedagem e eventuais fornecedores têm custos próprios. Esta entrega não configura cobrança adicional dos lojistas pelo recurso.

## Testes

Os testes de lógica estão em `Menu-Flow-backend/test/whatsapp.test.js`. Os testes HTTP e de persistência em `whatsapp.integration.test.js` usam um banco de teste separado, com nome aleatório, que é removido no final. O teste não envia mensagens reais: a comunicação com a Meta é simulada.

```sh
npm run build --workspace @menu-flow/backend
node --test Menu-Flow-backend/test/whatsapp.test.js
```

Para integração, configure `WHATSAPP_TEST_MONGODB_URI` apontando para um MongoDB local de testes e execute `node --test Menu-Flow-backend/test/whatsapp.integration.test.js`. Sem essa variável, apenas essa suíte de integração é pulada. Consulte `VERIFICACAO-WHATSAPP.md` para os resultados desta entrega.

## Atualização da versão Embedded Signup para cadastro manual

- Atualize backend e frontend. Remova os arquivos obsoletos do repositório, não apenas sobreponha os arquivos novos.
- `WHATSAPP_APP_ID` e `WHATSAPP_EMBEDDED_SIGNUP_CONFIG_ID` não são mais utilizados. Podem ser removidos depois do deploy; não é necessário excluir a configuração criada na Meta.
- Mantenha o segredo do app, token de verificação, chave de criptografia e as demais configurações existentes. Não desconecte números já funcionando e não resete o banco.
- A conexão manual continua exigindo Phone Number ID, token autorizado, registro do número e inscrição da WABA na Meta. O acesso a contas de terceiros depende das aprovações e autorizações aplicáveis.
- Teste com um lojista sem conexão: só deve aparecer a orientação de solicitar conexão ao administrador. Conecte pelo painel administrativo, teste MENU, resposta manual e isolamento entre lojas.
