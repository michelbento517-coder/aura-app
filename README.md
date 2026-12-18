# Sonora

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
