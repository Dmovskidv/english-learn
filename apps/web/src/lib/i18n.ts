import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en.json';
import ru from '../locales/ru.json';

const STORAGE_KEY = 'language';

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ru: { translation: ru },
  },
  lng: localStorage.getItem(STORAGE_KEY) ?? 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  localStorage.setItem(STORAGE_KEY, lng);
});

/** Applies the persisted language of a registered user (spec §6.8). */
export function applyUserLanguage(language: string): void {
  if (language === 'en' || language === 'ru') {
    void i18n.changeLanguage(language);
  }
}

export default i18n;
