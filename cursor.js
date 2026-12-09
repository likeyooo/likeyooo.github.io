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
  let tilt;
  const returning = new WeakMap();
  const neutral = 'perspective(1000px) rotate3d(1, 0, 0, 0deg) scale(1)';

  function resetTilt() {
    if (!tilt) return;
    const { control, animation, pose } = tilt;
    tilt = undefined;
    animation.cancel();
    if (reducedMotion.matches || !control.isConnected) return;
    const reset = control.animate([{ transform: pose }, { transform: neutral }], {
      duration: 300,
      easing: 'ease-out',
      composite: 'add'
    });
    returning.set(control, reset);
    reset.addEventListener('finish', () => {
      if (returning.get(control) === reset) returning.delete(control);
    }, { once: true });
  }

  function updateTilt(control, event) {
    if (reducedMotion.matches || event.buttons) control = null;
    if (control !== tilt?.control) {
      resetTilt();
      if (!control) return;
      returning.get(control)?.cancel();
      returning.delete(control);
      if (getComputedStyle(control).display === 'inline') control.classList.add('tilt-inline');
      const bounds = control.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const animation = control.animate([{ transform: neutral }, { transform: neutral }], {
        duration: 1,
        fill: 'both',
        composite: 'add'
      });
      animation.pause();
      animation.currentTime = 0;
      tilt = { control, bounds, animation, pose: neutral };
    }
    if (!tilt) return;
    const { bounds, animation } = tilt;
    const across = 2 * (event.clientX - bounds.left) / bounds.width - 1;
    const down = 2 * (event.clientY - bounds.top) / bounds.height - 1;
    const radius = Math.hypot(across, down);
    const angle = Math.min(radius, 1) * 8;
    const axis = radius > .001 ? `${-down / radius}, ${across / radius}, 0` : '1, 0, 0';
    tilt.pose = `perspective(1000px) rotate3d(${axis}, ${angle}deg) scale(1.02)`;
    animation.effect.setKeyframes([{ transform: tilt.pose }, { transform: tilt.pose }]);
  }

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
    resetTilt();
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
    const candidate = event.target instanceof Element ? event.target.closest(controls) : null;
    const control = candidate?.matches(':not(:disabled, [aria-disabled="true"])') ? candidate : null;
    cursor.classList.toggle('is-over-control', Boolean(control));
    updateTilt(control?.closest('.book-dialog, .room-avatar, .desk-drawer') ? null : control, event);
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

  const root = document.documentElement;
  function markPointerInput() {
    if (!root.hasAttribute('data-pointer-input')) root.setAttribute('data-pointer-input', '');
  }
  document.addEventListener('pointermove', event => {
    markPointerInput();
    move(event);
  }, { passive: true });
  document.addEventListener('keydown', event => {
    if (['Tab', 'Enter', ' ', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      root.removeAttribute('data-pointer-input');
    }
  }, true);
  document.addEventListener('pointerdown', event => {
    markPointerInput();
    if (event.pointerType !== 'mouse') hide();
    else resetTilt();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  precisePointer.addEventListener('change', hide);
  reducedMotion.addEventListener('change', resetTilt);
  document.addEventListener('close', () => {
    if (cursor.parentElement !== document.body) {
      hide();
      document.body.append(cursor);
    }
  }, true);
})();
