# Como interpretar as evidências

## Validação final do código entregue

`test-execution-summary.json` consolida 1.788 testes identificados: **1.777 aprovados, zero falhas e 11 não executados por ausência de MongoDB de teste**. Seus hashes identificam os logs principais.

- `final-backend.log`: build e suíte completa, 1.669 aprovados e 11 skips.
- `final-frontend.log`: 57 aprovados.
- `final-offline.log`: 43 regressões adicionais aprovadas, incluindo impressão e Rappidex.
- `final-harness.log`: oito verificações do harness, com a estrutura final do corpus.
- `final-frontend-build.log`, `final-typecheck.log` e `final-npm-ci.log`: build, tipos e instalação limpa.
- `backend-final-node22.log` é uma cópia da execução completa usada para conferir os 47 nomes do comparativo IA/privacidade; não deve ser somada novamente.

## Linha de base e regressões

Os arquivos `baseline-*` são anteriores às alterações. O comparativo `ai-regressions-comparison.json` documenta 47 regressões: 12 passaram e 35 falharam no código original; as 47 passaram na atualização. As falhas do log `ai-privacy-regressions-baseline-node22.log` são reproduções esperadas da base, não falhas da versão final.

Logs específicos `ai-*`, `queue-*` e `harness-updated.log` também registram etapas intermediárias da auditoria. Um nome com `final` nessa frente significa a rodada final daquela etapa, que pode anteceder a inclusão de privacidade/corpus. A autoridade para o total entregue é `test-execution-summary.json`, sem somar execuções repetidas.

`offline-before-fixture-update.log` preserva duas falhas intermediárias: a fixture carregava dependências novas como objeto vazio. Ela passou a carregar os helpers reais; as mesmas asserções de negócio passaram em `final-offline.log`.

## Desempenho

- `performance-baseline.json` / `performance-updated.json`: matriz principal de 19 cenários.
- `performance-comparison.json`: comparação das configurações e métricas dessa matriz.
- `performance-slow17-*`: comparação separada com uma conversa lenta e 17 clientes.
- `stress-baseline.json` / `stress-updated.json`: progressão, pico, fase de 20 segundos a 250/s e drenagem.
- `resistance-180s-updated.json`: ensaio adicional de 180 segundos a 50/s, sem equivalente anterior.
- `performance-final-smoke.json` / `performance-final-native.json`: verificação posterior à última correção de privacidade, em separado.
- `build-*-manifest.json`: fingerprints dos snapshots compilados, sem distribuir builds gerados.

Banco, respostas da IA e transporte são simulados. A maior parte da matriz usa polling acelerado; somente o cenário nativo inicia os timers reais. As limitações completas e os resultados desfavoráveis estão em `DESEMPENHO-ESCALABILIDADE.md`.

## Corpus, segurança e banco

`conversational-corpus-validation.json` verifica **336 casos, 42 famílias, oito catálogos, 360 turnos iniciais e oito agendas de concorrência**. Há zero avaliações reais do modelo. O template de notas permanece em branco.

`dependency-audit-production-final.json` mantém duas entradas críticas associadas à mesma vulnerabilidade SRV do driver MongoDB. `dependency-audit-all-final.json` também inclui três entradas moderadas de ferramentas de desenvolvimento. A saída não zero desses comandos foi preservada e não foi confundida com aprovação de segurança.

`mongo-local*.log` registra o bloqueio de inicialização do MongoDB local, código 100 e `open: Operation not permitted`. Nenhum resultado simulado foi apresentado como aprovação dos testes reais que ficaram pendentes.
