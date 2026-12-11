# Medição de agendamento com MongoDB local

`queue-mongo.cjs` executa o serviço WhatsApp compilado com persistência real em um replica set MongoDB descartável. Usa o despertar normal da fila e a varredura de segurança de 2 segundos. A IA e o envio à Meta são substituídos por respostas sintéticas com atrasos controlados; chamadas HTTP externas são recusadas.

## Executar

Na raiz do projeto, com Node.js 22.x, dependências do lockfile instaladas e um executável MongoDB compatível com o computador:

```bash
npm run build --workspace @menu-flow/backend
MONGOD_BINARY=/caminho/absoluto/para/mongod node scripts/phase1/with-local-mongo.cjs \
  node scripts/latency/queue-mongo.cjs \
  --dist Menu-Flow-backend/dist \
  --label atualizado \
  --out resultado-latencia.json
```

O wrapper inicia um banco novo em `127.0.0.1`, escolhe uma porta livre, cria o replica set e remove os dados temporários no final. O benchmark recusa uma URI externa. Para comparar outra versão, compile-a separadamente e informe seu diretório `dist` em `--dist`; mantenha os mesmos parâmetros e execute as versões sem outras tarefas pesadas em paralelo.

## Cenários

- Uma mensagem chega em outra conversa enquanto uma chamada lenta da mesma loja continua ativa.
- Um cliente responde novamente enquanto outra conversa da loja ainda está lenta.
- Sessenta e cinco conversas da mesma loja, com uma chamada inicial lenta.
- Saída manual atrás de uma entrada já iniciada, cujo prazo de recuperação ainda não venceu.
- Saudação, pergunta com interrogação e dois fragmentos separados por 200 ms.

O arquivo JSON registra a configuração, a versão do Node, o hash do worker compilado, os tempos e a integridade das mensagens. O agrupamento padrão de 1.800 ms é mantido. A chamada lenta dura 5.000 ms, as demais interpretações 25 ms e a aceitação simulada pela Meta 10 ms.

Cada cenário é uma amostra controlada. Os resultados não são percentis de produção, tempo de entrega ao aparelho nem estimativa de quantos lojistas a infraestrutura suporta. As rotinas de encerramento de sessões ficam adiadas para isolar o agendamento. A soma das durações dos comandos MongoDB pode se sobrepor no tempo e não representa o tempo total do cenário.

Os totais de comandos MongoDB incluem as consultas de observação do próprio benchmark e a limpeza do banco. Não representam apenas consultas da aplicação. Em particular, quando a resposta rápida chega antes da chamada lenta, o observador acompanha a drenagem por mais tempo; não use essa contagem bruta para concluir que o worker passou a consultar mais o banco.

## Regressões permanentes

As regressões estão na suíte normal `npm run test:ia360`, incluindo:

- `latency-address-null.integration.test.js`: persistência real do endereço, retomada, `carrinho` e preservação dos itens.
- `latency-settings-reservation.test.js`: configuração atual em cada reserva de uso da IA.
- `whatsapp-queue-latency.test.js`: reposição de vagas, encerramento do lote, exclusão mútua, atendimento manual e controles de parada.
- `whatsapp-provider-fairness.test.js`: rotação entre lojas, ordem interna e cancelamentos sem consumo de capacidade.

Para que os testes de integração sejam executados, rode a suíte pelo mesmo wrapper de MongoDB local. Os relatórios da execução entregue estão em `docs/validacao-latencia/`.
