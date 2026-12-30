(() => {
  const sheet = document.querySelector('.sheet');
  const tabs = Array.from(sheet.querySelectorAll('[role=tab]'));
  const columns = sheet.querySelector('.sheet-columns');
  const notices = {
    6: ['Standard ELS ended June 30, 2024. Check separate Long-Life coverage and plan migration.', 'https://access.redhat.com/support/policy/updates/rhel-els-long-life'],
    7: ['Maintenance ended June 30, 2024. Limited fixes for eligible 7.9 systems require the ELS add-on.', 'https://access.redhat.com/kb/7005471'],
    8: ['Use DNF-based YUM, NetworkManager and Chrony. Check the support window for your minor release.'],
    9: ['New NetworkManager profiles default to keyfiles. Prefer firewalld or nftables over deprecated iptables-nft.']
  };

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function section(name, commands, index) {
    const group = element('section');
    const heading = element('h2', name);
    heading.id = 'group-' + index;
    const table = element('table');
    table.id = 'table-' + index;
    table.setAttribute('aria-labelledby', heading.id);
    const cols = element('colgroup');
    cols.append(element('col'), element('col'));
    table.append(cols);
    const header = table.createTHead().insertRow();
    for (const title of ['Command', 'Description']) {
      const th = element('th', title);
      th.scope = 'col';
      header.append(th);
    }
    const body = table.createTBody();
    for (const {command, description, admin, action} of commands) {
      const row = body.insertRow();
      row.insertCell().append(element('code', command));
      const info = row.insertCell();
      if (admin) info.append(element('b', 'Admin', 'access'), ' ');
      if (action === 'Risk') info.append(element('b', '⚠ Risk', 'danger'), ' ');
      else if (action) info.append(element('b', action), ' ');
      info.append(description);
    }
    group.append(heading, table);
    return group;
  }

  function select(tab) {
    const version = Number(tab.dataset.release);
    for (const item of tabs) {
      item.setAttribute('aria-selected', String(item === tab));
      item.tabIndex = item === tab ? 0 : -1;
    }
    sheet.querySelector('#catalog').setAttribute('aria-labelledby', tab.id);
    const [notice, url] = notices[version];
    const policy = element('a', 'Red Hat lifecycle');
    policy.href = url || 'https://access.redhat.com/support/policy/updates/errata';
    sheet.querySelector('.release-note').replaceChildren(element('strong', tab.textContent + ' · '), notice + ' ', policy);
    const groups = Object.entries(rhelCommands(version));
    const left = element('div');
    const right = element('div');
    groups.forEach(([name, rows], index) => {
      const column = index < groups.length / 2 ? left : right;
      column.append(section(name, rows, index));
    });
    columns.replaceChildren(left, right);
    sheet.dispatchEvent(new Event('catalogchange'));
  }

  tabs.forEach((tab, index) => {
    tab.onclick = () => select(tab);
    tab.onkeydown = event => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0, End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      select(tabs[next]);
    };
  });
  select(tabs.find(tab => tab.getAttribute('aria-selected') === 'true'));
})();
