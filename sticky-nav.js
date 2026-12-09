(() => {
  const bar = document.querySelector('.topbar');
  const sync = () => bar.classList.toggle('is-stuck', window.scrollY > 80);
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('pageshow', sync);
  sync();

  const menu = bar.querySelector('.portfolio-menu');
  if (!menu) return;
  const nav = document.getElementById(menu.getAttribute('aria-controls'));
  const narrow = matchMedia('(max-width: 1070px)');
  function setOpen(expanded) {
    menu.setAttribute('aria-expanded', String(expanded));
    nav.classList.toggle('open', expanded);
  }

  menu.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.addEventListener('click', event => {
    if (!event.target.closest('a') || !nav.classList.contains('open')) return;
    setOpen(false);
    menu.focus({ preventScroll: true });
  });
  narrow.addEventListener('change', () => setOpen(false));
  bar.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
    setOpen(false);
    menu.focus();
  });
})();
