(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const form = get('incidentForm');
  const fields = get('inputs');
  const output = get('output');
  const results = get('results');
  const state = get('state');
  const problem = get('problem');
  const connection = get('connection');
  const cancel = get('cancel');
  const example = get('example');
  const inputs = ['description', 'infra', 'service', 'environment', 'logs'].map(get);
  const samples = {
    oom: ['Checkout pods restarted repeatedly after a traffic spike. Some requests timed out.', 'Kubernetes', 'checkout-api',
      'Last State: Terminated\nReason: OOMKilled\nExit Code: 137\nRestart Count: 6\nMemory limit: 256Mi'],
    disk: ['The upload service cannot save files. Writes began failing at 09:10 UTC.', 'Linux', 'uploads',
      'write /var/data/upload: No space left on device\n/dev/vdb1 40G 40G 0 100% /var/data'],
    cpu: ['Worker latency increased after a batch import. CPU usage stayed above 95% for ten minutes.', 'Linux', 'batch-worker',
      'load average: 12.3, 10.7, 7.4\nvCPUs: 4\nCPU: 95% user, 4% system, 1% idle\nworker process: 382% CPU'],
    dns: ['The API cannot resolve the inventory service. Requests by IP still succeed.', 'DNS', 'orders-api',
      'lookup inventory.example.test: temporary failure in name resolution\nresolver: 192.0.2.53 status: SERVFAIL'],
    nginx: ['NGINX started returning 502 errors for checkout requests immediately after a deployment.', 'NGINX', 'gateway',
      'connect() failed (111: Connection refused) while connecting to upstream\nupstream: http://192.0.2.10:8080/checkout\nstatus=502']
  };

  if (!['http://127.0.0.1:8000', 'http://localhost:8000'].includes(location.origin)) {
    connection.textContent = 'Local development only';
    state.textContent = 'Inference disabled';
    return;
  }

  get('localOnly').hidden = true;

  const api = 'http://127.0.0.1:8001';
  const options = { redirect: 'error', credentials: 'omit', cache: 'no-store' };
  fields.disabled = false;
  fetch(api + '/health', { ...options, signal: AbortSignal.timeout(5000) })
    .then(response => {
      if (!response.ok) throw new Error();
      connection.textContent = 'Local backend online';
    })
    .catch(() => { connection.textContent = 'Check backend on port 8001'; });

  function clearResult() {
    results.replaceChildren();
    get('empty').hidden = false;
    get('phase').textContent = 'Awaiting input';
    problem.textContent = '';
    state.textContent = '* Required fields';
  }

  let edited = false;
  let selected = '';
  example.onchange = () => {
    if (!example.value) {
      selected = '';
      return;
    }
    if (edited && inputs.some(input => input.value) && !confirm('Replace the current incident with a synthetic example?')) {
      example.value = selected;
      return;
    }
    selected = example.value;
    const [description, infra, service, logs] = samples[selected];
    const values = [description, infra, service, 'staging', logs];
    inputs.forEach((field, i) => {
      field.value = values[i];
      field.setCustomValidity('');
    });
    edited = false;
    clearResult();
  };
  for (const field of inputs) {
    field.oninput = () => {
      field.setCustomValidity('');
      edited = true;
      example.value = selected = '';
      clearResult();
    };
  }
  form.onreset = () => {
    edited = false;
    selected = '';
    inputs.forEach(field => field.setCustomValidity(''));
    clearResult();
  };

  // All model, log and source strings stay in text nodes.
  function node(tag, text = '', css = '') {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = css;
    return el;
  }

  function list(items, ordered = false) {
    if (!items?.length) return node('p', 'None reported.', 'ia-muted');
    const el = node(ordered ? 'ol' : 'ul');
    for (const item of items) el.append(node('li', item));
    return el;
  }

  function diagnostic(item) {
    const box = node('div', '', 'ia-card');
    const copy = node('button', 'Copy command', 'ia-link');
    copy.type = 'button';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(item.command);
        window.nixkubeAnalytics?.track('command_copied');
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Select and copy manually';
      }
    };
    const pre = node('pre');
    pre.append(node('code', item.command));
    box.append(node('p', item.purpose), pre, copy);
    return box;
  }

  function report(markdown) {
    const box = node('details', '', 'ia-card');
    const download = node('button', 'Download Markdown', 'button button-secondary');
    download.type = 'button';
    download.onclick = () => {
      const link = node('a');
      link.href = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
      link.download = 'incident-postmortem-' + new Date().toISOString().slice(0, 10) + '.md';
      link.click();
      window.nixkubeAnalytics?.track('postmortem_downloaded');
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    };
    box.open = true;
    box.append(node('summary', 'Postmortem draft'), node('p', 'Review for accuracy and sensitive information before sharing.'),
      download, node('pre', markdown, 'ia-report'));
    return box;
  }

  function render(data, markdown) {
    if (!data?.incident_summary || !data.metrics) throw new Error('Incomplete analysis. Try again.');
    const content = document.createDocumentFragment();
    function section(title, ...children) {
      const block = node('section');
      block.append(node('h3', title), ...children);
      content.append(block);
    }
    if (markdown) content.append(report(markdown));
    section('Incident summary', node('strong', data.failure_category), node('p', data.incident_summary));
    const metrics = node('dl', '', 'ia-metrics');
    const m = data.metrics;
    for (const [name, value, unit] of [
      ['Retrieval', m.retrieval_duration_ms, ' ms'], ['Inference', m.inference_duration_ms, ' ms'],
      ['Total', m.total_duration_ms, ' ms'], ['Chunks', m.retrieved_chunks, ''],
      ['Tokens', m.generated_tokens, ''], ['Throughput', m.tokens_per_second, ' tok/s']
    ]) {
      if (!Number.isFinite(value)) continue;
      const pair = node('div');
      pair.append(node('dt', name), node('dd', value.toLocaleString('en-US', { maximumFractionDigits: 2 }) + unit));
      metrics.append(pair);
    }
    content.append(metrics);
    section('Observed evidence', list(data.observed_evidence));
    section('Potential impact', list(data.potential_impact));
    function cards(title, items, build) {
      section(title, ...(items?.length ? items.map(build) : [node('p', 'None reported.', 'ia-muted')]));
    }
    cards('Root cause hypotheses', [...(data.root_cause_hypotheses || [])].sort((a,b) => a.rank - b.rank), h => {
      const card = node('div', '', 'ia-card');
      card.append(node('strong', 'Rank ' + h.rank + ' · Model confidence ' + Math.round(h.confidence * 100) + '%'),
        node('p', h.hypothesis), node('b', 'Supporting evidence'), list(h.supporting_evidence),
        node('b', 'Contrary evidence'), list(h.disconfirming_evidence));
      return card;
    });
    section('Suggested diagnostics', node('p', 'Verify each command before use. Copying never runs it.', 'ia-warning'),
      ...(data.read_only_diagnostic_commands?.length ? data.read_only_diagnostic_commands.map(diagnostic) : [list([])]));
    cards('Suggested remediation', data.suggested_remediation, item => {
      const card = node('div', '', 'ia-card');
      card.append(node('p', item.action), node('b', 'Risks to review', 'ia-risk'), list(item.risks));
      return card;
    });
    section('Validation steps', list(data.validation_steps, true));
    section('Missing information', list(data.missing_information));
    cards('Retrieved documentation', data.retrieved_sources, ref => {
      const card = node('div', '', 'ia-card');
      card.append(node('b', ref.title || ref.source),
        node('p', ref.source + ' · Chunk ' + ref.chunk + ' · Similarity ' + ref.score.toFixed(4), 'text-mono'));
      return card;
    });
    results.replaceChildren(content);
    get('empty').hidden = true;
    get('phase').textContent = 'AI draft · Review required';
  }

  form.onsubmit = async event => {
    event.preventDefault();
    if (fields.disabled) return;
    const [description, infra, service, environment, logs] = inputs.map(input => input.value.trim());
    for (const field of inputs.slice(0, 2)) {
      if (field.value.trim().length < field.minLength) {
        field.setCustomValidity('Enter at least ' + field.minLength + ' characters excluding outer spaces.');
        field.reportValidity();
        return;
      }
    }
    const payload = {
      incident_description: description, infrastructure_type: infra, service: service || null,
      environment: environment ? { name: environment } : {}, sanitized_logs: logs || null
    };
    const draft = event.submitter?.value === 'postmortem';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('timeout'), 150000);
    cancel.onclick = () => controller.abort('cancel');
    fields.disabled = true;
    cancel.hidden = false;
    problem.textContent = '';
    output.setAttribute('aria-busy', 'true');
    state.textContent = draft ? 'Drafting postmortem…' : 'Analyzing incident…';
    get('phase').textContent = state.textContent;
    try {
      const response = await fetch(api + '/api/incidents/' + (draft ? 'postmortem' : 'analyze'), {
        ...options, method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!response.ok) {
        if (response.status === 422) throw new Error('Check required fields and input lengths, then retry.');
        throw new Error('Incident request failed (HTTP ' + response.status + '). Check the local backend and Ollama, then retry.');
      }
      const data = await response.json();
      if (draft && !data.postmortem_markdown?.trim()) throw new Error('No Markdown returned. Try again.');
      render(draft ? data.analysis : data, draft ? data.postmortem_markdown : null);
      if (!draft) window.nixkubeAnalytics?.track('incident_analyzed');
      connection.textContent = 'Local backend online';
      state.textContent = draft ? 'Postmortem ready.' : 'Analysis ready.';
      get('resultTitle').focus();
    } catch (error) {
      const reason = controller.signal.reason;
      state.textContent = reason === 'cancel' ? 'Request cancelled.' : 'Request failed.';
      get('phase').textContent = results.childElementCount ? 'Previous result' : 'Awaiting input';
      if (reason === 'timeout') problem.textContent = 'Request timed out. Try a shorter log excerpt.';
      else if (!reason && error instanceof TypeError) {
        connection.textContent = 'Connection failed';
        problem.textContent = 'Check the backend on localhost port 8001 and retry.';
      } else if (!reason) problem.textContent = error instanceof SyntaxError ? 'Invalid backend response.' : error.message;
    } finally {
      clearTimeout(timer);
      output.setAttribute('aria-busy', 'false');
      fields.disabled = false;
      cancel.hidden = true;
    }
  };
})();
