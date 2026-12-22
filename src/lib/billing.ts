import {NativePurchases, PURCHASE_TYPE} from '@capgo/native-purchases';
import {isNative, setAdsRemoved} from './ads';

/**
 * ID do produto "Remover anúncios" (compra única, tipo "gerenciado / não consumível").
 * Tem de existir com ESTE id no Google Play Console e no App Store Connect.
 */
export const REMOVE_ADS_PRODUCT_ID = 'remove_ads';

export type PurchaseResult = 'ok' | 'cancelled' | 'unavailable' | 'error';

export async function purchaseRemoveAds(): Promise<PurchaseResult> {
  if (!isNative()) return 'unavailable';
  try {
    const {isBillingSupported} = await NativePurchases.isBillingSupported();
    if (!isBillingSupported) return 'unavailable';
    await NativePurchases.purchaseProduct({
      productIdentifier: REMOVE_ADS_PRODUCT_ID,
      productType: PURCHASE_TYPE.INAPP,
    });
    setAdsRemoved(true);
    return 'ok';
  } catch (err) {
    const msg = String((err as {message?: string})?.message ?? err).toLowerCase();
    if (msg.includes('cancel')) return 'cancelled';
    if (msg.includes('not found') || msg.includes('unavailable') || msg.includes('invalid')) {
      return 'unavailable';
    }
    return 'error';
  }
}

/** Restaura uma compra feita antes (ex.: depois de reinstalar o app). */
export async function restoreRemoveAds(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    try {
      await NativePurchases.restorePurchases();
    } catch {
      /* no Android não é necessário */
    }
    const {purchases} = await NativePurchases.getPurchases({productType: PURCHASE_TYPE.INAPP});
    const owned = purchases.some(
      (p) =>
        p.productIdentifier === REMOVE_ADS_PRODUCT_ID &&
        (p.purchaseState === undefined || p.purchaseState === '1'),
    );
    if (owned) setAdsRemoved(true);
    return owned;
  } catch {
    return false;
  }
}
