# Menu Flow IA 360° RC10.4 — Segurança e qualidade

Base exata: Menu-Flow-RC10.3-inteligencia-comercial.zip.

## Alterações
- O módulo whatsapp-response-safety.ts restringe a saída de linguagem social da OpenAI a padrões neutros e perguntas genéricas permitidas. Frases comerciais ou pedidos de dados pessoais não verificados não são publicados. O agente mantém a intenção e o serviço usa a resposta local quando a frase é descartada; não há chamada adicional para reescrever a frase.
- O filtro é aplicado na leitura do plano do agente e revalidado nos pontos de resposta social do serviço. As respostas operacionais provenientes do catálogo, checkout, histórico e pedidos continuam no backend. Não alteramos autorização de compra, taxas, fluxo de pagamento, catálogo ou integrações.
- Redação de dados antes da normalização e truncamento: endereços explícitos em frases compostas, coordenadas decimais, credenciais reconhecíveis, e-mails, telefones/documentos numéricos e alguns campos de cadastro. O texto original continua disponível localmente para checkout. Os padrões são conservadores: podem ocultar parte de uma consulta comercial e não garantem identificação de todo dado pessoal em texto livre.
- Diagnósticos UNVERIFIED_LANGUAGE e PROVIDER_FAILURE no registro de qualidade da mensagem de entrada, com escopo por estabelecimento/conversa. Eventos novos não exigem atualização de registros anteriores. Logs do provedor usam códigos conhecidos ou HTTP genérico, parâmetros de formato limitado e identificador de requisição validado. O transporte de classificação rejeita redirecionamentos. Nenhum texto bruto do erro do provedor é incluído nesses diagnósticos.

## Implantação
Atualize apenas o backend Heroku. Mantenha as variáveis existentes; não há variável nova obrigatória nem migração manual planejada. O frontend, Printer, Rappidex e regras financeiras não foram modificados. Faça backup e publique primeiro em homologação. Rollback por redeploy do pacote RC10.3; não remova registros do banco indiscriminadamente.

## Homologação recomendada
1. Atendimento de pizza completa com sabor, tamanho, borda, endereço e confirmação; verifique que dados brutos de endereço não entram nos campos request/languageHint do modelo em ambiente de teste.
2. Simule resposta do modelo com brinde/desconto/entrega grátis não fundamentados; confira substituição por resposta neutra e evento UNVERIFIED_LANGUAGE.
3. Simule HTTP 429/500 e timeout; confira recuperação do carrinho, evento PROVIDER_FAILURE e diagnóstico sem corpo do erro.
4. Verifique catálogo real, ofertas, preços, taxa, confirmação, não duplicidade, impressão, Rappidex e atendimento humano.
5. Verifique perguntas legítimas que não correspondam à lista neutra: a resposta local pode ser menos específica. A lista só limita texto livre de saída, não o vocabulário de entrada nem a interpretação semântica.

## Limites
Não é uma garantia universal contra alucinações nem anonimização integral. Textos configurados pelo lojista, dados do catálogo e demais fontes confiáveis não são submetidos à mesma lista de linguagem social. A classificação e as propostas da IA ainda podem errar. Não foi alterado o protocolo de replay de ferramentas, nem implementados painel novo de qualidade, outbox transacional integral ou cotas distribuídas. Não houve homologação real, build integral ou typecheck integral; veja resultados.
