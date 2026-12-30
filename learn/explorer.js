(() => {
  const advanced = new URLSearchParams(location.search).get('mode') === 'advanced';
  const link = document.getElementById('advanced-mode');
  function updateAdvancedLink() {
    const match = /^#step-([1-9]|1[0-4])$/.exec(location.hash);
    link.hash = match ? match[0] : '';
    link.textContent = 'Advanced Architecture' + (match ? ' · Chapter ' + match[1] : '');
  }
  if (!advanced) {
    updateAdvancedLink();
    window.addEventListener('hashchange', updateAdvancedLink);
    window.addEventListener('chapterchange', updateAdvancedLink);
  }
  (advanced ? link : document.getElementById('basic-mode')).setAttribute('aria-current', 'page');
  if (advanced) {
    document.getElementById('basic').replaceWith(document.getElementById('advanced-content').content);
  }
  const script = document.createElement('script');
  script.src = advanced ? 'architecture.js' : 'fundamentals.js';
  document.body.append(script);
})();
