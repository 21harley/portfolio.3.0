import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import es from './locales/es.json';

const saved = localStorage.getItem('lang');
const browser = navigator.language?.startsWith('es') ? 'es' : 'en';

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, es: { translation: es } },
  lng: saved || browser,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

const sync = (lng) => {
  document.documentElement.lang = lng;
  localStorage.setItem('lang', lng);
};
sync(i18n.language);
i18n.on('languageChanged', sync);

export default i18n;
