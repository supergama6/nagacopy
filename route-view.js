(() => {
  const mobile = matchMedia('(max-width: 1023px)');
  const views = {
    desktop: document.querySelector('[data-route-view]'),
    mobile: document.querySelector('#route-mobile-variant').content.querySelector('[data-route-view]')
  };
  let current = views.desktop;

  function showViewport() {
    const next = mobile.matches ? views.mobile : views.desktop;
    if (!next || next === current) return;
    const footer = current.querySelector('#footer-container');
    if (footer) next.querySelector('[data-route-footer-slot]')?.append(footer);
    current.replaceWith(next);
    current = next;
    document.dispatchEvent(new Event('routeviewportchange'));
  }

  mobile.addEventListener('change', showViewport);
  showViewport();
})();

