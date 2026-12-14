# Entregadores próprios do Menu Flow

A loja pode usar a equipe própria, a Rappidex ou a gestão manual. A responsabilidade é decidida por pedido. O recurso próprio começa desabilitado. A ativação para iFood depende da revisão e da homologação descritas abaixo.

## Operação

1. Em **Administração → Entregadores**, habilite o plano ou conceda acesso à loja. A escolha explícita da loja prevalece sobre o plano efetivo. A opção de herdar volta a usar o plano. A liberação do recurso conserva preços e vínculos de faturamento.
2. Em **Empresa → Funcionários**, cadastre um funcionário com a função **Motoboy / Entregador**, seus dados, limite e forma de remuneração. A foto usa uma URL HTTPS. O cadastro começa indisponível para receber corridas.
3. Em **Empresa → Integrações**, selecione a modalidade. Em **Entregadores → Configurações**, ajuste liberação, código local e prazo de atraso. O prazo começa na atribuição e vale 45 minutos se não for configurado.
4. O entregador entra pelo login habitual, acessa `/entregador` e ativa a disponibilidade. A liberação automática oferece a corrida aos elegíveis. O primeiro aceite válido reserva a vaga. O lojista também pode liberar manualmente, atribuir ou trocar o responsável até a retirada.
5. O entregador registra retirada, saída, chegada e entrega na ordem indicada. Para pedidos locais com código, o cliente consulta os seis dígitos no acompanhamento protegido e os informa no recebimento. Cinco erros bloqueiam novas tentativas por cinco minutos. Uma ocorrência avisa a loja sem avançar a entrega.
6. No financeiro, filtre período e entregador. Confira o extrato e pague pelo canal acordado com o entregador. Só depois registre a baixa. O botão de confirmação grava o responsável e o horário. Nenhum dinheiro é movimentado pelo Menu Flow.

O entregador só recebe endereço completo, telefone, cobrança e atalhos de navegação durante as próprias entregas ativas. Antes do aceite, a oferta inclui bairro, estabelecimento e repasse. O relatório do entregador fica limitado ao seu extrato. No celular, a instalação usa o manifesto da rota e o service worker existente. Aceites e transições exigem conexão.

## Auditoria da base

A base foi `main` em `8f2a2bc`, com a [PR 78 do Menu Flow](https://github.com/WarllesNoletoTech/Menu-Flow/pull/78). Também foi revisado o contrato da [PR 15 da Rappidex](https://github.com/WarllesNoletoTech/rappidex-express-main/pull/15).

- O backend NestJS já usava Mongoose, JWT, funções, permissões de funcionários, Socket.IO e rotinas de sincronização. O frontend Next.js já tinha painéis separados, tema, login, acompanhamento, OneSignal e PWA. A nova posição de funcionário utiliza esses serviços.
- Cardápio e IA passam pelo serviço de pedidos. O registro rápido usa o mesmo cálculo do checkout, com origem `POS` e chave de idempotência própria. As regras anteriores da taxa de desenvolvimento permanecem por origem. O formulário rápido não seleciona adicionais obrigatórios. O checkout continua validando esses produtos.
- O PDV iFood mantém uma coleção própria. Criar outra venda local alteraria contadores, impressão e faturamento. A corrida aponta para o registro de origem e mantém a separação entre a logística e o financeiro da plataforma.
- Nas lojas antigas, o indicador de integração nas configurações não bastava para provar responsabilidade logística. A ausência de `logisticsMode` preserva a verificação preexistente no aceite. O superadministrador vê essa condição separadamente. Novas lojas começam em `MANUAL`.
- Na execução prévia, o backend teve 2.306 testes aprovados e duas falhas de áudio do WhatsApp. A correção isolada evita repetir a leitura de um cabeçalho Ogg inválido e omite o motivo ausente no diagnóstico sanitizado. As recuperações de falhas transitórias e de tamanho divergente continuam ativas.

## Consistência e acesso

- Só pedidos `DELIVERY` elegíveis e prontos geram ofertas. Cada corrida utiliza o identificador do pedido de origem. Transações vinculam loja, versão da corrida, estado da venda, funcionário e vagas. Um aceite concorrente perde com conflito. Troca de modalidade preserva as atribuições e reavalia as demais. Ao perder o acesso ao recurso, novas ofertas próprias ficam bloqueadas.
- O backend consulta a posição e a versão da sessão. Para `EMPLOYEE/COURIER`, o acesso é restrito às ações próprias, perfil e notificações autorizadas. Os eventos de atualização usam salas do usuário e do lojista. O entregador não entra na sala geral de pedidos da loja.
- Detalhes do cliente e o código não são enviados nas ofertas. O código local só aparece no acompanhamento do cliente identificado ou de quem tem o link com token. Trate o link como confidencial. A autorização do ator e o estabelecimento são verificados novamente na API.
- As tarifas ficam congeladas na atribuição ao responsável efetivo. Valores são inteiros em centavos. Percentuais usam pontos-base e arredondamento ao centavo. Se faltar preço manual ou tarifa do bairro, a atribuição fica bloqueada. O valor pago pelo cliente e o repasse são independentes.
- A diária é lançada na primeira entrega elegível concluída pelo entregador no dia da loja. A modalidade mista soma a parcela de cada corrida. Uma corrida cancelada não gera repasse. Há uma chave única por corrida e outra por combinação de loja, entregador e dia. O PDF aceita até 5.000 lançamentos por consulta.
- Mudanças geram auditoria com ator, alvo, data, ação e estados. A fila persistente distribui alertas por usuário, com reserva temporária, reprocessamento e chave estável de envio. O navegador recarrega a visão autorizada. O aviso de chegada por WhatsApp usa o canal existente quando existe conversa válida na janela de atendimento.

## Fronteiras entre sistemas

### Rappidex

Uma falha, resposta ambígua ou tentativa anterior pendente mantém o pedido fora da fila própria. Se uma corrida local ainda estiver sem motoboy em `AGUARDANDO_LIBERACAO` ou `PENDENTE`, a troca inicia o cancelamento da corrida remota. A venda local é preservada. Apenas uma confirmação de cancelamento com o mesmo ID libera a reconciliação. Um webhook de cancelamento durante a troca não basta. O ID antigo permanece para descartar eventos atrasados. Se o parceiro atribuir antes de concluir a operação, a corrida continua com ele.

Para iFood com vínculo conhecido, exige-se o recibo `DESVINCULADO` com identidade correspondente. Sem vínculo conhecido, a consulta deve comprovar ausência de vínculo. Uma exceção explícita, descrita na configuração abaixo, atende instalações sem transporte Rappidex. Uma corrida local já desvinculada que volte a ser direcionada à Rappidex requer revisão manual, pois a criação com a chave original pode retornar o registro remoto cancelado.

### iFood

Só entram pedidos reais de entrega pelo estabelecimento, com autorização PDV vigente, aceite e pedido pronto registrados no Menu Flow e evento `READY_TO_PICKUP`. Entrega iFood, retirada, homologação, endereço ausente e exigência identificada de código externo impedem a oferta. O sinal oficial de teste e a lista de merchants de homologação são independentes.

O PDV existente envia confirmação, preparo, pronto, despacho e solicitação de cancelamento. A retirada efetiva dispara o despacho. O recebimento de HTTP 2xx registra o envio do comando. A saída aguarda o evento de despacho ou conclusão. Se faltar confirmação, consulte o Gestor antes de reenviar. O término informado pelo entregador pode ficar em `VERIFYING` até `CONCLUDED`. Só a combinação da entrega local com a confirmação oficial libera o repasse. Webhook e polling continuam usando o processamento de eventos do PDV.

**Pendência antes de publicar** — O portal [iFood Developer](https://developer.ifood.com.br/pt-BR/docs/) e a referência de pedidos retornaram HTTP 403 neste ambiente. Nenhuma rota externa nova foi presumida. Ainda é preciso conferir os escopos do aplicativo, os campos de endereço, cobrança e sinalização de código e o contrato oficial atualizado. A validação do código externo e o comando ativo de conclusão, se suportados, continuam pendentes. Pedidos identificados com código externo ficam no Gestor iFood. O código local não atende a essa exigência.

## Dados e variáveis de ambiente

| Registro | Alteração |
| --- | --- |
| Restaurantes, configurações e planos | Modalidade, disponibilidade, limites de tempo, revisão da configuração e compatibilidade com `rappidexEnabled`. |
| Funcionários | Posição `COURIER`, perfil, disponibilidade e vagas ocupadas. |
| `orders` e `ifoodorders` | Etapa e fila de reconciliação. Pedidos locais têm código opcional e metadados de desvinculação. No iFood, há uma projeção de destino e informação de responsabilidade. |
| `courier_jobs` | Estado com versão, referências, tarifa, prazos e horários da corrida. |
| `courier_earnings` | Lançamentos com chave única, valor, responsável e baixa. |
| `courier_events` | Auditoria e fila de notificações com destinatários e controle de tentativas. |

A nova variável opcional de backend `IFOOD_STANDALONE_MERCHANT_IDS` aceita UUIDs de merchants iFood separados por vírgulas. Deixe-a vazia por padrão. Só inclua lojas verificadas como independentes da Rappidex em instalações que não usam esse transporte. Ela só vale para o primeiro evento `PLACED` de um pedido real de loja em `OWN`, sem URL nem segredo do transporte. Uma queda de rede, credenciais parciais ou uma mudança de configuração posterior não autorizam transferências. Nunca use a lista para contornar falhas de comunicação.

Preserve `MONGODB_URI`, `JWT_SECRET`, `NEXT_PUBLIC_API_URL` e a configuração atual de WhatsApp e OneSignal. Confira `RAPPIDEX_API_URL`, `RAPPIDEX_INTEGRATION_SECRET`, `IFOOD_PDV_ENABLED`, `IFOOD_CLIENT_ID`, `IFOOD_CLIENT_SECRET`, `IFOOD_EVENT_MODE`, a assinatura do webhook quando aplicável e `IFOOD_HOMOLOGATION_MERCHANT_IDS`. Guarde os segredos exclusivamente no backend.

## Validação realizada

Ambiente local com Node 22.24.0 e MongoDB Community 8.0.5 em replica set descartável. Para reproduzir a partir da raiz, aponte `MONGOD_BINARY` para o executável local do MongoDB.

```sh
npm ci
npm run build
npm run lint
MONGOD_BINARY=/caminho/absoluto/mongod node scripts/phase1/with-local-mongo.cjs npm run test:ia360
```

| Verificação | Resultado |
| --- | --- |
| Builds e checagem TypeScript | Next.js com 61 páginas, NestJS e `tsc --noEmit` dos dois projetos aprovados. |
| Suíte completa | 2.316 testes do backend, 111 do frontend e 88 offline. Total de 2.515 aprovados, zero falhas e zero ignorados. |
| API local com JWT e MongoDB | Cadastro e login, restrição de perfis, lojas simultâneas, dados antes do aceite, dois aceites concorrentes, limite em corridas distintas, troca de entregador, liberação, cancelamento, etapas, código, ocorrências, atraso, baixa concorrente, diárias, tarifas, relatórios e planos. |
| Origem e integrações | Checkout web e manual pela API, IA pelo serviço de pedidos, exclusão de retirada, estados persistidos do iFood, bloqueios de homologação, logística externa e códigos, confirmação de despacho e conclusão, reprocessamento, falhas e eventos fora de ordem da Rappidex em ambiente controlado. |
| Chromium local | Login e redirecionamento, painéis de loja e administração, sete telas do entregador em 320, 390, 768 e 1.440 px sem estouro horizontal. Aceite, retirada, saída, chegada, conclusão com código e PDF com R$ 35,00 de diária e R$ 6,00 por corrida. |
| PWA | Manifesto dedicado, rota inicial e service worker conferidos. O Chromium não informou impedimentos de instalação em perfil persistente. |
| Migração | Uma leitura e duas aplicações sucessivas em banco de teste, mantendo as contagens de lojas antigas e pedidos ativos. |

O teste de IA começou no serviço interno. A suíte de regressão usa cenários controlados dos provedores. Os testes adicionais de iFood trabalham com estados gravados, sem fabricar confirmações HTTP. Permanecem pendentes homologação real de iFood e Rappidex, recebimento de mensagens no WhatsApp e OneSignal e instalação em dispositivos físicos. A validação local não mede capacidade de produção.

## Publicação após revisão e homologação

1. Valide o contrato iFood e as permissões do aplicativo. Confira se a instalação Rappidex inclui o comportamento da PR 15 e o cancelamento condicional por ID de entrega. Revise os dados necessários e as políticas de retenção de endereço, telefone, Pix e auditoria.
2. Faça backup. Verifique que o MongoDB suporta transações e que a credencial tem permissão para criar índices. Execute os comandos em homologação antes de uma publicação autorizada. Com a versão compilada e `MONGODB_URI` apontando para o ambiente correto, examine a contagem e só então aplique.

   ```sh
   node Menu-Flow-backend/dist/scripts/migrate-couriers.js
   node Menu-Flow-backend/dist/scripts/migrate-couriers.js --apply
   ```

   A execução padrão confere a topologia e chaves duplicadas. A aplicação cria índices esparsos das filas e índice único de lançamentos. O módulo cria índices das coleções novas na inicialização. Não há exclusão, recálculo de vendas nem migração automática de modalidade.
3. Atualize todas as instâncias de API e os processos de fila antes de ativar o recurso. Publique o frontend compatível sob HTTPS. Verifique a atualização do service worker. Evite misturar versões de trabalhadores no mesmo banco.
4. Habilite uma loja piloto e confira a fila própria, o acompanhamento, a entrega e o extrato. Verifique outra loja na Rappidex. Valide o isolamento de testes do iFood, a assinatura e a reentrega de eventos, uma interrupção de rede e o recebimento de notificações reais em ambiente autorizado.
5. Monitore divergências de responsabilidade, despachos aguardando evento, idade das filas, erros de sincronização e duplicações. Verifique cobranças e baixas antes de ampliar o piloto.

Para interromper o piloto, passe a loja para manual e remova a autorização do módulo. Conclua as corridas já atribuídas e resolva operações remotas pendentes antes de desligar os processos ou reverter a versão. Preserve o histórico e os índices. Uma reversão de código não desfaz ações confirmadas por parceiros.
