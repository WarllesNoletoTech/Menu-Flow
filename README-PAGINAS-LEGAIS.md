# Páginas legais do Menu Flow — atualização de 08/11/2026

## Escopo

Foram **adicionados** quatro arquivos ao frontend Next.js, sem editar arquivos existentes:

- `Menu-Flow-frontend/components/legal/LegalPage.tsx`
- `Menu-Flow-frontend/app/politica-de-privacidade/page.tsx`
- `Menu-Flow-frontend/app/termos-de-uso/page.tsx`
- `Menu-Flow-frontend/app/exclusao-de-dados/page.tsx`

Os arquivos usam o App Router do Next.js 15 e as classes Tailwind já presentes no projeto. As três rotas são públicas; não dependem de login, API ou banco de dados.

## Atenção: versão do projeto

O arquivo ZIP recebido tem arquivos datados de setembro de 2026 e pode não corresponder ao código atualmente publicado na Vercel. **Não substitua a versão atual pelo projeto inteiro deste ZIP**. Utilize o pacote de atualização aditiva (`MenuFlow_Paginas_Legais_APENAS_ARQUIVOS.zip`) sobre a versão mais recente do repositório.

## Links para cadastrar na Meta (somente após deploy e teste)

- Política de Privacidade: `https://www.menuflowapps.com/politica-de-privacidade`
- Termos de Uso: `https://www.menuflowapps.com/termos-de-uso`
- Instruções de Exclusão de Dados: `https://www.menuflowapps.com/exclusao-de-dados`

No campo "Exclusão de dados do usuário" da Meta, selecione **URL de instruções de exclusão de dados**. Esta implementação é uma página de instruções, **não** uma API automática de exclusão nem um callback.

## Publicação segura

1. Faça backup ou commit da versão atual do frontend.
2. Copie somente os quatro arquivos para o frontend da versão atual, mantendo os caminhos das pastas.
3. Rode `npm run typecheck` e `npm run build` no frontend.
4. Publique na Vercel.
5. Teste as três URLs em janela anônima. Confirme que retornam HTTP 200 e que os links funcionam.
6. Inclua links para essas páginas no rodapé da **versão atual** da homepage. Não sobrescreva seu `app/page.tsx` com o arquivo antigo deste ZIP.
7. Só depois de testar, preencha as URLs na Meta.

### Exemplo de links para incluir no rodapé atual

```tsx
import Link from 'next/link';

<nav aria-label="Informações legais" className="flex flex-wrap justify-center gap-4">
  <Link href="/politica-de-privacidade">Política de Privacidade</Link>
  <Link href="/termos-de-uso">Termos de Uso</Link>
  <Link href="/exclusao-de-dados">Exclusão de Dados</Link>
</nav>
```

## Informações a validar antes da publicação em produção

- O e-mail `menuflow09@gmail.com` foi obtido do print de configurações básicas da Meta. Confirme que é um endereço atendido pela operação e que o suporte de privacidade responderá por ele.
- Revise os documentos com o responsável jurídico/privacidade e informe a razão social/identificação do operador conforme exigências aplicáveis.
- Confirme que as descrições de armazenamento, integrações e direitos correspondem aos processos efetivamente utilizados pela plataforma.
- Páginas públicas, por si só, **não** removem o bloqueio `131031` da Meta.

## Checagem

- Os novos componentes não acessam `window`, cookies, APIs privadas, serviços externos ou estado de autenticação.
- Nenhum arquivo de backend, Rappidex, cobrança, checkout, WhatsApp webhook ou outros recursos existentes foi alterado.
