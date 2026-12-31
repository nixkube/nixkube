(() => {
  const search = document.getElementById('articleQuery');
  const level = document.getElementById('articleLevel');
  const groups = Array.from(document.querySelectorAll('.library-group'), section => ({
    section,
    articles: Array.from(section.querySelectorAll('li'), item => ({
      item,
      difficulty: section.dataset.level || item.querySelector('.badge').textContent,
      text: [
        item.textContent,
        item.querySelector('a').pathname.split('/').pop().replaceAll('-', ' '),
        section.querySelector('h2').firstChild.textContent
      ].join(' ').toLowerCase()
    }))
  }));
  const total = groups.reduce((sum, group) => sum + group.articles.length, 0);

  function update() {
    const words = search.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    for (const { section, articles } of groups) {
      const heading = section.querySelector('h2 small');
      let visible = 0;
      for (const { item, text, difficulty } of articles) {
        const matches = !level.value || difficulty === level.value;
        item.hidden = !matches || !words.every(word => text.includes(word));
        if (!item.hidden) visible++;
      }
      section.hidden = visible === 0;
      if (heading) {
        heading.textContent = visible;
        const topic = document.querySelector('.topics a[href="#' + section.id + '"]');
        topic.hidden = !visible;
        topic.textContent = topic.textContent.split(' · ')[0] + ' · ' + visible;
      }
      count += visible;
    }
    document.getElementById('articleCount').textContent = count
      ? 'Showing ' + count + ' of ' + total + ' articles'
      : 'No articles match. Try another term or select Show all.';
  }

  search.addEventListener('input', update);
  level.addEventListener('change', update);
  document.getElementById('articleClear').addEventListener('click', () => {
    search.value = level.value = '';
    update();
    search.focus();
  });
  window.addEventListener('pageshow', update);
  document.querySelector('.library-controls').hidden = false;
  update();
})();
