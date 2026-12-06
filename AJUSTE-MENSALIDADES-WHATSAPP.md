# Menu Flow — sincronização das faixas e contatos comerciais

Base: Menu-Flow-atualizacao-etapas-3-a-6-suporte.zip. Esta revisão não modifica a taxa de desenvolvimento, repasses semanais, IA, login, chamados, regras de pedidos ou as integrações operacionais.

## Mensalidades

Causa identificada: o sistema anterior gravava o ID do modelo padrão no estabelecimento, mesmo quando não existia um acordo específico. Depois da troca do modelo padrão, estimativas e geração de mensalidades podiam continuar lendo o plano anterior, enquanto a página inicial mostrava o novo plano. O formulário também iniciava com três faixas fixas e convertia entradas monetárias inválidas em zero.

- A tela /admin/cobrancas/planos abre o modelo padrão salvo, com edição de limites, preços, vencimento e inclusão/remoção de faixas. A última faixa deve ficar sem limite máximo. Os valores são inteiros em centavos.
- Estimativa e geração de novas mensalidades resolvem o mesmo modelo padrão ativo, salvo quando existe um acordo específico explícito. A página inicial consulta /public/billing-plan sem cache e se atualiza ao retornar à aba e a cada 30 segundos quando visível. A página de assinatura se atualiza ao retornar à aba e a cada 60 segundos quando visível.
- A tela de detalhes do estabelecimento (admin) inclui a seleção do modelo padrão ou específico. O campo opcional billingPlanMode distingue os dois modos. IDs legados sem esse marcador passam a acompanhar o padrão vigente. O banco antigo não permite distinguir um vínculo automático de um acordo individual. Se houver acordos individuais antigos, revise-os ANTES de gerar mensalidades. O ID anterior é exibido no painel para auxiliar a revisão. Para selecionar um modelo específico, salve no painel de detalhes da loja. Se necessário, desative temporariamente BILLING_AUTOMATION_ENABLED no Heroku durante a revisão, para evitar a geração automática antes de marcar os acordos especiais; restaure após conferir.
- Valores, competências e faixas históricas de mensalidades já emitidas não são recalculados. O PDF prioriza o nome do modelo armazenado na emissão. Não exclua faturas para apenas testar a configuração em produção.
- Não há reset, migração destrutiva ou alteração automática dos IDs antigos. A seleção é feita a partir da configuração vigente em cada consulta e nova emissão.

## Contato comercial

O botão flutuante usa o símbolo do WhatsApp (vetor local, sem dependências adicionais) e a cor verde. Os CTAs de demonstração da página inicial e login abrem a conversa diretamente com a mensagem:

Olá! Gostaria de conhecer o Menu Flow e solicitar uma demonstração para meu estabelecimento.

O link Falar no WhatsApp utiliza uma mensagem comercial própria. O cliente ainda precisa pressionar Enviar dentro do WhatsApp; nenhum envio é realizado automaticamente.

Vercel → Settings → Environment Variables: NEXT_PUBLIC_MENU_FLOW_WHATSAPP = número comercial real com DDI 55, DDD e telefone, apenas dígitos. Se já estiver configurado, mantenha o valor. Não usar o número de teste da Meta. É necessário novo build do frontend para aplicar a variável. Sem número válido, o CTA aponta para a seção de contato; não inventamos um número.

## Implantação e homologação

Atualize o repositório com o ZIP, instale dependências e execute builds e testes completos antes de atualizar Heroku e Vercel. Em ambiente de testes:
1. Edite o plano padrão para incluir uma faixa gratuita e duas pagas. Salve, recarregue e confira a página inicial, o painel do lojista e a estimativa de novas mensalidades.
2. Crie outro modelo padrão. Confira duas lojas padrão, uma com vínculo legado e uma com modelo específico explícito. Confirme que as lojas padrão passam ao novo modelo e a específica não muda.
3. Gere mensalidades de uma competência ainda não emitida. Confira os limites e valores e verifique que faturas antigas mantêm o valor original. Teste nova geração sem duplicação.
4. Valide o CTA na página inicial e no login em computador e celular; confirme o telefone e o texto no WhatsApp.
5. Confira taxa de desenvolvimento e repasses semanais, login e suporte para regressão. Teste concorrência e alterações administrativas simultâneas com MongoDB real.

## Testes efetivamente executados nesta revisão

- 7 testes unitários da seleção de planos, aprovados.
- 32 testes do frontend (incluindo 6 novos de faixas e links comerciais), aprovados.
- 232 arquivos TypeScript/TSX analisados quanto à sintaxe, sem erros na verificação.
- Builds completos: tentados, não concluídos (`nest: not found`, `next: not found`). Não havia dependências instaladas suficientes. A suíte de integração do backend e o teste de fluxo em navegador não foram executados. O teste billing-estimate.test.js foi atualizado para a nova regra, mas depende da compilação completa para ser executado.
- Não houve deploy nem acesso ao banco de produção. Não foi confirmada a disponibilidade da variável de WhatsApp no Vercel.

Ícone WhatsApp: caminho vetorial do Bootstrap Icons, disponibilizado sob licença MIT, reproduzida em NOTICE-BOOTSTRAP-ICONS.txt. WhatsApp é marca de seu respectivo titular.
