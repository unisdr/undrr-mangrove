import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from 'react-aria-components';
import ComboBox from '@undrr/undrr-mangrove/components/ComboBox.js';
import { Drawer } from '@undrr/undrr-mangrove/components/Drawer.js';
import Select from '@undrr/undrr-mangrove/components/Select.js';
import hazards from './api/hazards.json';
import './app.css';

const themeOptions = [
  'mangrove',
  'preventionweb',
  'irp',
  'mcr',
  'delta',
  'delta-2027',
  'arise',
].map(brand => ({ value: brand, label: brand }));

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'العربية' },
  { value: 'fr', label: 'Français' },
];

const copy = {
  en: {
    savedLabel: 'Submitted taxonomy ID',
    open: 'Open hazard form',
    close: 'Close',
    title: 'Choose a hazard',
    hazard: 'Hazard type',
    help: 'Required. Search the taxonomy terms or open the suggestions.',
    error: 'Choose a hazard.',
    suggestions: 'Show suggested hazards',
    submit: 'Save',
    theme: 'Theme',
    language: 'Language',
  },
  ar: {
    savedLabel: 'معرّف التصنيف المقدَّم',
    open: 'افتح نموذج المخاطر',
    close: 'أغلق',
    title: 'اختر نوع الخطر',
    hazard: 'نوع الخطر',
    help: 'حقل مطلوب. ابحث في المصطلحات أو افتح الاقتراحات.',
    error: 'اختر نوع الخطر.',
    suggestions: 'اعرض المخاطر المقترحة',
    submit: 'احفظ',
    theme: 'السمة',
    language: 'اللغة',
  },
  fr: {
    savedLabel: 'Identifiant de taxonomie envoyé',
    open: 'Ouvrir le formulaire',
    close: 'Fermer',
    title: 'Choisir un aléa',
    hazard: 'Type d’aléa',
    help: 'Champ obligatoire. Recherchez un terme ou ouvrez les suggestions.',
    error: 'Choisissez un aléa.',
    suggestions: 'Afficher les aléas suggérés',
    submit: 'Enregistrer',
    theme: 'Thème',
    language: 'Langue',
  },
};

function App() {
  const [theme, setTheme] = useState('mangrove');
  const [locale, setLocale] = useState('en');
  const [open, setOpen] = useState(false);
  const [portalHost, setPortalHost] = useState(null);
  const [selectedKey, setSelectedKey] = useState(null);
  const [saved, setSaved] = useState('');
  const t = copy[locale];
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const items = hazards.data.map(term => ({
    id: term.id,
    label: term.attributes.name[locale],
  }));

  const save = event => {
    event.preventDefault();
    setSaved(new FormData(event.currentTarget).get('hazard') || '');
    setOpen(false);
  };

  return (
    <I18nProvider locale={locale}>
      <div
        className={theme === 'mangrove' ? undefined : `mg-theme-${theme}`}
        lang={locale}
        dir={dir}
      >
        <div className="consumer-fields consumer-shell">
          <h1>{t.title}</h1>
          <Select
            id="consumer-theme"
            label={t.theme}
            options={themeOptions}
            value={theme}
            onChange={event => setTheme(event.target.value)}
          />

          <button
            type="button"
            className="mg-button mg-button-primary"
            onClick={() => setOpen(true)}
          >
            {t.open}
          </button>
          <p role="status" data-testid="saved-value">
            {saved && (
              <>
                {t.savedLabel}: <code>{saved}</code>
              </>
            )}
          </p>
        </div>
        <Drawer
          lang={locale}
          dir={dir}
          isOpen={open}
          onClose={() => setOpen(false)}
          title={t.title}
          labels={{ closeLabel: t.close }}
        >
          <div ref={setPortalHost} className="consumer-fields">
            <Select
              id="consumer-language"
              label={t.language}
              options={languageOptions}
              value={locale}
              onChange={event => setLocale(event.target.value)}
            />
            <form className="consumer-fields" onSubmit={save}>
              <ComboBox
                key={locale}
                id="hazard-type"
                name="hazard"
                label={t.hazard}
                items={items}
                helpText={t.help}
                errorText={t.error}
                openButtonLabel={t.suggestions}
                required
                error={selectedKey == null ? undefined : false}
                selectedKey={selectedKey}
                onSelectionChange={setSelectedKey}
                popoverContainer={portalHost}
              />
              <button type="submit" className="mg-button mg-button-primary">
                {t.submit}
              </button>
            </form>
          </div>
        </Drawer>
      </div>
    </I18nProvider>
  );
}

createRoot(document.getElementById('root')).render(<App />);
