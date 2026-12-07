# Fase 8.3 — consolidação
Base: fase 8.1, preservando o hotfix OneSignal e seus testes. Incorporado somente o componente WeeklyDevelopmentFee.tsx da fase 8.2. Backend intacto. Excluído o cache de compilação da fase 8.2.
A consolidação não resolve divergências externas de origem OneSignal. Verificar location.origin, Site URL do aplicativo e NEXT_PUBLIC_ONESIGNAL_APP_ID. Não alterar o domínio de um aplicativo com inscrições existentes sem avaliar o impacto.
Validação: integridade ZIP e comparação byte a byte dos arquivos. Build e homologação real ainda pendentes.
