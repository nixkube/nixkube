const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const themeToggle = document.getElementById('themeToggle');

const root = document.documentElement;
const savedTheme = localStorage.getItem('nixkube-theme') || 'dark';
root.setAttribute('data-theme', savedTheme);

function updateThemeLabel() {
  if (!themeToggle) return;
  const mode = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  themeToggle.textContent = `theme: ${mode}`;
}

if (themeToggle) {
  updateThemeLabel();
  themeToggle.addEventListener('click', () => {
    const nextTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', nextTheme);
    localStorage.setItem('nixkube-theme', nextTheme);
    updateThemeLabel();
  });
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
