(() => {
  const root = () => document.querySelector('[data-route-view]');
  const getPanel = button => document.getElementById(button.getAttribute('aria-controls'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let photoStripCleanup;
  const usdPerUnit = new Map([
    ['USD', 1],
    ['EUR', 1.06088],
    ['JPY', 1 / 162.445]
  ]);
  const fallbackCurrencies = ['USD','EUR','JPY','GBP','AUD','CAD','CHF','NZD','CNY','HKD','SGD'];
  const pairList = ['EUR/USD','USD/JPY','EUR/JPY','GBP/USD','USD/CAD','AUD/USD','NZD/USD','USD/CHF','EUR/GBP','EUR/CHF','GBP/JPY'];

  function accordion(button) {
    const panel = getPanel(button);
    if (!panel) return;
    const group = button.closest('[data-accordion], .mantine-Accordion-root');
    const expanded = button.getAttribute('aria-expanded') !== 'true';
    if (group && expanded) {
      for (const sibling of group.querySelectorAll('[data-route-accordion]')) {
        if (sibling !== button) setAccordion(sibling, false);
      }
    }
    setAccordion(button, expanded);
  }

  function setAccordion(button, open) {
    button.setAttribute('aria-expanded', String(open));
    button.toggleAttribute('data-active', open);
    button.parentElement.toggleAttribute('data-active', open);
    const arrow = button.querySelector('.mantine-Accordion-chevron');
    if (arrow) {
      arrow.toggleAttribute('data-rotate', open);
      arrow.style.transform = open ? 'rotate(180deg)' : '';
    }
    const panel = getPanel(button);
    if (panel) panel.hidden = !open;
  }

  function chooseTab(button) {
    const list = button.closest('[role="tablist"]');
    if (!list) return;
    for (const tab of list.querySelectorAll('[data-route-tab]')) {
      const selected = tab === button;
      tab.toggleAttribute('data-active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = getPanel(tab);
      if (panel) panel.hidden = !selected;
    }
  }

  function chooseTable(button) {
    const scope = button.closest('[data-route-table-section]');
    const table = scope?.querySelector('table');
    const templates = [...(scope?.querySelectorAll('template[data-route-table-template]') ?? [])];
    const template = templates.find(option => option.dataset.routeTableTemplate === button.dataset.routeTableTab);
    const next = template?.content.querySelector('table')?.cloneNode(true);
    if (!next || !table) return;
    for (const sibling of scope.querySelectorAll('[data-route-table-tab]')) {
      const chosen = button === sibling;
      sibling.setAttribute('aria-pressed', String(chosen));
      sibling.className = chosen ? sibling.dataset.activeClass : sibling.dataset.inactiveClass;
    }
    table.replaceWith(next);
    const search = scope.querySelector('[data-route-table-search]');
    if (search) filterTable(search);
  }

  function filterTable(input) {
    const section = input.closest('[data-route-table-section]');
    const query = input.value.toLowerCase().trim();
    for (const row of section?.querySelectorAll('table tbody tr') ?? []) {
      row.hidden = query !== '' && !row.textContent.toLowerCase().includes(query);
    }
  }

  function configureSwipers(scope) {
    for (const track of scope.querySelectorAll('.swiper-wrapper')) {
      if (track.children.length < 2 || !track.parentElement.closest('.swiper-container,.swiper')) continue;
      if (!track.closest('[data-carousel]')) track.classList.add('route-swipe-track');
    }
  }

  function moveSlide(button) {
    const slider = button.closest('.swiper,.swiper-container') ?? button.parentElement;
    const track = slider.querySelector('.route-swipe-track');
    if (!track) return;
    const slide = track.querySelector('.swiper-slide');
    if (!slide) return;
    track.scrollBy({ left: (button.matches('.swiper-button-prev') ? -1 : 1) * slide.offsetWidth, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }

  function labelFor(control) {
    return control.getAttribute('aria-label') || control.getAttribute('data-field-name') || control.closest('label')?.textContent.trim() || control.name;
  }

  function currencyOptions(control, name) {
    let options;
    try { options = JSON.parse(control.getAttribute('data-route-options')); } catch { options = null; }
    if (options?.length) return options;
    if (name === 'currencyPair') return pairList;
    if (name === 'tradeType') return ['Buy','Sell'];
    return fallbackCurrencies;
  }

  function configureForms(scope) {
    for (const form of scope.querySelectorAll('form[data-calculator]')) {
      for (const [index, control] of [...form.querySelectorAll('input[role="combobox"]')].entries()) {
        const wrapper = control.closest('[class*="control"]') ?? control.parentElement;
        const hidden = wrapper.parentElement.querySelector('input[type="hidden"]') ?? control.closest('[class*="container"]')?.querySelector('input[type="hidden"]');
        const names = form.dataset.calculator === 'profit' ? ['currencyPair','baseCurrency','tradeType'] : ['from','to'];
        const name = hidden?.name ?? names[index];
        const select = document.createElement('select');
        select.className = 'route-select';
        select.name = name;
        select.required = true;
        select.setAttribute('aria-label', labelFor(control) || name);
        select.append(new Option(form.dataset.calculator === 'profit' ? 'Select...' : 'Please select', ''));
        for (const option of currencyOptions(control, name)) {
          const label = option.trim();
          const currency = label.match(/(?:^|\b)([A-Z]{3})(?:\b|$)/)?.[1];
          const value = name === 'currencyPair' ? label : name === 'tradeType' ? label.toLowerCase() : currency ?? label;
          if (label) select.append(new Option(label, value));
        }
        hidden?.remove();
        wrapper.replaceWith(select);
      }
    }
  }

  function result(form, text) {
    const output = form.querySelector('output');
    if (!output) return;
    output.textContent = text;
    output.hidden = false;
  }

  function calculate(form) {
    const values = new FormData(form);
    const amount = Number(values.get('amount'));
    if (!Number.isFinite(amount) || amount <= 0) {
      result(form, 'Enter an amount greater than zero.');
      return;
    }
    if (form.dataset.calculator === 'currency') {
      const from = values.get('from');
      const to = values.get('to');
      const factor = from === to ? 1 : usdPerUnit.get(from) / usdPerUnit.get(to);
      if (!Number.isFinite(factor)) {
        result(form, 'This currency pair is not in the captured rates. Use the official calculator for current rates.');
        return;
      }
      const total = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }).format(amount * factor);
      result(form, total + ' ' + to + ' · Captured rate');
      return;
    }
    const pair = String(values.get('currencyPair')).match(/([A-Z]{3})[ /-]?([A-Z]{3})/);
    const open = Number(values.get('openPrice'));
    const stop = Number(values.get('stopLoss'));
    const take = Number(values.get('takeProfit'));
    const base = values.get('baseCurrency');
    const quote = pair?.[2];
    const rate = quote && base === quote ? 1 : usdPerUnit.get(quote) / usdPerUnit.get(base);
    if (!Number.isFinite(rate) || !open || !stop || !take) {
      result(form, 'Enter prices and choose currencies available in the captured rates.');
      return;
    }
    const lots = amount * 100000;
    const side = String(values.get('tradeType')).includes('sell') ? -1 : 1;
    const format = value => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value) + ' ' + base;
    result(form, 'Stop loss: ' + format((stop - open) * lots * side * rate) + ' · Take profit: ' + format((take - open) * lots * side * rate));
  }

  function configureTables(scope) {
    for (const button of scope.querySelectorAll('[data-route-table-tab]')) {
      const group = button.closest('[data-route-table-section]');
      const examples = [...group.querySelectorAll('[data-route-table-tab]')];
      const inactive = examples.find(example => example.className !== example.dataset.activeClass);
      button.dataset.inactiveClass = inactive?.className ?? button.className;
      button.setAttribute('aria-pressed', String(button.className === button.dataset.activeClass));
    }
  }

  function configureEtfPhotoStrip(scope) {
    photoStripCleanup?.();
    photoStripCleanup = undefined;
    const tracks = [...scope.querySelectorAll('[data-etf-photo-track]')];
    if (!tracks.length || reducedMotion.matches) return;

    const intervalMs = 3000;
    const transitionMs = 350;
    const rows = tracks.map(track => ({
      track,
      position: 0,
      length: track.children.length - 2,
      transform: track.style.transform,
      transitionDuration: track.style.transitionDuration
    }));
    let resetTimer;
    for (const row of rows) {
      const originals = [...row.track.children].slice(1, -1);
      const copy = slide => {
        const clone = slide.cloneNode(true);
        clone.classList.remove('selected', 'previous');
        clone.setAttribute('aria-hidden', 'true');
        return clone;
      };
      const before = originals.slice(0, -1).map(copy);
      const after = originals.slice(1).map(copy);
      row.clones = [...before, ...after];
      row.track.prepend(...before);
      row.track.append(...after);
    }
    function positionRow(row, animate) {
      const { track, position, length } = row;
      const tileWidth = track.firstElementChild.getBoundingClientRect().width;
      track.style.transitionDuration = animate ? transitionMs + 'ms' : '0ms';
      track.style.transform = 'translate3d(calc(50% - ' + tileWidth * (position + length + .5) + 'px), 0, 0)';
    }
    const resize = new ResizeObserver(() => {
      for (const row of rows) positionRow(row, false);
    });
    for (const row of rows) {
      positionRow(row, false);
      resize.observe(row.track);
    }

    const timer = setInterval(() => {
      if (reducedMotion.matches) {
        photoStripCleanup?.();
        return;
      }
      for (const row of rows) {
        row.position++;
        positionRow(row, true);
      }
      resetTimer = setTimeout(() => {
        for (const row of rows) {
          if (row.position !== row.length) continue;
          row.position = 0;
          positionRow(row, false);
        }
      }, transitionMs);
    }, intervalMs);

    photoStripCleanup = () => {
      clearInterval(timer);
      clearTimeout(resetTimer);
      resize.disconnect();
      for (const row of rows) {
        for (const clone of row.clones) clone.remove();
        row.track.style.transitionDuration = row.transitionDuration;
        row.track.style.transform = row.transform;
      }
    };
  }

  function init() {
    const scope = root();
    if (!scope) return;
    configureSwipers(scope);
    configureForms(scope);
    configureTables(scope);
    configureEtfPhotoStrip(scope);
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-route-accordion],[data-route-tab],[data-route-table-tab],.swiper-button-prev,.swiper-button-next');
    if (!button || !root()?.contains(button)) return;
    if (button.hasAttribute('data-route-accordion')) accordion(button);
    else if (button.hasAttribute('data-route-tab')) chooseTab(button);
    else if (button.hasAttribute('data-route-table-tab')) chooseTable(button);
    else moveSlide(button);
  });

  document.addEventListener('keydown', event => {
    const tab = event.target.closest('[data-route-tab]');
    if (!tab || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    const tabs = [...tab.closest('[role="tablist"]').querySelectorAll('[data-route-tab]')];
    const index = tabs.indexOf(tab);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + tabs.length + (event.key === 'ArrowLeft' ? -1 : 1)) % tabs.length;
    event.preventDefault();
    chooseTab(tabs[next]);
    tabs[next].focus();
  });

  document.addEventListener('input', event => {
    if (event.target.matches('[data-route-table-search]')) filterTable(event.target);
  });

  document.addEventListener('submit', event => {
    const form = event.target.closest('form[data-route-form]');
    if (!form) return;
    event.preventDefault();
    if (form.dataset.calculator) calculate(form);
    else result(form, 'Open the official form to submit your request.');
  });

  document.addEventListener('routeviewportchange', init);
  reducedMotion.addEventListener('change', () => {
    const scope = root();
    if (scope) configureEtfPhotoStrip(scope);
  });
  init();
})();

