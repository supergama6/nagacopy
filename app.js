const desktopHeader = document.querySelector('#header-container');
const mobileMenu = document.querySelector('#mobile-menu');
const mobileOpen = document.querySelector('[data-mobile-open]');
const mobileClose = document.querySelector('[data-mobile-close]');
const languagePanel = document.querySelector('#language-options');
const languageButtons = [...document.querySelectorAll('[data-language-toggle]')];
const navWrapper = desktopHeader.querySelector('.HeaderMenu_header-menu-wrapper__1r6EO');
const navRoot = navWrapper.querySelector('.main-menu');
const navButtons = [...navRoot.querySelectorAll('[data-nav-toggle]')];
const mobileNav = [...mobileMenu.querySelectorAll('.mobile-nav-trigger')];
const desktop = matchMedia('(min-width: 1024px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const desktopMenuOpenClass = 'HeaderMenu_dropdownOpen__f3Gj2';
const compactMenuOpenClass = 'HeaderMenu_open__E8zfK';
let activeNavButton = null;
let pinnedNavButton = null;
let activeLanguageButton = null;

function setDesktopMenu(next) {
  if (activeNavButton) {
    activeNavButton.parentElement.classList.remove(desktopMenuOpenClass);
    activeNavButton.setAttribute('aria-expanded', 'false');
  }
  activeNavButton = next;
  if (next) {
    next.parentElement.classList.add(desktopMenuOpenClass);
    next.setAttribute('aria-expanded', 'true');
  }
}

function closeLanguages(returnFocus = false) {
  if (!activeLanguageButton) return;
  activeLanguageButton.setAttribute('aria-expanded', 'false');
  if (returnFocus) activeLanguageButton.focus();
  activeLanguageButton = null;
  languagePanel.hidden = true;
}

for (const button of navButtons) {
  const item = button.parentElement;
  item.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    pinnedNavButton = null;
    closeLanguages();
    setDesktopMenu(button);
  });
  item.addEventListener('pointerleave', () => {
    item.classList.remove('nav-dismissed');
    if (activeNavButton === button && pinnedNavButton !== button) setDesktopMenu(null);
  });
  button.addEventListener('click', () => {
    const alreadyPinned = pinnedNavButton === button;
    closeLanguages();
    item.classList.toggle('nav-dismissed', alreadyPinned);
    pinnedNavButton = alreadyPinned ? null : button;
    setDesktopMenu(pinnedNavButton);
  });
  button.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    item.classList.remove('nav-dismissed');
    setDesktopMenu(button);
    requestAnimationFrame(() => {
      if (activeNavButton === button) item.querySelector('ul a')?.focus();
    });
  });
}

function setMobileMenu(open, returnFocus = false) {
  closeLanguages();
  document.documentElement.classList.toggle('mobile-open', open);
  mobileMenu.inert = !open;
  mobileOpen.setAttribute('aria-expanded', String(open));
  mobileClose.setAttribute('aria-expanded', String(open));
  if (open) mobileClose.focus();
  if (!open && returnFocus) mobileOpen.focus();
}

mobileOpen.addEventListener('click', () => setMobileMenu(true));
mobileClose.addEventListener('click', () => setMobileMenu(false, true));

for (const button of mobileNav) {
  button.addEventListener('click', () => {
    const shouldOpen = button.getAttribute('aria-expanded') !== 'true';
    for (const sibling of mobileNav) {
      const open = sibling === button && shouldOpen;
      sibling.setAttribute('aria-expanded', String(open));
      document.getElementById(sibling.getAttribute('aria-controls')).hidden = !open;
    }
  });
}

const compactTrigger = navWrapper.querySelector('.HeaderMenu_menu-toggle__GSeNi');
compactTrigger?.addEventListener('click', () => {
  const open = navWrapper.classList.toggle(compactMenuOpenClass);
  compactTrigger.setAttribute('aria-expanded', String(open));
  if (!open) setDesktopMenu(null);
});

for (const button of languageButtons) {
  button.addEventListener('click', () => {
    const wasOpen = activeLanguageButton === button;
    closeLanguages();
    if (wasOpen) return;
    pinnedNavButton = null;
    setDesktopMenu(null);
    activeLanguageButton = button;
    button.setAttribute('aria-expanded', 'true');
    languagePanel.hidden = false;
  });
}

document.addEventListener('click', event => {
  if (!languagePanel.contains(event.target) && !languageButtons.some(button => button.contains(event.target))) closeLanguages();
  if (!desktopHeader.contains(event.target)) {
    pinnedNavButton = null;
    setDesktopMenu(null);
    navWrapper.classList.remove(compactMenuOpenClass);
    compactTrigger?.setAttribute('aria-expanded', 'false');
  }
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (activeLanguageButton) {
    closeLanguages(true);
  } else if (activeNavButton) {
    activeNavButton.parentElement.classList.add('nav-dismissed');
    activeNavButton.focus();
    pinnedNavButton = null;
    setDesktopMenu(null);
  } else if (!mobileMenu.inert) {
    setMobileMenu(false, true);
  } else if (navWrapper.classList.contains(compactMenuOpenClass)) {
    navWrapper.classList.remove(compactMenuOpenClass);
    compactTrigger?.setAttribute('aria-expanded', 'false');
    compactTrigger?.focus();
  }
});

for (const carousel of document.querySelectorAll('[data-carousel]')) {
  const scrollArea = carousel.querySelector('.swiper-wrapper');
  const slides = [...carousel.querySelectorAll('.swiper-slide')];
  const dots = [...carousel.querySelectorAll('.swiper-pagination-bullet')];
  let active = 0;

  function selectSlide(index) {
    const slideIndex = Math.max(0, Math.min(dots.length - 1, index));
    scrollArea.scrollTo({ left: slideIndex * scrollArea.clientWidth, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  for (const [index, dot] of dots.entries()) {
    dot.addEventListener('click', () => selectSlide(index));
  }

  scrollArea.addEventListener('scroll', () => {
    if (!scrollArea.clientWidth) return;
    const index = Math.round(scrollArea.scrollLeft / scrollArea.clientWidth);
    if (index === active) return;
    active = index;
    for (const [slideIndex, dot] of dots.entries()) {
      const isActive = slideIndex === active;
      dot.classList.toggle('swiper-pagination-bullet-active', isActive);
      dot.setAttribute('aria-pressed', String(isActive));
      slides[slideIndex].inert = !isActive;
    }
  }, { passive: true });

  carousel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    selectSlide(active + (event.key === 'ArrowRight' ? 1 : -1));
  });
}

const footerTriggers = [...document.querySelectorAll('.footer-link-trigger')];
for (const [index, trigger] of footerTriggers.entries()) {
  const panel = trigger.nextElementSibling;
  panel.id = 'footer-link-panel-' + (index + 1);
  trigger.setAttribute('aria-controls', panel.id);
  trigger.addEventListener('click', () => {
    if (matchMedia('(min-width: 640px)').matches) return;
    const expanded = trigger.getAttribute('aria-expanded') === 'true';
    trigger.setAttribute('aria-expanded', String(!expanded));
  });
}

const qrDialog = document.querySelector('#download-dialog');
document.querySelector('[data-qr-open]')?.addEventListener('click', () => qrDialog.showModal());
qrDialog.addEventListener('click', event => {
  if (event.target === qrDialog) qrDialog.close();
});

const cookieBanner = document.querySelector('#cookie-preferences');
const cookieDetails = document.querySelector('#cookie-details');
const cookieDetailsButton = cookieBanner.querySelector('[data-cookie-details]');
const choices = [...cookieDetails.querySelectorAll('input:not(:disabled)')];
const cookieKey = 'naga-preview-cookie-preferences';
let preferences = null;
try {
  preferences = JSON.parse(localStorage.getItem(cookieKey));
} catch {
  preferences = null;
}

function setCookieDetails(open) {
  cookieDetails.hidden = !open;
  cookieDetailsButton.textContent = open ? 'Hide details' : 'Show details';
  cookieDetailsButton.setAttribute('aria-expanded', String(open));
}

cookieBanner.hidden = Boolean(preferences);
cookieDetailsButton.addEventListener('click', () => setCookieDetails(cookieDetails.hidden));

for (const button of cookieBanner.querySelectorAll('[data-cookie-save]')) {
  button.addEventListener('click', () => {
    const mode = button.dataset.cookieSave;
    preferences = Object.fromEntries(choices.map(input => [input.name, mode === 'all' || (mode === 'selection' && input.checked)]));
    try {
      localStorage.setItem(cookieKey, JSON.stringify(preferences));
    } catch {
      // The setting still applies for this page.
    }
    cookieBanner.hidden = true;
  });
}

document.querySelector('[data-cookie-open]')?.addEventListener('click', () => {
  for (const input of choices) input.checked = Boolean(preferences?.[input.name]);
  setCookieDetails(true);
  cookieBanner.hidden = false;
  cookieDetailsButton.focus();
});

if (document.querySelector('#social-intro')) {
  const socialIntro = document.querySelector('#social-intro');   const floatCards = [...socialIntro.querySelectorAll('.will-change-transform')];   const desktopCharts = document.querySelector('#markets-desktop');   const productRow = desktopCharts.querySelector('.will-change-transform');   const [leftCopy, phoneFrame, rightCopy] = [...productRow.children];   const productColumns = [leftCopy, rightCopy];   const clamp01 = value => Math.min(1, Math.max(0, value));   let scrollRender = 0;    function updateScroll() {     scrollRender = 0;     if (!desktop.matches) return;      const socialTop = socialIntro.getBoundingClientRect().top;     const reveal = clamp01((innerHeight - socialTop) / (innerHeight * 1.5));     for (const [index, card] of floatCards.slice(0, 3).entries()) {       const rise = (1 - clamp01(reveal * 1.5 - index * .12)) * 62;       card.style.transform = 'translateY(' + rise + 'vh)';     }      const chartTop = desktopCharts.getBoundingClientRect().top;     const stage = clamp01((-chartTop + innerHeight * .04) / (innerHeight * .54));     const blend = reducedMotion.matches ? Number(stage > .48) : stage;     for (const column of productColumns) {       const [trading, investing] = [...column.children];       trading.style.opacity = String(1 - blend);       trading.style.transform = 'translateY(' + -45 * blend + 'vh)';       trading.style.pointerEvents = blend < .5 ? 'auto' : 'none';       trading.inert = blend >= .5;       investing.style.opacity = String(blend);       investing.style.transform = 'translateY(' + 45 * (1 - blend) + 'vh)';       investing.style.pointerEvents = blend >= .5 ? 'auto' : 'none';       investing.inert = blend < .5;     }     if (phoneFrame.children[1]) phoneFrame.children[1].style.transform = 'translateY(' + (1 - blend) * 100 + '%)';   }    function queueScrollRender() {     if (!scrollRender) scrollRender = requestAnimationFrame(updateScroll);   }    addEventListener('scroll', queueScrollRender, { passive: true });   addEventListener('resize', queueScrollRender, { passive: true });   desktop.addEventListener('change', () => {     if (desktop.matches) setMobileMenu(false);     else {       pinnedNavButton = null;       setDesktopMenu(null);     }     closeLanguages();     queueScrollRender();   });    updateScroll();  
}

