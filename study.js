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
  ['Star', 'star', 631, 261, 58, 58],
  ['Cloud', 'cloud', 413, 420, 71, 55],
  ['Rainbow', 'rainbow', 625, 459, 67, 46],
  ['Flower', 'flower', 746, 444, 38, 37],
  ['Shelf star', 'shelf-star', 1325, 442, 37, 37],
  ['Photo', 'photo', 408, 266, 97, 115],
  ['Leave a note', 'note', 632, 365, 63, 67],
  ['Keyi Li avatar', 'avatar', 1400, 245, 182, 639, 'webp']
];

function addStickers() {
  const artWidth = 1671;
  const artHeight = 941;
  stickerLocations.forEach(([name, asset, x, y, w, h, format = 'png']) => {
    const isNote = name === 'Leave a note';
    const sticker = document.createElement(isNote ? 'a' : 'button');
    sticker.className = 'movable-sticker';
    if (isNote) {
      sticker.href = '#note';
      sticker.draggable = false;
      sticker.classList.add('movable-note');
      sticker.textContent = name;
      entrances.push(sticker);
    } else {
      sticker.type = 'button';
      sticker.setAttribute('aria-label', `${name}. Drag or use arrow keys to move.`);
    }
    sticker.style.width = `${100 * w / artWidth}%`;
    sticker.style.height = `${100 * h / artHeight}%`;
    sticker.style.backgroundImage = `url("stickers/${asset}.${format}")`;

    function place(left, top) {
      sticker.style.left = `${100 * left / artWidth}%`;
      sticker.style.top = `${100 * top / artHeight}%`;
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

function setUpResearchFolder() {
  const papers = [...content.querySelectorAll('article')];
  const folder = document.createElement('div');
  folder.className = 'research-folder';
  folder.innerHTML = `
    <div class="folder-back" aria-hidden="true"><span class="folder-tab">Research folder</span></div>
    <div class="folder-files" role="group" aria-label="Research documents"></div>
    <button class="folder-cover" type="button" aria-label="Research folder" aria-expanded="false"></button>`;
  papers[0].before(folder);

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
    details.id = `research-preview-${index}`;
    for (const paragraph of paper.querySelectorAll('p')) {
      const entry = document.createElement('span');
      entry.append(...paragraph.childNodes);
      details.append(entry);
    }
    title.id = `research-title-${index}`;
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

function setUpResumeLanyard() {
  const holder = document.createElement('div');
  holder.className = 'resume-lanyard';
  holder.innerHTML = `
    <div class="lanyard-hanger">
      <span class="lanyard-strap" aria-hidden="true"></span>
      <button type="button" class="lanyard-card" aria-label="Flip résumé card" aria-pressed="false">
        <span class="lanyard-faces" aria-hidden="true">
          <span class="lanyard-front"><img src="stickers/avatar.webp" alt=""><strong>Keyi Li</strong><span>Résumé</span></span>
          <span class="lanyard-back"><strong>Keyi Li</strong><span>中文简历</span><span>English résumé</span></span>
        </span>
      </button>
    </div>`;
  const links = content.querySelector('.links');
  links.before(holder);
  content.querySelector('p').textContent = 'Drag the card to swing it, or click to flip it. Choose a PDF below.';

  const hanger = holder.querySelector('.lanyard-hanger');
  const card = holder.querySelector('button');
  let grab;
  let moved = false;
  let swing;
  const pose = (x, y) => `translate(${x * .35}px, ${y}px) rotate(${-x * .28}deg)`;

  card.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    swing?.cancel();
    hanger.style.transform = '';
    moved = false;
    grab = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: 0, y: 0 };
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener('pointermove', event => {
    if (!grab || event.pointerId !== grab.id) return;
    const dx = event.clientX - grab.startX;
    const dy = event.clientY - grab.startY;
    moved ||= Math.hypot(dx, dy) > 5;
    if (!moved) return;
    grab.x = Math.max(-85, Math.min(85, dx));
    grab.y = Math.max(-22, Math.min(34, dy * .38));
    hanger.style.transform = pose(grab.x, grab.y);
  });
  function release(event) {
    if (!grab || event.pointerId !== grab.id) return;
    const { x, y } = grab;
    grab = undefined;
    hanger.style.transform = '';
    if (!moved || reduceMotion.matches) return;
    swing = hanger.animate([
      { transform: pose(x, y) },
      { transform: pose(-x * .32, 0), offset: .43 },
      { transform: pose(x * .12, 0), offset: .72 },
      { transform: 'none' }
    ], { duration: 720, easing: 'ease-out' });
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    card.addEventListener(type, release);
  }
  card.addEventListener('click', event => {
    if (event.detail && moved) return;
    card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') === 'false'));
  });
}

const bookSections = ['course', 'experience', 'activities', 'skills'];

function setUpBook(sectionId) {
  const heading = content.querySelector('h2');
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
    next.textContent = position === 0 ? 'Open book →' : '→';
    next.setAttribute('aria-label', position === 0 ? 'Open book' : 'Next page');
    status.textContent = position === 0 ? 'Cover' : `${position} / ${last()}`;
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
  dialog.addEventListener('close', () => narrow.removeEventListener('change', resize), { once: true });
  render();
}

const navigation = [...document.querySelectorAll('.site-nav a')];
const view = new URLSearchParams(location.search).get('view');
const directLink = navigation.find(link => new URL(link.href).searchParams.get('view') === view);
const library = document.querySelector('.library');
const directSection = view && directLink && [...library.children].find(section => section.id === view);

if (directSection) {
  document.documentElement.classList.add('js');
  directLink.setAttribute('aria-current', 'page');
  room.hidden = true;
  library.classList.add('direct-view');
  for (const section of library.children) section.hidden = section !== directSection;
  const oldHeading = directSection.querySelector('h2');
  const heading = document.createElement('h1');
  heading.textContent = oldHeading.textContent;
  oldHeading.replaceWith(heading);
  for (const oldArticleHeading of directSection.querySelectorAll('article h3')) {
    const articleHeading = document.createElement('h2');
    articleHeading.textContent = oldArticleHeading.textContent;
    oldArticleHeading.replaceWith(articleHeading);
  }
  document.title = `${heading.textContent} | Keyi Li`;
} else if (typeof dialog.showModal === 'function') {
  document.documentElement.classList.add('js');
  navigation[0].setAttribute('aria-current', 'page');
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
    const isBook = bookSections.includes(section.id);
    dialog.classList.toggle('book-dialog', isBook);
    if (isBook) setUpBook(section.id);
    dialog.classList.toggle('record-dialog', isProjects);
    dialog.classList.toggle('research-dialog', section.id === 'research');
    if (isProjects) setUpRecords();
    if (section.id === 'research') setUpResearchFolder();
    if (section.id === 'note') setUpNote();
    if (section.id === 'resume') setUpResumeLanyard();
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
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const expanded = content.querySelector('.folder-document[aria-expanded="true"], .folder-cover[aria-expanded="true"]');
    if (!expanded) return;
    event.preventDefault();
    expanded.click();
    expanded.focus({ preventScroll: true });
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

