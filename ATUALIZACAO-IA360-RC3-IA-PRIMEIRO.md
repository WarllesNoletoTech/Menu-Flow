# Menu Flow IA 360 RC3 — IA primeiro

Base: Menu-Flow-fase10-IA360-RC2-hotfix.zip. A RC2 permanece intacta para rollback.

## Comportamento
- Nas lojas com IA autorizada, a primeira saudação isolada da sessão continua determinística e envia os anexos cadastrados. Uma mensagem inicial que já contém um pedido não é interceptada pela saudação.
- Mensagens comerciais em texto passam pela interpretação do modelo selecionado para a loja antes dos atalhos de linguagem e catálogo. O backend usa o catálogo real, as regras do carrinho, as verificações e os preços oficiais. Uma interpretação ampla não pode substituir a delimitação posterior de opções do backend.
- O plano é mantido apenas durante o turno, reaproveitado nas chamadas internas de interpretação para não reservar outra chamada pelo mesmo input. O agente ainda pode fazer uma segunda chamada para ferramentas, conforme os limites já existentes.
- O histórico identifica AI quando houve interpretação bem-sucedida pelo modelo, mesmo quando o texto com fatos oficiais é renderizado pelo backend. RULE permanece na saudação e controles/etapas que precisam ser determinísticos: seleção numérica, dados explícitos de checkout e informações sensíveis, revisão de segurança, confirmação final, privacidade, retomada/pausa e solicitação explícita de humano. O atendimento convencional de lojas sem IA permanece inalterado. Áudio e mensagens não textuais continuam sujeitos à política original.
- Em falha da API/configuração/admissão no novo passo, encaminha para a equipe uma vez pelo fluxo persistente da RC2, sem pedir ao cliente que repita e sem executar o pedido a partir de uma interpretação ausente. Não é uma garantia contra indisponibilidade do provedor. Algumas regras de negócio continuam produzindo perguntas necessárias de validação.

## Configuração
WHATSAPP_AI_FIRST=true (opcional; já ativo por padrão se ausente). Definir false restaura a rota RC2. Manter OPENAI_API_KEY, WHATSAPP_AI_MODEL válido, WHATSAPP_AI_ORDER_PILOT=true para pedidos, WHATSAPP_AI_AGENT_ENABLED=true para agente com ferramentas; habilitar IA na loja e conferir o modelo selecionado e limites por estabelecimento. Não foram alterados modelos, cotas, preços, integrações nem frontend. Não há migração ou nova dependência.

O consumo tende a subir porque os atalhos comerciais antes gratuitos passam pelo modelo. Cada etapa real consome uma chamada; limite por conversa, dia e mês continua valendo. Não foram ampliadas as cotas sem autorização. O simulador/diagnóstico anterior não equivale a uma prova ponta a ponta desta rota.

## Validação
884 testes selecionados passaram, 0 falhas; 9 testes novos da RC3, incluindo pedidos compostos e ambíguos, saudação inicial/repetida, persistência de sessão no worker simulado, consulta de preço sem compra, modo selecionado, limite de consumo, falha do provedor e confirmação local. Os 875 testes selecionados de regressão exercitam a rota anterior, explicitamente selecionada nos testes pertinentes. As 146 fontes TypeScript foram transpiladas para verificação sintática. Não houve build completo/typecheck com dependências reais nem teste contra Meta, OpenAI ou MongoDB reais. Os testes usam respostas do modelo e banco simulados; não medem a precisão de um modelo real. Logs em docs/ia360/validacao-rc3.txt. Não houve deploy.

## Implantação
1. Implantar o backend em homologação a partir deste ZIP, executar npm ci, build e npm test no ambiente com dependências.
2. Conferir a configuração anterior e os limites de consumo. Não é necessário criar WHATSAPP_AI_FIRST; se já existir com false, remover ou trocar para true.
3. Retomar pelo painel uma conversa já transferida à equipe. Testar uma nova sessão: Oi, Quero um combo família, Manda 1 x-tudo e uma coca; conferir catálogo/carrinho, histórico AI e consumo por modelo. Não confirmar pedido de produção no teste.
4. Em caso de problema, definir WHATSAPP_AI_FIRST=false ou restaurar o release RC2.
