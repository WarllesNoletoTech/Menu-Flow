# Hotfix de build, login e WhatsApp — Menu Flow

Base: Menu-Flow-mensalidades-whatsapp-corrigido.zip.

## Alterações
- Backend: `src/whatsapp/whatsapp-ai.service.ts`: validação do tipo da mensagem e declaração `text: string` antes de `trim`, `split`, `map` e `some`. Corrige a origem dos dois TS7006 reportados pelo Heroku sem desativar o modo strict. Mensagens sem texto válido retornam null.
- Frontend: `components/home/Header.tsx`: um Login unificado (`/login`) e uma chamada Solicitar demonstração, com menu de conta preservado para sessões autenticadas. Menu móvel mantém os links de navegação sem duplicar o login.
- Frontend: `app/page.tsx`: botão flutuante circular, verde #25D366, símbolo branco do WhatsApp, título e rótulo acessível; link direto com mensagem predefinida. Removida a duplicação de contato comercial no rodapé. Sem número válido, o contato continua disponível pela seção de contato e não há botão flutuante que aponte para um número inventado.
- Frontend: `app/login/page.tsx`: uma única chamada comercial, Solicitar demonstração; mantém cadastro do cliente e login unificado.
- Ícone vetorial existente: Bootstrap Icons (MIT; NOTICE-BOOTSTRAP-ICONS.txt). Representa a marca WhatsApp, não é um arquivo original baixado do portal da Meta (portal não acessível sem login).

## Validação desta revisão
- `npm test --workspace @menu-flow/frontend`: 32 aprovados, 0 falhas.
- Compilação isolada, TypeScript `--strict`, do trecho de tratamento de endereço extraído do serviço atualizado: sucesso. Quatro verificações de comportamento passaram (endereço válido, CEP inválido, número ausente, mensagem não textual).
- Transpilação/verificação de sintaxe dos quatro arquivos modificados: sucesso.
- Builds completos NestJS e Next.js e inspeção visual no navegador não executados neste ambiente: dependências não instaladas e registry npm indisponível. Não declarar homologação de produção.

## Implantação
Atualize os quatro arquivos nos respectivos repositórios (backend e frontend). Faça build em ambiente com dependências instaladas. Mantenha `NEXT_PUBLIC_MENU_FLOW_WHATSAPP` no Vercel, com o telefone comercial em formato internacional. Nenhuma variável nova nem alteração de banco de dados é necessária. Após build bem-sucedido, faça deploy no Heroku e Vercel. Verifique login de todos os perfis e botões de demonstração em desktop e celular. O WhatsApp abre a mensagem pronta, mas o visitante deve pressionar Enviar.

O aviso do Heroku sobre node_modules versionado é independente do erro TS7006; revise o repositório e remova node_modules do controle de versão se necessário, sem confundir isso com a correção de build.
