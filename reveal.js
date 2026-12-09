(() => {
  if (!('IntersectionObserver' in window)) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  const groups = [
    ['.portfolio-overview', ':scope > h2, :scope > nav'],
    ['.home-sections > section:not([hidden])', ':scope > h2, :scope > p, :scope > article, :scope > ul > li'],
    ['.hero:has(.notebook)', ':scope > .hero-copy, :scope > .notebook'],
    ['.about .section-grid', ':scope > *'],
    ['.work', ':scope > .section-head, :scope > .project'],
    ['.notes .section-grid', ':scope > h2, .observations > article'],
    ['.contact', ':scope > h2, :scope > .button']
  ];

  const observer = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio < 0.15) continue;
      observer.unobserve(target);
      target.dataset.reveal = 'playing';
    }
  }, { threshold: 0.15 });

  for (const [groupSelector, itemSelector] of groups) {
    document.querySelectorAll(groupSelector).forEach(group => {
      group.querySelectorAll(itemSelector).forEach((item, index) => {
        item.style.setProperty('--reveal-delay', `${index * 80}ms`);
        item.dataset.reveal = 'pending';
        observer.observe(item);
      });
    });
  }

  document.addEventListener('focusin', event => {
    const item = event.target.closest('[data-reveal]');
    if (item) {
      observer.unobserve(item);
      item.removeAttribute('data-reveal');
    }
  });

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    observer.disconnect();
    document.querySelectorAll('[data-reveal]').forEach(item => item.removeAttribute('data-reveal'));
  });
})();
