const { chinese, text: localize, translateTree } = window.portfolioLocale;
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
  ['Star', 'board-star', 634, 258, 58, 54, 'webp'],
  ['Cloud', 'board-cloud', 426, 419, 71, 43, 'webp'],
  ['Rainbow', 'board-rainbow', 618, 450, 67, 42, 'webp'],
  ['Flower', 'flower', 746, 444, 38, 37],
  ['Shelf star', 'shelf-star', 1325, 442, 37, 37],
  ['Photo', 'board-photo', 409, 269, 96, 108, 'webp'],
  ['Leave a note', 'board-note', 640, 354, 59, 68, 'webp'],
  ['Keyi Li avatar', 'avatar', 1400, 245, 182, 639, 'webp'],
  ['Potted plant', 'cabinet-objects', 213, 91, 112, 178, 'webp', [33, 48, 187, 281]],
  ['Ribbed vase', 'cabinet-objects', 250, 258, 68, 75, 'webp', [257, 105, 137, 155]],
  ['Shelf books', 'cabinet-objects', 216, 371, 104, 102, 'webp', [444, 85, 177, 185]],
  ['Coral ornament', 'cabinet-objects', 231, 516, 85, 92, 'webp', [673, 82, 176, 192]],
  ['Speckled vase', 'cabinet-objects', 236, 674, 72, 105, 'webp', [898, 75, 138, 207]]
];

function addDeskDrawers() {
  const drawerFaces = [[1156, 696, 213, 47], [1156, 743, 213, 54], [1156, 797, 213, 69]];
  const names = chinese ? ['上层抽屉', '中层抽屉', '下层抽屉'] : ['Top drawer', 'Middle drawer', 'Bottom drawer'];
  let openDrawer;

  drawerFaces.forEach(([x, y, width, height], index) => {
    const drawer = document.createElement('div');
    drawer.className = 'desk-drawer';
    Object.assign(drawer.style, {
      left: `${x / 16.7}%`,
      top: `${y / 9.42}%`,
      width: `${width / 16.7}%`,
      height: `${height / 9.42}%`,
      backgroundSize: `${167000 / width}% ${94200 / height}%`,
      backgroundPosition: `${100 * x / (1670 - width)}% ${100 * y / (942 - height)}%`
    });
    const front = document.createElement('button');
    front.type = 'button';
    front.className = 'desk-drawer-front';
    front.setAttribute('aria-label', names[index]);
    front.setAttribute('aria-expanded', 'false');
    drawer.append(front);
    scene.append(drawer);

    let expanded = false;
    let drag;
    let suppressClick = false;

    function setOpen(next) {
      if (next && openDrawer !== setOpen) openDrawer?.(false);
      if (next) openDrawer = setOpen;
      else if (openDrawer === setOpen) openDrawer = undefined;
      expanded = next;
      drawer.classList.toggle('is-open', next);
      drawer.style.removeProperty('--drawer-pull');
      front.setAttribute('aria-expanded', String(next));
    }

    front.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { x: event.clientX, y: event.clientY, pull: Number(expanded), moved: false };
      suppressClick = false;
      front.setPointerCapture(event.pointerId);
    });
    front.addEventListener('pointermove', event => {
      if (!drag) return;
      const x = event.clientX - drag.x;
      const y = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(x, y) < 4) return;
      if (!drag.moved && openDrawer !== setOpen) openDrawer?.(false);
      drag.moved = true;
      drawer.classList.add('is-dragging');
      const travel = Math.max(22, drawer.getBoundingClientRect().height * .85);
      drag.pull = Math.min(1, Math.max(0, Number(expanded) + (y - x * .55) / travel));
      drawer.style.setProperty('--drawer-pull', drag.pull);
    });
    front.addEventListener('pointerup', () => {
      if (!drag) return;
      suppressClick = drag.moved;
      const next = drag.pull >= .5;
      drag = undefined;
      drawer.classList.remove('is-dragging');
      setOpen(next);
    });
    front.addEventListener('lostpointercapture', () => {
      if (!drag) return;
      drag = undefined;
      drawer.classList.remove('is-dragging');
      setOpen(expanded);
    });
    front.addEventListener('click', event => {
      if (event.detail && suppressClick) return;
      setOpen(!expanded);
    });
  });
}

function addStickers() {
  const artWidth = 1671;
  const artHeight = 941;
  const backdrop = document.createElement('div');
  backdrop.className = 'cabinet-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  scene.append(backdrop);
  stickerLocations.forEach(([name, asset, x, y, w, h, format = 'png', crop]) => {
    const isNote = name === 'Leave a note';
    const sticker = document.createElement(isNote ? 'a' : 'button');
    sticker.className = 'movable-sticker';
    if (asset === 'avatar') {
      sticker.classList.add('room-avatar');
      const hint = document.createElement('span');
      hint.className = 'avatar-hint';
      hint.id = 'study-avatar-hint';
      const lines = chinese
        ? ['点点书房里的小物，', '认识我吧！']
        : ['Click around to', 'get to know me.'];
      hint.append(lines[0], document.createElement('br'), lines[1]);
      sticker.append(hint);
      sticker.setAttribute('aria-describedby', hint.id);
      const idleAvatar = new Image();
      const loadIdleAvatar = () => {
        if (!reduceMotion.matches && !idleAvatar.src) idleAvatar.src = 'stickers/avatar-idle.webp';
      };
      idleAvatar.addEventListener('load', () => {
        sticker.style.setProperty('--idle-avatar-image', `url("${idleAvatar.src}")`);
        sticker.classList.add('has-idle-animation');
      }, { once: true });
      reduceMotion.addEventListener('change', loadIdleAvatar);
      loadIdleAvatar();
    }
    if (asset.startsWith('board-')) sticker.dataset.boardSticker = asset;
    if (name === 'Potted plant') sticker.classList.add('movable-plant');
    if (isNote) {
      sticker.href = '#note';
      sticker.draggable = false;
      sticker.classList.add('movable-note');
      sticker.textContent = localize(name);
      entrances.push(sticker);
    } else {
      sticker.type = 'button';
      sticker.setAttribute('aria-label', chinese ? `${localize(name)}。拖动或用方向键移动。` : `${name}. Drag or use arrow keys to move.`);
    }
    sticker.style.width = `${100 * w / artWidth}%`;
    sticker.style.height = `${100 * h / artHeight}%`;
    sticker.style.setProperty('--sticker-image', `url("stickers/${asset}.${format}")`);

    if (crop) {
      const [spriteX, spriteY, spriteWidth, spriteHeight] = crop;
      sticker.style.backgroundSize = `${108000 / spriteWidth}% ${36000 / spriteHeight}%`;
      sticker.style.backgroundPosition = `${100 * spriteX / (1080 - spriteWidth)}% ${100 * spriteY / (360 - spriteHeight)}%`;
    }

    function place(left, top) {
      sticker.style.left = `${100 * left / artWidth}%`;
      sticker.style.top = `${100 * top / artHeight}%`;
      if (asset === 'avatar') {
        const center = left + w / 2;
        const halfHint = w * .65;
        const safeCenter = Math.min(artWidth - halfHint, Math.max(halfHint, center + w * .28));
        sticker.style.setProperty('--hint-shift', `${100 * (safeCenter - center) / w}%`);
        sticker.classList.toggle('avatar-hint-over-shelf', safeCenter - w * .6 < 1428);
        sticker.classList.toggle('avatar-near-top', top < 110);
      }
    }

    let left = x;
    let top = y;
    function move(nextX, nextY) {
      left = Math.min(artWidth - w, Math.max(0, nextX));
      top = Math.min(artHeight - h, Math.max(0, nextY));
      place(left, top);
    }

    move(x, y);
    scene.append(sticker);

    let drag;
    let dragged = false;
    sticker.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      sticker.focus({ preventScroll: true });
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
    status.textContent = localize('Browser storage is unavailable.');
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!message.value.trim()) {
      status.textContent = localize('Type a note before saving.');
      message.focus();
      return;
    }
    try {
      localStorage.setItem('study-visitor-note', message.value);
      status.textContent = localize('Note saved on this device.');
    } catch {
      status.textContent = localize('This browser could not save your note.');
    }
  });
}

function setUpResearchFolder(content) {
  const papers = [...content.querySelectorAll('article')];
  const collection = document.createElement('div');
  collection.className = 'research-folders';
  papers[0].before(collection);
  addResearchFolder(collection, papers.filter(paper => paper.dataset.researchTopic !== 'games'), 'data', 'AI & Data Research');
  addResearchFolder(collection, papers.filter(paper => paper.dataset.researchTopic === 'games'), 'games', 'Game-Based Research');
}

function addResearchFolder(collection, papers, group, label) {
  const folder = document.createElement('div');
  folder.className = `research-folder research-folder--${group}`;
  folder.innerHTML = `
    <div class="folder-back" aria-hidden="true"><span class="folder-tab"></span></div>
    <div class="folder-files" role="group" aria-label="Research documents"></div>
    <button class="folder-cover" type="button" aria-expanded="false"><span>${label}</span></button>`;
  collection.append(folder);

  const files = folder.querySelector('.folder-files');
  const cover = folder.querySelector('.folder-cover');
  let isOpen = false;
  let selected = -1;
  const documents = papers.map((paper, index) => {
    const file = document.createElement('button');
    const title = document.createElement('strong');
    const details = document.createElement('span');
    file.type = 'button';
    file.className = 'folder-document';
    file.style.setProperty('--slot', index - (papers.length - 1) / 2);
    title.textContent = paper.querySelector('h3').textContent;
    details.className = 'folder-document-details';
    details.id = `research-preview-${group}-${index}`;
    for (const paragraph of paper.querySelectorAll('p')) {
      const entry = document.createElement('span');
      entry.append(...paragraph.childNodes);
      details.append(entry);
    }
    title.id = `research-title-${group}-${index}`;
    file.setAttribute('aria-labelledby', title.id);
    file.setAttribute('aria-controls', details.id);
    file.append(title, details);
    file.addEventListener('click', () => {
      selected = selected === index ? -1 : index;
      renderFolder();
    });
    files.append(file);
    paper.remove();
    return file;
  });

  function renderFolder() {
    folder.dataset.open = String(isOpen);
    folder.dataset.preview = String(selected >= 0);
    cover.setAttribute('aria-expanded', String(isOpen));
    documents.forEach((file, index) => {
      file.disabled = !isOpen;
      file.setAttribute('aria-expanded', String(index === selected));
    });
  }

  cover.addEventListener('click', () => {
    const other = collection.querySelector('.folder-cover[aria-expanded="true"]');
    if (!isOpen && other && other !== cover) other.click();
    isOpen = !isOpen;
    selected = -1;
    renderFolder();
  });
  folder.addEventListener('click', event => {
    if (event.target.closest('button')) return;
    const previous = documents[selected];
    if (previous) {
      selected = -1;
      previous.focus({ preventScroll: true });
    } else {
      isOpen = false;
      cover.focus({ preventScroll: true });
    }
    renderFolder();
  });
  renderFolder();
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

function setUpRecords(content) {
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

  const controls = collection.querySelector('.record-controls');
  const pickerLabel = collection.querySelector('.record-picker');
  const rack = collection.querySelector('.record-rack');
  const position = collection.querySelector('.record-position');
  const picker = collection.querySelector('select');
  const records = projects.map((project, index) => {
    const record = document.createElement('button');
    record.type = 'button';
    record.className = 'record';
    record.style.setProperty('--record-slot', index - (projects.length - 1) / 2);
    record.style.setProperty('--record-order', index);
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

  let selected = -1;
  function selectRecord(index) {
    selected = index < 0 ? -1 : index % records.length;
    collection.dataset.selected = String(selected >= 0);
    controls.hidden = pickerLabel.hidden = selected < 0;
    records.forEach((record, track) => {
      record.setAttribute('aria-pressed', String(track === selected));
      projects[track].hidden = track !== selected;
    });
    picker.value = String(selected);
    position.textContent = selected < 0 ? '' : `${selected + 1} / ${records.length}`;
  }

  const [previous, next] = collection.querySelectorAll('.record-controls button');
  previous.addEventListener('click', () => selectRecord((selected + records.length - 1) % records.length));
  next.addEventListener('click', () => selectRecord(selected + 1));
  picker.addEventListener('change', () => selectRecord(Number(picker.value)));
  let preview = -1;
  function previewRecord(index) {
    if (index === preview) return;
    preview = index;
    records.forEach((record, track) => {
      record.dataset.preview = index < 0 ? 'rest' : track < index ? 'left' : track > index ? 'right' : 'active';
    });
  }
  rack.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    previewRecord(records.indexOf(event.target.closest('.record')));
  });
  rack.addEventListener('pointerleave', () => previewRecord(-1));
  rack.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible')) previewRecord(records.indexOf(event.target));
  });
  rack.addEventListener('focusout', event => {
    if (!rack.contains(event.relatedTarget)) previewRecord(-1);
  });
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
    if (selected >= 0) selectRecord((selected + records.length + (dx < 0 ? 1 : -1)) % records.length);
  }, { passive: false });
  rack.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const current = records.indexOf(event.target);
    const nextIndex = (current + records.length + (event.key === 'ArrowLeft' ? -1 : 1)) % records.length;
    if (selected >= 0) selectRecord(nextIndex);
    records[nextIndex].focus();
  });
  const frame = dialog;
  function closeDetails(event) {
    if (event.key !== 'Escape' || selected < 0) return;
    event.preventDefault();
    const current = records[selected];
    selectRecord(-1);
    current.focus({ preventScroll: true });
  }
  frame.addEventListener('keydown', closeDetails);
  dialog.addEventListener('close', () => frame.removeEventListener('keydown', closeDetails), { once: true });
  projects[0].before(collection);
  selectRecord(-1);
}

function setUpBoardLanyard(onClose) {
  const anchor = { x: .337, y: .263 };
  const resume = room.querySelector('.objects .resume');
  const panel = document.createElement('div');
  panel.className = 'board-badge';
  panel.innerHTML = `
    <canvas class="board-badge-cord" aria-hidden="true"></canvas>
    <div class="board-badge-card">
      <div class="board-badge-faces">
        <button type="button" class="board-badge-front" aria-label="Flip ID card to view resumes">
          <span class="board-badge-portrait" aria-hidden="true"></span>
          <span class="board-badge-name" aria-hidden="true">Resume</span>
        </button>
        <div class="board-badge-back" inert>
          <strong>Keyi Li</strong>
          <div class="links"></div>
          <button type="button" class="board-badge-return" aria-label="Show front of ID card">↶</button>
        </div>
      </div>
    </div>`;
  const cord = panel.querySelector('canvas');
  const ink = cord.getContext('2d');
  const card = panel.querySelector('.board-badge-card');
  const front = panel.querySelector('.board-badge-front');
  const back = panel.querySelector('.board-badge-back');
  const returnButton = panel.querySelector('.board-badge-return');
  for (const link of document.querySelectorAll('.library #resume .links a')) {
    const pdf = link.cloneNode(true);
    pdf.setAttribute('aria-label', link.textContent);
    pdf.textContent = link.lang === 'zh' ? '中文简历' : 'English CV';
    panel.querySelector('.links').append(pdf);
  }
  translateTree(panel);
  scene.append(panel);
  room.classList.add('has-board-lanyard');

  let flipped = false;
  let grab;
  let moved = false;
  let swing = 0;
  let position = { x: 0, y: 0, angle: 0 };

  function draw(x, y, angle = 0) {
    position = { x, y, angle };
    card.style.transform = `translate(${x}px, ${y}px) rotate(${angle}rad)`;
    if (!ink) return;
    const width = scene.clientWidth;
    const height = scene.clientHeight;
    const startX = width * anchor.x;
    const startY = height * anchor.y;
    const endX = card.offsetLeft + card.offsetWidth / 2 + x;
    const endY = card.offsetTop + y;
    const dx = endX - startX;
    const dy = endY - startY;
    const distance = Math.hypot(dx, dy);
    const slack = Math.min(width * .032, Math.max(0, height * .082 - distance) * .62);
    const thickness = Math.max(3, width * .0075);
    const controlX = endX - Math.sin(angle) * distance * .2;
    const controlY = endY - dy * .36 + slack * .3;

    ink.clearRect(0, 0, width, height);
    ink.beginPath();
    ink.moveTo(startX, startY);
    ink.bezierCurveTo(startX, startY + Math.max(6, dy * .52) + slack,
      controlX, controlY, endX, endY);
    ink.lineCap = 'butt';
    ink.strokeStyle = '#111214';
    ink.lineWidth = thickness + .6;
    ink.stroke();
    ink.strokeStyle = '#28292b';
    ink.lineWidth = thickness * .78;
    ink.stroke();
    ink.setLineDash([.65, Math.max(1, thickness * .16)]);
    ink.strokeStyle = '#38393b';
    ink.lineWidth = thickness * .58;
    ink.stroke();
    ink.setLineDash([]);

    ink.save();
    ink.translate(endX, endY);
    ink.rotate(Math.atan2(controlX - endX, endY - controlY));
    const metal = ink.createLinearGradient(-thickness, 0, thickness, 0);
    metal.addColorStop(0, '#555a61');
    metal.addColorStop(.38, '#c4c9d0');
    metal.addColorStop(1, '#626970');
    ink.beginPath();
    ink.roundRect(-thickness * .58, -thickness * 1.28, thickness * 1.16, thickness * .7, 1.4);
    ink.fillStyle = metal;
    ink.fill();
    ink.strokeStyle = '#cfdae3';
    ink.lineWidth = Math.max(.55, thickness * .085);
    ink.stroke();
    ink.restore();

    const pinRadius = Math.max(2.4, thickness * .68);
    ink.save();
    ink.shadowColor = '#242120a8';
    ink.shadowBlur = pinRadius * .78;
    ink.shadowOffsetY = pinRadius * .32;
    ink.beginPath();
    ink.arc(startX, startY, pinRadius, 0, Math.PI * 2);
    const pin = ink.createRadialGradient(
      startX - pinRadius * .34, startY - pinRadius * .4, pinRadius * .08,
      startX, startY, pinRadius);
    pin.addColorStop(0, '#fff2cb');
    pin.addColorStop(.52, '#dfb16a');
    pin.addColorStop(1, '#916032');
    ink.fillStyle = pin;
    ink.fill();
    ink.restore();
  }

  let idleFrame = 0;

  function idle(now) {
    idleFrame = 0;
    if (reduceMotion.matches) {
      if (!grab && !swing) draw(0, 0);
      return;
    }
    if (!grab && !swing && !flipped && !dialog.open && !room.classList.contains('is-focusing')) {
      const sway = Math.sin(now * 2 * Math.PI / 3700);
      const amplitude = Math.min(3.6, Math.max(1, scene.clientWidth * .0026));
      draw(amplitude * sway, .55 * sway ** 2, -.028 * sway);
    }
    idleFrame = requestAnimationFrame(idle);
  }

  function startIdle() {
    if (!idleFrame && !reduceMotion.matches) idleFrame = requestAnimationFrame(idle);
  }
  reduceMotion.addEventListener('change', startIdle);
  startIdle();

  function flip(showBack) {
    if (flipped === showBack) return;
    cancelAnimationFrame(swing);
    swing = 0;
    flipped = showBack;
    panel.classList.toggle('is-flipped', flipped);
    front.inert = flipped;
    back.inert = !flipped;
    draw(0, 0);
    (flipped ? returnButton : front).focus({ preventScroll: true });
    if (!flipped) onClose();
  }

  front.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    cancelAnimationFrame(swing);
    swing = 0;
    moved = false;
    const bounds = scene.getBoundingClientRect();
    const pivotX = bounds.left + card.offsetLeft + card.offsetWidth / 2 + position.x;
    const pivotY = bounds.top + card.offsetTop + position.y;
    const dx = event.clientX - pivotX;
    const dy = event.clientY - pivotY;
    const cos = Math.cos(position.angle);
    const sin = Math.sin(position.angle);
    grab = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      localX: dx * cos + dy * sin,
      localY: dy * cos - dx * sin,
      previousX: event.clientX,
      previousTime: event.timeStamp,
      velocity: 0
    };
    front.setPointerCapture(event.pointerId);
  });
  front.addEventListener('pointermove', event => {
    if (!grab || event.pointerId !== grab.id) return;
    const dx = event.clientX - grab.startX;
    const dy = event.clientY - grab.startY;
    moved ||= Math.hypot(dx, dy) > 4;
    if (!moved) return;
    const bounds = scene.getBoundingClientRect();
    const width = scene.clientWidth;
    const height = scene.clientHeight;
    const pivotX = card.offsetLeft + card.offsetWidth / 2;
    const pivotY = card.offsetTop;
    const distanceX = event.clientX - bounds.left - width * anchor.x;
    const angle = Math.max(-.88, Math.min(.88, -distanceX / width * 3.8));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = event.clientX - bounds.left - pivotX - (grab.localX * cos - grab.localY * sin);
    const y = event.clientY - bounds.top - pivotY - (grab.localX * sin + grab.localY * cos);
    const elapsed = Math.max(10, event.timeStamp - grab.previousTime);
    grab.velocity = (event.clientX - grab.previousX) / elapsed;
    grab.previousX = event.clientX;
    grab.previousTime = event.timeStamp;
    panel.classList.add('is-dragging');
    draw(Math.max(width * .075 - pivotX, Math.min(width * .925 - pivotX, x)),
      Math.max(height * (anchor.y + .009) - pivotY, Math.min(height * .77 - pivotY, y)), angle);
  });

  function release(event) {
    if (!grab || event.pointerId !== grab.id) return;
    const speed = event.timeStamp - grab.previousTime < 85 ? grab.velocity : 0;
    grab = undefined;
    panel.classList.remove('is-dragging');
    if (!moved) return;
    const { x, y, angle } = position;
    if (reduceMotion.matches) {
      draw(0, 0);
      return;
    }
    const start = performance.now();
    function settle(now) {
      const t = (now - start) / 780;
      if (t >= 1) {
        swing = 0;
        draw(0, 0);
        return;
      }
      const distance = (1 - t) ** 2 * Math.cos(t * Math.PI * 3);
      const impulse = Math.max(-60, Math.min(60, speed * 55)) * Math.sin(t * Math.PI * 3) * (1 - t) ** 3;
      draw(x * distance + impulse, y * distance, angle * distance);
      swing = requestAnimationFrame(settle);
    }
    swing = requestAnimationFrame(settle);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    front.addEventListener(type, release);
  }
  front.addEventListener('click', event => {
    if (!moved || event.detail === 0) flip(true);
  });
  returnButton.addEventListener('click', () => flip(false));
  resume.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    flip(true);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && flipped && !dialog.open) flip(false);
  });
  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    cord.width = Math.round(scene.clientWidth * ratio);
    cord.height = Math.round(scene.clientHeight * ratio);
    ink?.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(position.x, position.y, position.angle);
  }).observe(scene);
  return flip;
}

const bookSections = ['course', 'experience', 'activities', 'skills'];

const avatarScenes = new Map([
  ['course', 'writing'],
  ['experience', 'reading'],
  ['activities', 'reading'],
  ['skills', 'reading'],
  ['research', 'laptop']
]);

function positionAnimatedAvatar(image) {
  const avatar = scene.querySelector('.room-avatar');
  const { left, top, width, height } = avatar.getBoundingClientRect();
  Object.assign(image.style, {
    left: `${left + width / 2}px`,
    top: `${top}px`,
    height: `${height}px`
  });
}

function setUpBook(sectionId, content) {
  const heading = content.querySelector('h1, h2');
  const title = heading.textContent;
  heading.classList.add('visually-hidden');
  const book = document.createElement('div');
  book.className = `book book--${sectionId}`;
  book.innerHTML = `
    <div class="book-spread" data-cover="true"></div>
    <div class="book-controls">
      <button type="button" aria-label="Previous page">←</button>
      <span role="status"></span>
      <button type="button" aria-label="Open book">Open book →</button>
    </div>`;
  const spread = book.querySelector('.book-spread');
  const [previous, next] = book.querySelectorAll('button');
  const status = book.querySelector('[role="status"]');
  const narrow = matchMedia('(max-width: 560px)');

  function makePage(...nodes) {
    const page = document.createElement('div');
    page.className = 'book-page';
    page.append(...nodes);
    return page;
  }

  function makeCover() {
    const name = document.createElement('p');
    name.textContent = 'Keyi Li';
    const coverTitle = document.createElement('p');
    coverTitle.textContent = title;
    const cover = makePage(name, coverTitle);
    cover.classList.add('book-cover');
    return cover;
  }

  const items = [...content.children].filter(item => item !== heading);
  items.forEach(item => item.remove());
  const pages = sectionId === 'skills'
    ? [...items[0].children].map(item => {
        const topic = document.createElement('h3');
        topic.textContent = item.querySelector('strong').textContent;
        const description = document.createElement('p');
        description.textContent = item.textContent.slice(topic.textContent.length).replace(/^\s*·\s*/, '');
        return makePage(topic, description);
      })
    : items.map(item => makePage(item));
  content.append(book);

  let position = 0;
  let animatedLeaf;
  let dragStart;
  let swiped = false;
  const last = () => Math.ceil(pages.length / (narrow.matches ? 1 : 2));

  function faces(index) {
    if (index === 0) return [makePage(), makeCover()];
    const start = (index - 1) * (narrow.matches ? 1 : 2);
    return narrow.matches
      ? [makePage(), pages[start].cloneNode(true)]
      : [pages[start].cloneNode(true), pages[start + 1]?.cloneNode(true) ?? makePage()];
  }

  function render() {
    const [left, right] = faces(position);
    spread.dataset.cover = String(position === 0);
    spread.replaceChildren(left, right);
    previous.disabled = position === 0;
    next.disabled = position === last();
    next.textContent = position === 0 ? localize('Open book →') : '→';
    next.setAttribute('aria-label', localize(position === 0 ? 'Open book' : 'Next page'));
    status.textContent = position === 0 ? localize('Cover') : `${position} / ${last()}`;
  }

  function turn(direction) {
    const target = position + direction;
    if (target < 0 || target > last() || animatedLeaf) return;
    const [oldLeft, oldRight] = faces(position);
    const [newLeft, newRight] = faces(target);
    const restoreFocus = document.activeElement === previous || document.activeElement === next;
    position = target;
    render();
    if (restoreFocus) (direction > 0 || previous.disabled ? (next.disabled ? previous : next) : previous).focus();
    if (reduceMotion.matches) return;

    const forwards = direction > 0;
    const single = narrow.matches;
    if (single && !forwards) spread.replaceChildren(makePage(), oldRight.cloneNode(true));
    if (!single && forwards) spread.firstElementChild.replaceWith(oldLeft.cloneNode(true));
    if (!single && !forwards) spread.lastElementChild.replaceWith(oldRight.cloneNode(true));
    const leaf = document.createElement('div');
    leaf.className = `book-leaf ${forwards ? 'book-leaf--forward' : 'book-leaf--back'}`;
    leaf.inert = true;
    leaf.setAttribute('aria-hidden', 'true');
    const front = single ? (forwards ? oldRight : newRight) : (forwards ? oldRight : oldLeft);
    const back = single ? makePage() : (forwards ? newLeft : newRight);
    leaf.append(front, back);
    animatedLeaf = leaf;
    spread.append(leaf);
    const angle = forwards ? -180 : 180;
    const frames = single && !forwards
      ? [{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0deg)' }]
      : [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${angle}deg)` }];
    leaf.animate(frames, {
      duration: 570,
      easing: 'cubic-bezier(.3,.63,.42,1)'
    }).finished.then(() => {
      animatedLeaf = undefined;
      render();
    });
  }

  previous.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  book.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    turn(event.key === 'ArrowRight' ? 1 : -1);
  });
  spread.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    swiped = false;
    dragStart = [event.clientX, event.clientY];
  });
  spread.addEventListener('pointercancel', () => { dragStart = undefined; });
  spread.addEventListener('pointerup', event => {
    if (!dragStart) return;
    const dx = event.clientX - dragStart[0];
    const dy = event.clientY - dragStart[1];
    dragStart = undefined;
    swiped = Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy);
    if (swiped) turn(dx < 0 ? 1 : -1);
  });
  spread.addEventListener('click', event => {
    if (swiped) {
      event.preventDefault();
      return;
    }
    if (event.target.closest('a') || !event.target.closest('.book-page')) return;
    turn(event.target.closest('.book-page') === spread.firstElementChild ? -1 : 1);
  });
  // Preserve the current page when switching between spreads and single pages.
  const resize = () => {
    if (position) position = narrow.matches ? position * 2 - 1 : Math.ceil(position / 2);
    if (!animatedLeaf) render();
  };
  narrow.addEventListener('change', resize);
  if (dialog.contains(content)) {
    dialog.addEventListener('close', () => narrow.removeEventListener('change', resize), { once: true });
  }
  render();
}

function setUpSection(name, surface, frame) {
  const isBook = bookSections.includes(name);
  frame.classList.toggle('book-dialog', isBook);
  frame.classList.toggle('record-dialog', name === 'projects');
  frame.classList.toggle('research-dialog', name === 'research');
  if (isBook) setUpBook(name, surface);
  if (name === 'projects') setUpRecords(surface);
  if (name === 'research') setUpResearchFolder(surface);
  if (name === 'note') setUpNote();
  translateTree(surface);
}

function closeFolderLayer(event, surface) {
  if (event.key !== 'Escape') return;
  const expanded = surface.querySelector('.folder-document[aria-expanded="true"], .folder-cover[aria-expanded="true"]');
  if (!expanded) return;
  event.preventDefault();
  expanded.click();
  expanded.focus({ preventScroll: true });
}

const navigation = [...document.querySelectorAll('.site-nav a')];
const library = document.querySelector('.library');
const sections = new Map([...library.querySelectorAll(':scope > section')].map(section => [section.id, section]));
const legacyURL = new URL(location.href);
const legacyView = legacyURL.searchParams.get('view');
if (legacyView && sections.has(legacyView)) {
  legacyURL.searchParams.delete('view');
  legacyURL.hash = legacyView;
  history.replaceState(null, '', legacyURL);
}

if (typeof dialog.showModal === 'function') {
  document.documentElement.classList.add('js');
  addDeskDrawers();
  addStickers();
  let navOpener;
  let openHash;

  const avatarImages = new Map();
  let activeAvatar;

  function updateAnimatedAvatar() {
    if (!reduceMotion.matches && !avatarImages.size) {
      for (const animation of new Set(avatarScenes.values())) {
        const image = new Image();
        image.className = 'animated-avatar';
        image.alt = '';
        image.addEventListener('load', updateAnimatedAvatar);
        avatarImages.set(animation, image);
        image.src = `stickers/avatar-${animation}.webp`;
      }
    }

    const image = avatarImages.get(avatarScenes.get(location.hash.slice(1)));
    const next = dialog.open && !reduceMotion.matches && image?.naturalWidth ? image : null;
    if (activeAvatar === next) return;
    activeAvatar?.remove();
    activeAvatar = next;
    room.classList.toggle('has-animated-avatar', Boolean(activeAvatar));
    if (activeAvatar) {
      positionAnimatedAvatar(activeAvatar);
      dialog.prepend(activeAvatar);
    }
  }

  reduceMotion.addEventListener('change', updateAnimatedAvatar);
  window.addEventListener('resize', () => {
    if (activeAvatar) positionAnimatedAvatar(activeAvatar);
  });
  updateAnimatedAvatar();

  function updateNavigation(target) {
    for (const link of navigation) link.removeAttribute('aria-current');
    const current = navigation.find(link => link.hash === target) ?? navigation[0];
    current.setAttribute('aria-current', 'location');
  }

  function clearHash() {
    history.replaceState(null, '', location.pathname + location.search);
    updateNavigation('');
  }

  const flipResume = setUpBoardLanyard(() => {
    if (location.hash !== '#resume') return;
    clearHash();
    opener?.focus({ preventScroll: true });
  });

  for (const link of navigation) {
    link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!link.hash) {
        if (location.hash) {
          clearHash();
          showSection();
        }
        window.scrollTo(0, 0);
        return;
      }
      navOpener = link;
      if (location.hash === link.hash) showSection();
      else location.hash = link.hash;
    });
  }

  library.classList.add('home-sections');
  library.setAttribute('aria-labelledby', 'portfolio-sections-heading');
  const overview = document.createElement('header');
  overview.className = 'portfolio-overview';
  overview.innerHTML = `
    <h2 id="portfolio-sections-heading">Explore my portfolio</h2>
    <nav aria-label="Jump to a portfolio section"></nav>`;
  const jumpLinks = overview.querySelector('nav');
  for (const name of ['projects', 'research', 'experience', 'skills', 'activities', 'resume', 'course']) {
    const section = sections.get(name);
    section.id = `section-${name}`;
    const heading = section.querySelector('h2');
    heading.id = `${section.id}-heading`;
    section.setAttribute('aria-labelledby', heading.id);
    const link = document.createElement('a');
    link.href = `#${section.id}`;
    link.textContent = heading.textContent;
    jumpLinks.append(link);
    library.append(section);
  }
  sections.get('note').hidden = true;
  translateTree(overview);
  library.prepend(overview);

  async function showSection() {
    const target = location.hash;
    resetRoom();
    const name = target.slice(1);
    const hasAvatarAnimation = avatarScenes.has(name);
    const section = sections.get(name);
    const requestedOpener = navOpener;
    navOpener = undefined;
    updateNavigation(target);

    if (name === 'resume') {
      if (dialog.open) dialog.close();
      opener = requestedOpener;
      window.scrollTo(0, 0);
      flipResume(true);
      return;
    }
    flipResume(false);

    if (!section) {
      if (dialog.open) dialog.close();
      else room.classList.remove('is-focusing');
      return;
    }

    content.innerHTML = section.innerHTML;
    // The scroll observer tracks the homepage originals, so its state cannot follow these copies.
    for (const item of content.querySelectorAll('[data-reveal]')) {
      item.removeAttribute('data-reveal');
      item.style.removeProperty('--reveal-delay');
    }
    content.querySelector('h2').id = 'panel-heading';
    setUpSection(name, content, dialog);
    room.classList.add('is-focusing');
    const entry = entrances.findLast(link => link.hash === target && link.getClientRects().length);
    opener = requestedOpener || entry;
    if (!dialog.open && entry && !hasAvatarAnimation && !reduceMotion.matches && getComputedStyle(entry).position === 'absolute' && innerWidth > 660) {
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
    openHash = target;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    updateAnimatedAvatar();
  }

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    dialog.close();
  });
  dialog.addEventListener('keydown', event => closeFolderLayer(event, content));
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    updateAnimatedAvatar();
    resetRoom();
    room.classList.remove('is-focusing');
    if (location.hash === openHash) clearHash();
    if (location.hash !== '#resume') opener?.focus({ preventScroll: true });
    openHash = undefined;
  });
  window.addEventListener('hashchange', showSection);
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
  showSection();
}


