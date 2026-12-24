import { I18nManager } from 'react-native';

export type Language = 'en' | 'ar';

/** On a phone the direction is fixed while the app runs, so the direction that is active says which language is shown. */
export const language: Language = I18nManager.getConstants().isRTL ? 'ar' : 'en';
