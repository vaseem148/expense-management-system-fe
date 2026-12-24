import { reloadAppAsync } from 'expo';
import { I18nManager } from 'react-native';

import { language } from '@/i18n/language';

/** On a phone the direction is fixed while the app runs, so the app starts again in the other language. */
export async function otherLanguage(): Promise<void> {
  const arabic = language !== 'ar';
  I18nManager.allowRTL(arabic);
  I18nManager.forceRTL(arabic);
  await reloadAppAsync();
}
