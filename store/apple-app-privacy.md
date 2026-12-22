# App Store — "Privacidade do app" (sugestão de respostas)

**Coletamos dados deste app?** Sim (via Google AdMob).

Dados usados para **rastrear você** (se o usuário permitir o pedido de rastreamento do iOS):
- Identificadores → ID do dispositivo (IDFA) — Publicidade de terceiros.

Dados **não** vinculados à identidade, usados para publicidade/análise:
- Dados de uso → Interação com o produto (cliques e exibições de anúncios).
- Diagnóstico → Dados de desempenho.
- Localização → Localização aproximada (pelo IP).

O app não tem login, não envia músicas nem playlists para nenhum servidor.

- **Pedido de rastreamento (ATT):** já implementado; texto em `ios/App/App/Info.plist` (NSUserTrackingUsageDescription).
- **Faixa etária:** 4+ (sem conteúdo gerado por usuários, sem conteúdo adulto).
- **Compra no app:** "Remover anúncios", não consumível, ID `remove_ads`. Inclua um botão/ação "Restaurar compra"
  (já existe em Configurações) — a Apple exige.
- **URL da política de privacidade:** obrigatória; use a página pública da política.
