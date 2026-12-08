# Menu Flow IA 360 RC2 — correção de busca e contingência

Base integral: Menu-Flow-fase10-IA360-RC1.zip. Nenhuma dependência, migração, alteração de frontend ou nova variável obrigatória.

## Correções
- whatsapp-catalog-grounding.ts: a regex enviada ao MongoDB usava escapes JavaScript `\u2010-\u2015`, incompatíveis com PCRE2. Agora usa caracteres literais Unicode e mantém o hífen literal. O erro de compilação PCRE2 137 foi reproduzido; quatro expressões corrigidas compilaram com PCRE2 em UTF. Não há acesso ao log Heroku/MongoDB do usuário, portanto a causa do incidente específico é provável, não confirmada remotamente.
- whatsapp.service.ts: remove a mensagem genérica que pede repetição quando ocorre exceção no atendimento. Em caso de falha interna, encaminha ao humano com uma mensagem única, sem repetir a operação ou apagar o carrinho. Usa o fluxo de transferência persistente existente e recupera a marcação de transferência de uma resposta já enfileirada após interrupção. Registra código numérico de erro, quando disponível, sem mensagem bruta do erro ou dados do cliente. Outras respostas úteis de esclarecimento e validação foram mantidas. A origem FALLBACK permanece no histórico para auditoria.
- Testes adicionais de regex e persistência de modo por estabelecimento.

## Configuração verificada
- OPENAI_API_KEY e WHATSAPP_AI_MODEL não vazios são obrigatórios na implementação atual, mesmo para modos fixos do painel. Usar modelo de API disponível para a chave, não o rótulo do ChatGPT. Os IDs fixos no código são gpt-6-luna, gpt-6.2-sol, gpt-6.2-astra; não foi possível validar acesso real da conta.
- WHATSAPP_AI_ORDER_PILOT=true é necessário para criar pedidos pelo WhatsApp; padrão desativado.
- WHATSAPP_AI_AGENT_ENABLED=true (padrão ativo se não houver false); WHATSAPP_AI_CONTEXTUAL_CHECKOUT=true (padrão ativo, depende do piloto).
- WHATSAPP_AI_DAILY_CALLS=200, WHATSAPP_AI_MONTHLY_CALLS=3000, WHATSAPP_AI_CONVERSATION_CALLS=20 são padrões por loja. O menor valor entre o limite global e o salvo vale; zero no painel suspende chamadas pagas. Valores globais inválidos/zero retornam ao padrão. Tetos: 10000/dia, 200000/mês, 100/conversa. Cada etapa paga, inclusive simulador, consome uma chamada.
- Modo CONFIGURED usa WHATSAPP_AI_MODEL; ECONOMY usa Luna, ADVANCED usa Sol, PREMIUM usa Astra, HYBRID tem tetos de 18% Sol e 2% Astra. O painel salva aiModelMode no MongoDB por loja, e o serviço lê a cada seleção. Teste com persistência simulada confirmou os cinco modos e isolamento entre lojas. O diagnóstico global testa somente o modelo do servidor, e o simulador seleciona o modo da loja, mas usa o classificador de intenção, não todo o agente de produção.
- Agente limitado a duas chamadas por turno, timeout de 12s por chamada do agente, 1800 tokens de saída (inclui raciocínio quando aplicável). Áudio continua desativado na arquitetura de origem. Não foram alterados limites ou modelos sem autorização.

## Validação
875 testes selecionados aprovados, sem falhas, em avaliação offline com stubs de NestJS/Mongoose. 146 fontes TS transpiladas sintaticamente. Não é build/typecheck completo nem teste de integração real. Logs em docs/ia360/validacao-rc2.txt. O novo caminho de transferência foi revisado no código; não foi exercitado ponta a ponta com WhatsApp e MongoDB reais. Não houve deploy.

## Implantação e rollback
Fazer build/deploy do backend em homologação, manter variáveis atuais, conferir IA habilitada na loja, piloto ativo, catálogo e limites. Testar frases fornecidas e verificar o consumo por modelo após chamada efetiva. Se uma conversa já estiver em atendimento humano, retomar o robô pelo painel antes de testar. Conferir logs do Heroku. Reverter ao release anterior se necessário; nenhuma migração.
