// NixKube Production. No Google code or consent pings before opt-in.
(() => {
  'use strict';
  if (location.origin !== 'https://nixkube.com' || window.nixkubeAnalytics) return;

  const id = 'G-Z33CZE5G39';
  const key = 'nixkube-analytics-v1';
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  const allowed = new Set([
    'slo_calculated', 'subnet_calculated', 'command_copied', 'ai_copilot_opened',
    'rag_enabled', 'incident_analyzed', 'postmortem_downloaded', 'theme_changed'
  ]);
  // Only known static routes can become page locations. Never forward a query or fragment.
  const routes = new Set([
    '/', '/index.html', '/about.html', '/privacy.html', '/ai-infrastructure.html',
    '/ai-copilot.html', '/incident-analyzer.html', '/docs/', '/docs/index.html',
    '/docs/kubernetes.html',
    '/learn/kubernetes-architecture.html',
    '/docs/linux.html',
    '/guides/kubernetes-admission.html',
    '/guides/kubernetes-api-latency.html',
    '/guides/kubernetes-autoscaling-limits.html',
    '/guides/kubernetes-configmaps.html',
    '/guides/kubernetes-contexts.html',
    '/guides/kubernetes-cronjobs.html',
    '/guides/kubernetes-custom-resources.html',
    '/guides/kubernetes-daemonsets.html',
    '/guides/kubernetes-deployments.html',
    '/guides/kubernetes-disruption-budgets.html',
    '/guides/kubernetes-dns.html',
    '/guides/kubernetes-events.html',
    '/guides/kubernetes-evictions.html',
    '/guides/kubernetes-evidence.html',
    '/guides/kubernetes-field-ownership.html',
    '/guides/kubernetes-finalizers.html',
    '/guides/kubernetes-hpa.html',
    '/guides/kubernetes-image-pull.html',
    '/guides/kubernetes-ingress.html',
    '/guides/kubernetes-init-containers.html',
    '/guides/kubernetes-jobs.html',
    '/guides/kubernetes-labels.html',
    '/guides/kubernetes-leader-election.html',
    '/guides/kubernetes-logs.html',
    '/guides/kubernetes-namespaces.html',
    '/guides/kubernetes-network-policy.html',
    '/guides/kubernetes-nodes.html',
    '/guides/kubernetes-pending.html',
    '/guides/kubernetes-pod-status.html',
    '/guides/kubernetes-priority.html',
    '/guides/kubernetes-probes.html',
    '/guides/kubernetes-pvc-pending.html',
    '/guides/kubernetes-quota.html',
    '/guides/kubernetes-rbac.html',
    '/guides/kubernetes-resource-qos.html',
    '/guides/kubernetes-resources.html',
    '/guides/kubernetes-rollout-deadlock.html',
    '/guides/kubernetes-rollout-history.html',
    '/guides/kubernetes-rollouts.html',
    '/guides/kubernetes-secret-references.html',
    '/guides/kubernetes-service-endpoints.html',
    '/guides/kubernetes-services.html',
    '/guides/kubernetes-statefulsets.html',
    '/guides/kubernetes-storage-topology.html',
    '/guides/kubernetes-taints.html',
    '/guides/kubernetes-termination.html',
    '/guides/kubernetes-topology-spread.html',
    '/guides/kubernetes-volume-attachment.html',
    '/guides/kubernetes-volumes.html',
    '/guides/linux-archives.html',
    '/guides/linux-boot-time.html',
    '/guides/linux-cpu-quota.html',
    '/guides/linux-cpu-saturation.html',
    '/guides/linux-cron.html',
    '/guides/linux-deleted-files.html',
    '/guides/linux-disk-latency.html',
    '/guides/linux-disk-space.html',
    '/guides/linux-dns-resolution.html',
    '/guides/linux-file-limits.html',
    '/guides/linux-find-files.html',
    '/guides/linux-grep.html',
    '/guides/linux-identity.html',
    '/guides/linux-io-limits.html',
    '/guides/linux-journal.html',
    '/guides/linux-list-files.html',
    '/guides/linux-listen-backlog.html',
    '/guides/linux-listening-ports.html',
    '/guides/linux-log-rotation.html',
    '/guides/linux-lvm.html',
    '/guides/linux-memory-basics.html',
    '/guides/linux-memory-events.html',
    '/guides/linux-memory-growth.html',
    '/guides/linux-memory-maps.html',
    '/guides/linux-mount-propagation.html',
    '/guides/linux-mounts.html',
    '/guides/linux-namespaces.html',
    '/guides/linux-network-basics.html',
    '/guides/linux-numa.html',
    '/guides/linux-package-history.html',
    '/guides/linux-packages.html',
    '/guides/linux-paths.html',
    '/guides/linux-pipes.html',
    '/guides/linux-policy-routing.html',
    '/guides/linux-pressure-stalls.html',
    '/guides/linux-processes.html',
    '/guides/linux-read-files.html',
    '/guides/linux-scheduler-delay.html',
    '/guides/linux-services.html',
    '/guides/linux-shell-errors.html',
    '/guides/linux-socket-states.html',
    '/guides/linux-swap.html',
    '/guides/linux-systemd-dependencies.html',
    '/guides/linux-systemd-overrides.html',
    '/guides/linux-tcp-retransmits.html',
    '/guides/linux-time-sync.html',
    '/guides/linux-timers.html',
    '/guides/linux-writeback.html',
    '/guides/linux-zombies.html',
    '/guides/github-actions-pipeline.html', '/guides/kubernetes-crashloopbackoff.html',
    '/guides/linux-file-permissions.html', '/tools/cron-builder.html',
    '/cheatsheets/', '/cheatsheets/index.html', '/tools/rhel-cheatsheet.html',
    '/tools/kubectl-cheatsheet.html', '/tools/slo-calculator.html',
    '/tools/subnet-calculator.html', '/tools/yaml-validator.html'
  ]);
  const path = location.pathname;
  if (!routes.has(path)) return;
  const page = location.origin + path.replace(/index\.html$/, '');
  const disable = 'ga-disable-' + id;
  const denied = {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  };
  let started = false;
  let enabled = false;
  let expires = 0;

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved?.until > Date.now() && typeof saved.allow === 'boolean') return saved;
    } catch { /* Storage can be blocked. Default to no analytics. */ }
    return null;
  }

  function tag(...args) {
    try { window.gtag(...args); } catch { /* Analytics is optional. */ }
  }

  // Deliberately no parameter bag, DOM text, user IDs or form data.
  function track(name) {
    if (enabled && Date.now() < expires && allowed.has(name)) tag('event', name, { send_to: id });
  }
  window.nixkubeAnalytics = Object.freeze({ track });

  function enable() {
    enabled = true;
    window[disable] = false;
    if (started) {
      tag('consent', 'update', { ...denied, analytics_storage: 'granted' });
      return;
    }
    if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    tag('consent', 'default', denied);
    tag('consent', 'update', { ...denied, analytics_storage: 'granted' });
    tag('js', new Date());
    tag('config', id, {
      send_page_view: false,
      page_location: page,
      page_referrer: '',
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: lifetime / 1000,
      cookie_update: false
    });
    tag('event', 'page_view', { send_to: id, page_location: page, page_referrer: '' });
    if (path === '/ai-copilot.html') track('ai_copilot_opened');

    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    try { document.head.append(script); } catch { /* A blocker may prevent loading. */ }
  }

  function disableAnalytics(clearCookies) {
    enabled = false;
    window[disable] = true;
    if (started) tag('consent', 'update', denied);
    if (!clearCookies) return;
    try {
      for (const name of ['_ga', '_ga_' + id.slice(2)]) {
        for (const domain of ['', '; Domain=nixkube.com']) {
          document.cookie = name + '=; Max-Age=0; Path=/; Secure' + domain;
        }
      }
    } catch { /* Cookies may be disabled. */ }
  }

  const open = document.getElementById('analyticsSettings');
  const panel = document.createElement('section');
  panel.className = 'analytics-choice container';
  panel.setAttribute('aria-labelledby', 'analyticsTitle');
  const title = document.createElement('strong');
  title.id = 'analyticsTitle';
  const explanation = document.createElement('p');
  explanation.append('Allow Google Analytics cookies to measure page visits and tool use? Both choices keep the site working. ');
  const policy = document.createElement('a');
  policy.href = '/privacy.html';
  policy.textContent = 'Privacy policy';
  explanation.append(policy);
  const actions = document.createElement('div');
  panel.append(title, explanation, actions);
  panel.hidden = true;
  document.querySelector('.site-header').after(panel);

  function show() {
    title.textContent = enabled ? 'Analytics is on' : 'Optional analytics is off';
    panel.hidden = false;
  }

  let expiryTimer;
  function apply(choice) {
    clearTimeout(expiryTimer);
    expires = choice?.until || 0;
    if (choice?.allow) enable();
    else disableAnalytics(started || choice?.allow === false);
    panel.hidden = Boolean(choice);
    if (!choice) show();
    if (choice) {
      // Browser timers cannot represent a full 180 days in one interval.
      const check = () => {
        const left = expires - Date.now();
        if (left <= 0) apply(null);
        else expiryTimer = setTimeout(check, Math.min(left, 86400000));
      };
      check();
    }
  }

  for (const allow of [false, true]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button button-secondary';
    button.textContent = allow ? 'Allow analytics' : 'Decline analytics';
    button.onclick = () => {
      const choice = { allow, until: Date.now() + lifetime };
      try { localStorage.setItem(key, JSON.stringify(choice)); } catch { /* This page only. */ }
      const fromSettings = panel.dataset.reopened === 'true';
      apply(choice);
      if (fromSettings) open.focus();
      else {
        const main = document.querySelector('main');
        main.tabIndex = -1;
        main.focus({ preventScroll: true });
      }
    };
    actions.append(button);
  }
  open.hidden = false;
  open.onclick = () => {
    panel.dataset.reopened = 'true';
    show();
    panel.scrollIntoView({ block: 'center' });
    actions.firstElementChild.focus({ preventScroll: true });
  };
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(readChoice());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) apply(readChoice());
  });
  apply(readChoice());
})();
