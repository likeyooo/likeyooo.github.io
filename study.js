const dialog = document.querySelector('dialog');
const content = dialog.querySelector('.panel-content');
const close = dialog.querySelector('button');
const room = document.querySelector('.room');
const scene = room.querySelector('.study-scene');
const entrances = [...room.querySelectorAll('.objects a')];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let camera;
let opener;

const stickerLocations = [
  ['Star', 631, 261, 58, 58, 'polygon(3% 75%, 11% 51%, 19% 21%, 39% 23%, 63% 3%, 80% 5%, 84% 26%, 80% 42%, 98% 62%, 97% 77%, 79% 86%, 72% 99%, 52% 96%, 39% 78%, 16% 82%)'],
  ['Cloud', 413, 420, 71, 55, 'polygon(3% 64%, 8% 42%, 26% 32%, 33% 15%, 45% 5%, 65% 4%, 78% 14%, 85% 32%, 95% 41%, 99% 62%, 92% 78%, 77% 87%, 58% 84%, 43% 98%, 21% 99%, 8% 88%)'],
  ['Rainbow', 625, 459, 67, 46, 'polygon(3% 83%, 8% 59%, 20% 32%, 40% 14%, 60% 2%, 79% 8%, 92% 23%, 98% 37%, 82% 62%, 73% 49%, 66% 44%, 57% 45%, 50% 53%, 44% 65%, 40% 79%, 35% 90%, 16% 93%)'],
  ['Flower', 746, 444, 38, 37, 'polygon(37% 3%, 61% 3%, 68% 19%, 88% 18%, 98% 38%, 95% 54%, 82% 61%, 85% 83%, 70% 97%, 51% 89%, 32% 98%, 16% 86%, 17% 66%, 4% 55%, 3% 36%, 15% 22%, 33% 22%)', 1150],
  ['Shelf star', 1325, 442, 37, 37, 'polygon(41% 3%, 60% 1%, 71% 28%, 94% 33%, 99% 49%, 84% 66%, 83% 88%, 67% 100%, 49% 84%, 25% 90%, 10% 77%, 20% 55%, 2% 39%, 10% 24%, 31% 24%)', 1200],
  ['Photo', 408, 266, 97, 115, 'polygon(0% 13%, 30% 8%, 32% 2%, 44% 0%, 52% 5%, 81% 4%, 99% 84%, 17% 100%)'],
  ['Leave a note', 632, 365, 63, 67, 'polygon(10% 14%, 36% 16%, 44% 3%, 57% 1%, 66% 13%, 96% 17%, 91% 99%, 1% 94%)']
];

function addStickers() {
  const artWidth = 1671;
  const artHeight = 941;
  stickerLocations.forEach(([name, x, y, w, h, outline, sampleX]) => {
    const patch = document.createElement('span');
    const isNote = name === 'Leave a note';
    const sticker = document.createElement(isNote ? 'a' : 'button');
    patch.className = sampleX ? 'sticker-patch' : 'sticker-patch felt-patch';
    if (!sampleX) patch.style.setProperty('--felt-lightness', `${51 - (y - 265) * .045}%`);
    sticker.className = 'movable-sticker';
    if (isNote) {
      sticker.href = '#note';
      sticker.classList.add('movable-note');
      sticker.textContent = name;
      entrances.push(sticker);
    } else {
      sticker.type = 'button';
      sticker.setAttribute('aria-label', `${name}. Drag or use arrow keys to move.`);
    }
    sticker.style.setProperty('--cutout', outline);
    patch.setAttribute('aria-hidden', 'true');

    function setCrop(element, cropX, cropY) {
      element.style.width = `${100 * w / artWidth}%`;
      element.style.height = `${100 * h / artHeight}%`;
      element.style.backgroundSize = `${100 * artWidth / w}% ${100 * artHeight / h}%`;
      element.style.backgroundPosition = `${100 * cropX / (artWidth - w)}% ${100 * cropY / (artHeight - h)}%`;
    }

    function place(left, top) {
      sticker.style.left = `${100 * left / artWidth}%`;
      sticker.style.top = `${100 * top / artHeight}%`;
    }

    let left = x;
    let top = y;
    function move(nextX, nextY) {
      left = Math.min(artWidth - w, Math.max(0, nextX));
      top = Math.min(artHeight - h, Math.max(0, nextY));
      const atOrigin = Math.abs(left - x) < 2 && Math.abs(top - y) < 2;
      patch.hidden = atOrigin;
      sticker.classList.toggle('is-moved', !atOrigin);
      place(left, top);
    }

    patch.style.left = `${100 * x / artWidth}%`;
    patch.style.top = `${100 * y / artHeight}%`;
    setCrop(patch, sampleX || x, y);
    setCrop(sticker, x, y);
    move(x, y);
    scene.append(patch, sticker);

    let drag;
    let dragged = false;
    sticker.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      dragged = false;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left, top };
      sticker.setPointerCapture(event.pointerId);
    });
    sticker.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      if (!dragged && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
      dragged = true;
      const bounds = scene.getBoundingClientRect();
      move(drag.left + (event.clientX - drag.x) * artWidth / bounds.width,
        drag.top + (event.clientY - drag.y) * artHeight / bounds.height);
    });
    sticker.addEventListener('lostpointercapture', () => { drag = undefined; });
    if (isNote) sticker.addEventListener('click', event => {
      if (event.detail && dragged) event.preventDefault();
      dragged = false;
    });
    sticker.addEventListener('keydown', event => {
      const offset = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!offset) return;
      event.preventDefault();
      move(left + 12 * offset[0], top + 12 * offset[1]);
    });
  });
}

function setUpNote() {
  const form = content.querySelector('form');
  const message = form.elements.message;
  const status = form.querySelector('.note-status');
  const storage = form.querySelector('#note-storage');
  storage.id = 'active-note-storage';
  message.setAttribute('aria-describedby', storage.id);
  try {
    message.value = localStorage.getItem('study-visitor-note') || '';
  } catch {
    status.textContent = 'Browser storage is unavailable.';
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!message.value.trim()) {
      status.textContent = 'Type a note before saving.';
      message.focus();
      return;
    }
    try {
      localStorage.setItem('study-visitor-note', message.value);
      status.textContent = 'Note saved on this device.';
    } catch {
      status.textContent = 'This browser could not save your note.';
    }
  });
}

function resetRoom() {
  if (!camera) return;
  const from = getComputedStyle(scene).transform;
  camera.cancel();
  camera = undefined;
  if (!reduceMotion.matches) {
    scene.animate([{ transform: from }, { transform: 'none' }], {
      duration: 320,
      easing: 'ease-out'
    });
  }
}

function setUpRecords() {
  const projects = [...content.querySelectorAll('article')];
  const collection = document.createElement('div');
  collection.className = 'record-collection';
  collection.innerHTML = `
    <div class="record-rack" role="group" aria-label="Project records"></div>
    <div class="record-controls" role="group" aria-label="Switch record">
      <button type="button" aria-label="Previous project">←</button>
      <span class="record-position" role="status"></span>
      <button type="button" aria-label="Next project">→</button>
    </div>
    <label class="record-picker">Jump to a project <select></select></label>`;

  const rack = collection.querySelector('.record-rack');
  const position = collection.querySelector('.record-position');
  const picker = collection.querySelector('select');
  const records = projects.map((project, index) => {
    const record = document.createElement('button');
    record.type = 'button';
    record.className = 'record';
    record.setAttribute('aria-controls', `project-record-${index}`);
    const label = document.createElement('span');
    label.textContent = project.querySelector('h3').textContent;
    picker.add(new Option(label.textContent, String(index)));
    record.append(label);
    record.addEventListener('click', () => selectRecord(index));
    project.id = `project-record-${index}`;
    rack.append(record);
    return record;
  });

  let selected = 0;
  function selectRecord(index) {
    selected = (index + records.length) % records.length;
    records.forEach((record, track) => {
      record.dataset.depth = (track - selected + records.length) % records.length;
      record.setAttribute('aria-pressed', String(track === selected));
      projects[track].hidden = track !== selected;
    });
    picker.value = String(selected);
    position.textContent = `${selected + 1} / ${records.length}`;
  }

  const [previous, next] = collection.querySelectorAll('.record-controls button');
  previous.addEventListener('click', () => selectRecord(selected - 1));
  next.addEventListener('click', () => selectRecord(selected + 1));
  picker.addEventListener('change', () => selectRecord(Number(picker.value)));
  let touchStart;
  rack.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
  }, { passive: true });
  rack.addEventListener('touchcancel', () => { touchStart = undefined; });
  rack.addEventListener('touchend', event => {
    if (!touchStart || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touchStart.clientX;
    const dy = end.clientY - touchStart.clientY;
    touchStart = undefined;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (event.cancelable) event.preventDefault();
    selectRecord(selected + (dx < 0 ? 1 : -1));
  }, { passive: false });
  rack.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const current = records.indexOf(event.target);
    selectRecord(current + (event.key === 'ArrowLeft' ? -1 : 1));
    records[selected].focus();
  });
  projects[0].before(collection);
  selectRecord(0);
}

if (typeof dialog.showModal === 'function') {
  document.documentElement.classList.add('js');
  addStickers();

  async function showSection() {
    const target = location.hash;
    resetRoom();
    const section = [...document.querySelectorAll('.library section')]
      .find(item => '#' + item.id === target);

    if (!section) {
      if (dialog.open) dialog.close();
      else room.classList.remove('is-focusing');
      return;
    }

    content.innerHTML = section.innerHTML;
    content.querySelector('h2').id = 'panel-heading';
    const isProjects = section.id === 'projects';
    dialog.classList.toggle('record-dialog', isProjects);
    if (isProjects) setUpRecords();
    if (section.id === 'note') setUpNote();
    room.classList.add('is-focusing');
    const entry = entrances.findLast(link => link.hash === target && link.getClientRects().length);
    opener = entry;
    if (!dialog.open && entry && !reduceMotion.matches && getComputedStyle(entry).position === 'absolute' && innerWidth > 660) {
      const image = scene.getBoundingClientRect();
      const item = entry.getBoundingClientRect();
      const x = item.left + item.width / 2 - image.left;
      const y = item.top + item.height / 2 - image.top;
      const zoom = 1.48;
      const translateX = Math.min(0, Math.max(image.width * (1 - zoom), image.width / 2 - zoom * x));
      const translateY = Math.min(0, Math.max(image.height * (1 - zoom), image.height / 2 - zoom * y));
      const motion = scene.animate([
        { transform: 'none' },
        { transform: `translate(${translateX}px, ${translateY}px) scale(${zoom})` }
      ], { duration: 410, easing: 'cubic-bezier(.22,.75,.25,1)', fill: 'forwards' });
      camera = motion;
      try {
        await motion.finished;
      } catch {
        return;
      }
      if (location.hash !== target) return;
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    resetRoom();
    room.classList.remove('is-focusing');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    opener?.focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', showSection);
  showSection();
}

