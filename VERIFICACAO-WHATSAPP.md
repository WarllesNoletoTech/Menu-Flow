# Verificação da entrega — 26/09/2026

## Novo recurso

- TypeScript: frontend e backend aprovados (`npm run typecheck`).
- Build NestJS aprovado.
- Build Next.js aprovado; novas rotas `/empresa/whatsapp` e `/admin/whatsapp` geradas.
- **17 verificações automatizadas aprovadas**, com MongoDB 8.2.6 local descartável e requisições HTTP reais ao NestJS; somente chamadas à Meta foram simuladas.
- Interface validada em Chromium: conversa/atendimento e salvamento de configurações como lojista; seleção e formulário de conexão como administrador; largura de 390px sem transbordamento horizontal. Esses testes visuais usaram respostas simuladas da API.

As verificações cobrem assinatura no corpo bruto, desafio do webhook, autenticação e papéis, token cifrado e não exposto, número duplicado entre lojas, seis callbacks simultâneos da mesma mensagem, links por loja, bloqueio de leitura/escrita entre lojas, pausa para humano, envio manual idempotente, MENU, SAIR, janela expirada, callbacks antigos, falha de rede sem reenvio cego, pausa global e desconexão.

## Suite que já acompanhava o ZIP original

A execução completa detectou **11 falhas preexistentes**. Uma cópia separada do ZIP original foi compilada e testada, reproduzindo as mesmas 11 falhas:

- 2 em `billing-estimate.test.js`;
- 1 em `billing-reports.test.js`;
- 1 em `order-groups.test.js`;
- 7 em `order-status-update.test.js`.

Original: 69 testes, 58 aprovados e 11 falharam. Projeto atualizado, sem variável de Mongo de testes: 76 testes, 64 aprovados, 11 falharam e 1 integração pulada. A integração do WhatsApp foi executada separadamente com Mongo local: junto dos testes unitários novos, 17/17 aprovados.

Várias falhas antigas envolvem dublês de dependências desatualizados, como notificações; elas não comprovam, sozinhas, que esses fluxos falham em produção. Os arquivos de pedidos, cobranças e respectivas suítes não foram alterados nesta entrega.

## Limites da validação

- Ambiente local usou Node 24.19; o projeto declara Node 22. A homologação final deve usar a versão do ambiente de produção.
- Não houve publicação, conexão de contas reais nem envio real pelo WhatsApp.
- A ativação na Meta, as permissões do aplicativo, o webhook de cada WABA e o teste com dois números reais continuam necessários, conforme `WHATSAPP-AUTOATENDIMENTO.md`.
- Credenciais não são incluídas no ZIP. Não há login guiado Embedded Signup implementado; a conexão é manual pelo administrador.
