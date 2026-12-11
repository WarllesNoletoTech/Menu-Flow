# Menu Flow — fase 1: validação e correções

Data: 11/12/2026. Referência de horário: Brasília.

## Resultado

**Validação local aprovada: 2.235 testes aprovados, zero falhas, zero testes ignorados.** A instalação reproduzível, a checagem de tipos e os builds de frontend e backend concluíram. A API real foi iniciada em modo de produção, com banco local isolado, para verificar os fluxos HTTP.

O pacote inclui as correções de prioridade alta anteriores, os ajustes adicionais encontrados nesta validação e o tratamento do caso de WhatsApp apresentado durante a execução. Os arquivos do pacote original foram preservados; nenhuma dependência foi atualizada nesta fase.

A publicação e a homologação com provedores reais continuam pendentes. Não houve deploy, acesso ao MongoDB de produção, envio de WhatsApp real, criação de entrega real no Rappidex ou chamada paga à OpenAI.

## 1. Base e integridade

- Base: `Menu-Flow-IA-360-correcoes-prioridade-alta.zip`.
- Tamanho da base: 5.068.583 bytes; 875 arquivos.
- SHA-256 da base: `6747c3a77f196a9e85ff76ae259ecc52313ea99298c8654c242c7f2fa39991a1`.
- O CRC do ZIP e os 874 hashes do manifesto original foram conferidos antes da edição.
- O novo ZIP contém manifesto SHA-256 reconstruído. Ele inclui código, testes permanentes, este relatório e evidências da execução. Dependências instaladas, bancos temporários e diretórios gerados de build ficam fora do pacote.

## 2. Ambiente e verificações

| Verificação | Resultado |
|---|---|
| Node.js | 22.24.0 |
| npm | 10.9.9 |
| TypeScript do lockfile | 5.9.3 |
| MongoDB usado nos testes | 7.0.16, replica set local de um nó |
| `npm ci` | Concluído com o lockfile original |
| `npm run typecheck` | Aprovado para frontend e backend |
| `npm run build` | Aprovado para frontend e backend |
| Backend na suíte agregada | 2.090 aprovados |
| Frontend na suíte agregada | 57 aprovados |
| Testes offline e harness na suíte agregada | 88 aprovados |
| Total da rodada final | 2.235 aprovados; 0 falhas; 0 ignorados |
| Inicialização real da API | Aprovada com `NODE_ENV=production` e configuração local válida |
| `npm audit` | Executado; 2 entradas críticas e 3 moderadas, detalhadas abaixo |

As contagens acima vêm de uma única execução agregada final. Os testes direcionados realizados antes não foram somados novamente. Mensagens de falha simulada nos logs fazem parte dos cenários de tratamento de erro; os resumos TAP registram o resultado das asserções.

Os testes que exigem banco utilizaram um processo MongoDB novo, restrito a `127.0.0.1`, com nomes de bancos temporários exclusivos. As transações, índices únicos, gravações condicionais e controle de versão foram exercitados no banco real. Respostas de Meta, OpenAI e Rappidex foram simuladas quando necessárias. Isso não mede capacidade de produção nem comprova integração real com esses serviços.

## 3. Correções adicionais feitas nesta fase

### Checkout e adicionais

O fingerprint tratava `addons` ausente e `addons: []` como equivalentes, embora o cálculo de preço use os nomes legados de adicionais somente no primeiro caso. Uma repetição com a mesma chave poderia devolver um pedido com adicionais diferentes.

A assinatura agora preserva essa distinção. Os testes usam o cálculo real dos adicionais e validam o conflito no checkout WEB e IA. Repetições idênticas continuam devolvendo o pedido original. Tentativas persistidas com a representação antiga podem exigir conferência manual ao receber um conflito; não há criação automática de uma nova tentativa.

Limite de cobertura: o QR público de mesa mantém o mecanismo anterior de repetição pela chave, sem esta mesma comparação do conteúdo. Esse caminho não recebeu o ajuste de fingerprint WEB/IA e fica registrado para revisão específica; não se deve generalizar a garantia deste comparador a todos os canais.

### Cancelamento e andamento Rappidex

- Cancelamentos diretos e da fila agora compartilham a reserva atômica. Um segundo solicitante recebe conflito enquanto outro aguarda a confirmação remota.
- Respostas HTTP atrasadas não substituem um webhook mais recente nem consomem a reserva de uma tentativa posterior.
- A conclusão condicional de cancelamento é conferida. Uma resposta antiga sem correspondência no banco não autoriza o chamador a cancelar localmente; um cancelamento já confirmado é reconhecido pela releitura.
- O horário local de recebimento da resposta HTTP deixou de substituir o cursor temporal dos webhooks. Isso evita descartar um evento remoto válido apenas por ter chegado depois da resposta HTTP.
- A API aplica a regra que a interface já possuía: saída/conclusão manual ficam bloqueadas enquanto a criação remota está pendente ou incerta. Recusas explícitas, como `NOT_LINKED`, continuam permitindo a entrega manual.
- O worker cria entregas somente nos estados `ACCEPTED`, `PREPARING` e `READY`. Pedidos históricos já em saída ou concluídos manualmente não entram em novas criações automáticas.

As regressões incluem duas instâncias disputando a mesma operação, callbacks duplicados, respostas obsoletas, troca de reserva, controle de versão real e cancelamento enquanto a criação está em andamento. Registros históricos produzidos por versões antigas, com resultado remoto desconhecido, ainda podem exigir reconciliação operacional com o Rappidex.

### Mesas, autenticação e pedidos do funcionário

As correções do pacote anterior foram validadas com MongoDB e HTTP reais:

- Falha na auditoria reverte transferência e troca de garçom junto com os pedidos.
- Duas comandas não conseguem ocupar simultaneamente a mesma mesa de destino.
- Junção mantém os IDs de mesa únicos; transferência interna inválida é recusada.
- Transferência concorrente com pagamento ou fechamento mantém saldos e vínculos consistentes.
- Abertura e desativação concorrentes da mesma mesa não são aceitas simultaneamente.
- Redefinição de senha invalida o JWT anterior nos guards obrigatório e opcional e na conferência de perfil usada por sockets.
- A API HTTP manteve um pedido ativo antigo mesmo com 230 pedidos históricos; a paginação alcançou o histórico além do limite anterior de 200.
- Funcionários de duas lojas receberam somente os pedidos da própria loja. Acesso ao endpoint de outra loja foi negado.
- Login, CORS e bloqueio do bootstrap administrativo em produção foram testados na API real local.

Dois testes antigos de identidade foram adaptados ao retorno assíncrono e às consultas separadas de pedidos ativos/históricos, mantendo as verificações de ObjectId e de recusa de identificadores inválidos.

## 4. Caso de WhatsApp apresentado nas imagens

### O que foi confirmado

A conversa chegou à coleta do endereço. Após `graciliano ramos aripuana`, o painel mostrou recuperação pendente e enviou uma mensagem genérica de interrupção.

No código, essa mensagem é emitida quando uma exceção escapa do atendimento e a fila retoma um turno já iniciado sem uma resposta registrada. A primeira nova tentativa aguarda aproximadamente 5 a 10 segundos, além do processamento e envio. O intervalo das imagens é compatível com esse caminho, mas não identifica a exceção original nem comprova timeout da OpenAI.

O texto foi reproduzido no serviço atual com os dois caminhos de `AI_FIRST`: preservou o carrinho e pediu o número, sem lançar exceção e sem chamar o modelo. Portanto, **a frase em si não foi demonstrada como causa da interrupção de produção**. Os logs do backend no horário do ocorrido foram solicitados para confirmar essa causa.

### Ajustes entregues

1. **Recuperação da etapa salva:** quando existe carrinho em coleta de entrega/retirada, rua/número/bairro, localização, pagamento, troco ou nome, a recuperação usa o estado persistido para retomar a pergunta pendente. Não reaplica a mensagem, não executa uma nova compra e não chama o modelo. Quando há confirmação de pedido em conferência, permanece o caminho próprio de reconciliação.
2. **Rua e bairro na mesma mensagem:** quando a rua ainda está faltando, um sufixo correspondente a bairro ativo cadastrado pode ser separado se restarem pelo menos duas palavras no nome da rua. Fragmentos ambíguos, bairros desconhecidos e referências não são forçados a esse formato.
3. **Diagnóstico técnico seguro:** o log da exceção inclui etapa e identificadores internos para correlação, além de tipo/código permitido. Não inclui texto da conversa, endereço, telefone, senha ou token.

No cenário de regressão, `graciliano ramos aripuana` registra a rua e o bairro cadastrado, pergunta apenas o número e avança para localização/pagamento. Pizza, dois sabores e bebida permanecem no carrinho. Nenhuma chamada ao modelo ou criação de pedido ocorreu antes da confirmação; após `sim`, houve uma única criação simulada.

Se uma interrupção ocorrer antes de um campo ser gravado, a recuperação pergunta esse campo novamente. Se a gravação já ocorreu, usa o próximo campo pendente. Os testes não substituem a análise dos logs da ocorrência real.

## 5. Dependências e requisito do MongoDB

O lockfile continua com `mongoose` 8.24.13 e `mongodb` 6.22.0. O audit atual indica duas entradas críticas (`mongodb` e sua propagação para `mongoose`) pela mesma cadeia de descoberta SRV. Não são duas falhas críticas independentes.

A mitigação oficial do advisory GHSA-qmhq-mh7j-xr7c é usar `mongodb://` com hosts explícitos. O helper do projeto impede a inicialização com `mongodb+srv://`, e os testes verificam essa recusa. Fonte primária: https://github.com/mongodb/node-mongodb-native/security/advisories/GHSA-qmhq-mh7j-xr7c

**Antes de publicar, confira a variável `MONGODB_URI` do ambiente.** Se ainda usar SRV, obtenha do provedor a URI padrão com a lista correta de hosts e preserve TLS, replica set, autenticação e demais opções. Trocar somente o prefixo não produz uma conexão válida.

O audit também apresenta o advisory moderado OIDC GHSA-c5cf-gf4q-92vj na mesma dependência. Seu caminho exige callbacks OIDC e `ENVIRONMENT`; essas opções não foram encontradas nos pontos de conexão da aplicação revisada. Uma atualização definitiva deve considerar driver pelo menos 7.9.0, Mongoose compatível e o override atual que mantém a série 6.x. Fonte primária: https://github.com/mongodb/node-mongodb-native/security/advisories/GHSA-c5cf-gf4q-92vj

As três entradas moderadas adicionais do resumo pertencem às ferramentas de desenvolvimento `@nestjs/cli`, `glob` e `minimatch`. Nenhum `audit fix --force` ou upgrade principal foi aplicado. O audit permanece com saída não zero; a validação funcional aprovada não transforma essa saída em aprovação de dependências.

## 6. Como reproduzir

Na raiz do pacote, com Node 22.x:

```sh
npm ci
npm run typecheck
npm run build
npm audit
```

Para executar todos os testes com um MongoDB temporário, informe o caminho de um binário `mongod` compatível:

```sh
MONGOD_BINARY=/caminho/absoluto/mongod node scripts/phase1/with-local-mongo.cjs npm run test:ia360
```

Esse wrapper foi validado em Linux. Ele cria um novo replica set local, configura as variáveis de teste, executa a suíte e encerra/remove o banco temporário. Não reutiliza `MONGODB_URI` de produção. Os testes permanentes adicionais começam com `phase1-` em `Menu-Flow-backend/test`.

## 7. O que falta para fechar a homologação externa

1. Publicar backend e frontend desta mesma versão em ambiente de homologação e conferir Node 22, `FRONTEND_URL`, `NEXT_PUBLIC_API_URL`, URI MongoDB padrão, transações e índices.
2. Executar uma compra completa pelo WhatsApp de teste, com a configuração real de Meta/OpenAI, conferindo mensagens e registro único do pedido.
3. Validar uma entrega de teste no Rappidex, incluindo aceite, liberação, callbacks, falha temporária e cancelamento, com idempotência remota conferida.
4. Conferir os logs do horário da interrupção mostrada nas imagens e relacioná-los à versão efetivamente publicada.

O endereço público do sistema, isoladamente, não confirma que esse ZIP foi publicado nem permite inspecionar variáveis privadas do backend. Impressora física, áudio, capacidade de carga e melhorias de prioridade média não foram homologados nesta fase.

## Evidências do pacote

Os logs da rodada final, build, tipagem, instalação e audit estão em `docs/validacao-fase1/`. O arquivo `RESULTADOS-FASE1.json` contém as contagens estruturadas. `ARQUIVOS-FASE1.txt` identifica os arquivos alterados e adicionados em relação ao ZIP de entrada.

Os relatórios anteriores do pacote foram mantidos como histórico; para o estado desta entrega, prevalece este relatório.
