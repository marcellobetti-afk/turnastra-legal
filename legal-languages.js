(function () {
  'use strict';

  const languages = Object.freeze({
    it: 'Italiano', en: 'English', de: 'Deutsch', es: 'Español',
    fr: 'Français', nl: 'Nederlands', pl: 'Polski', pt: 'Português',
    ro: 'Română', ru: 'Русский', uk: 'Українська', tr: 'Türkçe',
    ja: '日本語', ko: '한국어',
  });
  const fallbackNotices = Object.freeze({
    it: 'Traduzione non disponibile. Di seguito sono disponibili il testo italiano e un riepilogo inglese.',
    en: 'Translation unavailable. The Italian text and an English summary are available below.',
    de: 'Übersetzung nicht verfügbar. Unten stehen der italienische Text und eine englische Zusammenfassung.',
    es: 'Traducción no disponible. A continuación están el texto italiano y un resumen en inglés.',
    fr: 'Traduction indisponible. Le texte italien et un résumé en anglais sont disponibles ci-dessous.',
    nl: 'Vertaling niet beschikbaar. Hieronder staan de Italiaanse tekst en een Engelse samenvatting.',
    pl: 'Tłumaczenie jest niedostępne. Poniżej znajdują się tekst włoski i podsumowanie w języku angielskim.',
    pt: 'Tradução indisponível. O texto italiano e um resumo em inglês estão disponíveis abaixo.',
    ro: 'Traducerea nu este disponibilă. Mai jos sunt textul italian și un rezumat în engleză.',
    ru: 'Перевод недоступен. Ниже приведены итальянский текст и краткое изложение на английском языке.',
    uk: 'Переклад недоступний. Нижче наведено італійський текст і стислий виклад англійською мовою.',
    tr: 'Çeviri kullanılamıyor. Aşağıda İtalyanca metin ve İngilizce özet yer alıyor.',
    ja: '翻訳を表示できません。以下にイタリア語の本文と英語の要約を掲載しています。',
    ko: '번역을 표시할 수 없습니다. 아래에 이탈리아어 원문과 영어 요약이 있습니다.',
  });

  function normalizeLocale(value) {
    const language = String(value || '').toLowerCase().split(/[-_]/)[0];
    return Object.prototype.hasOwnProperty.call(languages, language) ? language : 'it';
  }

  function localizedUrl(value, locale, base) {
    const url = new URL(value, base);
    url.searchParams.set('lang', normalizeLocale(locale));
    return url;
  }

  function validTranslation(data, locale) {
    return data && data.locale === locale &&
      ['languageLabel', 'documentsLabel', 'referenceNotice', 'referenceLabel']
        .every(key => typeof data[key] === 'string' && data[key].length > 0) &&
      ['privacy', 'terms'].every(key => data[key] &&
        typeof data[key].title === 'string' && typeof data[key].meta === 'string' &&
        Array.isArray(data[key].blocks) &&
        data[key].blocks.length === (key === 'privacy' ? 27 : 26) &&
        data[key].blocks.every(block => typeof block === 'string' && block.length > 0));
  }

  if (typeof module !== 'undefined') {
    module.exports = {languages, fallbackNotices, normalizeLocale, localizedUrl, validTranslation};
  }
  if (typeof document === 'undefined') return;

  async function initialize() {
    const kind = document.body.dataset.legalDocument;
    if (!['privacy', 'terms', 'index'].includes(kind)) return;
    const base = kind === 'index' ? './' : '../';
    const currentUrl = new URL(window.location.href);
    const legacyLocale = currentUrl.hash === '#english' ? 'en' :
      currentUrl.hash === '#italiano' ? 'it' : null;
    const locale = normalizeLocale(currentUrl.searchParams.get('lang') || legacyLocale || navigator.language);
    const header = document.querySelector('header');
    const nav = document.createElement('nav');
    nav.className = 'language-nav';
    const label = document.createElement('label');
    label.textContent = `${languages[locale]} `;
    const select = document.createElement('select');
    select.id = 'legal-language';
    for (const [code, name] of Object.entries(languages)) {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = name;
      select.append(option);
    }
    select.value = locale;
    select.addEventListener('change', () => {
      const next = localizedUrl(window.location.href, select.value, window.location.href);
      next.hash = '';
      window.location.assign(next.href);
    });
    label.append(select);
    nav.append(label);
    header.append(nav);

    try {
      const response = await fetch(`${base}translations/${locale}.json`, {cache: 'no-cache'});
      if (!response.ok) throw new Error('Translation unavailable');
      const data = await response.json();
      if (!validTranslation(data, locale)) throw new Error('Incomplete translation');

      document.documentElement.lang = locale;
      label.firstChild.textContent = `${data.languageLabel} `;
      nav.setAttribute('aria-label', data.languageLabel);
      const originalNav = header.querySelector('nav:not(:last-child)');
      if (originalNav) originalNav.hidden = true;

      if (kind === 'index') {
        header.querySelector('h1').textContent = data.documentsLabel;
        header.querySelector('p').textContent = data.privacy.meta;
        document.title = `Turnastra · ${data.documentsLabel}`;
        const links = header.querySelector('.document-nav');
        if (links) {
          links.hidden = false;
          for (const doc of ['privacy', 'terms']) {
            const link = links.querySelector(`a[href="${doc}/"]`);
            link.textContent = data[doc].title;
            link.href = localizedUrl(`${doc}/`, locale, window.location.href).href;
          }
        }
        const contacts = document.querySelector('main > article');
        contacts.replaceChildren();
        const name = document.createElement('h2');
        name.textContent = 'Marcello Betti';
        const email = document.createElement('a');
        email.href = 'mailto:marcello.betti@pcpiu.com';
        email.textContent = 'marcello.betti@pcpiu.com';
        contacts.append(name, email);
        contacts.insertAdjacentHTML('beforeend', data.privacy.blocks[2]);
      } else {
        header.querySelector('h1').textContent = data[kind].title;
        header.querySelector('.meta').textContent = data[kind].meta;
        document.title = `Turnastra · ${data[kind].title}`;
        const article = document.createElement('article');
        article.id = 'localized-document';
        article.lang = locale;
        article.innerHTML = data[kind].blocks.join('\n');
        const reference = document.createElement('p');
        reference.className = 'notice';
        const referenceLink = document.createElement('a');
        referenceLink.href = localizedUrl(window.location.href, 'it', window.location.href).href;
        referenceLink.textContent = data.referenceLabel;
        reference.append(document.createTextNode(`${data.referenceNotice} `), referenceLink);
        article.prepend(reference);
        const original = document.querySelectorAll('main > article');
        for (const node of original) node.hidden = true;
        original[0].before(article);

        const docsLink = document.createElement('a');
        docsLink.href = localizedUrl('../', locale, window.location.href).href;
        docsLink.textContent = data.documentsLabel;
        nav.append(docsLink);
        const other = kind === 'privacy' ? 'terms' : 'privacy';
        const otherLink = document.createElement('a');
        otherLink.href = localizedUrl(`../${other}/`, locale, window.location.href).href;
        otherLink.textContent = data[other].title;
        const footer = document.querySelector('footer');
        footer.replaceChildren(docsLink.cloneNode(true), ' · ', otherLink, ' · © 2026 Marcello Betti');
      }

      for (const link of document.querySelectorAll('#localized-document a[href]')) {
        if (link.getAttribute('href').startsWith('../')) {
          link.href = localizedUrl(link.href, locale, window.location.href).href;
        }
      }
    } catch (_) {
      // The reference and original English summary remain available if a request fails.
      const notice = document.createElement('p');
      notice.className = 'notice';
      notice.setAttribute('role', 'status');
      notice.lang = locale;
      notice.textContent = fallbackNotices[locale];
      header.append(notice);
    }
  }

  initialize();
})();
