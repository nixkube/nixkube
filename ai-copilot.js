(() => {
  const byId = id => document.getElementById(id);
  const history = byId('history');
  const question = byId('question');
  const model = byId('model');
  const health = byId('health');
  const notice = byId('notice');
  const refresh = byId('refresh');
  const send = byId('send');
  const stop = byId('stop');
  const progress = byId('progress');
  const hint = progress.textContent;
  const rag = byId('rag');
  const kbStatus = byId('kbStatus');
  const markCurrent = () => document.querySelector('#navLinks a[href="ai-copilot.html"]').setAttribute('aria-current', 'page');
  markCurrent();
  window.addEventListener('hashchange', markCurrent);

  // Match FastAPI's development CORS allowlist exactly.
  if (!['http://localhost:8000', 'http://127.0.0.1:8000'].includes(location.origin)) {
    health.textContent = 'Local development only';
    kbStatus.textContent = 'Knowledge base offline';
    progress.textContent = 'Inference disabled';
    refresh.hidden = true;
    question.disabled = true;
    byId('welcome').hidden = true;
    return;
  }

  byId('localOnly').hidden = true;

  async function request(path, options = {}) {
    const response = await fetch('http://127.0.0.1:8001' + path, {
      redirect: 'error', credentials: 'omit', cache: 'no-store', ...options
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      const failure = new Error(typeof error.detail === 'string' ? error.detail : 'Backend returned HTTP ' + response.status);
      failure.status = response.status;
      throw failure;
    }
    return response;
  }

  function errorMessage(error) {
    if (error.name === 'AbortError') return 'Stopped.';
    if (error.name === 'TimeoutError') return 'Request timed out. Try again.';
    if (error instanceof TypeError) return 'Connection failed. Check the backend on port 8001 and reconnect.';
    if (error instanceof SyntaxError) return 'Invalid backend response. Try again.';
    return error.message;
  }

  function setEnabled(enabled) {
    byId('settings').disabled = send.disabled = !enabled;
    rag.disabled = !enabled || kbStatus.dataset.ready !== 'true';
  }

  function showIndex(status) {
    const ready = status?.indexed === true && status.chunks !== 0;
    const counts = [];
    if (Number.isInteger(status?.documents)) counts.push(status.documents + ' documents');
    if (Number.isInteger(status?.chunks)) counts.push(status.chunks + ' chunks');
    const state = ready ? 'Index ready' : status?.indexed === false ? 'Index empty' : 'Knowledge base unavailable';
    kbStatus.textContent = [state, ...counts].join(' · ');
    kbStatus.dataset.ready = String(ready);
    if (!ready) {
      if (rag.checked) notice.textContent = 'Knowledge base unavailable. RAG is off. Reconnect to retry or send in model-only mode.';
      rag.checked = false;
      rag.disabled = true;
    }
  }

  async function connect() {
    refresh.disabled = true;
    setEnabled(false);
    health.dataset.online = 'false';
    health.textContent = 'Checking backend…';
    kbStatus.textContent = 'Checking knowledge base…';
    notice.textContent = '';
    const signal = AbortSignal.timeout(10000);
    const get = async path => (await request(path, { signal })).json();
    try {
      if ((await get('/health')).status !== 'ok') throw new Error('Backend health check failed.');
      health.textContent = 'Backend online · checking models…';
      const [{ models }, ready, index] = await Promise.all([
        get('/api/models'), get('/ready').catch(() => null), get('/api/rag/status').catch(() => null)
      ]);
      showIndex(index);
      if (!Array.isArray(models) || !models.length) throw new Error('No models available. Check Ollama and reconnect.');
      const selected = models.includes(model.value) ? model.value : ready?.model;
      model.replaceChildren(...models.map(name => new Option(name, name, false, name === selected)));
      health.textContent = ready?.status === 'ready' ? 'Backend ready' : 'Online · readiness check failed';
      health.dataset.online = String(ready?.status === 'ready');
      setEnabled(true);
    } catch (error) {
      health.textContent = 'Backend unavailable';
      showIndex(null);
      notice.textContent = errorMessage(error);
    } finally {
      refresh.disabled = false;
    }
  }

  function element(tag, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  }

  // Markdown is an allowlist of DOM operations. Never parse model output as HTML.
  function inline(parent, text) {
    for (const part of text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g)) {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        parent.append(element('code', part.slice(1, -1)));
      } else if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        parent.append(element('strong', part.slice(2, -2)));
      } else parent.append(part);
    }
  }

  function codeBlock(language, source, complete) {
    const block = element('section');
    const bar = element('div', '', 'cp-row text-mono');
    const copy = element('button', 'Copy');
    copy.type = 'button';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(source);
        window.nixkubeAnalytics?.track('command_copied');
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Select and copy manually';
      }
    };
    bar.append(element('span', (language || 'code') + (complete ? '' : ' · incomplete')), copy);
    const pre = element('pre');
    const code = element('code');
    // Lightweight highlighting for shell commands, configuration and scripts.
    const tokens = /#[^\n]*|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'[^'\n]*'|--?[\w-]+|\$[\w]+|\b(?:kubectl|helm|docker|curl|sudo|grep|awk|journalctl|systemctl|ip|ss|dig|cat|echo|if|then|fi|for|in|do|done|return|import|def|function|const|true|false|null)\b|\b[\w.-]+(?=:)|\b\d+\b/g;
    let offset = 0;
    for (const match of source.matchAll(tokens)) {
      const token = match[0];
      const style = /^[#/]/.test(token) ? 'comment' : /^["']/.test(token) ? 'string'
        : /^[-$\d]/.test(token) ? 'value' : 'keyword';
      code.append(source.slice(offset, match.index), element('span', token, 'cp-' + style));
      offset = match.index + token.length;
    }
    code.append(source.slice(offset));
    pre.append(code);
    block.append(bar, pre);
    return block;
  }

  function renderAnswer(target, text) {
    target.replaceChildren();
    target.classList.add('cp-markdown');
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    let list, paragraph;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const fence = line.match(/^\s*```([^`]*)$/);
      const heading = line.match(/^\s*(#{1,6})\s+(.+)$/);
      const item = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.+)$/);
      if (!item && line.trim()) list = null;
      if (item || heading || fence || !line.trim()) paragraph = null;
      if (fence) {
        const start = ++i;
        while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) i++;
        const complete = i < lines.length;
        const source = lines.slice(start, i).join('\n') + (complete && i > start ? '\n' : '');
        target.append(codeBlock(fence[1].trim(), source, complete));
      } else if (heading) {
        const title = element('h' + Math.min(6, heading[1].length + 1));
        inline(title, heading[2]);
        target.append(title);
      } else if (item) {
        const tag = /^\s*\d/.test(line) ? 'ol' : 'ul';
        const number = parseInt(line, 10);
        if (list?.localName !== tag) {
          list = element(tag);
          if (number > 1) list.start = number;
          target.append(list);
        }
        const entry = element('li');
        inline(entry, item[1]);
        list.append(entry);
      } else if (line.trim()) {
        if (!paragraph) {
          paragraph = element('p');
          target.append(paragraph);
        } else paragraph.append(' ');
        inline(paragraph, line);
      }
    }
  }

  // Chat supplies references. Share one on-demand search across this answer's excerpts.
  async function fetchExcerpts(query) {
    const response = await request('/api/rag/search', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }), signal: AbortSignal.timeout(10000)
    });
    const hits = await response.json();
    if (!Array.isArray(hits)) throw new Error('Invalid search response');
    return hits;
  }

  function showSources(turn, query, sources) {
    const panel = element('section', '', 'cp-sources');
    const heading = element('h3', 'Retrieved documentation');
    panel.append(heading);
    turn.append(panel);
    const refs = Array.isArray(sources) ? sources.filter(ref =>
      typeof ref?.source === 'string' && ref.source && Number.isInteger(ref.chunk) &&
      Number.isFinite(ref.score)) : [];
    if (!refs.length) {
      panel.append(element('p', Array.isArray(sources) && !sources.length
        ? 'No relevant documentation found. Try a different question or switch off RAG.'
        : 'Source references unavailable.'));
      return;
    }
    heading.textContent += ' · ' + refs.length;
    let lookup;
    for (const ref of refs) {
      const details = element('details');
      const summary = element('summary');
      const title = element('b', ref.title || ref.source);
      summary.append(title, element('small', 'Similarity ' + ref.score.toFixed(4), 'text-mono'),
        element('small', ref.source + ' · Chunk ' + ref.chunk, 'cp-path text-mono'));
      const excerpt = element('div', '', 'cp-excerpt');
      excerpt.setAttribute('aria-live', 'polite');
      details.append(summary, excerpt);
      panel.append(details);
      details.addEventListener('toggle', async () => {
        if (!details.open || excerpt.dataset.loaded) return;
        excerpt.textContent = 'Loading excerpt…';
        try {
          lookup ??= fetchExcerpts(query);
          const hits = await lookup;
          const hit = hits.find(item => item?.source === ref.source && item.chunk === ref.chunk &&
            Number.isFinite(item.score) && Math.abs(item.score - ref.score) < 0.000001);
          if (!hit || typeof hit.text !== 'string' || !hit.text.trim()) {
            excerpt.textContent = 'Matching excerpt unavailable. The index may have changed.';
            return;
          }
          title.textContent = ref.title || hit.title || ref.source;
          // Keep untrusted document text inert, including HTML and Markdown links.
          excerpt.textContent = hit.text;
          excerpt.dataset.loaded = 'true';
        } catch {
          lookup = null;
          excerpt.textContent = 'Excerpt unavailable. Close and reopen to retry.';
        }
      });
    }
  }

  function metricsText(metrics = {}) {
    return [
      ['First token', metrics.time_to_first_token_ms, ' ms'],
      ['Generation', metrics.total_latency_ms ?? metrics.response_duration_ms, ' ms'],
      ['Generated', metrics.generated_tokens, ' tokens'],
      ['Speed', metrics.tokens_per_second, ' tokens/s']
    ].filter(([, value]) => Number.isFinite(value))
      .map(([label, value, unit]) => label + ' ' + value + unit).join(' · ');
  }

  async function readStream(response, append) {
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let pending = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        const lines = (pending + (value || '')).split('\n');
        pending = done ? '' : lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.type === 'error') throw new Error(event.detail || 'Generation failed.');
          if (event.type === 'done') return event;
          if (event.type !== 'token' || typeof event.response !== 'string') throw new Error('Invalid stream event.');
          append(event.response);
        }
        if (done) throw new Error('Stream interrupted. The answer is incomplete.');
      }
    } finally {
      reader.cancel().catch(() => {});
    }
  }

  byId('welcome').addEventListener('click', event => {
    if (event.target.tagName !== 'BUTTON') return;
    question.value = event.target.textContent;
    question.focus();
  });

  byId('chat').addEventListener('submit', async event => {
    event.preventDefault();
    const payload = { question: question.value.trim(), model: model.value, mode: byId('mode').value, rag: rag.checked };
    if (send.disabled || !payload.question) return;
    const streaming = byId('stream').checked;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new DOMException('Timeout', 'TimeoutError')), 150000);
    stop.onclick = () => controller.abort();
    stop.hidden = false;
    refresh.disabled = send.hidden = question.readOnly = true;
    setEnabled(false);
    notice.textContent = '';
    progress.textContent = payload.rag ? 'Checking documentation…' : 'Generating…';
    byId('welcome').hidden = true;
    const turn = element('article');
    const answer = element('div', '', 'cp-message');
    const metrics = element('small', '', 'text-mono');
    const label = element('strong', 'Model answer · ' + payload.model + ' · ' + payload.mode +
      (payload.rag ? ' · RAG' : ' · Model only'));
    turn.append(element('strong', 'You'), element('div', payload.question, 'cp-message'),
      label, answer, metrics);
    history.append(turn);
    history.scrollTop = history.scrollHeight;
    const follow = () => history.scrollHeight - history.clientHeight - history.scrollTop < 60;
    try {
      const response = await request(streaming ? '/api/chat/stream' : '/api/chat', {
        method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      const result = streaming ? await readStream(response, token => {
        const scroll = follow();
        if (!answer.hasChildNodes()) progress.textContent = 'Receiving answer…';
        answer.append(token);
        if (scroll) history.scrollTop = history.scrollHeight;
      }) : await response.json();
      if (typeof result.response !== 'string' || !result.response.trim()) throw new Error('Empty answer. Try again.');
      const scroll = follow();
      renderAnswer(answer, result.response);
      if (result.truncated) {
        const warning = element('div', 'Token limit reached · Answer truncated. Check for incomplete commands before use.', 'cp-limit');
        warning.setAttribute('role', 'status');
        turn.insertBefore(warning, metrics);
      }
      metrics.textContent = metricsText(result.metrics);
      const noMatch = payload.rag && result.sources?.length === 0 && result.metrics?.generated_tokens === 0;
      if (payload.rag) {
        if (noMatch) {
          metrics.textContent = '';
          label.textContent = 'Knowledge base · No model answer';
        }
        showSources(turn, payload.question, result.sources);
      }
      if (scroll && streaming) history.scrollTop = history.scrollHeight;
      question.value = '';
      progress.textContent = result.truncated
        ? 'Answer truncated at the token limit. Ask a narrower question or request a shorter answer.'
        : noMatch ? 'No relevant documentation found.' : 'Answer ready. ' + hint;
    } catch (error) {
      metrics.textContent = answer.textContent ? 'Incomplete answer' : 'No answer';
      notice.textContent = errorMessage(controller.signal.reason || error);
      progress.textContent = 'Question retained for retry.';
      if (payload.rag && error.status === 503) {
        showIndex(null);
        notice.textContent = errorMessage(error) + ' RAG is off. Reconnect to retry or send in model-only mode.';
      } else if (!controller.signal.aborted) {
        health.dataset.online = 'false';
        health.textContent = 'Request failed';
      }
    } finally {
      clearTimeout(timeout);
      stop.hidden = true;
      refresh.disabled = send.hidden = question.readOnly = false;
      setEnabled(true);
      question.focus({ preventScroll: true });
    }
  });

  rag.addEventListener('change', () => {
    if (rag.checked) window.nixkubeAnalytics?.track('rag_enabled');
  });
  refresh.addEventListener('click', connect);
  connect();
})();
