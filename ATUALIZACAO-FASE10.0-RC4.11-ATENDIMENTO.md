# Menu Flow 10.0 RC4.11 — Atendimento natural, finalização e aprendizado contextual

Base: RC4.10.2-cadastros-revisao. Candidata a homologação; não publicada.

## Política de áudio (texto primeiro)
- Primeiro áudio da sequência: solicita texto. Segundo áudio distinto, sem resposta textual intermediária: encaminha para o atendimento humano pelo fluxo já existente. A fila usa a chave da mensagem para não contar uma repetição do mesmo evento como novo áudio.
- Não baixa a mídia, não transcreve, não chama a OpenAI para áudio. A conversa e o carrinho são preservados. Uma resposta em texto retorna à sequência normal enquanto o bot estiver ativo. Sessões encerradas, transferência manual e retomada reinicializam a marcação.
- O diagnóstico pago foi desativado no serviço e retirado da interface. A rota antiga informa `audio_text_only`, por compatibilidade. Helpers de transcrição históricos permanecem no código, desconectados do fluxo automático. Histórico de consumo anterior preservado. O painel exibe o recebimento, não oferece reprodução ou transcrição de novos áudios. A equipe precisa de um canal autorizado para consultar o áudio original; não foi criada integração de reprodução.

## Checkout contextual
- `orderAuthorization` diferencia confirmação explícita de dúvida, negativa ou instrução composta. `REVIEW_ORDER` é proposta de revisão, nunca autorização de compra. O modelo não cria pedidos sozinho.
- Resumo associado à chave da mensagem que o apresenta; confirmação com resumo ainda não enviado ou substituído por outra resposta pede nova revisão. Resumos legados sem associação também exigem nova revisão. Preço, itens, endereço, nome, forma de pagamento e demais campos do checkout entram no hash da revisão. Alteração exige novo resumo e confirmação. Preserva idempotência e claim existente; não confirma novamente após criação bem-sucedida. Erros de validação mantêm o carrinho para correção. Resultado de criação incerto encaminha à equipe.
- “Nada” e “Só isso” não são autorização para criar um pedido. “S”, “Fechou!” e “Pode mandar aí” são considerados apenas no contexto de confirmação válida. Perguntas laterais e correções não descartam o carrinho.

## Naturalidade
- Prompt do agente revisado para perguntas curtas, contextuais e sem repetir dados, listas e links desnecessários. Reconhecimento contextual de solicitações de revisão, acolhimento curto validado para carrinho, perguntas de esclarecimento e respostas sociais. Menus e textos determinísticos ainda existem para fallback, coleta, preços, pagamento e resumo; não é um chat totalmente generativo.
- Roteamento híbrido, limites e número máximo de chamadas existentes preservados. Instruções adicionais e memória de qualidade podem aumentar tokens de entrada. Não há chamadas adicionais exclusivas de aprendizado.

## Aprendizado contextual de erros
- Registra códigos de eventos de qualidade em mensagens IN: esclarecimento, reclamação do carrinho, alteração, revisão da confirmação, contingência e dúvida de adicional. Etiquetas no painel do lojista.
- Consulta até 40 registros dos últimos 30 dias da mesma loja. Injeta no contexto do agente até 6 orientações predefinidas, deduplicadas por código. Não passa mensagens brutas de outros clientes, não altera catálogo, preços, permissões, código ou pesos do modelo. Eventos seguem TTL existente das mensagens. Alguns eventos representam correções normais e não necessariamente erros do agente. Não é aprendizado por fine-tuning nem descoberta automática de novos padrões; evolução das orientações exige revisão técnica.

## Validação
- 486 testes selecionados do WhatsApp aprovados no harness isolado (dependências NestJS, MongoDB e provedor simuladas); excluídos os dois arquivos de integração/completos que não carregam sem dependências. Inclui autorização, revisão, alteração de dados, política de áudio, contexto de aprendizado e regressões anteriores. Testes que verificavam a política antiga de áudio e texto de esclarecimento foram atualizados intencionalmente.
- 51 testes JavaScript de frontend aprovados com TypeScript global e tipos Node locais.
- 282 arquivos TS/TSX da aplicação transpilados sem erros sintáticos. TypeScript estrito isolado dos módulos auxiliares, com tipos simulados de dependências, aprovado. Não equivale a typecheck integral.
- `npm ci --offline` falhou por falta de @nestjs/cli no cache. Builds e typechecks reais não aprovados; logs anexos. Sem testes contra OpenAI, Meta, MongoDB ou Rappidex reais. Sem deploy. Não afirmar homologação definitiva ou aprendizado autônomo.

## Publicação
Atualizar backend (Heroku) e frontend (Vercel), validar build/typecheck com dependências reais e homologar em loja de teste antes de liberar. Nenhuma nova dependência ou variável obrigatória. Nenhum reset ou migração manual; campos opcionais e índice Mongoose novo, cuja criação deve ser conferida conforme configuração de autoIndex. Rappidex e Printer inalterados. Testar: primeiro áudio, segundo áudio, repetição do webhook, texto entre áudios, troca de item, remoção de adicional, confirmação de resumo, preço alterado, dúvida durante confirmação, transferência humana, recuperação após reinício e separação entre lojas.
