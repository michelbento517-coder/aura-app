# Aura

Leitor de música e vídeo offline (React + Vite) empacotado com Capacitor para Android e iOS.

## Desenvolvimento web
```
npm install
npm run dev
```

## Android (APK)
Requer Android Studio ou JDK 21 + Android SDK.
```
npm run android:apk      # gera android/app/build/outputs/apk/debug/app-debug.apk
npm run android:open     # abre no Android Studio (para APK/AAB assinado)
```

## iOS
Requer um Mac com Xcode e CocoaPods.
```
npm run ios:open         # abre no Xcode; escolha Team em Signing e faça Archive
```

## Sem Mac / sem SDK
Em "Actions" do GitHub, rode o workflow **Build apps**: ele gera o APK (Android) e o .app de simulador (iOS).
Para .ipa na App Store é obrigatória uma conta Apple Developer.

## Ícones e splash
Edite `resources/icon.png` (1024x1024) e `resources/splash.png`, depois `npm run icons`.

Depois de mudar o código web: `npm run cap:sync`.

## Termos, licença e privacidade
- `LICENSE` (licença proprietária do software), `public/termos-de-uso.html`, `public/politica-de-privacidade.html` e `public/licencas.html` (avisos de bibliotecas de terceiros, ligado a partir dos Termos de uso). Revise-os (nome, contato, lei aplicável) antes de publicar nas lojas.

## Anúncios (AdMob) e "Remover anúncios"
- Código em `src/lib/ads.ts` (frequência no topo do arquivo) e `src/lib/billing.ts`.
- Android e iOS usam seus IDs reais do AdMob (intersticial). Os IDs estão em `ads.ts`, `AndroidManifest.xml` e `Info.plist`.
- "Remover anúncios" é uma compra única com o produto `remove_ads`, que precisa ser criado no Google Play Console / App Store Connect.

## Controles no sistema (notificação e tela de bloqueio)
- `src/lib/mediaSession.ts` usa o plugin `@capgo/capacitor-media-session`: notificação de mídia real no Android e "Tocando agora" no iOS, com play/pausa, anterior/próxima e barra de progresso.
- Android 13+ pede a permissão de notificações na primeira abertura (sem ela a notificação não aparece).
- Widgets da tela inicial não estão implementados (exigem código nativo Kotlin/Swift).

## Publicação, testes e backup
- `store/` — checklist das lojas, respostas de privacidade, textos da ficha e lista de testes num aparelho real.
- `npm test` — testes automáticos (índice A–Z e backup). Rodam também no GitHub Actions.
- Android assinado: workflow **Release Android** (precisa dos segredos descritos em `store/LEIA-ME.md`).
- As músicas, no app, ficam na pasta do app (`src/lib/mediaStorage.ts`); no navegador, no IndexedDB.

## Abertura animada
`src/components/aura/AuraSplash.tsx` (+ estilos `.as-*` em `src/index.css`): anéis → barras de equalizador → nome.
Sempre a versão completa (~3,3 s); estática com "reduzir movimento"; toque pula. Tamanhos proporcionais à tela.

## Anúncios: builds de teste x publicação
- Builds do workflow **Build apps** (APK/IPA de teste) usam os anúncios de exemplo da Google, mostram mensagens "Ads: ..." com o que está acontecendo e têm o item **Testar anúncio agora** em Configurações.
- As builds de publicação (**Release Android**, App Store) usam os IDs reais (`src/lib/ads.ts`).

## iOS sem Mac: GitHub ou Codemagic
- GitHub Actions (**Build apps**) gera o APK e o `.ipa`, mas desde nov/2026 os Macs gratuitos do GitHub ficam sem capacidade e o job do iOS pode falhar com "não foi adquirido pelo Runner".
- Alternativa: Codemagic, workflow **Aura iOS (Sideloadly, sem assinatura)** em `codemagic.yaml` (gera o mesmo `Aura.ipa`).
