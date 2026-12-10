(() => {
  const screen = document.querySelector('.welcome-screen');
  const meter = screen.querySelector('.welcome-meter');
  const number = meter.querySelector('span');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const language = new URLSearchParams(location.search).get('lang');
  let savedLanguage;
  try { savedLanguage = localStorage.getItem('portfolio-language'); } catch {}
  const chinese = (language === 'en' || language === 'zh' ? language : savedLanguage) === 'zh';
  if (chinese) {
    screen.querySelector('.welcome-title').textContent = '欢迎来到我的书房';
    screen.classList.add('welcome-zh');
    meter.setAttribute('aria-label', '正在加载书房');
  }

  const assets = ['study-backdrop.webp', 'study-laptop.webp', 'study-turntable.webp'];
  if (!reducedMotion) assets.push('stickers/avatar-idle.webp');
  let completed = 0;
  let finished = false;

  function update(value) {
    number.textContent = value;
    meter.setAttribute('aria-valuenow', value);
    screen.style.setProperty('--welcome-fill', value + '%');
  }

  const show = setTimeout(() => { screen.hidden = false; }, 140);
  const fallback = setTimeout(finish, 2800);

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(show);
    clearTimeout(fallback);
    update(100);
    if (screen.hidden || reducedMotion) {
      screen.remove();
      return;
    }
    setTimeout(() => {
      screen.classList.add('is-leaving');
      setTimeout(() => screen.remove(), 280);
    }, 210);
  }

  const ready = new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  const images = assets.map(source => {
    const image = new Image();
    image.src = source;
    return image.decode().catch(() => {});
  });
  const tasks = [...images, ready];
  for (const task of tasks) {
    task.then(() => {
      if (finished) return;
      completed += 1;
      if (completed === tasks.length) finish();
      else update(Math.round(100 * completed / tasks.length));
    });
  }
})();
