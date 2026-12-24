import { languageOf } from './address';

export type Language = 'en' | 'ar';

export const language: Language = languageOf(window.location.pathname);
