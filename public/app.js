// EasySeva — Main Application Logic, Routing, Search & Chatbot
// Reads static guide data from data.js (translations, services, categories, officialHelplines).

// Fallback in-memory map used if browser localStorage is blocked
const memoryStore = new Map();

// Read a saved value from localStorage safely
function readStore(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

// Save a value to localStorage safely (and mirror in memory)
function writeStore(key, value) {
  memoryStore.set(key, String(value));
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

// Current app state
let lang = readStore('easyseva-language') === 'ml' ? 'ml' : 'en';
let activeCategoryId = null;
let activeSearchMatches = [];
let customSearchMatcher = null;

// Callbacks registered by teammate modules in public/modules/
const detailRenderCallbacks = [];
const languageCallbacks = [];

// Short DOM query helpers
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Escape HTML special characters before inserting text into template strings
function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

const uiText = {
  en: {
    categoryEyebrow: 'Browse by group',
    categoryTitle: 'What do you need help with?',
    categoryIntro: 'Select a category first, then pick a service to see its checklist and official portal.',
    backCategories: 'All service categories',
    backToCategory: 'Back to this category',
    servicesInCategory: 'Services in this category',
    searchSuggestions: 'Suggested services',
    searchResultsTitle: 'Choose the service you meant',
    searchNoResults: 'No matching service found. Try a service name (like Income, K-SMART, Ration, Sevana, or e-Grantz) or choose a category.',
    bringDocsTitle: 'Documents to prepare',
    whereDocsTitle: 'Where can I get these documents?',
    whereDocsIntro: 'For common documents such as Aadhaar, Ration Card, Birth Certificate, or Income Certificate, check the Common Document Guide below.',
    officialInfoTitle: 'Official website — information only',
    officialInfoCopy: 'This opens the official Kerala government portal. EasySeva does not accept or submit applications. Always apply through the official site or an authorised Akshaya centre.',
    seeOfficial: 'Open the official website',
    serviceCount: 'services'
  },
  ml: {
    categoryEyebrow: 'വിഭാഗം തിരഞ്ഞെടുക്കുക',
    categoryTitle: 'എന്ത് സഹായമാണ് വേണ്ടത്?',
    categoryIntro: 'ആദ്യം ഒരു വിഭാഗം തിരഞ്ഞെടുക്കുക, തുടർന്ന് ആവശ്യമായ സേവനം തുറക്കുക.',
    backCategories: 'എല്ലാ സേവന വിഭാഗങ്ങളും',
    backToCategory: 'ഈ വിഭാഗത്തിലേക്ക് മടങ്ങുക',
    servicesInCategory: 'ഈ വിഭാഗത്തിലെ സേവനങ്ങൾ',
    searchSuggestions: 'സൂചിപ്പിക്കുന്ന സേവനങ്ങൾ',
    searchResultsTitle: 'നിങ്ങൾ ഉദ്ദേശിച്ച സേവനം തിരഞ്ഞെടുക്കുക',
    searchNoResults: 'സേവനം കണ്ടെത്തിയില്ല. സേവനത്തിന്റെ പേര് തിരയുക അല്ലെങ്കിൽ ഒരു വിഭാഗം തിരഞ്ഞെടുക്കുക.',
    bringDocsTitle: 'തയ്യാറാക്കേണ്ട രേഖകൾ',
    whereDocsTitle: 'ഈ രേഖകൾ എവിടെ ലഭിക്കും?',
    whereDocsIntro: 'ആധാർ, റേഷൻ കാർഡ്, ജനന സർട്ടിഫിക്കറ്റ്, വരുമാന സർട്ടിഫിക്കറ്റ് തുടങ്ങിയവയ്ക്ക് താഴെയുള്ള സാധാരണ രേഖാ വഴികാട്ടി നോക്കുക.',
    officialInfoTitle: 'ഔദ്യോഗിക വെബ്സൈറ്റ് — വിവരങ്ങൾക്ക് മാത്രം',
    officialInfoCopy: 'കൂടുതൽ വിവരങ്ങൾക്ക് കേരള സർക്കാരിന്റെ ഔദ്യോഗിക പോർട്ടലാണ് തുറക്കുക. EasySeva അപേക്ഷ സ്വീകരിക്കുന്നില്ല. ഔദ്യോഗിക സൈറ്റിലൂടെയോ അക്ഷയ കേന്ദ്രം വഴിയോ അപേക്ഷിക്കുക.',
    seeOfficial: 'ഔദ്യോഗിക വെബ്സൈറ്റ് തുറക്കുക',
    serviceCount: 'സേവനങ്ങൾ'
  }
};

// Look up a translated string for the active language, falling back to English
function tr(key) {
  return uiText[lang]?.[key] ?? translations[lang][key] ?? uiText.en[key] ?? translations.en[key] ?? key;
}

const navLabels = {
  en: { main: 'Main navigation', open: 'Open navigation', close: 'Close navigation' },
  ml: { main: 'പ്രധാന നാവിഗേഷൻ', open: 'നാവിഗേഷൻ തുറക്കുക', close: 'നാവിഗേഷൻ അടയ്ക്കുക' }
};

// Document Guide & Checklists

// Render the Common Document Guide cards on the home page
function renderDocuments() {
  const grid = $('#document-grid');
  if (!grid) return;

  grid.innerHTML = translations[lang].docs.map(doc => `
    <article class="document-card">
      <span class="document-icon"><i class="bi ${doc.icon}" aria-hidden="true"></i></span>
      <h3>${esc(doc.name)}</h3>
      <p>${esc(doc.what)}</p>
      <p class="doc-where">${esc(doc.where)}</p>
      <a href="${esc(doc.url)}" target="_blank" rel="noopener noreferrer">
        ${esc(tr('docOpen'))}
        <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
      </a>
    </article>
  `).join('');
}

// Load saved checkbox state for a specific service
function checkedItems(id) {
  try {
    return JSON.parse(readStore(`easyseva-checklist-${id}`) || '{}');
  } catch {
    return {};
  }
}

// Create and download a plain-text checklist file (.txt) for offline use
function downloadChecklist(service, items) {
  const chosen = checkedItems(service.id);
  const lines = [
    `EasySeva — ${service.name[lang]}`,
    tr('checklistHeading'),
    tr('docsWarning'),
    '',
    ...items.map(item => `${chosen[item.key] ? '[x]' : '[ ]'} ${item.text}`),
    '',
    `${tr('applySteps')}:`,
    ...service.steps[lang].map((step, idx) => `${idx + 1}. ${step}`),
    '',
    `${tr('feesTime')}: ${service.feesTime[lang]}`,
    `${tr('applyWhere')}: ${service.url}`,
    ...(service.secondaryLink ? [`${service.secondaryLink.label[lang]}: ${service.secondaryLink.url}`] : []),
    tr('sourceVerified')
  ];

  const blob = new Blob([`\ufeff${lines.join('\n')}`], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `easyseva-${service.id}-checklist.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

// Search & Category Discovery

// Clean up search text before matching
function normalizeSearch(value) {
  return String(value || '').trim().toLocaleLowerCase();
}

// Return all services matching the query (or use a custom matcher from a module)
function matchingServices(query) {
  if (typeof customSearchMatcher === 'function') {
    return customSearchMatcher(query, services);
  }
  const q = normalizeSearch(query);
  if (!q) return [];

  return services.filter(service => [
    ...Object.values(service.name),
    ...Object.values(service.short),
    ...(service.keywords || []),
    service.id
  ].join(' ').toLocaleLowerCase().includes(q));
}

// Build HTML for one category card on the Services section
function categoryCard(category) {
  const selected = activeCategoryId === category.id;
  const count = services.filter(s => serviceCategory[s.id] === category.id).length;

  return `
    <button type="button" class="category-card" data-category="${esc(category.id)}" aria-pressed="${selected}">
      <span class="category-icon tone-${category.tone}">
        <i class="bi ${category.icon}" aria-hidden="true"></i>
      </span>
      <span class="category-card-copy">
        <strong>${esc(category.name[lang])}</strong>
        <span>${esc(category.description[lang])}</span>
        <small>${count} ${esc(tr('serviceCount'))}</small>
      </span>
      <i class="bi bi-arrow-right category-arrow" aria-hidden="true"></i>
    </button>
  `;
}

// Render all category cards into #category-grid
function renderCategories() {
  const grid = $('#category-grid');
  if (grid) {
    grid.innerHTML = categories.map(categoryCard).join('');
  }
}

// Build HTML for one clickable service card
function serviceCard(service) {
  const title = service.name[lang];
  const summary = service.short[lang];

  return `
    <a href="#service/${esc(service.id)}" class="service-card" data-service="${esc(service.id)}" aria-label="${esc(title)} — ${esc(summary)}">
      <span class="service-card-top">
        <span class="service-icon tone-${service.tone}">
          <i class="bi ${service.icon}" aria-hidden="true"></i>
        </span>
        <i class="bi bi-arrow-up-right card-arrow" aria-hidden="true"></i>
      </span>
      <h3>${esc(title)}</h3>
      <p>${esc(summary)}</p>
    </a>
  `;
}

// Show live dropdown suggestions under the search bar while typing
function renderSearchSuggestions(query = '') {
  const box = $('#search-suggestions');
  if (!box) return;

  const q = normalizeSearch(query);
  if (!q) {
    box.hidden = true;
    box.innerHTML = '';
    $('#service-search').setAttribute('aria-expanded', 'false');
    return;
  }

  const serviceOptions = matchingServices(q).slice(0, 6).map(service => `
    <a class="suggestion-item" href="#service/${esc(service.id)}">
      <i class="bi ${service.icon}" aria-hidden="true"></i>
      <span>${esc(service.name[lang])}</span>
      <i class="bi bi-arrow-up-right" aria-hidden="true"></i>
    </a>
  `);

  const categoryOptions = categories
    .filter(cat => [cat.name.en, cat.name.ml, ...cat.keywords].some(text => text.toLocaleLowerCase().includes(q)))
    .slice(0, 2)
    .map(cat => `
      <a class="suggestion-item suggestion-category" href="#category/${esc(cat.id)}">
        <i class="bi ${cat.icon}" aria-hidden="true"></i>
        <span>${esc(cat.name[lang])}</span>
        <small>${esc(tr('servicesInCategory'))}</small>
      </a>
    `);

  const options = [...serviceOptions, ...categoryOptions];
  if (!options.length) {
    box.hidden = true;
    box.innerHTML = '';
    $('#service-search').setAttribute('aria-expanded', 'false');
    return;
  }

  box.setAttribute('aria-label', tr('searchSuggestions'));
  box.innerHTML = `<strong class="search-suggestions-label">${esc(tr('searchSuggestions'))}</strong>${options.join('')}`;
  box.hidden = false;
  $('#service-search').setAttribute('aria-expanded', 'true');
}

function renderServices(query = '') {
  renderCategories();
  renderSearchSuggestions(query);
}

function handleSearchInput(query) {
  activeSearchMatches = [];
  $('#search-results').hidden = true;
  $('#empty-results').hidden = true;
  renderServices(query);
}

// Show services belonging to the selected category
function renderCategoryServices(id) {
  const category = categories.find(item => item.id === id);
  const panel = $('#category-service-panel');
  if (!category || !panel) {
    if (panel) panel.hidden = true;
    return;
  }

  activeCategoryId = id;
  $('#category-service-title').textContent = category.name[lang];
  $('#category-service-description').textContent = category.description[lang];
  $('#category-services').innerHTML = services
    .filter(service => serviceCategory[service.id] === id)
    .map(serviceCard)
    .join('');

  panel.hidden = false;
  renderCategories();
}

function renderSearchResults(matches) {
  const panel = $('#search-results');
  if (!matches.length) {
    panel.hidden = true;
    return;
  }
  $('#search-results-heading').textContent = tr('searchResultsTitle');
  $('#search-results-grid').innerHTML = matches.map(serviceCard).join('');
  panel.hidden = false;
}

// Handle search form submit: open single match directly, or show list / category / empty state
function submitServiceSearch(query) {
  const q = normalizeSearch(query);
  if (!q) {
    activeSearchMatches = [];
    location.hash = 'services';
    route();
    $('#services').scrollIntoView({ behavior: 'smooth' });
    return;
  }

  const matches = matchingServices(q);
  if (matches.length === 1) {
    activeSearchMatches = [];
    location.hash = `service/${matches[0].id}`;
    if (location.hash === `#service/${matches[0].id}`) route();
    return;
  }

  if (matches.length > 1) {
    activeCategoryId = null;
    activeSearchMatches = matches;
    location.hash = 'services';
    route();
    $('#search-results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  const category = categories.find(cat =>
    cat.id === q || [cat.name.en, cat.name.ml, ...cat.keywords].some(text => text.toLocaleLowerCase().includes(q))
  );
  if (category) {
    activeSearchMatches = [];
    location.hash = `category/${category.id}`;
    if (location.hash === `#category/${category.id}`) route();
    return;
  }

  activeSearchMatches = [];
  location.hash = 'services';
  route();
  $('#empty-results p').textContent = tr('searchNoResults');
  $('#empty-results').hidden = false;
  $('#empty-results').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Service Detail View

// Render the full guidance page for a single service and bind checklist/print/download buttons
function renderServiceDetail(id) {
  const service = services.find(item => item.id === id);
  const detail = $('#service-detail');

  if (!service) {
    detail.innerHTML = `
      <a href="#services" class="detail-back">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
        ${esc(tr('backServices'))}
      </a>
      <article class="info-card">
        <h2><i class="bi bi-search" aria-hidden="true"></i>${esc(tr('serviceNotFoundTitle'))}</h2>
        <p>${esc(tr('serviceNotFoundText'))}</p>
      </article>
    `;
    return;
  }

  const items = service.docs.map(doc => ({ key: doc.key, text: doc[lang] }));
  const state = checkedItems(id);
  const categoryId = serviceCategory[id] || 'certificates';
  const secondaryBtn = service.secondaryLink
    ? `<a class="button-secondary" href="${esc(service.secondaryLink.url)}" target="_blank" rel="noopener noreferrer">
         ${esc(service.secondaryLink.label[lang])}
         <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
       </a>`
    : '';

  detail.innerHTML = `
    <a href="#category/${esc(categoryId)}" class="detail-back">
      <i class="bi bi-arrow-left" aria-hidden="true"></i>
      ${esc(tr('backToCategory'))}
    </a>

    <div class="detail-hero">
      <div class="detail-title-wrap">
        <span class="detail-icon"><i class="bi ${service.icon}" aria-hidden="true"></i></span>
        <div>
          <h1>${esc(service.name[lang])}</h1>
          <p>${esc(service.short[lang])}</p>
        </div>
      </div>
      <div class="detail-actions">
        <button type="button" class="button-secondary" data-print>
          <i class="bi bi-printer" aria-hidden="true"></i>${esc(tr('printChecklist'))}
        </button>
        <button type="button" class="button-secondary" data-download>
          <i class="bi bi-download" aria-hidden="true"></i>${esc(tr('downloadChecklist'))}
        </button>
      </div>
    </div>

    <div class="detail-warning" role="note">
      <i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
      <div>
        <strong>${esc(tr('demoTitle'))}</strong><br>
        <span>${esc(tr('demoText'))}</span>
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-main">
        <article class="info-card checklist-card">
          <h2><i class="bi bi-card-checklist" aria-hidden="true"></i>${esc(tr('bringDocsTitle'))}</h2>
          <p class="checklist-label">${esc(tr('docsWarning'))}</p>
          <div class="checklist-list">
            ${items.map(item => `
              <label class="checklist-item">
                <input type="checkbox" data-check="${esc(item.key)}" ${state[item.key] ? 'checked' : ''} aria-label="${esc(item.text)}">
                <span>${esc(item.text)}</span>
              </label>
            `).join('')}
          </div>
          <p class="source-note">${esc(tr('noteChecked'))}</p>
        </article>

        <article class="info-card">
          <h2><i class="bi bi-geo-alt" aria-hidden="true"></i>${esc(tr('applyWhere'))}</h2>
          <p>${esc(service.where[lang])}</p>
        </article>

        <article class="info-card">
          <h2><i class="bi bi-list-ol" aria-hidden="true"></i>${esc(tr('applySteps'))}</h2>
          <ol>${service.steps[lang].map(step => `<li>${esc(step)}</li>`).join('')}</ol>
        </article>

        <article class="info-card">
          <h2><i class="bi bi-folder2-open" aria-hidden="true"></i>${esc(tr('whereDocsTitle'))}</h2>
          <p>${esc(tr('whereDocsIntro'))} <a class="inline-doc-link" href="#documents">${esc(tr('docsLink'))}</a></p>
        </article>

        <article class="info-card">
          <h2><i class="bi bi-info-circle" aria-hidden="true"></i>${esc(tr('what'))}</h2>
          <p>${esc(service.what[lang])}</p>
        </article>

        <article class="info-card">
          <h2><i class="bi bi-person-check" aria-hidden="true"></i>${esc(tr('who'))}</h2>
          <p>${esc(service.who[lang])}</p>
        </article>
      </div>

      <aside class="detail-aside">
        <article class="info-card fee-note">
          <h2><i class="bi bi-clock-history" aria-hidden="true"></i>${esc(tr('feesTime'))}</h2>
          <p>${esc(service.feesTime[lang])}</p>
        </article>
        <article class="info-card">
          <h2><i class="bi bi-question-circle" aria-hidden="true"></i>${esc(tr('docWhereTitle'))}</h2>
          <p>${esc(tr('localHelp'))}</p>
        </article>
      </aside>
    </div>

    <article class="info-card official-reference">
      <h2><i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>${esc(tr('officialInfoTitle'))}</h2>
      <p>${esc(tr('officialInfoCopy'))}</p>
      <div class="fact-pair">
        <strong>${esc(tr('officialSite'))}</strong>
        <span>${esc(new URL(service.url).host)}</span>
      </div>
      <p class="source-note">${esc(tr('sourceVerified'))}</p>
      <div class="official-actions">
        <a class="button-primary" href="${esc(service.url)}" target="_blank" rel="noopener noreferrer">
          ${esc(tr('seeOfficial'))}<i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
        </a>
        ${secondaryBtn}
      </div>
    </article>
  `;

  $$('[data-check]', detail).forEach(checkbox => {
    checkbox.addEventListener('change', () => {
      const updated = checkedItems(id);
      updated[checkbox.dataset.check] = checkbox.checked;
      writeStore(`easyseva-checklist-${id}`, JSON.stringify(updated));
    });
  });

  $('[data-print]', detail).addEventListener('click', () => {
    document.body.classList.add('print-checklist-only');
    window.print();
    setTimeout(() => document.body.classList.remove('print-checklist-only'), 500);
  });

  $('[data-download]', detail).addEventListener('click', () => downloadChecklist(service, items));

  detailRenderCallbacks.forEach(cb => {
    try {
      cb(service, detail);
    } catch (error) {
      console.error('Detail module hook error:', error);
    }
  });
}

// Language & Routing

// Update page text, navigation labels, documents, and current view when language changes
function applyLanguage() {
  if ($('#chatbot-panel')) chatbotRefreshLanguage();

  document.documentElement.lang = lang;
  document.body.lang = lang;
  $('#language-select').value = lang;

  $$('[data-i18n]').forEach(el => {
    const value = tr(el.dataset.i18n);
    if (value !== undefined) el.textContent = value;
  });

  $$('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = tr(el.dataset.i18nPlaceholder);
  });

  $('#language-select').setAttribute('aria-label', tr('languageLabel'));
  $('#primary-nav').setAttribute('aria-label', navLabels[lang].main);

  const menuOpen = $('#menu-toggle').getAttribute('aria-expanded') === 'true';
  $('#menu-toggle').setAttribute('aria-label', navLabels[lang][menuOpen ? 'close' : 'open']);

  renderServices($('#service-search').value);
  renderDocuments();
  route();

  languageCallbacks.forEach(cb => {
    try {
      cb(lang);
    } catch (error) {
      console.error('Language module hook error:', error);
    }
  });
}

function updateNav(routeName) {
  const base = routeName.startsWith('service/') || routeName.startsWith('category/')
    ? 'services'
    : routeName.split('/')[0] || 'home';

  $$('[data-nav]').forEach(link => {
    if (link.dataset.nav === base) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

// Read the URL hash (#home, #category/..., #service/...) and show the matching view
function route() {
  const routeName = location.hash.slice(1) || 'home';
  const detailRoute = routeName.startsWith('service/');
  const categoryRoute = routeName.startsWith('category/');

  $('#overview-page').hidden = detailRoute;
  $('#service-detail').hidden = !detailRoute;
  updateNav(routeName);

  if (detailRoute) {
    const id = routeName.split('/')[1];
    renderServiceDetail(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  $('#primary-nav').classList.remove('is-open');
  $('#menu-toggle').setAttribute('aria-expanded', 'false');
  $('#menu-toggle').setAttribute('aria-label', navLabels[lang].open);

  if (categoryRoute) {
    activeSearchMatches = [];
    const id = routeName.split('/')[1];
    $('#search-results').hidden = true;
    $('#empty-results').hidden = true;
    renderCategoryServices(id);
    setTimeout(() => $('#category-service-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
    return;
  }

  if (routeName === 'services' && activeSearchMatches.length) {
    activeCategoryId = null;
    $('#category-service-panel').hidden = true;
    $('#empty-results').hidden = true;
    renderSearchResults(activeSearchMatches);
  } else {
    activeCategoryId = null;
    $('#category-service-panel').hidden = true;
    $('#search-results').hidden = true;
    if (routeName !== 'services') $('#empty-results').hidden = true;
  }

  if (routeName === 'services') {
    setTimeout(() => {
      const target = activeSearchMatches.length ? $('#search-results') : $('#services');
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  } else if (routeName !== 'home') {
    setTimeout(() => document.getElementById(routeName)?.scrollIntoView({ behavior: 'smooth' }), 0);
  }
}

// Event Listeners

$('#language-select').addEventListener('change', event => {
  lang = event.target.value;
  writeStore('easyseva-language', lang);
  applyLanguage();
});

$('#search-form').addEventListener('submit', event => {
  event.preventDefault();
  submitServiceSearch($('#service-search').value);
});

$('#service-search').addEventListener('input', event => handleSearchInput(event.target.value));

$('#clear-search').addEventListener('click', () => {
  $('#service-search').value = '';
  handleSearchInput('');
  $('#service-search').focus();
});

$('#menu-toggle').addEventListener('click', () => {
  const nav = $('#primary-nav');
  const open = nav.classList.toggle('is-open');
  $('#menu-toggle').setAttribute('aria-expanded', String(open));
  $('#menu-toggle').setAttribute('aria-label', navLabels[lang][open ? 'close' : 'open']);
});

$$('[data-nav]').forEach(link => {
  link.addEventListener('click', () => {
    if (location.hash === link.getAttribute('href')) {
      const section = document.getElementById(link.dataset.nav);
      section?.scrollIntoView({ behavior: 'smooth' });
      $('#primary-nav').classList.remove('is-open');
      $('#menu-toggle').setAttribute('aria-expanded', 'false');
    }
  });
});

$('#category-grid').addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  activeSearchMatches = [];
  location.hash = `category/${button.dataset.category}`;
  if (location.hash === `#category/${button.dataset.category}`) route();
});

$('#back-to-categories').addEventListener('click', () => {
  activeCategoryId = null;
  activeSearchMatches = [];
  location.hash = 'services';
  route();
  $('#category-grid').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

window.addEventListener('hashchange', route);
window.addEventListener('beforeprint', () => document.body.classList.add('print-checklist-only'));
window.addEventListener('afterprint', () => document.body.classList.remove('print-checklist-only'));

// EasySeva Assistant (Cloudflare Worker + Built-in Guide Fallback)

const chatbotText = {
  en: {
    welcome: 'Hello! I’m the EasySeva Assistant. Ask me about Kerala services, documents, eligibility, fees/timelines, or where to apply.',
    fallback: 'I couldn’t find a matching service in this guide. Try asking about Income Certificate, Caste Certificate, Birth Certificate (K-SMART), Residence Certificate, Ration Card, Pension (Sevana), Scholarships (e-Grantz), Farmer Welfare (KFWFB), Aadhaar, or Address Proof.',
    docsIntro: 'Typical documents to prepare (confirm final requirements with the office):',
    where: 'Where to apply',
    who: 'Who can apply',
    about: 'About this service',
    steps: 'How to apply',
    fees: 'Fees & processing time',
    link: 'Open official portal',
    disclaimer: 'Guidance based on public Kerala portals. Confirm current rules with the official department.',
    suggestions: ['Income Certificate', 'Birth Certificate', 'Ration Card', 'Where can I apply?'],
    placeholder: 'Type your question...',
    title: 'EasySeva Assistant',
    status: 'Here to guide you',
    launcher: 'Ask EasySeva',
    help: 'You can also visit a nearby Akshaya centre for help.'
  },
  ml: {
    welcome: 'നമസ്കാരം! ഞാൻ EasySeva സഹായിയാണ്. കേരള സേവനങ്ങൾ, രേഖകൾ, യോഗ്യത, ഫീസ്/സമയപരിധി, എവിടെ അപേക്ഷിക്കണം എന്നിവയെക്കുറിച്ച് ചോദിക്കാം.',
    fallback: 'ഈ വഴികാട്ടിയിൽ നിങ്ങളുടെ ചോദ്യവുമായി പൊരുത്തപ്പെടുന്ന സേവനം കണ്ടെത്താനായില്ല. വരുമാന സർട്ടിഫിക്കറ്റ്, ജാതി സർട്ടിഫിക്കറ്റ്, ജനന സർട്ടിഫിക്കറ്റ് (K-SMART), താമസ സർട്ടിഫിക്കറ്റ്, റേഷൻ കാർഡ്, പെൻഷൻ (സേവന), സ്കോളർഷിപ്പ് (e-Grantz), കർഷക ക്ഷേമം (KFWFB), ആധാർ എന്നിവയെക്കുറിച്ച് ചോദിക്കാം.',
    docsIntro: 'സാധാരണയായി കരുതേണ്ട രേഖകൾ (അന്തിമ പട്ടിക ഓഫീസിൽ ഉറപ്പാക്കുക):',
    where: 'എവിടെ അപേക്ഷിക്കാം',
    who: 'ആർക്കാണ് അപേക്ഷിക്കാനാകുക',
    about: 'ഈ സേവനത്തെക്കുറിച്ച്',
    steps: 'അപേക്ഷിക്കേണ്ട വിധം',
    fees: 'ഫീസും നടപടിസമയവും',
    link: 'ഔദ്യോഗിക പോർട്ടൽ തുറക്കുക',
    disclaimer: 'കേരള സർക്കാർ പോർട്ടലുകളെ അടിസ്ഥാനമാക്കിയുള്ള വഴികാട്ടി. നിലവിലെ ചട്ടങ്ങൾ ഔദ്യോഗിക വകുപ്പിനോട് ഉറപ്പാക്കുക.',
    suggestions: ['വരുമാന സർട്ടിഫിക്കറ്റ്', 'ജനന സർട്ടിഫിക്കറ്റ്', 'റേഷൻ കാർഡ്', 'എവിടെ അപേക്ഷിക്കാം?'],
    placeholder: 'നിങ്ങളുടെ ചോദ്യം എഴുതുക...',
    title: 'EasySeva സഹായി',
    status: 'സഹായിക്കാൻ ഇവിടെ',
    launcher: 'EasySeva-യോട് ചോദിക്കൂ',
    help: 'സഹായത്തിന് അടുത്തുള്ള അക്ഷയ കേന്ദ്രവും സന്ദർശിക്കാം.'
  }
};

// Convert plain https:// URLs in assistant messages into safe clickable links
function appendTextWithLinks(container, text) {
  const urlPattern = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?"')])/g;
  let lastIndex = 0;
  let match;

  while ((match = urlPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      container.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    const anchor = document.createElement('a');
    anchor.href = match[1];
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = match[1];
    anchor.className = 'chatbot-inline-link';
    container.appendChild(anchor);
    lastIndex = urlPattern.lastIndex;
  }

  if (lastIndex < text.length) {
    container.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

// Append a user or assistant message bubble to the chat log
function chatbotAddMessage(message, sender, link) {
  const messages = $('#chatbot-messages');
  const bubble = document.createElement('div');
  bubble.className = `chatbot-message ${sender === 'user' ? 'from-user' : 'from-assistant'}`;

  const paragraph = document.createElement('p');
  appendTextWithLinks(paragraph, message);
  bubble.appendChild(paragraph);

  if (link) {
    const anchor = document.createElement('a');
    anchor.href = link.url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = link.label;
    anchor.className = 'chatbot-answer-link';
    bubble.appendChild(anchor);
  }

  messages.appendChild(bubble);
  messages.scrollTop = messages.scrollHeight;
}

// Find the closest matching service for a user's question by counting keyword hits
function chatbotFindService(question) {
  const q = question.toLocaleLowerCase();
  let best = null;
  let bestScore = 0;

  for (const service of services) {
    const terms = [
      service.id,
      ...Object.values(service.name),
      ...Object.values(service.short),
      ...(service.keywords || [])
    ].filter(Boolean);

    const score = terms.reduce(
      (total, term) => total + (q.includes(String(term).toLocaleLowerCase()) ? 1 : 0),
      0
    );

    if (score > bestScore) {
      best = service;
      bestScore = score;
    }
  }

  return best;
}

// Built-in rule-based responder used when the Worker is offline or unavailable
function chatbotAnswer(question) {
  const copy = chatbotText[lang];
  const q = question.toLocaleLowerCase();
  if (/^(hi|hello|hey|നമസ്കാരം|ഹായ്)\b/i.test(q)) return { text: copy.welcome };

  const service = chatbotFindService(question);
  if (!service) {
    if (/(aadhaar|uidai|ആധാർ)/i.test(q)) {
      const doc = translations[lang].docs[0];
      return { text: `${doc.name}\n${doc.what}\n\n${doc.where}`, link: { url: doc.url, label: copy.link } };
    }
    if (/(address proof|വിലാസ രേഖ|വിലാസം)/i.test(q)) {
      const doc = translations[lang].docs[4];
      return { text: `${doc.name}\n${doc.what}\n\n${doc.where}`, link: { url: doc.url, label: copy.link } };
    }
    if (/(helpdesk|helpline|phone|contact|akshaya|അക്ഷയ|ഹെൽപ്|നമ്പർ)/i.test(q)) {
      return {
        text: lang === 'ml'
          ? 'ഔദ്യോഗിക സഹായ നമ്പറുകൾ:\n• കേരള ഇ-ഡിസ്ട്രിക്ട്: 0471-2525444 (edistrict.ksitm@kerala.gov.in)\n• റേഷൻ കാർഡ് / സിവിൽ സപ്ലൈസ്: 1967, 1800-425-1550, 0471-2322155\n• അക്ഷയ കേന്ദ്രം: https://akshaya.kerala.gov.in/'
          : 'Official helplines:\n• Kerala e-District: 0471-2525444 (edistrict.ksitm@kerala.gov.in)\n• Ration Card / Civil Supplies: 1967, 1800-425-1550, 0471-2322155\n• Find an Akshaya centre: https://akshaya.kerala.gov.in/'
      };
    }
    if (/(where|apply|അപേക്ഷ|എവിടെ)/i.test(q)) {
      return {
        text: lang === 'ml'
          ? `സേവനത്തിന്റെ പേര് പറഞ്ഞാൽ അനുയോജ്യമായ ഔദ്യോഗിക ലിങ്ക് കാണിച്ചുതരാം. ${copy.help}`
          : `Tell me the service name and I can show you the relevant official starting point. ${copy.help}`
      };
    }
    return { text: copy.fallback };
  }

  const docs = service.docs.map(item => `• ${item[lang]}`).join('\n');
  const steps = service.steps[lang].map((step, idx) => `${idx + 1}. ${step}`).join('\n');

  if (/(fee|cost|charge|time|days|how long|sla|ഫീസ്|ചെലവ്|സമയം|ദിവസം)/i.test(q)) {
    return { text: `${service.name[lang]}\n${copy.fees}: ${service.feesTime[lang]}`, link: { url: service.url, label: copy.link } };
  }
  if (/(step|how to|process|നടപടി|എങ്ങനെ)/i.test(q)) {
    return { text: `${service.name[lang]}\n${copy.steps}:\n${steps}`, link: { url: service.url, label: copy.link } };
  }
  if (/(document|paper|need|bring|രേഖ|എന്തൊക്കെ|കൊണ്ടുവര)/i.test(q)) {
    return { text: `${service.name[lang]}\n${copy.docsIntro}\n${docs}\n\n${copy.disclaimer}`, link: { url: service.url, label: copy.link } };
  }
  if (/(where|apply|portal|link|അപേക്ഷ|എവിടെ|പോർട്ടൽ)/i.test(q)) {
    return { text: `${service.name[lang]}\n${copy.where}: ${service.where[lang]}`, link: { url: service.url, label: copy.link } };
  }
  if (/(who|eligible|eligibility|ആർക്ക|യോഗ്യത)/i.test(q)) {
    return { text: `${service.name[lang]}\n${copy.who}: ${service.who[lang]}`, link: { url: service.url, label: copy.link } };
  }

  return {
    text: `${service.name[lang]}\n${service.short[lang]}\n\n${copy.about}: ${service.what[lang]}\n\n${copy.where}: ${service.where[lang]}\n\n${copy.docsIntro}\n${docs}\n\n${copy.fees}: ${service.feesTime[lang]}`,
    link: { url: service.url, label: copy.link }
  };
}

function chatbotRefreshLanguage() {
  const copy = chatbotText[lang];
  $('#chatbot-title').textContent = copy.title;
  $('#chatbot-status').textContent = copy.status;
  $('#chatbot-input').placeholder = copy.placeholder;
  $('#chatbot-disclaimer').textContent = copy.disclaimer;
  $('#chatbot-launcher').setAttribute('aria-label', copy.launcher);
  $('#chatbot-launcher-label').textContent = copy.launcher;
  $('#chatbot-suggestions').innerHTML = copy.suggestions
    .map(label => `<button type="button" data-chat-prompt="${esc(label)}">${esc(label)}</button>`)
    .join('');
}

function chatbotOpen() {
  $('#chatbot-panel').hidden = false;
  $('#chatbot-launcher').setAttribute('aria-expanded', 'true');
  if (!$('#chatbot-messages').children.length) {
    chatbotAddMessage(chatbotText[lang].welcome, 'assistant');
  }
  $('#chatbot-input').focus();
}

$('#chatbot-launcher').addEventListener('click', chatbotOpen);
$('#chatbot-close').addEventListener('click', () => {
  $('#chatbot-panel').hidden = true;
  $('#chatbot-launcher').setAttribute('aria-expanded', 'false');
  $('#chatbot-launcher').focus();
});

// Cloudflare Worker URL that calls Gemini using the server-side API key
const CHATBOT_ENDPOINT = 'https://easyseva-chatbot.easyseva-chatbot.workers.dev';
const chatbotHistory = [];

// Send a question to the Gemini Worker with matching service context, or fall back locally
async function chatbotSend(question) {
  const clean = question.trim();
  if (!clean) return;
  chatbotAddMessage(clean, 'user');

  if (!CHATBOT_ENDPOINT) {
    const reply = chatbotAnswer(clean);
    chatbotHistory.push({ role: 'user', text: clean }, { role: 'model', text: reply.text });
    if (chatbotHistory.length > 12) chatbotHistory.splice(0, chatbotHistory.length - 12);
    chatbotAddMessage(reply.text, 'assistant', reply.link);
    return;
  }

  const messages = $('#chatbot-messages');
  const thinking = document.createElement('div');
  thinking.className = 'chatbot-message from-assistant chatbot-thinking';
  const thinkingText = document.createElement('p');
  thinkingText.textContent = lang === 'ml' ? 'ഉത്തരം തയ്യാറാക്കുന്നു…' : 'Thinking…';
  thinking.appendChild(thinkingText);
  messages.appendChild(thinking);
  messages.scrollTop = messages.scrollHeight;

  const matchedService = chatbotFindService(clean);
  const contextServices = matchedService ? [matchedService] : services;
  const guideContext = {
    services: contextServices.map(service => ({
      id: service.id,
      name: service.name,
      short: service.short,
      ...(matchedService ? {
        what: service.what,
        who: service.who,
        where: service.where,
        officialUrl: service.url,
        secondaryUrl: service.secondaryLink?.url || null,
        documents: service.docs.map(item => item[lang]),
        steps: service.steps[lang],
        feesAndTimeline: service.feesTime[lang]
      } : {})
    })),
    commonDocuments: translations[lang].docs.map(doc => ({
      name: doc.name,
      what: doc.what,
      where: doc.where,
      url: doc.url
    })),
    officialHelplines
  };

  try {
    const response = await fetch(CHATBOT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: clean,
        language: lang,
        guideContext,
        history: chatbotHistory.slice(-8)
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'The assistant could not respond.');
    const answer = String(data.reply || '').trim();
    if (!answer) throw new Error('The assistant returned an empty response.');

    chatbotHistory.push({ role: 'user', text: clean }, { role: 'model', text: answer });
    if (chatbotHistory.length > 12) chatbotHistory.splice(0, chatbotHistory.length - 12);
    thinking.remove();
    chatbotAddMessage(answer, 'assistant');
  } catch (error) {
    thinking.remove();
    const fallback = chatbotAnswer(clean);
    chatbotHistory.push({ role: 'user', text: clean }, { role: 'model', text: fallback.text });
    if (chatbotHistory.length > 12) chatbotHistory.splice(0, chatbotHistory.length - 12);
    chatbotAddMessage(fallback.text, 'assistant', fallback.link);
    console.warn('Using built-in EasySeva guide fallback:', error.message);
  }
}

$('#chatbot-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('#chatbot-input');
  chatbotSend(input.value);
  input.value = '';
});

$('#chatbot-suggestions').addEventListener('click', event => {
  const button = event.target.closest('[data-chat-prompt]');
  if (button) chatbotSend(button.dataset.chatPrompt);
});

// Shared API for team module files (public/modules/*.js)

window.EasySeva = {
  services,
  categories,
  serviceCategory,
  officialHelplines,
  t: translations,
  uiText,
  getLang: () => lang,
  tr,
  esc,
  readStore,
  writeStore,
  checkedItems,
  serviceCard,
  renderServices,
  renderSearchResults,
  submitServiceSearch,
  route,
  registerCategory(category) {
    if (!category || !category.id || categories.some(c => c.id === category.id)) return;
    categories.push(category);
    renderServices($('#service-search').value);
  },
  registerService(service, categoryId = 'certificates') {
    if (!service || !service.id) return;
    const idx = services.findIndex(s => s.id === service.id);
    if (idx >= 0) services[idx] = service;
    else services.push(service);
    serviceCategory[service.id] = categoryId;
    renderServices($('#service-search').value);
    if (location.hash === `#service/${service.id}` || location.hash === `#category/${categoryId}`) route();
  },
  setSearchMatcher(fn) {
    customSearchMatcher = typeof fn === 'function' ? fn : null;
  },
  onDetailRender(cb) {
    if (typeof cb === 'function') {
      detailRenderCallbacks.push(cb);
      if (location.hash.startsWith('#service/')) {
        const id = location.hash.slice('#service/'.length);
        const s = services.find(item => item.id === id);
        if (s) cb(s, $('#service-detail'));
      }
    }
  },
  onLanguageChange(cb) {
    if (typeof cb === 'function') languageCallbacks.push(cb);
  },
  addStyles(id, cssText) {
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = cssText;
    document.head.appendChild(style);
  }
};

// Initialize page

chatbotRefreshLanguage();
$('#current-year').textContent = new Date().getFullYear();
applyLanguage();
route();
