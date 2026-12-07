# RC4.4 — validação real
- Regressão isolada do método setBudget (TypeScript strict): reproduziu TS7034 e TS7005 com declaração antiga, zero diagnósticos com a nova. O script extrai o método do arquivo real e usa contratos mínimos de teste para Nest/Mongoose, não substitui o typecheck da aplicação.
- Backend: 88 testes selecionados (48 existentes + 40 novos), compilação sintática via transpileModule. Não testa integração real Meta/OpenAI/MongoDB/Rappidex.
- Frontend: 46/46 testes JS após tsc das bibliotecas de teste com tipos Node disponíveis globalmente. Frontend sem alterações nesta versão.
- 273 arquivos TS/TSX transpilados sem erro sintático.
- npm ci encerrou por timeout; nest build indisponível (nest: not found). Typecheck integral falhou por dependências ausentes, com erros em cascata. Três arquivos de testes adicionais ficaram bloqueados por @nestjs/common ausente. Não há certificação de build ou homologação em produção.
- Sem novas dependências, variáveis, migrações, alterações de preços/financeiro ou deploy realizado.
- Para reproduzir com dependências instaladas na raiz: `node scripts/check-whatsapp-budget-types.cjs`; `npm run typecheck --workspace @menu-flow/backend`; `npm run test --workspace @menu-flow/backend`; `npm run build --workspace @menu-flow/backend`. Para o conjunto completo, `node scripts/check-release.js`.
- Teste manual: habilitar modo híbrido na loja de teste; pedir pizza de dois sabores, combo, marmita, açaí e outros produtos efetivamente cadastrados; enviar consultas de preços, gírias, endereço em etapas e localização; confirmar apenas após revisão; testar áudio real e verificar logs de erros e custos.
