(() => {
  const sheet = document.querySelector('.sheet');
  const controls = sheet.querySelector('.sheet-tools');
  const search = controls.querySelector('input');
  const filter = controls.querySelector('select');
  const count = controls.querySelector('output');
  const status = sheet.querySelector('.copy-status');
  const printButton = sheet.querySelector('#printSheet');
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'copy-command';
  copy.title = 'Copy command';
  copy.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
    <g class="pages"><rect x="8" y="8" width="13" height="13" rx="2"/>
    <path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/></g>
    <path class="check" d="M4 12l5 5L20 6"/></svg>`;

  function prepareGroup(section) {
    const title = section.querySelector('h2');
    const table = section.querySelector('table');
    const toggle = document.createElement('button');
    toggle.textContent = title.textContent;
    toggle.setAttribute('aria-controls', table.id);
    filter.add(new Option(title.textContent, table.id));
    title.replaceChildren(toggle);
    function expand(open) {
      table.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    }
    toggle.onclick = () => expand(table.hidden);
    const rows = Array.from(table.tBodies[0].rows, row => {
      const code = row.querySelector('code');
      const button = copy.cloneNode(true);
      button.setAttribute('aria-label', 'Copy command: ' + code.textContent);
      code.before(button);
      const text = [title.textContent, code.textContent, row.cells[1].textContent].join(' ').toLowerCase();
      return { row, text };
    });
    return { section, table, rows, expand };
  }

  let groups;
  function refresh() {
    const selected = filter.value;
    filter.options.length = 1;
    groups = Array.from(sheet.querySelectorAll('.sheet-columns section'), prepareGroup);
    filter.value = selected;
    if (filter.selectedIndex < 0) filter.selectedIndex = 0;
    update();
  }

  function update() {
    // Keep the first match in view when filtering from the sticky toolbar.
    if (sheet.querySelector('.sheet-columns').getBoundingClientRect().top < controls.getBoundingClientRect().bottom) {
      sheet.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    const term = search.value.trim().toLowerCase();
    let matches = 0;
    for (const { section, table, rows, expand } of groups) {
      const selected = !filter.value || filter.value === table.id;
      let visible = 0;
      for (const { row, text } of rows) {
        row.hidden = !selected || !text.includes(term);
        if (!row.hidden) visible++;
      }
      section.hidden = !visible;
      expand(true);
      matches += visible;
    }
    count.textContent = matches + (matches === 1 ? ' command' : ' commands');
  }

  let messageTimer;
  function announce(message) {
    status.textContent = message;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => { status.textContent = ''; }, 2500);
  }

  const timers = new WeakMap();
  sheet.addEventListener('click', async event => {
    const button = event.target.closest('.copy-command');
    if (!button) return;
    const code = button.nextElementSibling;
    button.classList.remove('copied');
    try {
      await navigator.clipboard.writeText(code.textContent);
    } catch {
      window.getSelection().selectAllChildren(code);
      announce('Command selected. Use your device’s Copy action.');
      return;
    }
    button.classList.add('copied');
    clearTimeout(timers.get(button));
    timers.set(button, setTimeout(() => button.classList.remove('copied'), 1500));
    announce('Command copied');
    window.nixkubeAnalytics?.track('command_copied');
  });

  search.oninput = filter.onchange = update;
  controls.querySelector('#clearSearch').onclick = () => {
    search.value = filter.value = '';
    update();
    search.focus();
  };
  controls.querySelector('#expand').onclick = () => groups.forEach(group => group.expand(true));
  controls.querySelector('#collapse').onclick = () => groups.forEach(group => group.expand(false));
  printButton.onclick = () => window.print();
  controls.hidden = printButton.hidden = false;
  sheet.addEventListener('catalogchange', refresh);
  refresh();
})();
