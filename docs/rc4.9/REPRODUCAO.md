# Reproduzir testes selecionados

Preferir o ambiente real com Node 22 e `npm ci`, depois `npm test --workspace @menu-flow/backend`.

Neste ambiente sem dependências, emitiu-se JS com TypeScript global 5.8.3 (`transpileModule`, target ES2022, CommonJS, experimentalDecorators e emitDecoratorMetadata). A execução isolada, após emitir os arquivos backend em dist, foi:

```sh
cd Menu-Flow-backend
NODE_OPTIONS="--require=$(realpath ../docs/rc4.9/dependencias-simuladas.cjs)" node --test test/whatsapp-*.test.js test/whatsapp.manual-only.test.js test/whatsapp.recipient.test.js test/whatsapp.signup.test.js
```

Não usar esses stubs em produção. `test/whatsapp.test.js` (controller) e outras suítes integrais não foram executadas por falta de dependências. O teste de checkout usa quote e create simulados, não um pedido real.
