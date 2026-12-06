# Menu Flow 2.0 — checklist de rotas

O inventário cobre as 48 páginas em `Menu-Flow-frontend/app`. O grupo `(public)` organiza arquivos e fica fora da URL. Todas as rotas constaram na compilação de produção do Next.js. A coluna de validação registra a cobertura adicional por rota. Os testes com gravações usaram bases isoladas e credenciais de teste.

**Reformulação direta** indica mudanças na organização ou no conteúdo visual da própria página. **Compartilhada** indica ganhos na tela por um componente ou layout reutilizado. **Redirecionamento** indica o encaminhamento para a experiência vigente. Uma tela verificada no navegador pode ter ações listadas na coluna de funcionalidades que ficaram fora do cenário executado.

## Portal, autenticação e jornada pública

| Rota | Funcionalidade preservada | Reformulação | Validação adicional |
| --- | --- | --- | --- |
| `/` | Portal com banners, escolha persistida de cidade, busca, segmento, lojas abertas, paginação e acesso à conta de cliente | **Direta.** Landing comercial com identidade oficial, demonstração sem métricas fictícias, diretório integrado, preços do plano padrão vigente, FAQ e contato | Chromium com API de teste nas sete larguras. Navegação móvel, preço retornado pela API, filtro de cidade, busca e estado vazio. Endpoint de preço também verificado com NestJS e MongoDB isolado |
| `/login` | Login operacional, sessão por perfil, destino autorizado e encaminhamento do lojista para pedidos | **Direta e compartilhada.** Formulário com feedback e moldura de autenticação comum | Chromium com API de teste nas sete larguras. Senha visível e oculta, credencial inválida e destino administrativo após login. Login também usado nos cenários com API real |
| `/cliente/login` | Entrada e cadastro, retorno à rota solicitada e sessão de cliente independente da sessão operacional | **Direta e compartilhada.** Formulários com rótulos, feedback e alternância de cadastro na nova moldura | Chromium com API de teste nas sete larguras. Cadastro com os quatro campos esperados e sessões coexistentes. Login e retorno também verificados com API real |
| `/[slug]` | Identidade e banners da loja, horários, produtos, pesquisa, categorias, montagem e adicionais, sacola, entrega e retirada, pagamento, troco, cotação e confirmação | **Direta.** Vitrine, cartões de produtos, personalização, sacola e etapas de checkout | Chromium com API real nas sete larguras. Taxa na sacola, checkout sem overflow, conflito de preço sem criação indevida e nova confirmação com valores persistidos |
| `/[slug]/login` | Link legado encaminha para `/cliente/login` com o cardápio como `returnTo` | **Redirecionamento preservado.** A tela de destino usa o novo login | Chromium confirmou destino e `returnTo` do estabelecimento |
| `/acompanhar/[orderNumber]` | Acompanhamento por código e token, atualizações, recibo e contato por WhatsApp quando disponível | **Direta.** Estado do pedido, linha do tempo, resumo, retirada ou entrega e ações de comprovante | Chromium com API real verificou atualização, taxa e total registrados e recibo público |
| `/politica-de-privacidade` | Texto e contato para privacidade | **Compartilhada.** Layout legal com navegação documental, hierarquia de leitura e nova marca | Chromium nas sete larguras, com conteúdo e título preservados |
| `/termos-de-uso` | Termos, condições de uso e contato | **Compartilhada.** Layout legal com navegação documental e nova marca | Chromium nas sete larguras, com conteúdo e título preservados |
| `/exclusao-de-dados` | Instruções, canal de solicitação e processo descrito para exclusão | **Compartilhada.** Layout legal com navegação documental e nova marca | Chromium nas sete larguras, com conteúdo e título preservados. A solicitação externa ficou fora do teste |

## Administração geral

| Rota | Funcionalidade preservada | Reformulação | Validação adicional |
| --- | --- | --- | --- |
| `/admin` | Visão geral do administrador e navegação para gestão | **Direta.** Painel com recortes de período e localização, indicadores, comparativos, gráficos e distinção entre faturamento, receita e valores a receber | Chromium com API real. Sete larguras, período sem pedidos, filtro por cidade e persistência do tema. Métricas verificadas com dados da base de teste |
| `/admin/banners` | Cadastro, edição, publicação, despublicação e exclusão de banners de desktop e celular com destino opcional | **Direta.** Biblioteca com busca, estados, prévia e diálogos | Chromium com API real em 360 px. Criar, editar, despublicar e excluir, com validação de destino |
| `/admin/cobrancas` | Encaminhamento para `/admin/cobrancas/mensalidades` | **Redirecionamento preservado.** Navegação financeira compartilhada no destino | Compilação do endereço e teste no navegador da tela de destino. O encaminhamento isolado ficou fora do teste |
| `/admin/cobrancas/mensalidades` | Competência e situação, geração manual, dados PIX, ações permitidas e comprovantes | **Direta.** Indicadores financeiros, distribuição por situação, histórico, filtros e diálogos | Chromium com API real. Competência, mensalidade paga e gráfico. Consulta e download de comprovante também verificados nas telas financeiras |
| `/admin/cobrancas/planos` | Modelos, faixas por faturamento, edição, situação, vigência e histórico | **Direta.** Modelo vigente em destaque, formulário organizado por faixas e histórico | Chromium com API real. Modelo padrão e faixas renderizados. O teste não gravou alterações nas regras |
| `/admin/conta` | Perfil e ações de conta já autorizadas | **Compartilhada.** `AccountPage`, campos, painéis e navegação do administrador | Compilação. A edição de conta nesta rota ficou fora do cenário de navegador |
| `/admin/integracoes` | Consulta de status e obtenção dos identificadores de vínculo de lojas na Rappidex | **Direta.** Resumo de status, indicadores de entregas, histórico e lista filtrável para copiar IDs | Chromium com API real. Indicadores, resultados e presença da ação Copiar ID. Envios externos não executados |
| `/admin/notificacoes` | Preferências e dispositivos registrados | **Direta e compartilhada.** Cabeçalho, preferências por evento e painel de dispositivos | Chromium com API real. Estado de dispositivos e alteração de preferência persistida. Sem disparo externo |
| `/admin/pedidos` | Filas, pesquisa, status, paginação, filtros por localização e período e ações já autorizadas | **Direta e compartilhada.** Novo cabeçalho, cartões, contadores, filtros e linha do tempo por `OrdersList` | Chromium com API real. Contadores, histórico por data, pesquisa no resultado carregado e layout |
| `/admin/restaurantes` | Cadastro de lojas e responsáveis, busca, filtros, edição, bloqueio e gestão de usuários vinculados | **Direta.** Diretório, indicadores, tendências de cadastro e distribuição por cidade e segmento, menu de ações e formulários | Chromium com API real. Lista, menu de ações, entrada na gestão individual e verificação responsiva. O cenário não executou todas as mutações administrativas |
| `/admin/restaurantes/[id]` | Perfil da loja, recebimento, modalidades, entrega, pagamento, taxa e IA, horários e catálogo | **Direta e compartilhada.** Abas Visão geral, Configurações, Horários e Cardápio, com painéis, controles e formulários comuns | Chromium com API real. Visão, switches, taxa e IA, editor de horários e editor de catálogo. Não cobriu todas as gravações |
| `/admin/taxa-de-desenvolvimento` | Valor global, histórico de alteração, taxas gravadas nos pedidos e configuração individual pela gestão das lojas | **Direta.** Indicadores, período, detalhamento por estabelecimento e semana, e estado de indisponibilidade de repasses | Chromium com API real. Valores persistidos, tabela e seção de repasses em desktop e celular. Sem liquidação externa |
| `/admin/tipos-estabelecimento` | Cadastro e manutenção de tipos e relação com os estabelecimentos | **Direta.** Indicadores, distribuição por tipo, pesquisa e diálogos | Chromium com API real. Criação, desativação e exclusão de um tipo de teste |
| `/admin/usuarios` | Busca, filtro, dados cadastrais, acesso e redefinição administrativa de senha | **Direta.** Lista responsiva, indicadores, detalhes e diálogos de edição | Chromium com API real. Busca, abertura dos detalhes, edição e contenção em 360 px. Redefinição não exercitada |
| `/admin/whatsapp` | Gestão de credenciais e vinculação por loja, status e configuração manual existente | **Direta.** Seletor de lojas, estado de conexão, credenciais protegidas e gráficos de atividade | Chromium com API real. Atividade e formulário de conexão. Credenciais e webhooks de produção não usados |

## Área do cliente

| Rota | Funcionalidade preservada | Reformulação | Validação adicional |
| --- | --- | --- | --- |
| `/cliente` | Acesso autenticado a pedidos, endereços, conta e descoberta | **Direta.** Visão geral com atalhos e novo layout do cliente | Chromium com API real. Proteção da área, retorno após login e acesso pelo perfil de teste |
| `/cliente/conta` | Consulta e edição do perfil de cliente | **Direta e compartilhada.** Página com formulário de conta comum e tokens de tema | Chromium com API real. Edição de perfil e contraste no tema escuro persistido |
| `/cliente/enderecos` | Cadastro, edição, exclusão e reutilização de endereços | **Direta.** Cartões, formulário, confirmação de exclusão e estados de retorno | Chromium com API real. Criação, edição e exclusão de endereço |
| `/cliente/pedidos` | Histórico, estados, acesso ao acompanhamento e ações permitidas | **Direta.** Cartões, busca, filtros por situação e resumo de pedidos | Chromium com API real. Histórico e renderização no tema escuro persistido |

## Área do lojista

| Rota | Funcionalidade preservada | Reformulação | Validação adicional |
| --- | --- | --- | --- |
| `/empresa` | Visão da loja autenticada, fila, pedidos recentes e atalhos operacionais | **Direta.** Análises, filtros de período, comparativos equivalentes, gráficos selecionáveis e fila ao vivo | Chromium com API real. Indicadores e fila, temas, larguras solicitadas e alternância de análises de vendas |
| `/empresa/assinatura` | Faixa vigente, mensalidades, informações para pagamento e comprovantes | **Direta.** Resumo da assinatura, tabela por competência e diálogo da cobrança | Chromium com API real. Consulta de mensalidade, diálogo e download do PDF. Sem pagamento externo |
| `/empresa/cardapio` | Produtos, categorias, disponibilidade, promoções, adicionais, modelos, montagem e importação | **Direta e compartilhada.** `CatalogManager` com indicadores, desempenho, abas e diálogos | Chromium com API real. Criação de produto persistida, seletor de arquivo disponível, abas de categorias e desempenho. Importação completa ficou fora do teste |
| `/empresa/categorias` | Entrada de categorias leva a `/empresa/cardapio?tab=categories` | **Redirecionamento.** A aba preserva as ações do catálogo compartilhado | Compilação do endereço e aba Categorias aberta no navegador pelo catálogo. O encaminhamento isolado ficou fora do teste |
| `/empresa/configuracoes` | Pedidos, retirada, entrega, salão, mínimo, meios de pagamento e leitura de taxa e IA | **Direta.** Painéis de recebimento, meios de pagamento, taxa e cobertura | Chromium com API real. Alteração de Pix gravada e visualização responsiva. Demais meios e regras de entrega não foram todos alterados no teste |
| `/empresa/conta` | Perfil do lojista e ações de conta já autorizadas | **Direta e compartilhada.** Formulário e painéis padronizados | Chromium com API real. Abertura e renderização da conta. Edição deste perfil não exercitada |
| `/empresa/dados` | Dados públicos, contato, endereço, retirada, logomarca e banners da loja | **Direta.** Seções de leitura e edição organizadas, prévia de mídias e link ao cardápio | Chromium com API real. Abertura e renderização. Troca de mídia não exercitada |
| `/empresa/faturamento` | Períodos, métricas financeiras da loja, vendas, pagamentos, relatórios e exportações | **Direta.** Indicadores, gráficos, filtros, detalhe financeiro e navegação entre visões | Chromium com API real. Faturamento e taxa no período, seção Pagamentos e download de CSV, em 390 e 1440 px. PDFs financeiros validados separadamente |
| `/empresa/funcionarios` | Lista, busca, cadastro, edição, funções, permissões e exclusão autorizada | **Direta.** Indicadores, gráfico por função, tabela e diálogos de equipe | Chromium com API real. Abertura da equipe. Cadastro, edição de permissões e exclusão não executados nesse cenário |
| `/empresa/horarios` | Consulta e edição da agenda semanal e dos períodos de atendimento | **Compartilhada.** Editor semanal `BusinessHoursEditor` com novos controles e feedback | Chromium com API real. Dia alterado, salvo e conferido na persistência |
| `/empresa/instalar-app` | Instalação do PWA da loja e instruções por dispositivo | **Direta e compartilhada.** Nova marca, instruções e controle de instalação | Chromium com API real abriu a tela. Manifesto e ativação do service worker verificados separadamente. Não houve instalação em aparelho físico |
| `/empresa/mesas` | Mesas, comandas, produção por setor, atendimentos, caixa e ações conforme permissões | **Compartilhada.** `TablesWorkspace` com indicadores, cartões de mesa, filas e diálogos | Compilação. API operacional e isolamento verificados com dados de teste. Navegação e ações no navegador não confirmadas nesta rota |
| `/empresa/notificacoes` | Preferências de alertas de eventos do estabelecimento | **Direta e compartilhada.** Página padronizada e controles por evento | Chromium com API real. Abertura e renderização. Sem disparo externo |
| `/empresa/pedidos` | Aceitação, preparo, conclusão, cancelamentos, filtros e comprovantes | **Direta e compartilhada.** Cabeçalho, contadores, cartões, timeline e ações de `OrdersList` | Chromium com API real. Filas e filtros, fluxo de aceitação até conclusão, histórico persistido e alternativa de recibo no navegador |
| `/empresa/whatsapp` | Caixa de entrada, conversas e personalização das respostas configuradas | **Direta.** Resumo, lista de conversas e organização das ações de atendimento | Chromium com API real. Abertura da caixa de entrada. Envio externo e resposta de IA não executados |

## Área da equipe

| Rota | Funcionalidade preservada | Reformulação | Validação adicional |
| --- | --- | --- | --- |
| `/funcionario` | Entrada por função e atalhos para pedidos e conta | **Direta e redirecionamento condicional.** Perfis com acesso operacional seguem para `/funcionario/mesas`, com página de atalhos para os demais | Compilação. A rota inicial por função ficou fora dos cenários de navegador concluídos |
| `/funcionario/conta` | Perfil do funcionário e ações de conta já autorizadas | **Compartilhada.** `AccountPage`, formulário e novo layout da equipe | Compilação. Edição nesta rota não exercitada |
| `/funcionario/instalar-app` | Instalação do PWA Garçom e instruções por dispositivo | **Direta e compartilhada.** Nova marca, controle de instalação e instruções | Compilação. Manifesto e ícones verificados separadamente. Instalação nessa tela em aparelho físico não exercitada |
| `/funcionario/mesas` | Operação de garçom, cozinha, bar e caixa, com visibilidade por perfil e permissões | **Compartilhada.** `TablesWorkspace` com mapa de mesas, indicadores, painéis de produção e caixa | API com dados reais de teste passou para abertura de mesa, inclusão e entrega de pedido, pedido de conta, finalização na cozinha, recebimento, fechamento, saldo e isolamento. Chromium confirmou entrada e setor dos perfis de garçom, cozinha, bar e caixa, além da navegação móvel do garçom |
| `/funcionario/pedidos` | Acesso aos pedidos da loja vinculada e filtros conforme permissões | **Direta e compartilhada.** Cabeçalho e cartões de `OrdersList` | Chromium com API real. Abertura da lista e filtro de situação nos resultados carregados |

## Fluxos sem rota própria e limites de validação

- Cozinha, bar, caixa e garçom operam em abas e controles de `/funcionario/mesas` e `/empresa/mesas`. O autoatendimento existente compõe a jornada do cardápio e do checkout. O inventário não cria endereços para esses fluxos.
- A rota `/admin/integracoes` cobre o Rappidex. O inventário não encontrou telas autônomas de iFood, recuperação pública de senha ou conversas com integração de IA. O atendimento convencional de WhatsApp e o controle administrativo de IA existente ficam nas rotas descritas acima.
- Os testes de PWA conferiram identificadores, endereços iniciais, escopos, dimensões dos ícones e ativação do service worker. Os resultados não equivalem à instalação nativa em cada sistema operacional.
- Os testes de navegador e API usaram ambientes isolados. Disparos externos, impressão em equipamento físico e repasses reais ficaram fora da validação.
