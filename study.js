const dialog = document.querySelector('dialog');
const content = dialog.querySelector('.panel-content');
const close = dialog.querySelector('button');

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
    </div>`;

  const rack = collection.querySelector('.record-rack');
  const position = collection.querySelector('.record-position');
  const records = projects.map((project, index) => {
    const record = document.createElement('button');
    record.type = 'button';
    record.className = 'record';
    record.setAttribute('aria-controls', `project-record-${index}`);
    const label = document.createElement('span');
    label.textContent = project.querySelector('h3').textContent;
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
      record.setAttribute('aria-pressed', String(track === selected));
      projects[track].hidden = track !== selected;
    });
    position.textContent = `${selected + 1} / ${records.length}`;
  }

  const [previous, next] = collection.querySelectorAll('.record-controls button');
  previous.addEventListener('click', () => selectRecord(selected - 1));
  next.addEventListener('click', () => selectRecord(selected + 1));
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

  function showSection() {
    const section = [...document.querySelectorAll('.library section')]
      .find(item => '#' + item.id === location.hash);

    if (!section) {
      if (dialog.open) dialog.close();
      return;
    }

    content.innerHTML = section.innerHTML;
    content.querySelector('h2').id = 'panel-heading';
    const isProjects = section.id === 'projects';
    dialog.classList.toggle('record-dialog', isProjects);
    if (isProjects) setUpRecords();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!dialog.open && location.hash) history.replaceState(null, '', location.pathname + location.search);
  });
  window.addEventListener('hashchange', showSection);
  showSection();
}

