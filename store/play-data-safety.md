# Google Play — "Segurança dos dados" (sugestão de respostas)

Baseado no que o app faz hoje: toca arquivos locais, sem conta, sem servidor próprio; usa Google AdMob
(anúncios) e a Google Play (compra "Remover anúncios").

**O app coleta ou compartilha algum dos tipos de dados exigidos?** Sim (por causa do AdMob).

| Tipo de dado | Coletado | Compartilhado | Finalidade | Opcional |
|---|---|---|---|---|
| Dispositivo ou outros IDs (ID de publicidade) | Sim | Sim (Google AdMob) | Publicidade | Não* |
| Localização aproximada (a partir do IP) | Sim | Sim (Google AdMob) | Publicidade | Não* |
| Interações com o app (cliques/visualizações de anúncios) | Sim | Sim (Google AdMob) | Publicidade, análise | Não* |
| Diagnóstico (falhas, desempenho dos anúncios) | Sim | Sim (Google AdMob) | Análise | Não* |
| Histórico de compras | Processado pela Google Play | — | Funcionalidade do app | — |

\* Quem compra "Remover anúncios" deixa de ver anúncios. Em regiões que exigem consentimento (EEE/Reino Unido),
o app mostra o formulário de consentimento do Google (UMP).

- **Os dados são criptografados em trânsito?** Sim.
- **O usuário pode pedir exclusão dos dados?** Os arquivos e playlists ficam só no aparelho; apagam-se ao desinstalar ou em
  Configurações → Limpar biblioteca. Dados de anúncios seguem a política do Google.
- **Conta?** O app não tem login.
- **Público-alvo:** 13+ ou geral (não é voltado a crianças). Se escolher "inclui crianças", o AdMob precisa ser
  configurado para conteúdo infantil — não recomendado para este app.
- **Política de privacidade (URL):** publique `public/politica-de-privacidade.html` num endereço público e use o link.

> Confirme os campos exatos com a lista "Divulgação de dados do SDK" do AdMob, que muda com as versões.
