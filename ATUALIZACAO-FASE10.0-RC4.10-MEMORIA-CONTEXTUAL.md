# Menu Flow 10.0 RC4.10 — Memória contextual e atendimento contínuo

Base: RC4.9. Candidata à homologação, não versão final aprovada.

## Alterações
- Agrupa até oito textos consecutivos de uma mesma conversa, até 600 caracteres, com espera de silêncio padrão de 1800 ms (configurável por WHATSAPP_AI_BURST_MS de 0 a 3000; 0 desliga novos agrupamentos), janela máxima de 4500 ms. Guarda composição do lote na mensagem inicial e preserva cada texto e identificador Meta no histórico. Lote persistido pode ser retomado pelo worker após interrupção. O agrupamento é restrito às etapas elegíveis de conversa/escolha; áudio, localização, pagamento, endereço, confirmações, números isolados, transferência humana, perguntas independentes e comandos críticos reconhecidos ficam separados. Não é garantia de agrupar qualquer mensagem fragmentada ou de processamento exatamente uma vez em produção.
- Memória de sessão: até seis snapshots estruturados do carrinho, escolhas, etapa e IDs de catálogo, no MongoDB, com máximo de 4000 caracteres e isolamento pela sessão e estabelecimento. Sem histórico livre nem campos estruturados de nome, telefone, endereço e pagamento nesses snapshots. O texto recebido ainda usa a redação preexistente, não é anonimização completa. A memória é limpa na mudança/encerramento da sessão conforme os fluxos existentes.
- Preserva sabor explicitamente informado na seleção anterior de pizza, valida a opção no grupo atual, reconhece mussarela/muçarela/mozzarella, avança quando o mínimo do grupo está satisfeito; se falta opção obrigatória, solicita somente a faltante. Não adivinha sabores ausentes, não transforma consulta em compra. Seleções inequívocas podem ser processadas sem chamada à OpenAI. Demais casos continuam no agente.
- Histórico de pedidos: sem opt-in por mensagem quando a memória estiver habilitada para o estabelecimento. Mantém liberações comerciais, segmentos elegíveis, período de retenção e escopo anterior (mesmo estabelecimento, telefone e conversa, pedidos WhatsApp/IA concluídos). Preserva objeção anterior (memoryForgotAt); reativação explícita posterior é possível e mantém corte temporal. O comando de esquecimento continua disponível. Endereço anterior requer confirmação para nova entrega. Pedido anterior é revalidado com preços atuais antes de gerar outro pedido. Não é consentimento para marketing. Revisar a base legal aplicável e transparência da política de privacidade antes de ativar em produção.
- Painel frontend: descrição da memória atualizada. Não muda regras financeiras, estoque, taxas, Rappidex, impressora ou modelos híbridos.

## Validação e publicação
- 444 testes selecionados de WhatsApp aprovados (86 a mais que a RC4.9). Serviço real com dependências Nest/Mongoose simuladas e fixtures de banco, checkout e HTTP. Inclui lote de sete mensagens, retomada de lote, barreiras críticas, memória estruturada, muçarela em seleção por número e pedido direto, opt-out, memória automática e confirmação de endereço.
- 138 arquivos TypeScript do backend emitidos sintaticamente sem diagnósticos. TypeScript estrito dos módulos auxiliares isolados passou; não é typecheck integral. A pequena mudança de texto no frontend não foi submetida ao build Next.js.
- Instalação offline falhou; tentativa online interrompida. Build NestJS e typecheck integral bloqueados. Não foram executados testes reais de Meta, OpenAI, MongoDB ou Rappidex. Áudio real continua pendente. Custos/latência precisam de medição. Caso relatado de muçarela foi reproduzido com catálogo simulado; não é reprodução integral da conversa de produção.
- Antes de promover, rodar npm ci, typecheck, build e testes completos em branch de homologação; testar mensagens fragmentadas, sessões concorrentes, confirmação, repetição de pedidos, esquecimento, entrega e retirada, preço real, áudio e Rappidex. Publicar backend primeiro, frontend depois. Não é necessário reset ou migração manual; novos campos opcionais e índice Mongoose de fila devem ser verificados em homologação. Sem novas dependências ou variáveis obrigatórias. Para desabilitar novos agrupamentos: WHATSAPP_AI_BURST_MS=0. Para desabilitar memória histórica: configuração da loja/administrador. Não alterar taxas ou plano IA na publicação.

## Reprodução dos testes isolados
Com Node 22 e JS emitido via TypeScript global (transpileModule, ES2022, CommonJS, decorators e metadata):
```
cd Menu-Flow-backend
node --require ../docs/rc4.10/dependencias-simuladas.cjs --test test/whatsapp-*.test.js test/whatsapp.manual-only.test.js test/whatsapp.recipient.test.js test/whatsapp.signup.test.js
```
Stubs apenas para testes, nunca para produção. Logs em docs/rc4.10.
