const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const themeToggle = document.getElementById('themeToggle');

const root = document.documentElement;
let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('nixkube-theme') || 'dark'; } catch { /* Storage blocked. */ }
root.setAttribute('data-theme', savedTheme);

function updateThemeLabel() {
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = getComputedStyle(root).getPropertyValue('--bg').trim();
  if (!themeToggle) return;
  const mode = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  themeToggle.textContent = `theme: ${mode}`;
}

if (themeToggle) {
  updateThemeLabel();
  themeToggle.addEventListener('click', () => {
    const nextTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', nextTheme);
    try { localStorage.setItem('nixkube-theme', nextTheme); } catch { /* Use the page theme. */ }
    window.nixkubeAnalytics?.track('theme_changed');
    updateThemeLabel();
  });
}

if (navToggle && navLinks) {
  const group = navLinks.querySelector('.learn-menu');
  const toggle = document.getElementById('learnToggle');
  const topics = document.getElementById('learnTopics');
  const links = [...topics.querySelectorAll('a')];
  const mobile = matchMedia('(max-width: 980px)');
  let pinned = false;

  function disclose(open, lock = false) {
    topics.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    pinned = open && lock;
  }

  function menu(open) {
    navLinks.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    if (!open) disclose(false);
  }

  navToggle.addEventListener('click', () => {
    const open = !navLinks.classList.contains('is-open');
    menu(open);
    if (open && mobile.matches) group.querySelector('a').focus();
  });
  mobile.addEventListener('change', () => menu(false));
  group.addEventListener('pointerenter', event => {
    if (!mobile.matches && event.pointerType === 'mouse' && !pinned) disclose(true);
  });
  group.addEventListener('pointerleave', () => {
    if (!mobile.matches && !pinned && !topics.contains(document.activeElement)) disclose(false);
  });
  toggle.addEventListener('click', () => disclose(!pinned, true));
  group.addEventListener('keydown', event => {
    const index = links.indexOf(event.target);
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    disclose(true, true);
    const last = links.length - 1;
    if (event.key === 'Home') links[0].focus();
    if (event.key === 'End') links[last].focus();
    if (event.key === 'ArrowDown') links[(index + 1) % links.length].focus();
    if (event.key === 'ArrowUp') links[index <= 0 ? last : index - 1].focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!topics.hidden) {
      disclose(false);
      toggle.focus();
    } else if (navLinks.classList.contains('is-open')) {
      menu(false);
      navToggle.focus();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  function outside(event) {
    if (!group.contains(event.target)) disclose(false);
    if (!navLinks.contains(event.target) && !navToggle.contains(event.target)) menu(false);
  }
  document.addEventListener('click', outside);
  document.addEventListener('focusin', outside);
  navLinks.addEventListener('click', event => {
    if (event.target.closest('a')) menu(false);
  });
}

// The advanced workflow shares the default explorer's canonical URL.
if (location.pathname.endsWith('/learn/kubernetes-architecture.html') &&
    new URLSearchParams(location.search).get('mode') === 'advanced') {
  const current = document.querySelector('.breadcrumbs [aria-current]');
  const data = document.getElementById('breadcrumb-data');
  current.textContent = 'Advanced Architecture';
  const schema = JSON.parse(data.textContent);
  schema.itemListElement.at(-1).name = current.textContent;
  data.textContent = JSON.stringify(schema);
}

function updateActiveNavigation() {
  const path = location.pathname.replace(/index\.html$/, '');
  const learn = /^\/(docs|guides|learn)\//.test(path);
  const linux = /^\/(docs|guides)\/linux[.-]/.test(path) || path.endsWith('/rhel-cheatsheet.html');
  const kubernetes = /^\/(docs|guides|learn)\/kubernetes[.-]/.test(path) || path.endsWith('/kubectl-cheatsheet.html');
  navLinks.querySelectorAll('a').forEach(link => {
    const target = link.pathname.replace(/index\.html$/, '');
    const exact = target === path && (!link.hash || link.hash === location.hash);
    const active = exact || (target === '/docs/' && learn) ||
      (link.hash === '#tools' && path.startsWith('/tools/')) ||
      (target === '/docs/linux.html' && linux) ||
      (target === '/docs/kubernetes.html' && kubernetes);
    link.classList.toggle('active', active);
    if (exact) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

updateActiveNavigation();
window.addEventListener('hashchange', updateActiveNavigation);

const terminalScript = [
  { className: 'terminal-prompt', text: '$ kubectl get pods -n production' },
  { className: 'terminal-out', text: 'web-7d9c8f6b9-x2k4p   1/1  Running   0   14d' },
  { className: 'terminal-out', text: 'api-5f7d9b8c6-p9m2q   1/1  Running   0   14d' },
  { className: 'terminal-prompt', text: '$ systemctl status nginx' },
  { className: 'terminal-ok', text: '● nginx.service — active (running)' },
  { className: 'terminal-prompt', text: '$ echo "welcome to nixkube"' },
  { className: 'terminal-ok', text: 'welcome to nixkube' }
];

const terminal = document.getElementById('terminal');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (terminal) {
  if (prefersReducedMotion) {
    terminal.innerHTML = terminalScript
      .map((item) => `<span class="terminal-line ${item.className}">${item.text}</span>`)
      .join('');
  } else {
    let lineIndex = 0;
    let charIndex = 0;

    const tick = () => {
      if (lineIndex >= terminalScript.length) {
        const caret = document.createElement('span');
        caret.className = 'terminal-caret';
        terminal.appendChild(caret);
        return;
      }

      const currentLine = terminalScript[lineIndex];
      const lineEl = document.createElement('span');
      lineEl.className = `terminal-line ${currentLine.className}`;
      terminal.appendChild(lineEl);

      const type = () => {
        if (charIndex <= currentLine.text.length) {
          lineEl.textContent = currentLine.text.slice(0, charIndex);
          charIndex += 1;
          setTimeout(type, currentLine.className.includes('prompt') ? 28 : 12);
          return;
        }

        charIndex = 0;
        lineIndex += 1;
        setTimeout(tick, 190);
      };

      type();
    };

    tick();
  }
}
