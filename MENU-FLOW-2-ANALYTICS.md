# Indicadores administrativos do Menu Flow 2.0

Os endpoints de análise são de leitura e exigem uma sessão ativa com o papel `SUPER_ADMIN`. O painel envia datas de calendário inclusivas e permite filtrar estado, cidade e estabelecimento. O intervalo tem até 366 dias. Os comparativos usam o intervalo imediatamente anterior com a mesma quantidade de dias. Os atalhos semanais seguem terça a segunda, com a semana atual exibida até hoje. Datas de todos os gráficos são apuradas em `America/Sao_Paulo`.

| Indicador | Fonte e cálculo |
| --- | --- |
| Estabelecimentos, cidades e segmentos | Cadastro da loja. Lojas bloqueadas são separadas das pausadas, que têm recebimento de pedidos desabilitado. Lojas ativas têm recebimento habilitado. O campo não representa o horário de funcionamento. O segmento usa o tipo vinculado e, para registros antigos, o tipo legado. |
| Novos estabelecimentos | Data de criação da loja no período. A lista de lojas organiza os cadastros históricos em até seis meses e aplica os filtros em uso. |
| Usuários | Contas não excluídas. Com filtro por loja ou localização, considera as contas com vínculo BSON de estabelecimento, incluindo vínculos legados em texto. |
| Pedidos, status e ranking | Pedidos registrados pela data de criação. Concluídos e cancelados refletem o status atual desses pedidos. O ranking mostra os dez estabelecimentos com mais registros no intervalo. |
| Faturamento dos estabelecimentos | Pedidos fora de mesa concluídos no período, pelo horário de conclusão, descontadas as taxas de plataforma gravadas em cada pedido. Comandas fechadas entram pelo total de seu fechamento, sem somar seus pedidos individuais novamente. Valores monetários usam centavos. |
| Receita registrada | Mensalidades baixadas, pela data do pagamento e situação paga. A taxa cobrada em pedido não equivale a receita recebida pela plataforma. |
| Mensalidades por situação | Cobranças com vencimento no intervalo, agrupadas pelo status atual. Uma fatura em aberto com vencimento passado entra como vencida na leitura. |
| Taxa de desenvolvimento acumulada | Soma do snapshot positivo de taxa dos pedidos fora de mesa concluídos no intervalo. O mesmo conjunto alimenta a série diária, a contagem e o detalhamento por estabelecimento. Os valores recebidos e pendentes de repasse permanecem indisponíveis enquanto não houver registro de liquidação. |
| Conexões do WhatsApp e IA | O número conectado vem da existência de um número verificado. A IA habilitada vem da configuração individual registrada. A configuração por loja não informa utilização de um provedor de IA. |
| WhatsApp por período | O histórico de mensagens considera entradas e saídas enviadas, entregues ou lidas, agrupadas pela data de registro. As conversas são distintas. As origens manual pelo painel e automática usam as chaves gravadas pelo próprio sistema. O histórico cobre até 30 dias de retenção. A consulta não retorna conteúdo de conversas, credenciais ou tokens. |
| Rappidex | Pedidos de entrega com ID externo e primeira sincronização no intervalo. O status mostrado é o último recebido. A duração média considera entregas concluídas com início e fim válidos. A lista mostra os 20 registros mais recentes sem dados pessoais do cliente. A habilitação local é distinta da confirmação de vínculo na Rappidex. |

Pedidos sem marcação específica para teste são classificados pelas mesmas regras dos demais registros. Os testes usam bases isoladas e descartáveis. A etapa visual preserva a integração manual do WhatsApp e os fluxos de sincronização existentes. No código analisado, integração iFood, conversão vinculada ao atendimento por WhatsApp, consumo de IA e liquidação da taxa de desenvolvimento não têm fonte de dados para o painel.

## Validação administrativa

O teste com HTTP e MongoDB descartável verificou autorização, datas de calendário, filtros por loja, vínculos antigos, separação entre vendas e taxas, números de mensalidade, Rappidex e atividade do WhatsApp. A execução local usou `ADMIN_ANALYTICS_TEST_MONGODB_URI`.

No Chromium headless, o build compilado passou por login de administrador, filtros por data e cidade, retorno vazio, persistência de tema ao recarregar, ações da lista de lojas, abas de configurações, horários e catálogo, além das telas de Rappidex e WhatsApp. A visão geral e a lista de lojas foram verificadas em 360, 390, 768, 1024, 1280, 1440 e 1920 px. A alteração de credenciais e o envio externo ficaram fora do teste do redesign.
