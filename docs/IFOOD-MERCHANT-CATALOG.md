# Menu Flow • Merchant e Catalog

## Antes de gravar

Em **Integrações**, acesse **iFood Merchant** pelo painel do administrador ou do lojista. Para mostrar todas as lojas autorizadas, use o administrador geral. O lojista vê apenas o próprio estabelecimento. O administrador pode ver lojas ainda sem vínculo, mas precisa configurar o vínculo do aplicativo escolhido para operá-las.

| Tela | Aplicativo selecionado | Vínculo necessário no Menu Flow |
| --- | --- | --- |
| Merchant | Menu Flow PDV | Recebimento pelo PDV habilitado na loja |
| Merchant | Menu Flow Logistics | Logistics em TEST ou LIVE para o mesmo Merchant ID |
| Catalog | Menu Flow PDV | Recebimento pelo PDV habilitado na loja |

Use **somente a loja e os aplicativos de teste** nas gravações. As ações são enviadas à API do iFood e podem interromper pedidos, alterar horários e publicar produtos. Selecionar Logistics em TEST não transforma uma loja de produção em uma loja de testes.

1. Confira as permissões do aplicativo no Developer Portal e o vínculo da loja em Integrações. O servidor reutiliza as configurações existentes. O PDV usa `IFOOD_PDV_ENABLED`, `IFOOD_CLIENT_ID` e `IFOOD_CLIENT_SECRET`. Logistics usa `IFOOD_LOGISTICS_ENABLED`, `IFOOD_LOGISTICS_CLIENT_ID` e `IFOOD_LOGISTICS_CLIENT_SECRET`. Mantenha os segredos no servidor.
2. Clique em **Listar lojas**. Compare o Client ID exibido com o do aplicativo de teste e confira o Merchant ID. Se os dois perfis apontarem para o mesmo par de credenciais, os logs ficarão no mesmo aplicativo. Para dois Client IDs distintos, separe as evidências por aplicativo.
3. Abra o Portal do Parceiro na mesma loja em outra aba. Grave a janela inteira, com data e hora visíveis e notificações privadas desativadas. Mantenha senhas, tokens e dados de terceiros fora do vídeo. Grave um arquivo por cenário.

## Merchant • repetir em PDV e Logistics

Selecione o aplicativo antes de listar as lojas. Confira cada resultado no Portal do Parceiro durante a gravação. Atualize a página do portal se necessário.

| Vídeo | Ações |
| --- | --- |
| M1 • Informações | Clique em **Listar lojas**, escolha a loja, abra **Detalhes da loja** e mostre os dados completos. Clique em **Consultar disponibilidade** e mostre as operações e os canais retornados. |
| M2 • Pausa | Informe motivo, início e fim. **Preencher 30 minutos** sugere o próximo minuto no horário de Brasília. Confira se a loja de teste usa esse fuso no iFood. Clique em **Cadastrar pausa** e confirme. Confira a pausa no portal. Aguarde o início, clique em **Listar pausas** e confira o estado ativo nos dois sistemas. Clique em **Remover pausa**, confirme e mostre a nova consulta e o portal. |
| M3 • Horários | Clique em **Consultar horários**. Anote a agenda original. Edite ou exclua apenas os turnos do fim de semana e use **Adicionar turno**. Confira a tabela abaixo, inclusive os intervalos. Revise a semana toda, clique em **Salvar horários no iFood**, confirme e consulte novamente. Mostre os mesmos horários no portal. |

| Dia | Abertura | Fechamento |
| --- | --- | --- |
| Sábado | 10h00 | 19h00 |
| Domingo | 09h00 | 12h00 |
| Domingo | 13h00 | 16h00 |
| Domingo | 17h00 | 23h00 |

A gravação de horários substitui a semana. O servidor consulta novamente a agenda antes de enviar e rejeita uma edição desatualizada. Confira as viradas de dia. Se a agenda mudou, consulte de novo e refaça a alteração. Restaure a agenda original da loja de teste ao fim da demonstração, se necessário.

## Catalog • somente PDV

Abra **iFood Catalog → Listar lojas → loja de teste → Consultar catálogos**. Selecione o catálogo correto. Esta tela opera o catálogo remoto do iFood. O cardápio digital local permanece independente. Prepare fotos JPG ou PNG menores que 5 MB. Use itens padrão e evite produtos compartilhados com outras categorias.

1. **C1 • Categoria e item.** Em **Nova categoria**, digite **Teste Homologação** e clique em **Criar categoria**. Confira a categoria selecionada, abra **Novo item**, digite **Produto Teste**, mantenha **Ativo**, informe o preço e escolha a foto. Mostre a prévia, clique em **Criar item no iFood** e confira o retorno.
2. **C2 • Grupo e complementos.** Na mesma categoria, clique em **Abrir item** e em **Novo grupo de complementos**. Dê nome ao grupo. Para cada um dos dois complementos, informe nome e preço, selecione a foto e confirme **Ativo**. Clique em **Criar grupo e complementos**. Mostre o grupo com os dois complementos na consulta.
3. **C3 • Alterações.** Troque o nome e a foto do item e clique em **Salvar nome e foto**. Para demonstrar o lote, use um segundo item exclusivo de teste na mesma categoria. Selecione os dois, informe os novos preços e clique em **Atualizar preços**. Selecione os dois novamente e clique em **Pausar selecionados**. Abra o item e, para cada complemento, inclusive o segundo, altere nome e foto, salve, atualize o preço e pause. Confira o retorno após cada ação. Se aparecer **Consultar lote**, acompanhe até a conclusão antes de prosseguir.

| Alteração | Requisição ao iFood |
| --- | --- |
| Preços dos itens | `PATCH /items/price` |
| Disponibilidade dos itens | `PATCH /items/status` |
| Preço de um complemento | `PATCH /options/price` |
| Disponibilidade de um complemento | `PATCH /options/status` |

Salve uma alteração por vez. A tela recarrega os dados após cada gravação. Se houver falha de conexão, consulte o resultado antes de reenviar para evitar duplicação.

## Envio ao suporte

Para cada aplicativo de teste, acesse **Developer Portal → Logs da API → HTTP Requests**. Selecione o aplicativo e o período das gravações, clique em **Buscar** e baixe os logs. Confira os métodos, os horários e as respostas. Anexe os logs ao respectivo chamado. Envie um link individual do Drive por cenário e teste o acesso antes de enviar.

Modelo para cada chamado

> Olá! Seguem as evidências do módulo [Merchant ou Catalog] para o [Menu Flow PDV ou Menu Flow Logistics]. Usei o aplicativo de teste com client_id [ID]. Os logs HTTP estão anexados.
>
> 1. [Cenário 1] — [data, hora e fuso] — [link do vídeo]
> 2. [Cenário 2] — [data, hora e fuso] — [link do vídeo]
> 3. [Cenário 3] — [data, hora e fuso] — [link do vídeo]
>
> Podem confirmar o recebimento e informar a disponibilidade para agendamento?

## Referências

- [Merchant no iFood Developer](https://developer.ifood.com.br/pt-BR/docs/food/guides/modules/merchant/introduction)
- [Catalog no iFood Developer](https://developer.ifood.com.br/pt-BR/docs/food/guides/modules/catalog/introduction)
- [Operações do catálogo](https://developer.ifood.com.br/pt-BR/docs/food/guides/modules/catalog/endpoints)
