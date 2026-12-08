const dialog = document.querySelector('dialog');
const content = dialog.querySelector('.panel-content');
const close = dialog.querySelector('button');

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

