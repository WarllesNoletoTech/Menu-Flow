# RC4.6 — Hotfix de saudações compostas
Base: Menu-Flow-fase10.0-RC4.5-checkout-natural.zip.

## Causa
O reconhecimento anterior aceitava uma saudação seguida, opcionalmente, de uma pergunta social, mas não duas saudações consecutivas. `Oie, boa noite!` não passava em `isGreeting` e seguia para as demais regras de interpretação e catálogo. O texto do print corresponde ao fallback determinístico de catálogo, marcado RULE. Não é evidência de indisponibilidade da OpenAI.

## Alterações
- Reconhecimento de mensagens compostas exclusivamente por saudações e cortesias conhecidas, com pontuação, acentos e emojis de saudação comuns. Mensagens com pedidos, pagamentos ou comandos adicionais não são classificadas como saudações isoladas.
- Tratamento de saudações isoladas durante um rascunho ativo antes das etapas que podem limpar ofertas, escolhas ou histórico. Retoma o contexto sem alterar o rascunho, sem confirmar pedidos, sem chamada paga ao provedor. Uma confirmação em processamento conserva o tratamento anterior.
- Mantidos catálogo, taxas, endereços, localização, modelos, regras comerciais e checkout RC4.5. Sem mudança no frontend.

## Evidência e limites
- 78 testes de lógica anteriores aprovados; 32 novos casos de saudação e resposta convencional aprovados usando um substituto local mínimo de BadRequestException (NestJS indisponível). O substituto não integra o ZIP. Total 110/110 testes selecionados. Não é teste integral do NestJS.
- 273 arquivos TS/TSX transpilados sem diagnósticos sintáticos. Não equivale a typecheck ou build.
- Novo teste de regressão no serviço de checkout incluído, mas execução da suíte bloqueada por ausência de @nestjs/common. A preservação do rascunho foi revisada no código; não foi validada em MongoDB real.
- Não foi realizado deploy, teste WhatsApp real ou validação de áudio. Mensagens mistas continuam no fluxo de interpretação existente, não há promessa de compreender todas as gírias.

## Publicação
Atualizar backend e executar npm ci, npm run typecheck, npm run build e npm test antes de publicar. Nenhuma alteração de variáveis, MongoDB, frontend ou Rappidex. Testar conversa nova e conversa em andamento na loja de teste.
