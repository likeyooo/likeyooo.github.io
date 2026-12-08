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
  ['Star', 636, 266, 54, 53, 637, 318],
  ['Cloud', 412, 421, 64, 54, 414, 372],
  ['Rainbow', 626, 450, 68, 50, 418, 373],
  ['Flower', 746, 442, 39, 40, 789, 442],
  ['Shelf star', 1327, 442, 36, 39, 1289, 442]
];

function addStickers() {
  const artWidth = 1671;
  const artHeight = 941;
  stickerLocations.forEach(([name, x, y, w, h, sampleX, sampleY]) => {
    const patch = document.createElement('span');
    const sticker = document.createElement('button');
    patch.className = 'sticker-patch';
    sticker.className = 'movable-sticker';
    sticker.type = 'button';
    sticker.setAttribute('aria-label', `${name} sticker. Drag or use arrow keys to move.`);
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
      patch.hidden = Math.abs(left - x) < 2 && Math.abs(top - y) < 2;
      place(left, top);
    }

    patch.style.left = `${100 * x / artWidth}%`;
    patch.style.top = `${100 * y / artHeight}%`;
    setCrop(patch, sampleX, sampleY);
    setCrop(sticker, x, y);
    move(x, y);
    scene.append(patch, sticker);

    let drag;
    sticker.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left, top };
      sticker.setPointerCapture(event.pointerId);
    });
    sticker.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const bounds = scene.getBoundingClientRect();
      move(drag.left + (event.clientX - drag.x) * artWidth / bounds.width,
        drag.top + (event.clientY - drag.y) * artHeight / bounds.height);
    });
    sticker.addEventListener('lostpointercapture', () => { drag = undefined; });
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
    const entry = entrances.find(link => link.hash === target);
    opener = entry;
    if (!dialog.open && entry && !reduceMotion.matches && getComputedStyle(entry).position === 'absolute') {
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

