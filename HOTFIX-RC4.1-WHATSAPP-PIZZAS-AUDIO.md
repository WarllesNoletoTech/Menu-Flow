# RC4.1 — opções do catálogo e diagnóstico de áudio
Base: Menu-Flow-fase10.0-RC4-seguranca-desempenho.zip.

- O limite de quatro produtos era aplicado tanto ao texto quanto ao mapeamento numérico. A lista compartilhada agora apresenta até 20 produtos retornados pela consulta existente quando são pizzas ou quando há variantes identificadas. Outras listas continuam limitadas a quatro, com indicação de opções adicionais se houver. A consulta original continua limitada a 20 produtos (incluindo itens já no carrinho); catálogos maiores não são integralmente enumerados.
- Se os produtos de pizza restantes tiverem o mesmo tamanho, a pergunta passa a ser qual pizza o cliente prefere. Preços e IDs continuam vindo do catálogo; não há alteração de checkout, valores ou permissões.
- A transcrição gpt-transcribe e seu multipart original foram mantidos. Conforme https://developers.openai.com/api/docs/guides/speech-to-text?lang=curl, languages[] é suportado. Falhas de rede e timeout passam a identificar a etapa Meta metadados, download ou OpenAI. Respostas JSON inválidas têm código próprio. O retry de download continua limitado a uma tentativa adicional; não se repete uma chamada paga de transcrição. Limites de tamanho/duração e verificação de hosts/redirects permanecem. A mensagem ao consumidor não atribui falhas do provedor à clareza do áudio.
- Não foi possível confirmar a causa da falha real de áudio sem o código de erro da conversa/logs ou diagnóstico ao vivo. O hotfix melhora o diagnóstico, não garante que as credenciais ou o serviço externo estejam funcionando. Não altere chaves sem diagnóstico.

## Testes
Transpilação sintática de 269 TS/TSX: 0 erros. Node --test: whatsapp-rc4-hotfix.test.js, whatsapp-audio-session.test.js e whatsapp-ai-logic.test.js: 22 aprovados, 0 falhas, 0 ignorados. Os novos testes verificam seis opções, mapeamento numérico, pergunta contextual, limite, retry seguro e diagnóstico de áudio com fetch simulado. Não executados: build/typecheck integral, testes NestJS, MongoDB e APIs reais. Não é homologação em produção.

## Publicação
Somente backend foi alterado. Atualizar repositório, validar npm ci e node scripts/check-release.js em ambiente com dependências, publicar Heroku. Testar uma nova conversa de pizza, seleção 5/6 e seleção por tamanho, áudio curto real e diagnóstico de áudio no Super Admin. Se persistir, consultar o erro abaixo da mensagem de áudio em Empresa > WhatsApp ou procurar `Áudio WhatsApp:` nos logs do Heroku. Não enviar tokens nem mensagens privadas. Sem novas variáveis, dependências ou migrações.
