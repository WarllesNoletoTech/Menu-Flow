# Menu Flow — RC4.4
Base: RC4.3 IA híbrida. Hotfix de compilação e linguagem informal.

## Correção de build
`setBudget`: `let budget:AiBudget; let mode:AiMode|undefined;` — elimina o par TS7034/TS7005, sem alterar as regras de orçamento.

## Atendimento
Normalização local de abreviações e linguagem brasileira para busca e intenção; mensagem original preservada. Instruções segmentadas para pizzarias, lanchonetes, marmitarias, açaíterias, churrascarias, padarias, confeitarias, bares, cafeterias, sorveterias e demais lojas. Reconhecimento de saudações, agradecimentos e solicitações explícitas de atendimento humano. Comandos exatos de entrega, retirada, pagamento e troco; edição coloquial. Sem transformar agradecimentos em confirmações. Mantém interpretação por IDs, catálogo, preços, adicionais e regras do backend. Sabores compostos e seleção por nome, com rejeição de ambiguidade. Até 20 opções de adicionais numerados, com as demais acessíveis por nome. Busca de pedidos com múltiplos produtos e bebidas aprimorada. O mecanismo continua híbrido com tetos mensais existentes; não faz chamadas extras aos modelos. A ampliação das instruções/contexto pode aumentar tokens de entrada; não foi medido em produção. Não é um novo agente generativo completo.

## Atualização
Apenas backend alterado em código de produção. Atualize o repositório do backend conectado ao Heroku (conteúdo de Menu-Flow-backend) ou o monorepo conforme seu fluxo. Antes de publicar, execute npm ci, typecheck, testes e build. Não alterar variáveis, banco ou Rappidex. Frontend RC4.3 preservado; se ainda não estiver publicado, será necessário publicar essa versão do frontend para exibir o controle de modelos. A falha de áudio real ainda depende de diagnóstico; não foi corrigida nesta versão. Ver docs/rc4.4/VALIDACAO.md.
