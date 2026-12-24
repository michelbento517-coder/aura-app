import {Capacitor} from '@capacitor/core';
import {AdMob, AdmobConsentStatus, InterstitialAdPluginEvents} from '@capacitor-community/admob';

/* ------------------------------------------------------------------ */
/* IDs do AdMob                                                        */
/* ------------------------------------------------------------------ */
// Android: IDs reais da sua conta AdMob.
// (O ID de aplicação ca-app-pub-8457965745929922~9661073373 também está no AndroidManifest.xml.)
const ANDROID_INTERSTITIAL_ID = 'ca-app-pub-8457965745929922/6595751328';

// Builds de TESTE (as que o workflow "Build apps" gera) usam os anúncios de exemplo da Google:
// eles sempre aparecem e não há risco de cliques inválidos na sua conta. As builds de
// publicação (Release Android / App Store) usam os IDs reais.
export const TEST_BUILD = import.meta.env.VITE_ADS_TEST === '1';
const SAMPLE_ANDROID_INTERSTITIAL = 'ca-app-pub-3940256099942544/1033173712';
const SAMPLE_IOS_INTERSTITIAL = 'ca-app-pub-3940256099942544/4411468910';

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
const MIN_GAP_MS = TEST_BUILD ? 15_000 : 45_000;
/** Espera depois de abrir o app antes do primeiro anúncio. */
const FIRST_AD_DELAY_MS = TEST_BUILD ? 3_000 : 20_000;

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
// Se não foi possível consultar o consentimento, pedimos só anúncios NÃO personalizados.
let consentUnknown = false;
let adReady = false;
let loading = false;
let showing = false;
let lastShownAt = 0;
let tracksSinceAd = 0;
const startedAt = Date.now();
let afterClose: (() => void) | null = null;

const adId = (): string => {
  const ios = Capacitor.getPlatform() === 'ios';
  if (TEST_BUILD) return ios ? SAMPLE_IOS_INTERSTITIAL : SAMPLE_ANDROID_INTERSTITIAL;
  return ios ? IOS_INTERSTITIAL_ID : ANDROID_INTERSTITIAL_ID;
};

const useTestAds = (): boolean => TEST_BUILD || (Capacitor.getPlatform() === 'ios' && IOS_USING_TEST_ID);

// Só as builds de teste mostram mensagens do que está acontecendo com os anúncios.
let debugFn: ((msg: string) => void) | null = null;
export function setAdDebug(fn: ((msg: string) => void) | null): void {
  debugFn = TEST_BUILD ? fn : null;
}
const dbg = (msg: string): void => debugFn?.(msg);
let listenersAdded = false;

async function prepare(): Promise<void> {
  if (loading || adReady || !canRequestAds || areAdsRemoved()) return;
  loading = true;
  try {
    await AdMob.prepareInterstitial({adId: adId(), isTesting: useTestAds(), npa: consentUnknown});
  } catch (err) {
    dbg(`Erro ao preparar: ${String((err as {message?: string})?.message ?? err)}`);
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
      await AdMob.initialize({initializeForTesting: TEST_BUILD});
      dbg('AdMob iniciado');

      if (Capacitor.getPlatform() === 'ios') {
        try {
          const att = await AdMob.trackingAuthorizationStatus();
          if (att.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
        } catch {
          /* sem a permissão de rastreamento os anúncios continuam, só não personalizados */
        }
      }

      // O consentimento (formulário de privacidade da Google) nunca deve impedir os anúncios:
      // se a consulta falhar, seguimos com anúncios não personalizados.
      try {
        let info = await AdMob.requestConsentInfo();
        if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
          info = await AdMob.showConsentForm();
        }
        canRequestAds = info.canRequestAds !== false;
        privacyOptionsRequired = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
        dbg(`Consentimento: ${String(info.status)} · pode anunciar: ${canRequestAds}`);
      } catch (err) {
        consentUnknown = true;
        canRequestAds = true;
        dbg(`Consentimento indisponível (${String((err as {message?: string})?.message ?? err)}): anúncios não personalizados`);
      }

      if (!listenersAdded) {
        listenersAdded = true;
        await AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
          adReady = true;
          loading = false;
          dbg('Anúncio carregado');
        });
        await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (error) => {
          adReady = false;
          loading = false;
          dbg(`Falha ao carregar: ${error?.message ?? '?'} (código ${error?.code ?? '?'})`);
          window.setTimeout(() => void prepare(), 30_000);
        });
        await AdMob.addListener(InterstitialAdPluginEvents.Showed, () => dbg('Anúncio exibido'));
        await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finishShowing);
        await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, (error) => {
          dbg(`Falha ao exibir: ${error?.message ?? '?'}`);
          finishShowing();
        });
      }

      await prepare();
    } catch (err) {
      dbg(`Erro ao iniciar: ${String((err as {message?: string})?.message ?? err)}`);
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

  if (!navigator.onLine) {
    dbg('Sem internet: sem anúncio');
    return;
  }
  if (Date.now() - startedAt < FIRST_AD_DELAY_MS) return;
  if (tracksSinceAd < EVERY_N_TRACKS) return;
  if (lastShownAt && Date.now() - lastShownAt < MIN_GAP_MS) return;

  await initAds();
  if (!canRequestAds) return;
  if (!adReady) {
    dbg('Anúncio ainda não carregado: tentando de novo');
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

/** Só em builds de teste: carrega e mostra um anúncio agora, sem esperar a troca de faixa. */
export async function debugShowAd(before: () => void, after: () => void): Promise<void> {
  if (!TEST_BUILD || !isNative()) return;
  await initAds();
  if (!canRequestAds) {
    dbg('Não pode anunciar (consentimento)');
    return;
  }
  if (!adReady) {
    dbg('Carregando anúncio...');
    void prepare();
    for (let i = 0; i < 20 && !adReady; i++) await new Promise((r) => window.setTimeout(r, 500));
  }
  if (!adReady) return;
  showing = true;
  afterClose = after;
  try {
    before();
    await AdMob.showInterstitial();
  } catch {
    finishShowing();
  }
}
