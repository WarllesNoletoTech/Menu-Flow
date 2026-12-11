# Menu Flow — endereço principal, rolagem, responsividade e aprendizado em observação

**Data:** 11/12/2026, referência de calendário America/Sao_Paulo.

## Resultado da atualização

O checkout passa a selecionar e preencher automaticamente o endereço principal da conta. Foi corrigida a disputa entre dois bloqueios de rolagem que podia deixar o cardápio sem scroll após fechar um modal. O mesmo controle foi integrado aos diálogos e ao menu lateral dos painéis. A revisão também trata teclado móvel, navegação do suporte, atualização de pedidos e controles em telas estreitas.

O aprendizado solicitado anteriormente foi preparado em uma área separada, **em modo de observação**. Ele reúne sinais dos atendimentos e propõe conhecimentos objetivos para revisão e simulação. Nenhum conhecimento novo é aplicado automaticamente às respostas dos clientes nesta versão. Não há treinamento de pesos, fine-tuning ou chamada adicional a um provedor de IA por esse módulo.

A entrega é um ZIP completo, baseado na versão anterior com conta obrigatória, endereço salvo e confirmação do pedido no site. Ela preserva essas alterações e as correções anteriores da IA. Não foi publicado código no Heroku nem na Vercel durante este trabalho.

## 1. Endereço principal preenchido

### Defeito confirmado

O checkout consultava `/customer/me` e montava a lista dos endereços, mas não aplicava o endereço principal aos campos. Por isso, mesmo com um endereço disponível, a seleção inicial permanecia em “Usar outro endereço”.

### Comportamento entregue

- Ao abrir a finalização com a conta conectada, o principal é selecionado e preenchido quando o perfil é recebido.
- Ao entrar na conta dentro do checkout, ocorre o mesmo preenchimento, preservando a sacola.
- São recuperados CEP, rua, número, bairro, complemento e referência. A área de entrega correspondente é selecionada.
- O principal tem preferência mesmo quando não é o primeiro item da lista. Em contas antigas sem marcação de principal, usa-se o primeiro endereço salvo.
- O endereço principal aparece identificado na lista. A opção de usar outro endereço continua disponível.
- Digitação, mudança de bairro ou escolha manual de outro endereço não são sobrescritas quando uma consulta atrasada termina.
- Reautenticar na mesma conta preserva o rascunho. Trocar de conta descarta os dados da conta anterior e permite aplicar o endereço da nova conta.
- Se o endereço principal estiver fora da área atendida, o formulário explica isso e permite escolher outro. Não troca silenciosamente o destino por um endereço secundário.
- Contas sem endereço salvo continuam preenchendo o primeiro endereço. O salvamento no pedido de entrega, implementado na versão anterior, permanece.

O cliente pode gerenciar o principal em **Minha conta → Meus endereços**, na página `/cliente/enderecos`. Também foi corrigido o texto antigo da sacola que ainda dizia que era possível pedir sem criar conta.

## 2. Rolagem e modais

### Causa do bloqueio

O componente do cardápio e o modal modificavam `document.body.style.overflow` separadamente. Um deles podia guardar `hidden`, já aplicado pelo outro, e restaurar esse mesmo valor ao fechar. O resultado era uma página sem rolagem mesmo depois de o diálogo desaparecer.

Havia ainda um tratamento global de Escape além do tratamento nativo do diálogo. Isso permitia fechar mais de um estado de interface de uma vez.

### Correção

Foi criado um controle compartilhado, com contagem de sobreposições abertas. A rolagem é liberada somente quando a última termina. A liberação é idempotente e restaura o estilo original. O ciclo cobre fechamento normal, Escape, fechamento nativo, desmontagem ao navegar e reabertura do diálogo.

O controle foi aplicado ao cardápio, à finalização, aos diálogos compartilhados de gestão e à navegação lateral móvel. Um diálogo acima da navegação lateral passa a controlar foco e Escape.

Também foi corrigido o fechamento por clique: clicar ou arrastar a barra de rolagem do modal não é tratado como clique fora dele. O fechamento pelo fundo exige iniciar e terminar a interação fora do retângulo do diálogo.

## 3. Revisão da interface e responsividade

O inventário contém **56 páginas e 50 componentes**. As **46 páginas dos painéis** — 16 de administração, 21 do lojista, cinco do funcionário e quatro do cliente — usam a estrutura compartilhada revisada. Os dois componentes que declaram diálogos nativos são usados por 18 arquivos de interface. As duas origens de tabelas HTML possuem regiões de rolagem horizontal.

Esses números descrevem o alcance da revisão do código, não a execução visual de cada estado em todos os dispositivos.

| Área | Ajuste ou verificação |
| --- | --- |
| Cardápio e finalização | Endereço principal automático, restauração de scroll, controle de fechamento, largura mínima e rolagem vertical do modal. |
| Diálogos de gestão | Mesmo ciclo de abertura/fechamento e proteção do clique na barra de rolagem. |
| Teclado móvel | Altura e deslocamento da área visível são usados para manter os diálogos acima da região coberta pelo teclado. Não há deslocamento duplicado quando o navegador já reduz a área do layout. |
| Telas baixas | Rodapés de diálogo deixam de ficar fixos em uma área visível pequena, permitindo rolar até os controles. |
| Zoom | Ampliação por gesto não recebe os ajustes calculados para o teclado, preservando a ampliação do usuário. |
| Navegação dos painéis | Bloqueio compartilhado, foco do diálogo preservado e espaço inferior seguro na barra lateral. |
| Acompanhamento do pedido | Falha temporária de atualização mantém os últimos dados confirmados e mostra aviso. Evita substituir toda a página por um erro e perder a posição de leitura. |
| Histórico do cliente | Mantém cartões e filtros durante falhas temporárias; consultas simultâneas são agrupadas e canceladas quando o recurso muda. |
| Suporte | Em telas estreitas, alterna lista e detalhe do chamado, com volta à lista e recuperação do foco. O detalhe não fica depois de dezenas de chamados fora da região visível. |
| Mesas, impressora e caixa | Consultas periódicas evitam sobreposição e pausam com a aba oculta; ações permitem quebra de linha e o QR mantém proporção quadrada. |
| Estoque | Botões de movimentação, custo e histórico podem quebrar linha em telas estreitas. |
| Pedidos, catálogo, WhatsApp, financeiro e administração | Revisados os grids por largura, conteúdo longo, ações flexíveis, tabelas e uso dos componentes compartilhados. Mantidas estruturas que já tratavam esses casos. |

O detalhamento por área está em `docs/endereco-aprendizado/INVENTARIO-INTERFACES.md`. O inventário das rotas está em `docs/endereco-aprendizado/frontend-routes.json`.

### Atualizações de dados

Uma falha transitória de rede ou resposta 5xx não apaga o último pedido confirmado da tela. O aviso deixa claro que a atualização falhou. Respostas 401, 403 e 404 do acompanhamento continuam removendo os detalhes, pois podem indicar perda de acesso ou indisponibilidade do pedido.

O agrupamento de atualizações evita várias requisições simultâneas para o mesmo recurso. Um evento novo durante uma consulta pode agendar uma consulta posterior, sem perder a atualização nem iniciar uma fila ilimitada. Operações de pedido, pagamento, impressão e integração não foram substituídas por esses controles de interface.

## 4. Aprendizado em observação

### O que foi acrescentado

O painel **WhatsApp → Inteligência artificial → Aprendizado** permite consultar sinais recorrentes, revisar propostas de conhecimento, editar uma resposta objetiva, aprovar para testes, rejeitar e consultar a base aprovada em uma simulação isolada. O superadministrador também pode revisar uma loja pela área administrativa correspondente.

A coleta automática lê mensagens já registradas. Não faz parte da chamada que responde ao cliente. Aprovar um conhecimento significa aprová-lo para a base de testes; não modifica o prompt, a fila, o carrinho ou as respostas do atendimento atual.

### Limites da primeira versão

Os exemplos aceitos são respostas simples de sim/não sobre cinco assuntos: estacionamento, Wi-Fi, animais de estimação, acessibilidade e reservas de mesa. A pergunta e a resposta precisam ser reconhecidas sem condições que mudem o significado. Por exemplo, uma resposta restrita à varanda não é transformada em aceitação geral de animais.

A base guarda uma formulação objetiva padronizada, não o texto livre original. Dados pessoais, endereços, senhas, links, preços, pagamentos, horários, estoque, situação de pedidos e instruções arbitrárias não são incorporados. Sinais de atendimento são registrados como códigos conhecidos.

Esse mecanismo **não aprende livremente qualquer frase**, não corrige erros de programação e não treina um modelo próprio. A aplicação de conhecimento novo ao atendimento real deverá ser uma etapa posterior, após revisão e validação, respeitando o pedido de preservar o funcionamento atual.

### Execução e isolamento

- Rodada automática a cada cinco minutos; a primeira não é executada no caminho de inicialização do servidor.
- Até dez lojas por rodada, com alternância; até 12 mensagens por lote.
- Prazo cooperativo de 14 segundos por análise, limites nas consultas e no commit. O prazo cooperativo não equivale a uma garantia de latência em produção.
- Trava por loja, cursor persistente, deduplicação e gravação transacional no MongoDB.
- Retenção de 30 dias para exemplos e eventos. Consultas filtram expiração sem depender da limpeza eventual do banco.
- Identidade da loja obtida da sessão do lojista. Acesso entre lojas é restrito ao superadministrador.
- Revisão por versão para impedir que uma edição antiga sobrescreva outra.
- Esquecimento e recusa de memória são respeitados na coleta e na consulta da base.
- Respostas aprovadas contraditórias geram aviso no simulador; não há escolha arbitrária.

`WHATSAPP_AI_LEARNING_ENABLED=false` pausa a coleta automática. A revisão e a análise manual continuam disponíveis para uma loja com IA autorizada. Essa configuração não ativa conhecimento novo no atendimento.

## 5. Validação executada

| Verificação | Resultado |
| --- | --- |
| Tipos do frontend e backend | Aprovados |
| Build de produção Next.js | Aprovado |
| Build NestJS | Aprovado, executado pela suíte do backend |
| Suíte backend | 2224 testes aprovados |
| Suíte frontend | 102 testes aprovados |
| Regressões offline e harness de IA | 88 testes aprovados |
| **Total da suíte executada** | **2414 aprovados; zero falhas; zero ignorados** |
| Acréscimo em relação à base anterior | 71 testes |
| Revisão e compilação das interfaces | 56 páginas inventariadas |
| Navegador real e produção | Não executados; limites descritos abaixo |

A suíte foi executada com Node.js 22.24.0 e MongoDB 7.0.16 em replica set local descartável. Foram testadas as rotas HTTP reais, autenticação JWT e transações; os provedores de WhatsApp, IA, notificações, impressão e entregas reais não foram acionados.

Os testes acrescentados cobrem seleção do principal, rascunhos e troca de conta; bloqueio de rolagem compartilhado, fechamento e reabertura de diálogos; geometria do teclado; agrupamento e cancelamento de atualizações; revisão de conhecimento, privacidade, deduplicação, permissões e isolamento por loja.

No módulo de aprendizado, o teste de integração compara o estado completo de **mensagens, conversas e pedidos antes e depois** de analisar, revisar e simular: esses registros operacionais ficam inalterados. A comparação de hashes confirma que dez arquivos críticos, incluindo os serviços do atendimento, provedor, prompt, personalização, adaptação, controlador existente, confirmação de pedidos e lockfile, permanecem idênticos à base anterior.

### Limitação visual

Não foi possível executar validação em navegador real: o ambiente local não possui o executável Chromium, e o navegador remoto não conseguiu acessar o servidor local. A tentativa remota foi encerrada ao encontrar esse limite. Não foram produzidas capturas falsas nem contados cenários de navegador como aprovados.

Assim, há evidência de revisão do código, testes de comportamento, HTTP/MongoDB, tipos e builds. Não há alegação de aprovação visual de todos os dispositivos ou de todas as telas em produção. A latência real de Heroku, MongoDB e WhatsApp também não foi medida nesta entrega.

## 6. Publicação e conferência

1. Use as duas pastas do ZIP completo sobre a base já publicada, preservando as configurações do ambiente.
2. Publique o backend no Heroku. O módulo de observação usa o MongoDB existente e coleções próprias; não exige uma nova chave de IA. O banco em replica set já é requisito das transações do sistema.
3. Publique o frontend na Vercel. O preenchimento automático, a correção de scroll e os ajustes de interface estão nessa parte.
4. Entre com uma conta de cliente que já tenha endereço salvo. Abra a finalização e confira o principal e os campos preenchidos. Escolha outro endereço e verifique que sua escolha permanece.
5. Abra e feche produto, sacola e checkout; depois role o cardápio. Em celular, confira o formulário com o teclado aberto e os controles de confirmação.
6. Confira navegação lateral, diálogo de gestão, suporte e acompanhamento. Acesse o painel de aprendizado e observe que as aprovações são identificadas como próprias para testes.

Não é necessário apagar clientes, endereços ou pedidos. Não foi executada migração destrutiva. O novo índice de mensagens e os índices das novas coleções seguem a inicialização dos modelos do projeto.

Se for necessário retornar à versão anterior, republique a versão anterior do código. Os endereços e pedidos existentes continuam no mesmo formato. As coleções de aprendizado são independentes e não são lidas pelo atendimento anterior.

## Arquivos de conferência no pacote

- Este relatório e o inventário de interfaces.
- `ARQUIVOS-ENDERECO-RESPONSIVIDADE.txt`: arquivos alterados e acrescentados em relação à base anterior.
- `MANIFESTO-SHA256.txt`: hashes dos arquivos distribuídos.
- `docs/endereco-aprendizado/RESULTADOS.json`: resultados consolidados e limites da validação.
- `docs/endereco-aprendizado/ALTERACOES-CODIGO.diff`: diferenças do código.
- Logs de testes, tipos e builds e comparação dos arquivos críticos preservados.
