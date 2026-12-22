# Publicar o Aura nas lojas — passo a passo

Esta pasta reúne o que não é código mas é pedido pelas lojas. **Revise tudo**: as respostas abaixo
descrevem o que o app faz hoje; se você mudar o app, mude as respostas.

## 1. app-ads.txt (AdMob)
O AdMob pede um arquivo `app-ads.txt` na raiz do site do desenvolvedor (o mesmo endereço que você
informa na ficha da loja). Copie `store/app-ads.txt` para `https://SEU-SITE/app-ads.txt`.
Sem site próprio, dá para usar GitHub Pages. Depois, em AdMob → Apps → seu app → "Verificar app-ads.txt".

## 2. Android (Google Play)
1. Crie a chave de assinatura (uma vez, guarde-a em local seguro — sem ela não há como atualizar o app):
   `keytool -genkey -v -keystore aura.keystore -alias aura -keyalg RSA -keysize 2048 -validity 10000`
2. Converta para texto: no Git Bash, `base64 -w0 aura.keystore` e copie o resultado.
3. No GitHub: Settings → Secrets and variables → Actions → New repository secret. Crie:
   `ANDROID_KEYSTORE_BASE64` (o texto do passo 2), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (aura), `ANDROID_KEY_PASSWORD`.
4. Actions → "Release Android" → Run workflow → baixe o `aura-release.aab`.
5. Play Console: crie o app, envie o `.aab`, preencha a ficha (`listing-*.md`), "Segurança dos dados"
   (`play-data-safety.md`), classificação etária e o produto **remove_ads** (Monetizar → Produtos → Produtos no app, compra única).

## 3. iOS (App Store)
1. Conta Apple Developer (US$ 99/ano). Registre o Bundle ID `com.sonora.player` e crie o app no App Store Connect.
2. Crie, no AdMob, o app iOS já com o ID que está no projeto (`ca-app-pub-8457965745929922~6438248278`).
3. Em App Store Connect → Monetização, crie a compra "Remover anúncios" (não consumível) com ID **remove_ads**.
4. Preencha "Privacidade do app" com `apple-app-privacy.md`.
5. Compile e envie pelo Codemagic (`codemagic.yaml`) ou pelo Xcode em um Mac. No Xcode, ative a capacidade
   **In-App Purchase** no alvo do app.

## 4. Antes de enviar
- Capturas de tela (celular): Início, Biblioteca, Tocando agora, Fila, Configurações.
- Revise `public/termos-de-uso.html` (lei aplicável) e `public/politica-de-privacidade.html`.
- Cumpra a lista de `TESTE-NO-APARELHO.md` num aparelho real.
