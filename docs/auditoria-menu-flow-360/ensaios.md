# Evidências locais e como reproduzir

## Regressão final

Ambiente isolado com Node 22.24.0, replica set descartável MongoDB 8.0.16 e frontend Next.js 15.5.29. Compilações Nest e Next aprovadas. A verificação de tipos passou nos dois workspaces. Os totais são os emitidos pelo executor de testes do Node. Repetições para diagnóstico foram excluídas.

| Execução | Testes | Passaram | Falharam | Cancelados | Pulados | Duração do executor em ms |
|---|---:|---:|---:|---:|---:|---:|
| Backend | 2267 | 2267 | 0 | 0 | 0 | 32473.395845 |
| Frontend | 109 | 109 | 0 | 0 | 0 | 378.335442 |
| Offline e simulador | 88 | 88 | 0 | 0 | 0 | 1560.497625 |

Os primeiros testes mostraram quatro falhas no checkout, atendimento e estado do PDV. Mais três testes falharam com a projeção antiga de combos, interrupção do polling e término da fila. Depois foram reproduzidos a prévia antiga após falha parcial e o rascunho pendente após cancelamento. O teste do checkout antigo revelou uma regressão intermediária causada pela exigência indiscriminada de chave. O código final preserva o cliente legado e a revisão de preço. Nenhum teste existente foi desativado.

### Novas verificações executadas na suíte
- two operators cannot assume, reply to or resume the same active session concurrently
- simultaneous first replies have one owner and one durable output
- checkout com preço confirmado exige chave antes de gravar
- legacy checkout retries have one result across workers, scoped to a customer and an attempt
- iFood never rewinds active or cancelled orders and duplicate stages preserve the pending action
- PDV keeps the combination, customizations and official totals without persisting the raw payload
- a failing polling batch does not prevent polling the next merchants
- exhausted webhook is identifiable for reconciliation without logging its content
- replay repairs a failed inbox preview using the durable message after a worker restart
- two changes of the same cart serialize while the first interpretation is pending
- no implicit checkout with an open quote · Oi, quero uma pizza.
- no implicit checkout with an open quote · Me vê uma grande metade calabresa metade frango.
- no implicit checkout with an open quote · Qnt fica duas dessas?
- no implicit checkout with an open quote · Tira a cebola.
- no implicit checkout with an open quote · A outra é sem queijo.
- no implicit checkout with an open quote · Quero igual ao último pedido.
- no implicit checkout with an open quote · Pode mandar no endereço de sempre.
- no implicit checkout with an open quote · Não, muda só o refrigerante.
- no implicit checkout with an open quote · Cancela tudo.
- no implicit checkout with an open quote · Quero falar com alguém.
- no implicit checkout with an open quote · Faz uma de 40 e outra de 30.
- no implicit checkout with an open quote · Quero a promo de ontem.
- no implicit checkout with an open quote · Tem como dividir o sabor?
- no implicit checkout with an open quote · Pode ser aquela mesma que pedi antes.
- cancela tudo discards the open quote without cancelling a submitted order or accepting a later yes
- questions, negations and partial changes are not a draft cancellation

## Carga da fila de WhatsApp

O script executa o serviço, seus temporizadores e o MongoDB local. O transporte externo fica bloqueado. As respostas da IA e da Meta têm esperas artificiais de 25 e 10 ms. Não se mede a latência do modelo real, TLS, assinatura HTTP ou a rede do Heroku. São até três lojas e quatro conversas por loja em processamento, com agrupamento configurado em 1.800 ms. A varredura de manutenção ficou fora do ensaio.

Cada lote começa com entradas concorrentes. O script verifica loja, cliente, referências das mensagens, chaves, ausência de pedido e de execução duplicada pela mesma conversa. Para lotes de clientes distintos verifica também o marcador da resposta e o destinatário por número de origem. O limite foi de 500 eventos e 120 segundos para esvaziar um lote. Cada execução usa uma base temporária independente.

**Leitura das colunas.** Os trios de latência estão em milissegundos e seguem P50 / P95 / P99 por posto mais próximo. Recepção vai até o retorno de `receive`. Fila vai da primeira entrada da conversa ao início da IA simulada. Envio vai da primeira entrada até cada resposta simulada. Nos lotes de um cliente, as distribuições de fila e envio têm menos observações que as entradas. Traço indica ausência de chamada. A vazão divide entradas pelo tempo de drenagem.

| Série | Cenário | Recepção | Fila | Envio | Eventos/s | Lote em ms |
|---|---|---|---|---|---:|---:|
| antes | 10 fragmentos, 1 cliente | 53.84 / 75.8 / 75.8 | 120.21 / 1891.98 / 1891.98 | 186.72 / 1949.08 / 1949.08 | 5.12 | 1951.82 |
| antes | 2 áudios e 3 textos | 16.34 / 19.87 / 19.87 | 264.71 / 367.9 / 367.9 | 247.71 / 441.28 / 441.28 | 11.29 | 442.69 |
| antes | 50 em uma loja | 152.25 / 165.92 / 166.24 | 836.36 / 1441.53 / 1442.41 | 908.03 / 1508.02 / 1509.09 | 32.9 | 1519.62 |
| antes | 100 em 4 lojas | 222.66 / 231.9 / 234.53 | 1000.9 / 1797.93 / 1881.72 | 1057.04 / 1863.95 / 1948.9 | 51.02 | 1960.09 |
| antes | 400 + 4 × 25 | 901.82 / 926.5 / 930.09 | 5377.6 / 10669.43 / 11185.02 | 5434.63 / 10729.87 / 11244.46 | 43.91 | 11387.94 |
| depois | 10 fragmentos, 1 cliente | 53.7 / 62.81 / 62.81 | 109.48 / 1881.73 / 1881.73 | 174.79 / 1938.14 / 1938.14 | 5.16 | 1939.42 |
| depois | 2 áudios e 3 textos | 17.22 / 17.9 / 17.9 | — | 86.42 / 135.4 / 135.4 | 22.92 | 218.14 |
| depois | 50 em uma loja | 114.6 / 121 / 126.42 | 706.42 / 1262 / 1266.78 | 781.01 / 1330.23 / 1339.69 | 37.27 | 1341.56 |
| depois | 100 em 4 lojas | 205.54 / 215.35 / 217.97 | 803.73 / 1453.92 / 1529.11 | 867.75 / 1512.83 / 1578.07 | 63.22 | 1581.77 |
| depois | 400 + 4 × 25 | 930.42 / 962.65 / 967.34 | 5215.98 / 10246.24 / 10672.26 | 5271.48 / 10305.82 / 10731.97 | 46.25 | 10809.93 |

| Série | Cenário | Entradas salvas | Chamadas de IA | Respostas | Erros de recepção | Falhas ou incertos | RSS máximo MiB | CPU Node ms | Comandos Mongo | Soma Mongo ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| antes | 10 fragmentos, 1 cliente | 10 | 2 | 2 | 0 | 0 | 126.67 | 445.6 | 356 | 700 |
| antes | 2 áudios e 3 textos | 5 | 3 | 5 | 0 | 0 | 129.22 | 264.56 | 275 | 305 |
| antes | 50 em uma loja | 50 | 50 | 50 | 0 | 0 | 134.39 | 1675.07 | 2391 | 5530 |
| antes | 100 em 4 lojas | 100 | 100 | 100 | 0 | 0 | 151.86 | 2191.73 | 4681 | 17744 |
| antes | 400 + 4 × 25 | 500 | 500 | 500 | 0 | 0 | 287.79 | 8760.33 | 23577 | 68517 |
| depois | 10 fragmentos, 1 cliente | 10 | 2 | 2 | 0 | 0 | 126.53 | 397.64 | 359 | 622 |
| depois | 2 áudios e 3 textos | 5 | 0 | 2 | 0 | 0 | 129.78 | 173.49 | 181 | 195 |
| depois | 50 em uma loja | 50 | 50 | 50 | 0 | 0 | 134.54 | 1373.67 | 2382 | 4275 |
| depois | 100 em 4 lojas | 100 | 100 | 100 | 0 | 0 | 161.6 | 1833.18 | 4665 | 13814 |
| depois | 400 + 4 × 25 | 500 | 500 | 500 | 0 | 0 | 238.03 | 7915.04 | 23545 | 67656 |

O RSS é amostrado a cada 50 ms no processo Node, que executa os cenários em sequência. A CPU é tempo de usuário e sistema desse processo. Comandos incluem observação, preparação parcial e limpeza da base descartável. Os tempos acumulados do MongoDB se sobrepõem. Os arquivos JSON guardam contagem por comando e tempo do último envio por loja. Os dados são amostras de uma execução por série. O estado inicial, a máquina e a ordem de entrada podem variar. Uma execução intermediária do maior lote levou 11,24 s. A medição final de 10,81 s inclui o ajuste da prévia. O ajuste posterior da linguagem de cancelamento não participa desta medição, que substitui a IA.

### Falhas e concorrência

| Cenário | Evidência local | Limite |
|---|---|---|
| Prazo do provedor e limite de chamadas | Testes de prazo na fila, erro de transporte, 429, espera indicada pelo provedor e liberação de capacidade | Provedor simulado |
| Falha do banco | Erro injetado entre entrada e prévia. Testes de transação no MongoDB verificam reversão de endereço, pedido e mensagem | Sem indisponibilidade real de cluster |
| Reinício e duplicidade | Nova instância do serviço sobre os mesmos dados, registro durável de saída e webhook repetido | Sem desligamento real do host |
| Resposta ambígua | Pedido retomado após resposta perdida. Mensagem externa incerta fica para revisão | Sem perda de conexão com fornecedor real |
| Carrinho concorrente | Dois workers tentam aplicar troca de bebida e retirada de pizza na mesma conversa. A fila preserva ordem. Casos separados validam cotação e alterações | Carrinho instrumentado em memória para observar a ordem |
| Carga desigual | Mesmos números em lojas diferentes, uma com 400 entradas e quatro com 25 cada | Sem teste prolongado nem centenas de lojas |

## Chromium

Frontend compilado e navegador Chromium reais com serviços substituídos. Os nove fluxos de checkout abaixo verificaram ausência de janelas extras, de navegação para o WhatsApp e de falhas de execução na página.

| Fluxo | Chamadas para registrar | Pedidos na API de teste | Janelas extras |
|---|---:|---:|---:|
| guest-login-no-whatsapp | 1 | 1 | 0 |
| guest-registration-mobile | 1 | 1 | 0 |
| expired-session-reuses-confirmation | 2 | 1 | 0 |
| lost-response-retry-does-not-duplicate | 2 | 1 | 0 |
| changed-price-after-reauth-needs-new-confirmation | 3 | 1 | 0 |
| qr-requires-customer-account | 1 | 1 | 0 |
| wrong-customer-cannot-replay-pending-order | 0 | 0 | 0 |
| staff-account-cannot-authorize-customer-order | 0 | 0 | 0 |
| legacy-guest-attempt-never-replayed | 0 | 0 | 0 |

Ensaios complementares com instrumentação temporária no Playwright verificaram administrador com filtro de cidade, resposta atrasada, paginação, retorno à aba e leitura. No lojista foram verificados rótulos dos três canais, IDs visuais repetidos, busca, complementos, ação manual, motivos de cancelamento, preparo e pronto para as modalidades de entrega. A notificação de mudança na corrida simulada atualizou o cartão sem segundo despacho.

A verificação de largura usou 390×370, 320×700, 390×844, 844×390, 768×1024 e 1366×768 com zoom CSS de 125% neste último caso. Nenhuma das dez configurações de página abaixo apresentou largura do documento excedendo a janela em mais de um pixel. Na conversa ocupada, o campo de resposta ficou desabilitado. A redução de altura aproxima a área disponível com teclado aberto. As listas sintéticas não cobrem todos os estados e textos possíveis.

- `/admin/integracoes?aba=ifood`
- `/admin/integracoes?aba=rappidex`
- `/empresa/whatsapp`
- `/empresa/mesas`
- `/empresa/faturamento`
- `/empresa/notificacoes`
- `/funcionario/mesas`
- `/funcionario/conta`
- `/cliente/enderecos`
- `/cliente/conta`

## Reprodução em ambiente isolado

Usar a raiz do monorepositório, dependências do lockfile, Node 22, binário local compatível do MongoDB, Chromium e Playwright. O wrapper cria e remove uma base exclusivamente local. As variáveis de caminho abaixo devem apontar aos binários ou pacotes instalados. Não fornecer credenciais de loja.

```sh
npm ci
NEXT_PUBLIC_API_URL=http://127.0.0.1:3001 npm run build
npm run typecheck
MONGOD_BINARY=/caminho/mongod node scripts/phase1/with-local-mongo.cjs npm run test:ia360
MONGOD_BINARY=/caminho/mongod AUDIT_OUT=/tmp/relatorio-carga.json node scripts/phase1/with-local-mongo.cjs node scripts/latency/audit-360.cjs
PLAYWRIGHT_MODULE_PATH=/caminho/playwright CHROMIUM_BINARY=/usr/bin/chromium CHECKOUT_BROWSER_EVIDENCE=/tmp/checkout-360 node scripts/checkout-account/browser-smoke.cjs
```

Para reproduzir a referência, usar uma cópia separada da base `054ee27` e trazer apenas os dois scripts de `scripts/latency` alterados nesta PR. Os cenários complementares de viewport e painel foram executados fora da suíte. Para repeti-los, iniciar o build local, interceptar a API com dados sintéticos dos papéis indicados, variar as dimensões acima e comparar `document.documentElement.scrollWidth` a `innerWidth`. Enviar uma resposta atrasada da aba anterior e um aviso por socket enquanto a outra aba estiver ativa. Confirmar que o grupo, os contadores e a loja exibida permanecem corretos.
