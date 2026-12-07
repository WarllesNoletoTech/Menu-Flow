# Menu Flow — fase 8, cobranças semanais, banners e notificações

Base: Menu-Flow-IA-memoria-vendas-personalizacao.zip, com alterações da fase 8 e as três solicitações posteriores. Não houve deploy nem acesso ao MongoDB/OneSignal de produção.

## Financeiro
- Taxa de desenvolvimento separada das mensalidades: ADM > Cobranças > Taxa de desenvolvimento. Lojista > Assinatura.
- Apuração automática por estabelecimento e por competência (terça 00h até a segunda 23:59:59, horário de Belém). Vence na terça seguinte. Exemplo: 01 a 07/12/2026, vencimento 08/12/2026.
- Usa o valor histórico da taxa gravado em cada pedido concluído, não o valor global atual. Pedidos sem taxa ou não concluídos ficam fora. Não depende de confirmar cada recebimento. A confirmação de repasse é manual e separada. Não presume que o cliente pagou.
- Apura semanas passadas ainda não contabilizadas; os registros previamente confirmados não são cobrados novamente. Se uma semana já estiver liquidada, eventuais taxas não contabilizadas entram como ajuste da semana atual. Não modifica repasses antigos pagos. Revisar o histórico antes de confirmar. Estornos são créditos, não transferências.
- Job em lotes no início e a cada 5 min quando BILLING_AUTOMATION_ENABLED não é false; recuperação após indisponibilidade; botão de fechamento manual em lote. Requer MongoDB com suporte a transações (replica set/Atlas). Conferir índices e volumes antes do deploy. Pedidos antigos sem completedAt não são incluídos automaticamente.
- Página inicial das cobranças semanais mostra última semana fechada, indicadores de pendência/vencimento/pagamento, prévia da semana corrente, detalhes por pedido, PDF e cobrança via WhatsApp quando houver contato.

## Banners
- Upload das duas imagens, desktop e mobile, JPG/PNG/WebP até 3 MB por arquivo. Validação de assinatura do formato, MIME e tamanho; prévia antes de salvar. Armazenamento persistente no documento MongoDB, não no filesystem do dyno. URLs antigas preservadas. Link opcional de redirecionamento continua separado. Rotas públicas de imagem servem apenas arquivos de imagem reconhecidos, não HTML/SVG.
- Imagens são públicas por finalidade de marketing. Não enviar documentos privados. Um banner ocupa até ~8 MB na representação base64; observar capacidade e latência do banco em caso de grande volume. Para escala futura, migrar para armazenamento de objetos.

## Notificações
- Corrige conflito do índice único usuário/dispositivo em rotação de subscriptionId, liberando o vínculo antigo antes de salvar o novo; conserva registro antigo desativado. Retentativa de upsert concorrente. Frontend verifica divergência de App ID, solicita permissão no clique, aguarda a inscrição, limita espera do SDK e respeita opt-out local.
- Mantém worker separado em /push/onesignal/OneSignalSDKWorker.js. OneSignal Custom Code usa caminho relativo sem barra inicial, escopo /push/onesignal/. Referência: https://documentation.onesignal.com/docs/en/onesignal-service-worker
- Após publicar, confirmar ONESIGNAL_APP_ID (Heroku) e NEXT_PUBLIC_ONESIGNAL_APP_ID (Vercel, se definidos) iguais, chave REST válida no backend, domínio Web Push exatamente igual ao domínio acessado (www ou sem www), HTTPS e permissão do navegador. Em iOS, instalar PWA na tela inicial quando necessário. Testar ativação e botão de teste em dois usuários e uma rotação de inscrição. Não foi possível confirmar a causa específica do erro de produção sem logs.

## Fase 8
As alterações anteriores da fase 8 foram mantidas: histórico por data, ranking de favoritos, FAQ por aproximação textual, sugestões comerciais, simulador de interpretação com OpenAI sem efeitos reais, registro de eventos de funil por sessão e ajuste do parâmetro de idioma do áudio. Simulador não reproduz checkout integral; busca aproximada não é embedding; funil e recomendações ainda requerem homologação e não representam conclusão integral de todas as exigências do prompt.

## Validações
- 8 testes isolados de competência e imagem passaram; 2 testes de registro OneSignal passaram com dependências simuladas.
- Checagem estrita isolada dos módulos frontend de notificações e request passou com declaração ambiente de process.env.
- Transpilação sintática de 241 arquivos TS/TSX sem erro. Não equivale ao build integral.
- Na fase 8 anterior: log local registra 94 testes selecionados backend e 34 frontend aprovados; backend usa doubles. Não reexecutados todos após as mudanças finais.
- npm ci --offline bloqueado por ENOTCACHED (@nestjs/cli); tentativa de instalação online também não disponibilizou dependências. Build NestJS/Next.js e typecheck integral não aprovados. Não homologado em MongoDB real, navegador, WhatsApp ou OpenAI/OneSignal reais.

## Atualização
Fazer backup e publicar primeiro em ambiente de homologação. Executar npm ci no monorepo, npm run typecheck --workspace @menu-flow/backend e @menu-flow/frontend, npm run build --workspace @menu-flow/backend e @menu-flow/frontend, npm test nos workspaces. Publicar ambos somente após validar. Sem novas variáveis obrigatórias. Não resetar banco. Conferir a primeira semana e valores de cada loja antes de confirmar repasses. Para rollback, voltar às versões anteriores de frontend/backend em conjunto, preservar o banco; não apagar as novas apurações. O frontend antigo pode não exibir imagens novas corretamente e o backend antigo não interpreta a marca de apuração automática; não confirmar repasses nem alterar banners durante rollback sem conciliação.
