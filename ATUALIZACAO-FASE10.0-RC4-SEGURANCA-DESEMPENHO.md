# Menu Flow 10.0 RC4 — Segurança, concorrência e desempenho

**Candidata à homologação**, baseada exclusivamente em `Menu-Flow-fase10.0-RC3-responsividade-completa.zip`. Auditoria direcionada, não auditoria de segurança exaustiva nem certificação.

## Alterações

- IA: `KeyedSerial` serializa por estabelecimento, no processo NestJS, somente a contagem de consumo e a criação do registro de reserva, para texto, áudio e simulador. A chamada à OpenAI ocorre fora da seção crítica. A transcrição revalida a cota após baixar o áudio; a data de competência é determinada dentro da seção crítica. As outras lojas não aguardam a mesma fila; falhas liberam a fila. Limites e regras de cobrança permanecem os mesmos. Não há garantia distribuída entre dynos, e chamadas previamente reservadas não são canceladas por mudanças de configuração. Não houve alteração em prompts, modelo ou checkout.
- OneSignal: deadline de 10 segundos nas duas rotas de envio, não segue redirecionamentos, erros HTTP não incluem payload de resposta do provedor nos logs. Sem retentativa automática (um timeout não prova que o envio não foi aceito). O SDK no frontend e as inscrições existentes não foram alterados. A configuração de origem no OneSignal continua a exigir validação real.
- Webhook WhatsApp: entradas, alterações, mensagens, status, contatos e ecos nulos ou com formato inesperado não interrompem o processamento dos demais elementos. Identificadores vazios de mensagens são ignorados. Validação HMAC, vínculo da loja/WABA e regras de atendimento permanecem inalterados.
- Frontend: requisição explicitamente abortada conserva o motivo do abort, inclusive se uma resposta 401 chegar depois do cancelamento. Não limpa a sessão atual nesse caso; verificação contra troca de sessão preservada. Sem retentativa automática de operações de escrita.

## Revisão de áreas críticas

| Área | Observação no código RC3/RC4 | Próxima validação |
|---|---|---|
| Autenticação e isolamento | JwtGuard revalida usuário e loja ativos, OptionalJwtGuard valida cliente ativo, RolesGuard restringe os perfis; CRM e fidelidade usam o estabelecimento do usuário autenticado. | Testes HTTP reais para todos os perfis e objetos de outra loja. |
| Pedidos | Chave de idempotência e tratamento de colisões existem; alteração de status trata VersionError; integração Rappidex usa credencial comparada em tempo constante e timeout. | Concorrência real, reenvios, cancelamentos, falhas após persistência. |
| Cupons e efeitos de checkout | A criação do pedido precede o consumo do cupom e atualização do CRM; há exclusão compensatória quando o consumo falha. A janela entre operações pode expor inconsistência em concorrência ou queda do processo. | Prioridade alta: implementar transação/outbox e testar com replica set; não mudar sem validar persistência real. |
| Financeiro | Índices de competência e escopo de loja existem; nenhum cálculo, data, valor, cobrança ou schema financeiro alterado. | Verificar virada da semana, estornos, duplicidades e múltiplos dynos. |
| Estoque e fidelidade | Transações e chaves de operação existentes; dependem de replica set. | Testar concorrência, recuperação e cancelamentos reais. |
| IA | Corrigida corrida local da reserva. | Reserva distribuída entre processos; teste com MongoDB e chamadas simuladas. |
| Notificações | Deadline e erro sanitizado. | Verificar domínio, login/logout, identidade da inscrição, envio e entrega em dispositivos reais. |
| MongoDB | Revisados índices declarados de pedidos, cobrança, conversas, mensagens e consumo IA. Nenhum índice adicionado sem medir explain e impacto de criação. | explain('executionStats') com dados de homologação; métricas de CPU, memória e latência. |
| Rappidex, iFood, impressão | Sem mudanças nos contratos, rotas ou fluxos. Não houve homologação externa. | Reenvios, payloads, impressão e perda de conexão. |

## Validação executada

- Instalação offline `npm ci --offline --no-audit --no-fund`: falhou por falta de pacote em cache (`@nestjs/cli`). Tentativa online com limite de 22 s: timeout, código 124. Não é evidência de falha do código.
- Frontend: compilação da mesma lista de arquivos do comando de testes, usando TypeScript global e tipos Node disponíveis no ambiente; `node --test test/*.test.js`: **46 aprovados, 0 falhas**. Inclui dois testes novos.
- Backend: transpilação isolada dos fontes, sem resolução de dependências. Executados individualmente 63 arquivos de teste a partir do diretório do backend: 22 arquivos executáveis (104 testes aprovados, 4 ignorados por configuração ausente), 41 bloqueados na carga de dependências. Os três novos testes de serialização passaram; os dois novos testes de serviço de webhook/OneSignal estão bloqueados. Uma primeira execução do teste PDF na raiz falhou por caminho relativo; repetição no diretório correto aprovada (4/4).
- 269 fontes TS/TSX transpilados sem diagnósticos sintáticos. Transpilação não equivale a typecheck.
- `node scripts/check-release.js`: interrompido no typecheck por tipos de dependências ausentes. Builds frontend e backend tentados separadamente: executáveis next/nest não instalados (127). Não aprovados.
- Não executados: homologação real MongoDB/Meta/OpenAI/OneSignal/Rappidex/iFood, carga, medições antes/depois, regressão visual das rotas reais e aparelhos físicos. Não há comprovação de melhoria quantitativa de desempenho. Preservadas as evidências da RC3 sem apresentá-las como novos testes.

Logs em `docs/rc4/`. Nenhuma nova dependência, variável obrigatória, mudança de schema ou reset de banco. Nenhum deploy executado. As funcionalidades pendentes de RC2 continuam pendentes.

## Publicação

1. Criar branch de homologação a partir do pacote. Executar `npm ci` (Node 22) e `node scripts/check-release.js` na raiz, com acesso às dependências. Não publicar se alguma etapa falhar.
2. Executar testes de integração em banco descartável com replica set, usando as variáveis de teste existentes (nunca apontar para produção). Rodar a matriz `scripts/check-responsive-pages.py` da RC3 contra o ambiente autenticado.
3. Homologar frontend em Preview da Vercel e backend de staging no Heroku. Conferir limites IA em texto/áudio/simulador, webhook com eventos repetidos e válidos, OneSignal, checkout com cupom concorrente, cobrança de terça a segunda e operações de mesa.
4. Após aprovação, publicar frontend e backend; preservar variáveis atuais e MongoDB. Monitorar logs e métricas, manter backup e rollback para RC3.
