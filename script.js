const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const themeToggle = document.getElementById('themeToggle');
const primaryNav = document.getElementById('navLinks');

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

// Keep the original Tools anchor and add a separate keyboard-operable disclosure.
const toolsLink = primaryNav?.querySelector('a[href$="#tools"]');
if (toolsLink) {
  const group = document.createElement('span');
  group.className = 'nav-tools';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.textContent = '⌄';
  trigger.setAttribute('aria-label', 'More tools');
  const directory = document.createElement('a');
  directory.href = new URL('cheatsheets/index.html', toolsLink.href).href;
  directory.id = 'cheatSheetsLink';
  directory.textContent = 'cheat sheets';
  trigger.setAttribute('aria-controls', directory.id);
  const setOpen = open => {
    directory.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  };
  setOpen(false);
  toolsLink.replaceWith(group);
  group.append(toolsLink, trigger, directory);
  trigger.onclick = () => setOpen(directory.hidden);
  group.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !directory.hidden) {
      setOpen(false);
      trigger.focus();
    }
  });
  for (const type of ['click', 'focusin']) {
    document.addEventListener(type, event => {
      if (!group.contains(event.target) || event.target === toolsLink) setOpen(false);
    });
  }
}

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function updateActiveNavigation() {
  if (!primaryNav) return;

  const path = window.location.pathname.replace(/\/+$/, '');
  const file = path.split('/').pop() || 'index.html';
  const hash = window.location.hash;
  const isHome = file === 'index.html' && !path.includes('/docs/') && !path.includes('/guides/') && !path.includes('/tools/');

  primaryNav.querySelectorAll('a').forEach((link) => {
    const label = link.textContent.trim().toLowerCase();
    let active = false;

    if (label === 'learn') active = path.includes('/learn/') || path.includes('/docs/') || path.includes('/guides/');
    if (label === 'tools') active = path.includes('/tools/') || path.includes('/cheatsheets/') || (isHome && hash === '#tools');
    if (label === 'labs') active = isHome && hash === '#labs';
    if (label === 'ai infrastructure') active = file === 'ai-infrastructure.html';
    if (label === 'incident analyzer') active = file === 'incident-analyzer.html';
    if (label === 'about') active = file === 'about.html';

    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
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
