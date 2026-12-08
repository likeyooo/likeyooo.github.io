(() => {
  const precisePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, label[for], label:has(input,select,textarea), [role="button"], [role="link"], [onclick], .book-page';
  const cursor = document.createElement('div');
  cursor.className = 'theme-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.hidden = true;
  document.body.append(cursor);

  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let previousTime = 0;
  let frame = 0;

  function draw() {
    cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function follow(now) {
    frame = 0;
    const fraction = reducedMotion.matches ? 1 : 1 - Math.exp(-(now - previousTime) / 36);
    previousTime = now;
    x += (targetX - x) * fraction;
    y += (targetY - y) * fraction;
    if (Math.hypot(targetX - x, targetY - y) > .2) {
      frame = requestAnimationFrame(follow);
    } else {
      x = targetX;
      y = targetY;
    }
    draw();
  }

  function hide() {
    cursor.hidden = true;
    document.documentElement.classList.remove('has-theme-cursor');
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function move(event) {
    if (!precisePointer.matches || event.pointerType !== 'mouse') {
      hide();
      return;
    }
    const layer = document.querySelector('dialog:modal') || document.body;
    if (cursor.parentElement !== layer) layer.append(cursor);
    const control = event.target instanceof Element ? event.target.closest(controls) : null;
    cursor.classList.toggle('is-over-control', Boolean(control && !control.matches(':disabled, [aria-disabled="true"]')));
    targetX = event.clientX;
    targetY = event.clientY;
    if (cursor.hidden || reducedMotion.matches) {
      x = targetX;
      y = targetY;
      draw();
      cursor.hidden = false;
      document.documentElement.classList.add('has-theme-cursor');
      return;
    }
    if (!frame) {
      previousTime = performance.now();
      frame = requestAnimationFrame(follow);
    }
  }

  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') hide();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  precisePointer.addEventListener('change', hide);
  document.addEventListener('close', () => {
    if (cursor.parentElement !== document.body) {
      hide();
      document.body.append(cursor);
    }
  }, true);
})();
