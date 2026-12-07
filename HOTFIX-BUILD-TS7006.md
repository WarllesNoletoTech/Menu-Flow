# Correção de compilação TS7006

O array activeOrderKeys vinha de um objeto any. Agora a entrada é unknown[] e as chaves validadas são string[]. Nenhuma mudança de comportamento, dependência ou configuração.

Validação: método linkedOrders extraído do código real e verificado com tsc --strict e tipos simulados dos modelos; erro TS7006 reproduzido antes e ausente depois. 64 testes selecionados aprovados (framework/banco/API simulados quando aplicável), inclusive regressão de chaves inválidas e pedido sem status. 235 arquivos transpilados sem erro de sintaxe. Build integral não executado: Nest CLI ausente e dependências não disponíveis no cache npm.

Atualizar somente backend; se o frontend de áudio/rolagem ainda não foi publicado, publicar também a versão anterior do frontend, que permanece idêntica neste ZIP. Não alterar variáveis ou banco.
