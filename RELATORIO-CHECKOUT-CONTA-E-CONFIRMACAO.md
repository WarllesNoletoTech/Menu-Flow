# Checkout com conta de cliente, confirmação no site e endereço salvo

Data: 11 de dezembro de 2026. Projeto: Menu Flow.

## Entrega

Esta atualização altera o pedido feito pelo cardápio digital: o cliente precisa entrar na sua conta ou criar uma, confirma o pedido dentro do site e acompanha o registro pelo próprio Menu Flow. O checkout deixa de abrir o WhatsApp da loja ou oferecer o reenvio do resumo como etapa da compra. Endereços de entrega são salvos na conta autenticada para reutilização.

Base usada: `Menu-Flow-IA-360-auditoria-ia-atendimentos.zip`, SHA-256 `67b917e26fe59e73f05e5cf27cc579887f11c747581f9d0a239efebd2365f103`. O pacote contém o projeto completo e preserva as correções anteriores de IA, atendimento, fila, caixa e integrações. O arquivo `ARQUIVOS-CHECKOUT-CONTA.txt` identifica as alterações desta atualização e `docs/checkout-conta/ALTERACOES-CODIGO.diff` permite revisar o código modificado.

## Experiência do cliente

1. O cliente abre o cardápio e monta a sacola normalmente.
2. Ao finalizar, entra em uma conta de cliente ou faz o cadastro dentro do checkout.
3. Confere contato, forma de recebimento, endereço, pagamento e total.
4. Confirma o pedido no site. Entrar ou cadastrar-se, por si só, não envia o pedido.
5. Para entrega ou retirada, vê o número e o acompanhamento do pedido. Para mesa, vê o registro na comanda e, quando configurada, a espera pela aprovação da equipe.
6. O pedido aparece em **Meus pedidos**. O endereço de entrega fica disponível em **Meus endereços** e no próximo checkout.

O pedido continua chegando ao painel da loja e às notificações já existentes. A conclusão da compra não depende de uma mensagem enviada pelo cliente. As funções de atendimento do WhatsApp continuam disponíveis pelos seus próprios caminhos.

## Conta obrigatória e isolamento

Os dois endpoints públicos de criação exigem JWT válido e papel `CUSTOMER`:

- `POST /restaurants/:restaurantId/orders`;
- `POST /restaurants/:restaurantId/table-qr/:token/orders`.

Sem sessão válida, a API responde 401. Uma sessão de administrador, lojista ou funcionário não substitui a conta de cliente e recebe 403. A propriedade do pedido vem do identificador autenticado no JWT; campos como `customerId` e `source` enviados pelo navegador são rejeitados pela validação.

Consultar o cardápio, calcular o orçamento e consultar o contexto da mesa continuam públicos. O acompanhamento individual continua protegido pelo token específico do pedido. A criação interna pela IA e o lançamento autorizado pelo garçom usam os caminhos existentes e permanecem funcionais.

Nome e telefone informados no checkout são dados de contato do pedido. Eles não dão acesso aos pedidos ou endereços de outra conta que use o mesmo telefone. A sessão de cliente também permanece separada da sessão administrativa no mesmo aparelho.

## Endereço salvo na conta

O endereço passa a ser salvo em `User.addresses`, na conta identificada pelo JWT. Esse cadastro é o que abastece `/customer/me`, **Meus endereços** e o seletor do checkout. O cadastro comercial da loja em `Customer.addresses`, organizado por telefone, continua separado; ele não é usado para escolher a conta nem importar dados de outra pessoa.

O salvamento é automático para um pedido **de entrega, feito pelo cardápio e autenticado**. Usa a cópia de endereço validada pelo backend: CEP, rua, número, bairro, cidade, UF, complemento e referência. Cidade e UF são as informações canônicas do estabelecimento. O primeiro endereço ganha a indicação de principal; endereços anteriores, seus identificadores e rótulos personalizados são preservados.

Para reconhecer o mesmo endereço, a comparação normaliza espaços, maiúsculas/minúsculas, acentos e a formatação do CEP. Número, complemento, bairro, cidade e UF distinguem destinos. Uma referência preenchida pode ser atualizada sem criar outra cópia do endereço. Informar outro destino acrescenta uma opção à conta, sem apagar as anteriores.

**Pedido e endereço são gravados na mesma transação**, juntamente com o consumo de cupom e a atualização comercial da loja. Se o salvamento falhar, a operação é desfeita integralmente. A retomada da mesma confirmação mantém um único pedido. Orçamentos, tentativas recusadas antes de criar o pedido, retirada, QR e criação interna pela IA não passam por esse salvamento de endereço na conta.

No próximo checkout, o cliente pode escolher um endereço salvo. A seleção preenche os campos e confere se a cidade, a UF e o bairro pertencem à área de entrega ativa da loja. A opção **Usar outro endereço** limpa apenas o rascunho do pedido. Consultas de CEP antigas são canceladas para não sobrescrever uma escolha recente.

O cliente pode editar a referência, alterar os demais dados ou excluir um endereço em **Meus endereços**. Esses cadastros, edições e exclusões também usam transações, evitando endereços duplicados e múltiplas opções principais em solicitações simultâneas. A edição tem DTO concreto com campos permitidos; campos de identidade e valores inválidos são rejeitados. Editar ou excluir o endereço da conta não altera os dados históricos de pedidos já registrados.

## Proteções contra pedidos duplicados

A tentativa de confirmação mantém a chave de idempotência, a conta e o corpo original. Se a conexão falhar ou a resposta se perder, a retomada consulta/confirma a mesma tentativa. Uma sessão expirada exige login novamente na mesma conta, sem converter a compra em pedido de visitante.

No QR de mesa, o backend passou a comparar também a identidade e o conteúdo da tentativa: itens, quantidades, adicionais, observações e subtotal. Reutilizar a mesma chave para outro conteúdo ou outra conta gera conflito, sem devolver o pedido alheio. Os testes concorrentes verificam um único registro para repetições da mesma confirmação.

Se o preço mudar durante a retomada, o checkout invalida a cotação antiga, consulta o total atual e exige nova confirmação do valor. Nenhuma confirmação nova é enviada apenas porque o cliente entrou na conta.

Tentativas antigas que foram iniciadas sem conta podem já ter criado pedidos. Elas não são vinculadas silenciosamente à conta nova nem reenviadas com outra chave. A interface mantém a pendência e permite liberar uma nova confirmação depois que o cliente conferir a anterior. Pedidos e endereços antigos de visitantes não são importados automaticamente por telefone.

Essas proteções tratam a repetição da mesma tentativa. Um cliente ainda pode fazer uma nova compra legítima e explicitamente confirmada.

## Ajustes complementares

- Removidos a abertura da janela de WhatsApp, o armazenamento do link de envio e o botão de reenviar o pedido no acompanhamento.
- A resposta de criação do backend deixa de gerar `whatsappUrl`.
- Login e cadastro compartilham um formulário de cliente com proteção contra envio simultâneo e resposta atrasada após fechar a tela.
- A autenticação no checkout preserva a sacola e os campos preenchidos; a seleção de outro endereço altera apenas o rascunho atual.
- O retorno do login foi endurecido para impedir navegação a origem externa por caracteres de controle ou normalização do caminho.
- O login pelo cabeçalho do QR preserva a rota da mesa.
- O histórico mostra o texto “Aguardando aprovação da equipe” para pedidos QR pendentes, e a aprovação publica a atualização após o commit da transação.

## Validação executada

| Verificação | Resultado |
|---|---|
| Tipos do frontend e backend | Aprovados |
| Build de produção Next.js | Aprovado |
| Build NestJS | Aprovado |
| Suíte backend | 2185 testes aprovados |
| Suíte frontend | 70 testes aprovados |
| Regressões offline e harness de IA | 88 testes aprovados |
| **Total da suíte executada** | **2343 aprovados; 0 falhas; 0 ignorados** |
| Acréscimo em relação à base entregue | 44 testes |
| Navegador desktop/celular | Bloqueado antes de iniciar; nenhum cenário executado |

A suíte HTTP de checkout usa controllers Nest, autenticação JWT, cadastro/login, validação de DTOs e MongoDB real em um replica set local descartável. Notificações, impressão, entrega e provedores externos são substituídos por adaptadores de teste. Os testes da interface e seus auxiliares não são apresentados como prova de entrega real pelo WhatsApp.

Foi reproduzido na base anterior que o checkout anônimo retornava HTTP 201 com link de WhatsApp e que o QR aceitava pedido sem identidade válida, sem vincular a conta. Os testes novos rejeitam esses comportamentos.

A validação adicional de endereços comprovou:

- oito cadastros simultâneos de versões equivalentes do mesmo endereço resultam em um registro e um principal;
- oito destinos distintos simultâneos permanecem cadastrados, com um único principal;
- edição e exclusão simultâneas preservam ambas as alterações;
- o salvamento do checkout pode ocorrer junto com cadastro, edição e exclusão no painel sem perder as mudanças;
- uma falha injetada depois de salvar o endereço desfaz pedido, cupom, cadastro comercial e endereço; ao tentar novamente, somente um pedido é registrado;
- duas contas com o mesmo telefone mantêm endereços e históricos separados;
- as regressões do frontend verificam preenchimento da referência, preservação do cadastro, validação geográfica e limpeza apenas do rascunho ao escolher outro endereço.

Os números da validação concorrente estão em `docs/checkout-conta/address-concurrency-final.json`, e os testes reproduzíveis estão em `customer-addresses.integration.test.js`, `customer-checkout.integration.test.js` e `fulfillment.test.js`.

### Limite da verificação em navegador

Foi preparado `scripts/checkout-account/browser-smoke.cjs`, com cenários de login, cadastro em tela pequena, sessão expirada, resposta perdida, preço alterado, QR e bloqueio de conta incorreta. **Esses cenários não chegaram a executar:** o ambiente tem o pacote Playwright e o lançador do Chromium, mas não o executável do navegador; a instalação foi bloqueada com HTTP 403. Portanto, não há aprovação visual/interativa de desktop ou celular nesta entrega. O código passou pela verificação de tipos e pelo build de produção do Next.js; as regras do checkout foram exercitadas pela suíte automatizada e pela integração HTTP/Mongo.

As evidências locais estão em `docs/checkout-conta/`. Os testes não acessaram contas, conversas, pedidos nem bancos de produção. Não houve envio real de WhatsApp, chamada de IA, impressão ou acionamento da Rappidex.

## Publicação e conferência

Esta entrega é de código validado localmente. A publicação em Heroku/Vercel não foi feita nesta sessão.

1. Publicar o backend e o frontend deste mesmo ZIP, preservando as variáveis já configuradas de cada ambiente. Não misturar o frontend antigo, que ainda pode oferecer o envio pelo WhatsApp, com esta versão.
2. Usar o Node 22 previsto no projeto. O banco deve manter o suporte a transações já exigido pelas versões anteriores.
3. Não é necessário executar migração de dados para esta atualização. A referência é um campo opcional adicionado ao endereço da conta. Os cadastros existentes continuam legíveis; novos endereços são gravados conforme os próximos pedidos.
4. Em uma conta de teste, fazer um pedido de entrega, conferir o registro único no painel e o endereço em Meus endereços. Em seguida, abrir outro checkout e selecionar esse endereço salvo.
5. Conferir também o login de uma conta existente, a retirada e o QR de mesa. Depois da confirmação, o fluxo deve permanecer no Menu Flow, sem abrir o WhatsApp da loja.

Nenhuma variável de IA, cobrança, integração ou autorização foi alterada. O pacote não inclui dependências instaladas, caches nem builds locais. Os arquivos fonte e as evidências entregues são verificados pelo manifesto SHA-256 e pela integridade do ZIP.
