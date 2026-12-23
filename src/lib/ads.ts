import {Capacitor} from '@capacitor/core';
import {AdMob, AdmobConsentStatus, InterstitialAdPluginEvents} from '@capacitor-community/admob';

/* ------------------------------------------------------------------ */
/* IDs do AdMob                                                        */
/* ------------------------------------------------------------------ */
// Android: IDs reais da sua conta AdMob.
// (O ID de aplicação ca-app-pub-8457965745929922~9661073373 também está no AndroidManifest.xml.)
const ANDROID_INTERSTITIAL_ID = 'ca-app-pub-8457965745929922/6595751328';

// iOS: IDs reais da sua conta AdMob.
// (O ID de aplicação ca-app-pub-8457965745929922~6438248278 também está em ios/App/App/Info.plist.)
const IOS_INTERSTITIAL_ID = 'ca-app-pub-8457965745929922/8479601028';
const IOS_USING_TEST_ID = IOS_INTERSTITIAL_ID.startsWith('ca-app-pub-3940256099942544');

/* ------------------------------------------------------------------ */
/* Frequência (ajuste aqui)                                            */
/* ------------------------------------------------------------------ */
/** Mostrar um anúncio a cada N trocas de faixa. */
const EVERY_N_TRACKS = 1;
/** Intervalo mínimo entre dois anúncios. */
const MIN_GAP_MS = 45_000;
/** Espera depois de abrir o app antes do primeiro anúncio. */
const FIRST_AD_DELAY_MS = 20_000;

const ADS_REMOVED_KEY = 'aura.adsRemoved';

export const isNative = (): boolean => Capacitor.isNativePlatform();

export function areAdsRemoved(): boolean {
  try {
    return localStorage.getItem(ADS_REMOVED_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdsRemoved(value: boolean): void {
  try {
    if (value) localStorage.setItem(ADS_REMOVED_KEY, '1');
    else localStorage.removeItem(ADS_REMOVED_KEY);
  } catch {
    /* sem armazenamento: ignora */
  }
}

/* ------------------------------------------------------------------ */
/* Estado interno                                                      */
/* ------------------------------------------------------------------ */
let initPromise: Promise<void> | null = null;
let canRequestAds = false;
let privacyOptionsRequired = false;
let adReady = false;
let loading = false;
let showing = false;
let lastShownAt = 0;
let tracksSinceAd = 0;
const startedAt = Date.now();
let afterClose: (() => void) | null = null;

const adId = (): string =>
  Capacitor.getPlatform() === 'ios' ? IOS_INTERSTITIAL_ID : ANDROID_INTERSTITIAL_ID;

const useTestAds = (): boolean => Capacitor.getPlatform() === 'ios' && IOS_USING_TEST_ID;

async function prepare(): Promise<void> {
  if (loading || adReady || !canRequestAds || areAdsRemoved()) return;
  loading = true;
  try {
    await AdMob.prepareInterstitial({adId: adId(), isTesting: useTestAds()});
  } catch {
    loading = false;
    window.setTimeout(() => void prepare(), 30_000);
  }
}

function finishShowing(): void {
  showing = false;
  adReady = false;
  loading = false;
  lastShownAt = Date.now();
  tracksSinceAd = 0;
  const cb = afterClose;
  afterClose = null;
  cb?.();
  void prepare();
}

/** Inicializa o AdMob, pede consentimento (UMP / ATT) e já deixa um anúncio carregado. */
export function initAds(): Promise<void> {
  if (!isNative() || areAdsRemoved()) return Promise.resolve();
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      await AdMob.initialize({initializeForTesting: false});

      if (Capacitor.getPlatform() === 'ios') {
        const att = await AdMob.trackingAuthorizationStatus();
        if (att.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
      }

      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
        info = await AdMob.showConsentForm();
      }
      canRequestAds = info.canRequestAds !== false;
      privacyOptionsRequired = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';

      await AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
        adReady = true;
        loading = false;
      });
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, () => {
        adReady = false;
        loading = false;
        window.setTimeout(() => void prepare(), 30_000);
      });
      await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finishShowing);
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finishShowing);

      await prepare();
    } catch {
      initPromise = null; // tenta de novo na próxima vez
    }
  })();
  return initPromise;
}

/**
 * Chamar a cada troca de faixa. Mostra um anúncio intersticial se houver internet,
 * se já passou tempo/faixas suficientes e se o anúncio está pronto.
 * `before` roda antes do anúncio (pausar a música) e `after` quando ele fecha (retomar).
 */
export async function onTrackChanged(before: () => void, after: () => void): Promise<void> {
  if (!isNative() || areAdsRemoved() || showing) return;
  tracksSinceAd += 1;

  if (!navigator.onLine) return;
  if (Date.now() - startedAt < FIRST_AD_DELAY_MS) return;
  if (tracksSinceAd < EVERY_N_TRACKS) return;
  if (lastShownAt && Date.now() - lastShownAt < MIN_GAP_MS) return;

  await initAds();
  if (!canRequestAds) return;
  if (!adReady) {
    void prepare();
    return;
  }

  showing = true;
  afterClose = after;
  try {
    before();
    await AdMob.showInterstitial();
  } catch {
    finishShowing();
  }
}

/** Só em regiões que exigem (ex.: Europa): mostra a opção "Privacidade dos anúncios" no menu. */
export const isPrivacyOptionsRequired = (): boolean => privacyOptionsRequired;

/** Reabre o formulário de consentimento (opção de privacidade), quando disponível. */
export async function openPrivacyOptions(): Promise<void> {
  if (!isNative()) return;
  try {
    await AdMob.requestConsentInfo();
    await AdMob.showConsentForm();
  } catch {
    /* indisponível */
  }
}
