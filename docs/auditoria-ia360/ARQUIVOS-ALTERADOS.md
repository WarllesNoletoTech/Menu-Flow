# Arquivos da revisão sobre o ZIP (7)

Base com 848 arquivos. O pacote mantém os arquivos da base e atualiza o manifesto SHA-256.

## Alterados

- `AUDITORIA-IA-360.md`
- `DESEMPENHO-ESCALABILIDADE.md`
- `MANIFESTO-SHA256.txt`
- `Menu-Flow-backend/src/whatsapp/whatsapp-ai.schema.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-ai.service.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-cart-edit.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-catalog-grounding.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-conversation.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-language.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-provider-control.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp.module.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp.service.ts`
- `Menu-Flow-backend/test/whatsapp-attendance.integration.test.js`
- `Menu-Flow-backend/test/whatsapp-queue-audit.test.js`
- `Menu-Flow-backend/test/whatsapp.integration.test.js`
- `docs/auditoria-ia360/ARQUIVOS-ALTERADOS.md`

## Acrescentados

- `Menu-Flow-backend/test/support/medir-checkout.cjs`
- `Menu-Flow-backend/test/support/worker-local.cjs`
- `Menu-Flow-backend/test/whatsapp-audit-catalog.test.js`
- `Menu-Flow-backend/test/whatsapp-audit-language.test.js`
- `Menu-Flow-backend/test/whatsapp-workers.integration.test.js`
- `docs/auditoria-ia360/historico/AUDITORIA-IA-360.md`
- `docs/auditoria-ia360/historico/DESEMPENHO-ESCALABILIDADE.md`
- `docs/auditoria-ia360/mongo/agendador-antes.json`
- `docs/auditoria-ia360/mongo/agendador-depois.json`
- `docs/auditoria-ia360/mongo/antes.jsonl`
- `docs/auditoria-ia360/mongo/checkout.jsonl`
- `docs/auditoria-ia360/mongo/depois-final.jsonl`
- `docs/auditoria-ia360/mongo/http.jsonl`
- `docs/auditoria-ia360/mongo/loja-final.jsonl`
- `docs/auditoria-ia360/mongo/resistencia.jsonl`
- `docs/auditoria-ia360/mongo/suite-final.log`
- `docs/auditoria-ia360/mongo/taxa-aberta.jsonl`
- `docs/auditoria-ia360/mongo/validacao.json`
- `scripts/carga-atendimento.cjs`

## Inventário recebido com a base (7)

# Inventário de alterações — IA 360

Base oficial: 763 arquivos. Nenhum arquivo original foi removido.

Arquivos existentes alterados: **21**. Arquivos novos: **85**, incluindo relatórios, evidências, corpus, scripts e este inventário.

Dependências instaladas, builds gerados e caches não são distribuídos. O lockfile e o código completo estão incluídos.

## Arquivos existentes alterados

- `.env.example`
- `Menu-Flow-backend/package.json`
- `Menu-Flow-backend/src/main.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-agent.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-ai-routing.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-ai.logic.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-ai.provider.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-ai.service.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-commercial.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-personalization.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-queue.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp.module.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp.schemas.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp.service.ts`
- `Menu-Flow-backend/test/rappidex-arrival-notice.offline.cjs`
- `Menu-Flow-backend/test/whatsapp-attendance.integration.test.js`
- `Menu-Flow-backend/test/whatsapp-greeting-menu.test.js`
- `Menu-Flow-backend/test/whatsapp.integration.test.js`
- `Menu-Flow-frontend/package.json`
- `package-lock.json`
- `package.json`

## Arquivos novos

- `AUDITORIA-IA-360.md`
- `DESEMPENHO-ESCALABILIDADE.md`
- `MANIFESTO-SHA256.txt`
- `Menu-Flow-backend/src/scripts/migrate-whatsapp-retention.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-agent-catalog.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-ai-turn-guard.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-diagnostics.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-observability.ts`
- `Menu-Flow-backend/src/whatsapp/whatsapp-provider-control.ts`
- `Menu-Flow-backend/test/whatsapp-ai-audit-360.test.js`
- `Menu-Flow-backend/test/whatsapp-audit-mongo.integration.test.js`
- `Menu-Flow-backend/test/whatsapp-diagnostics.test.js`
- `Menu-Flow-backend/test/whatsapp-privacy-audit.test.js`
- `Menu-Flow-backend/test/whatsapp-provider-control-review.test.js`
- `Menu-Flow-backend/test/whatsapp-provider-control.test.js`
- `Menu-Flow-backend/test/whatsapp-queue-audit.test.js`
- `docs/auditoria-ia360/ARQUIVOS-ALTERADOS.md`
- `docs/auditoria-ia360/AVALIACAO-CONVERSACIONAL.md`
- `docs/auditoria-ia360/conversational-cases.jsonl`
- `docs/auditoria-ia360/evidencias/README.md`
- `docs/auditoria-ia360/evidencias/ai-audit-final-node22.log`
- `docs/auditoria-ia360/evidencias/ai-privacy-regressions-baseline-node22.log`
- `docs/auditoria-ia360/evidencias/ai-regressions-baseline-node22.log`
- `docs/auditoria-ia360/evidencias/ai-regressions-comparison.json`
- `docs/auditoria-ia360/evidencias/ai-regressions-final-node22.log`
- `docs/auditoria-ia360/evidencias/backend-final-node22.log`
- `docs/auditoria-ia360/evidencias/baseline-backend.log`
- `docs/auditoria-ia360/evidencias/baseline-frontend-build.log`
- `docs/auditoria-ia360/evidencias/baseline-frontend.log`
- `docs/auditoria-ia360/evidencias/baseline-offline.log`
- `docs/auditoria-ia360/evidencias/build-baseline-manifest.json`
- `docs/auditoria-ia360/evidencias/build-final-release-manifest.json`
- `docs/auditoria-ia360/evidencias/build-measured-updated-manifest.json`
- `docs/auditoria-ia360/evidencias/conversational-corpus-validation.json`
- `docs/auditoria-ia360/evidencias/dependency-audit-all-final.json`
- `docs/auditoria-ia360/evidencias/dependency-audit-production-final.json`
- `docs/auditoria-ia360/evidencias/dependency-audit-production.json`
- `docs/auditoria-ia360/evidencias/final-backend.log`
- `docs/auditoria-ia360/evidencias/final-frontend-build.log`
- `docs/auditoria-ia360/evidencias/final-frontend.log`
- `docs/auditoria-ia360/evidencias/final-harness.log`
- `docs/auditoria-ia360/evidencias/final-npm-ci.log`
- `docs/auditoria-ia360/evidencias/final-offline.log`
- `docs/auditoria-ia360/evidencias/final-typecheck.log`
- `docs/auditoria-ia360/evidencias/harness-baseline.log`
- `docs/auditoria-ia360/evidencias/harness-corpus336-final.log`
- `docs/auditoria-ia360/evidencias/harness-updated.log`
- `docs/auditoria-ia360/evidencias/mongo-local-debug.log`
- `docs/auditoria-ia360/evidencias/mongo-local.log`
- `docs/auditoria-ia360/evidencias/offline-before-fixture-update.log`
- `docs/auditoria-ia360/evidencias/performance-baseline-smoke.json`
- `docs/auditoria-ia360/evidencias/performance-baseline.json`
- `docs/auditoria-ia360/evidencias/performance-baseline.log`
- `docs/auditoria-ia360/evidencias/performance-comparison.json`
- `docs/auditoria-ia360/evidencias/performance-final-native.json`
- `docs/auditoria-ia360/evidencias/performance-final-native.log`
- `docs/auditoria-ia360/evidencias/performance-final-smoke.json`
- `docs/auditoria-ia360/evidencias/performance-final-smoke.log`
- `docs/auditoria-ia360/evidencias/performance-slow17-baseline.json`
- `docs/auditoria-ia360/evidencias/performance-slow17-baseline.log`
- `docs/auditoria-ia360/evidencias/performance-slow17-comparison.json`
- `docs/auditoria-ia360/evidencias/performance-slow17-updated.json`
- `docs/auditoria-ia360/evidencias/performance-slow17-updated.log`
- `docs/auditoria-ia360/evidencias/performance-updated.json`
- `docs/auditoria-ia360/evidencias/performance-updated.log`
- `docs/auditoria-ia360/evidencias/queue-final-build.log`
- `docs/auditoria-ia360/evidencias/queue-new-tests.log`
- `docs/auditoria-ia360/evidencias/queue-whatsapp-regression-final.log`
- `docs/auditoria-ia360/evidencias/resistance-180s-updated.json`
- `docs/auditoria-ia360/evidencias/resistance-180s-updated.log`
- `docs/auditoria-ia360/evidencias/stress-baseline.json`
- `docs/auditoria-ia360/evidencias/stress-baseline.log`
- `docs/auditoria-ia360/evidencias/stress-updated.json`
- `docs/auditoria-ia360/evidencias/stress-updated.log`
- `docs/auditoria-ia360/evidencias/test-execution-summary.json`
- `docs/auditoria-ia360/perf-notes.md`
- `docs/auditoria-ia360/real-results-BLANK.jsonl`
- `scripts/ia360/README.md`
- `scripts/ia360/compare.cjs`
- `scripts/ia360/conversation-cases.cjs`
- `scripts/ia360/harness.test.cjs`
- `scripts/ia360/load.cjs`
- `scripts/ia360/memory-model.cjs`
- `scripts/ia360/score-conversations.cjs`
- `scripts/ia360/stress.cjs`

## Verificação

O arquivo `MANIFESTO-SHA256.txt` registra o SHA-256 de todos os arquivos entregues, exceto o próprio manifesto. Os manifests de build nas evidências identificam separadamente a compilação original, a medição principal e a verificação final. Não há código compilado nem node_modules no ZIP.

As alterações de fixtures mantêm as asserções de negócio. O inventário inclui documentação e resultados desfavoráveis, sem excluir evidências para aparentar aprovação de produção.
