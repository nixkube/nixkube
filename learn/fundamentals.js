(() => {
  const { grid, hardware, slab } = architectureArt;
  const el = id => document.getElementById(id);
  const map = el('cluster');
  const picker = el('chapter-menu');
  const reduce = journey.reduced;

  // A scene names the components in focus, independent paths, and a plain-language caption.
  const scene = (focus, paths, caption) => ({focus: focus.split(' '), paths: paths.split(' '), caption});
  const lessons = [
    ['Cluster', 'What is Kubernetes?',
      'Kubernetes coordinates containers across a group of machines. This is called container orchestration.',
      'You describe what should run. Kubernetes places the work, connects it to a network and keeps checking its health.',
      'A standalone container can serve a web page. A cluster can also replace lost copies and scale across machines.',
      'We want three copies of the NGINX web server. A Deployment describes that goal. Each copy runs in a Pod.',
      scene('all', 'submit store nodeWatch request deliver', 'One cluster · three NGINX replicas')],
    ['Cluster', 'Two layers, one cluster',
      'The control plane decides and manages cluster state. The data plane runs workloads and carries application traffic.',
      'Worker nodes supply CPU, memory and networking. Their agents also exchange management messages with the API Server.',
      'A decision to run three copies needs machines to act on it. Those machines also need a way to report what actually started.',
      'Follow the solid management line for a change and the dashed application line for a web request.',
      scene('api workers client service pods', 'nodeWatch nodeReport request deliver', 'A desired state and a running application')],
    ['Management', 'Who asks for a change?',
      'kubectl is a command-line client. A CI/CD pipeline or another Kubernetes client can submit the same request.',
      'The client sends a resource definition to the Kubernetes API Server.',
      'People and automation share one interface for describing the application.',
      'Our request describes an NGINX Deployment with three replicas. It leaves the choice of machines to Kubernetes.',
      scene('cli api', 'submit', 'kubectl → API Server · request three replicas')],
    ['Control plane', 'API Server',
      'The API Server is the front door for managing Kubernetes resources.',
      'It checks your identity and permissions. Admission rules can adjust or reject a write before the object is saved.',
      'Controllers and node agents use this same API to observe resources and report changes.',
      'An accepted Deployment records the goal of three replicas. The web servers may still be starting.',
      scene('api', 'submit store', 'Authenticate → authorize → admit a write')],
    ['Control plane', 'etcd',
      'etcd is a distributed key-value database. Think of it as the cluster’s memory.',
      'The API Server persists Kubernetes resource state in etcd. Other components use the API to read and update it.',
      'Protected, tested snapshots help recover cluster state after a disaster. Application files need their own backups.',
      'The stored Deployment says three NGINX replicas. It does not contain the website’s files.',
      scene('db api', 'store', 'API Server → etcd · save resource state')],
    ['Control plane', 'Controller Manager',
      'The Controller Manager runs loops that compare the desired state with what exists.',
      'A Deployment controller manages a ReplicaSet. Its controller requests Pod objects through the API. Other controllers track nodes and Jobs.',
      'Each loop responds to changes independently and can try again as conditions change.',
      'If only two active Pods remain, the ReplicaSet controller requests one more to reach three.',
      scene('ctrl api', 'control store', 'Desired 3 · observed 2 · request 1 Pod')],
    ['Control plane', 'Scheduler',
      'The scheduler chooses a worker for a Pod that has no assigned node.',
      'It checks resource requests, available capacity and placement rules, then records the assignment through the API Server.',
      'A suitable placement gives the Pod room to run. The worker starts the containers.',
      'One possible placement is a Pod on each of workers A, B and C. Spreading copies is not guaranteed without placement rules.',
      scene('sched api', 'bind', 'Scheduler → API Server · record worker A'),
      scene('cloud api', 'cloudLink', 'Optional Cloud Controller Manager · integrates cloud services')],
    ['Data plane', 'Inside a worker node',
      'A worker node is a machine that runs application Pods. It can be a virtual machine or a physical server.',
      'Each worker has a node agent, a container runtime and networking. Zoom in on worker A to see them.',
      'The cluster can run copies on different machines so one machine does not need to handle every request.',
      'Worker A hosts one NGINX Pod. Workers B and C host the other two.',
      scene('workers pods', '', 'Three workers · focus on worker A'),
      scene('agent runtime cni proxy', '', 'Worker A · agents and networking')],
    ['Data plane', 'Kubelet',
      'The kubelet is the Kubernetes agent on a node.',
      'It watches the API for Pods assigned to this node, asks the runtime to run their containers and reports status to the API Server.',
      'A placement decision becomes running work. Status tells the rest of the cluster what happened.',
      'Worker A sees its NGINX assignment. Its kubelet reports when the Pod becomes ready.',
      scene('agent api', 'watch report', 'API watch ↓ · Pod status ↑')],
    ['Data plane', 'Container runtime',
      'A runtime such as containerd or CRI-O manages container processes on a worker.',
      'The kubelet uses the Container Runtime Interface (CRI) to request images, prepare a Pod sandbox and start or stop containers.',
      'A common interface lets Kubernetes work with different runtimes.',
      'The runtime pulls the NGINX image if needed and starts the web server in the prepared Pod.',
      scene('runtime agent pods', 'cri start', 'Kubelet → CRI → container runtime')],
    ['Data plane', 'Pods and containers',
      'A Pod is the smallest deployable unit in Kubernetes. It contains one or more containers on the same node.',
      'Containers in one Pod share a network namespace, including an IP address. They can share volumes when configured.',
      'Closely related containers can communicate on localhost and move together when the Pod is replaced.',
      'Each of our three Pods runs NGINX. An optional logging sidecar could share a log volume with it.',
      scene('pods runtime', 'start', '3 Pods · 1 NGINX container per Pod')],
    ['Deployment lifecycle', 'Pod networking with CNI',
      'Container Network Interface (CNI) plugins help connect Pods to the cluster network.',
      'During sandbox setup the runtime invokes networking plugins. They configure interfaces and arrange Pod IP allocation.',
      'Pods on different workers can communicate subject to network policy. The kubelet does not ask kube-proxy to create containers.',
      'Follow one Deployment below. These are snapshots of independent control loops, not a chain of direct calls.',
      scene('cni runtime pods', 'network', 'Container runtime → CNI · configure Pod networking'),
      scene('cli api db', 'submit store', 'Deployment accepted · desired replicas = 3'),
      scene('ctrl api', 'control', 'Controllers request a ReplicaSet and three Pods'),
      scene('sched api', 'bind', 'Scheduler records each placement via the API'),
      scene('api agent runtime cni', 'watch cri network', 'Kubelet observes assignment · runtime prepares networking'),
      scene('runtime pods agent api', 'start report', 'NGINX starts · kubelets report status')],
    ['Data plane', 'Services and kube-proxy',
      'A Service gives a changing set of Pods a stable logical network endpoint.',
      'kube-proxy watches Services and EndpointSlices through the API and configures forwarding rules. Another implementation, such as an eBPF data plane, can replace it.',
      'Callers keep using the same address when backend Pod addresses change.',
      'A separate Service named nginx selects our three Pods. The dashed outline marks a virtual endpoint, not a dedicated proxy process.',
      scene('proxy api service', 'proxyWatch', 'Service rules · API watch on each worker')],
    ['Application path', 'Where does a request go?',
      'A client sends a request to a Service address. Forwarding rules direct it to an eligible backend Pod.',
      'ClusterIP provides an internal address. NodePort exposes a port on nodes. LoadBalancer requests a load balancer from a supported provider.',
      'Ordinary application traffic does not pass through the API Server. The control plane updates the configuration that makes forwarding possible.',
      'A client inside the cluster uses the nginx Service IP. One ready NGINX Pod answers.',
      scene('service client', 'request', 'Client → logical Service address'),
      scene('client service pods', 'request deliver', 'Service forwarding → one ready NGINX Pod')],
    ['DNS path', 'Finding nginx by name',
      'CoreDNS is a cluster add-on that typically runs as Pods on worker nodes.',
      'It watches Kubernetes resources through the API. A client asks cluster DNS for a Service name and receives an address for a regular ClusterIP Service.',
      'Applications can use stable names. DNS resolves the name, while the Service implementation handles forwarding.',
      'Before opening a connection, a Pod in the same namespace looks up nginx. The reply contains the Service IP.',
      scene('dns client', 'query', 'DNS query → What is the address of nginx?'),
      scene('dns client', 'answer', 'DNS reply → nginx Service IP'),
      scene('client service pods', 'request deliver', 'Then HTTP → Service → ready Pod')],
    ['Recovery', 'Self-healing',
      'Kubernetes can restart failed containers or replace lost Pods, depending on workload configuration.',
      'A kubelet follows the restart policy. If a node fails, eviction can take time. Controllers request replacements and the scheduler looks for space.',
      'Recovery needs healthy capacity. A restart cannot repair a faulty image or restore lost application data.',
      'If worker C fails and its Pod is evicted, two copies remain. With enough room, another worker can run a replacement.',
      scene('workers pods', 'fault', 'Worker C offline · one replica lost'),
      scene('ctrl sched api pods', 'control bind', 'After eviction · request and place a replacement'),
      scene('workers pods', 'restore', 'Worker B hosts a replacement · 3 ready again')],
    ['Capacity', 'Scaling with demand',
      'A Horizontal Pod Autoscaler (HPA) adjusts the desired number of replicas using measured load.',
      'With metrics and targets configured, the HPA can raise the replica count. A configured node autoscaler can add capacity for unschedulable Pods.',
      'More Pods can serve more requests when the cluster has resources to run them.',
      'As CPU demand rises, the HPA changes the target from three to five. The Deployment controllers work toward five ready Pods.',
      scene('client service pods', 'request deliver', 'Load rises · 3 replicas'),
      scene('ctrl api', 'control', 'HPA updates the target through the API · 3 → 5'),
      scene('workers pods', 'grow', 'Capacity available · 5 NGINX replicas')],
    ['Production', 'Planning for failure',
      'A highly available cluster spreads control-plane instances and workers across failure domains.',
      'A typical design uses three control-plane nodes and an etcd quorum. An optional Cloud Controller Manager integrates provider resources such as load balancers.',
      'Redundancy keeps management available during failures. Persistent volumes can outlive Pods with storage supplied through a CSI driver.',
      'Back at our three-replica baseline, spread NGINX across workers. If the site needs durable content, plan a suitable volume and backups.',
      scene('cloud api db workers', 'cloudLink', 'High availability · multiple control-plane instances'),
      scene('workers pods storage', 'mount', 'Optional storage · CSI driver and persistent volume')],
    ['Complete cluster', 'Follow both paths',
      'The control plane manages desired state. The data plane runs the containers and carries application traffic.',
      'kubectl submits the Deployment to the API Server. Controllers, the scheduler and kubelets exchange resource updates through that API.',
      'A web request takes a different route. After DNS lookup, Service forwarding sends the request to a ready backend.',
      'Three NGINX Pods, one Service name. To change the number of copies, use the API. To read the website, use the Service.',
      scene('all', 'submit store control bind cloudLink watch report proxyWatch cri network start request deliver query answer', 'One cluster · separate management, DNS and HTTP paths')]
  ];

  const nodes = {
    cli: [52,127,'kubectl','cli','blue'],
    api: [173,127,'API Server','api','blue'],
    db: [289,127,'etcd','db','blue'],
    ctrl: [404,127,'Controller|Manager','ctrl','blue'],
    sched: [519,127,'Scheduler','sched','blue'],
    cloud: [640,127,'Cloud Controller|Manager (opt.)','cloud','blue'],
    agent: [173,323,'Kubelet','agent','green'],
    runtime: [307,323,'Container|runtime','runtime','green'],
    cni: [433,323,'CNI','cni','green'],
    proxy: [551,323,'kube-proxy|or equivalent','proxy','green'],
    others: [661,323,'B + C','b','green'],
    client: [52,444,'Client','client','green'],
    service: [193,444,'Service IP','vip','green'],
    pods: [403,444,'NGINX Pods','pod','green'],
    dns: [622,444,'CoreDNS|add-on Pod','dns','purple'],
    storage: [620,444,'CSI volume','db','local']
  };
  const workers = [209,406,604];
  // Endpoints are independent of lesson order. Only the API server accesses etcd.
  const links = {
    submit: ['blue','M91 125H130'],
    store: ['blue','M211 125H250'],
    control: ['blue','M404 94V83H193V96'],
    bind: ['blue','M519 94V73H173V89'],
    cloudLink: ['blue','M640 94V65H153V96'],
    nodeWatch: ['blue','M140 132H116V322H166'],
    nodeReport: ['blue','M167 336H105V144H140'],
    watch: ['blue','M140 132H116V322H135'],
    report: ['blue','M135 336H105V144H140'],
    proxyWatch: ['blue','M213 143H229V202H700V277H551V289'],
    cri: ['local','M213 321H266'],
    network: ['local','M347 321H393'],
    start: ['local','M350 340Q384 361 403 407'],
    request: ['green','M89 444H145'],
    deliver: ['green','M239 444H322'],
    query: ['purple','M81 462H88V515H572V447H581'],
    answer: ['purple','M663 445H690V530H14V459H22'],
    fault: ['orange','M604 383V400H469V414'],
    restore: ['orange','M406 383V409'],
    grow: ['green','M406 383V407'],
    mount: ['local','M498 444H578']
  };
  const color = kind => 'var(--'+kind+')';
  const label = (text,x,y,cls='') => '<text class="'+cls+'" x="'+x+'" y="'+y+'">'+text+'</text>';
  function machine(id, [x,y,title,key,kind]) {
    const ink = color(kind);
    let icon = hardware(key,ink);
    if (id==='service') icon = '<ellipse rx="87" ry="54" stroke="var(--green)" stroke-width="4" stroke-dasharray="10 7" fill="var(--glass)"/>'+slab(47,10,0,ink,true);
    if (id==='pods') icon = [-2,-1,0,1,2].map(i =>
      '<g class="replica" transform="translate('+i*87+' 0)"><g class="cube">'+slab(36,32,-16,'currentColor',true)+'</g></g>').join('');
    return `<g transform="translate(${x} ${y})" data-part="${id}" data-unit="${id}" data-label="${title.replace('|',' ')}" aria-label="${title.replace('|',' ')}">
      <rect x="-49" y="-40" width="98" height="94" fill="transparent"/><g class="unit-body">
      <g class="zoom"><ellipse rx="45" ry="31" class="halo" fill="${ink}"/>
        <g transform="scale(.51)">${icon}</g></g>
      ${title.split('|').map((line,i)=>label(line,0,43+i*19,id==='cloud'?'cloud-name':i?'minor':'')).join('')}</g></g>`;
  }
  function layer(y,height,kind,title,subtitle) {
    return `<g class="boundary ${kind}" transform="translate(103 ${y})" style="color:${color(kind)}">
      <rect width="608" height="${height}" rx="17" fill="currentColor" fill-opacity=".055" stroke="currentColor" stroke-width="2"/>
      <g text-anchor="start">${label(title,23,28,'plane-name')}${label(subtitle,23,50,'plane-purpose')}</g></g>`;
  }
  const palette = ['blue','green','purple','local','orange'];
  map.innerHTML = `<title id="scene-title"></title><desc id="scene-desc"></desc>` + grid('fabric') +
    '<g class="lens" text-anchor="middle">' +
    layer(5,192,'blue','CONTROL PLANE','Decides and manages cluster state') +
    layer(211,327,'green','DATA PLANE — Worker Nodes &amp; Application Workloads','Runs workloads and carries application traffic') +
    '<defs>'+palette.map(k=>`<marker id="tip-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${color(k)}"/></marker>`).join('')+'</defs>' +
    Object.entries(links).map(([name,[kind,d]]) =>
      `<g class="route ${kind}" data-path="${name}" stroke="${color(kind)}" fill="none">
        <path d="${d}" stroke-width="3" marker-end="url(#tip-${kind})"/>
        <path d="${d}" class="pulse" stroke-linecap="round" stroke-dasharray="4 80" stroke-width="6"/></g>`).join('') +
    Object.entries(nodes).map(([id,values])=>machine(id,values)).join('') +
    '<g data-part="workers">'+workers.map((x,i)=>machine('worker'+i,[x,323,'Worker '+ 'ABC'[i],'a','green'])).join('')+'</g>'+
    label('WORKER A',238,285,'worker-tag')+label('× 3',650,44,'ha-tag')+'</g>';

  const sections = lessons.map(([topic,title,what,how,why,example,...frames],i) => {
    const number = String(i+1).padStart(2,'0');
    picker.add(new Option(number+' · '+title,i));
    const section = document.createElement('section');
    section.className = 'chapter';
    section.id = 'fundamentals-'+(i+1);
    section.tabIndex = -1;
    section.setAttribute('aria-labelledby','lesson-'+i);
    section.innerHTML = `<div><span class="map-kicker">${number} / ${topic}</span>
      <h2 id="lesson-${i}">${title}</h2>
      <p>${what}</p><p><strong>How it works</strong> ${how}</p><p><strong>Why it matters</strong> ${why}</p>
      <div class="lesson"><b>NGINX · 3 replicas</b>${example}</div>
      ${frames.length>1?'<div class="frames" role="group" aria-label="Scene steps">'+frames.map((frame,n)=>
        `<button type="button" aria-label="Step ${n+1}: ${frame.caption}" title="${frame.caption}">${n+1}</button>`).join('')+'</div>':''}
      </div>`;
    if (frames.length>1) {
      const prompt = document.createElement('span');
      prompt.className = 'frame-prompt';
      prompt.textContent = i===11 ? 'Trace the Deployment · select a step' : 'Select a step to pause here';
      section.querySelector('.frames').before(prompt);
    }
    section.querySelectorAll('button').forEach((button,n) => {
      button.onclick = () => {
        setPaused(true);
        if (i!==current) go(i);
        paint(n);
      };
    });
    el('lessons').append(section);
    return section;
  });
  const parts = [...map.querySelectorAll(':scope > g > [data-part]')];
  const paths = [...map.querySelectorAll('[data-path]')];
  const engine=architectureInspector(map,false);
  const ends={
    submit:'cli api',store:'api db',control:'ctrl api',bind:'sched api',cloudLink:'cloud api',
    nodeWatch:'api worker0',nodeReport:'worker0 api',watch:'api agent',report:'agent api',
    proxyWatch:'api proxy',cri:'agent runtime',network:'runtime cni',start:'runtime pods',
    request:'client service',deliver:'service pods',query:'client dns',answer:'dns client',
    fault:'worker2 pods',restore:'worker1 pods',grow:'worker1 pods',mount:'pods storage'
  };
  paths.forEach(path=>path.dataset.ends=ends[path.dataset.path]);
  engine.bind();
  const workerParts = ['agent','runtime','proxy','cni','others'];
  let current = -1, phase = 0, paused = reduce.matches;
  const playback=journey.playback(engine,4200,()=>paint((phase+1)%(lessons[current].length-6)));
  function paint(n) {
    playback.stop();
    phase = n;
    const frames = lessons[current].slice(6);
    const {focus,paths:active,caption} = frames[n];
    const emphasis = focus[0];
    const wide = focus.includes('workers') || current<7;
    map.classList.toggle('inside', !wide);
    map.classList.toggle('enter-worker', current===7 && n===1);
    map.classList.toggle('traffic', current===13 || (current===14 && n===2));
    map.classList.toggle('replica-gap', current===5);
    map.classList.toggle('worker-zoom', current===7 && !n);
    map.querySelector('[data-part=worker2] text').textContent = current===15 ? 'C offline' : 'Worker C';
    map.querySelector('[data-part=worker1] text').textContent = active.includes('restore') ? 'B · 2 Pods' : 'Worker B';
    map.querySelector('[data-part=pods] text').textContent = active.includes('grow') ? '5 NGINX Pods' : 'NGINX Pods';
    map.classList.toggle('ha', current===17);
    map.classList.toggle('separated', current===1);
    map.classList.toggle('lost', active.includes('fault') || (current===15 && n===1));
    map.classList.toggle('replaced', active.includes('restore'));
    map.classList.toggle('scaled', active.includes('grow'));
    map.classList.toggle('volume', active.includes('mount'));
    for (const part of parts) {
      const id = part.dataset.part;
      const hidden = (wide && workerParts.includes(id)) || (!wide && id==='workers') ||
        (id==='storage' && !active.includes('mount')) || (id==='dns' && active.includes('mount'));
      part.classList.toggle('away',hidden);
      part.classList.toggle('dim', !focus.includes('all') && !focus.includes(id));
      part.classList.toggle('spot', focus.includes(id));
      part.classList.toggle('primary', focus.includes(id) && id===emphasis && id!=='workers');
    }
    paths.forEach(path=>{
      path.classList.toggle('live',active.includes(path.dataset.path));
      const unavailable=path.dataset.ends.split(' ').some(key=>map.querySelector('[data-unit="'+key+'"]').closest('.away'));
      path.classList.toggle('blocked',unavailable || (path.classList.contains('orange') && !active.includes(path.dataset.path)));
    });
    sections[current].querySelectorAll('.frames button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===n)));
    el('signal').textContent = frames.length>1 ? (n+1)+'/'+frames.length+' · '+caption : caption;
    el('scene-title').textContent = lessons[current][1];
    el('scene-desc').textContent = 'Control plane: decides and manages cluster state. Data plane: runs workloads and carries application traffic. '+caption+'. '+lessons[current][3];
    if (!paused && frames.length>1) playback.start();
  }

  function setPaused(value) {
    paused = value;
    engine.pause(value);
    el('motion').textContent = paused ? 'Play' : 'Pause';
    el('basic').classList.toggle('frozen', paused);
    if (current>=0) paint(phase);
  }
  const dialog = el('magnified');
  const atlas = map.parentElement;
  const pan = dialog.querySelector('.pan');
  let wasPaused;
  el('enlarge').onclick = () => {
    wasPaused = paused;
    setPaused(true);
    engine.clear();
    pan.append(map);
    dialog.append(engine.panel);
    dialog.showModal();
    const target = map.querySelector('.primary:not(.away)') || map.querySelector('.spot:not(.away)');
    const box = target?.getBoundingClientRect();
    const area = pan.getBoundingClientRect();
    pan.scrollLeft = box ? box.left-area.left+box.width/2-area.width/2 : 0;
    pan.scrollTop = box ? box.top-area.top+box.height/2-area.height/2 : 0;
    pan.focus({preventScroll:true});
  };
  el('close-map').onclick = () => dialog.close();
  dialog.onclose = () => {
    engine.clear();
    atlas.append(map);
    atlas.closest(".console").append(engine.panel);
    setPaused(wasPaused);
    el('enlarge').focus({preventScroll:true});
  };
  el('motion').onclick = () => setPaused(!paused);
  reduce.addEventListener('change',()=>setPaused(reduce.matches));

  el('again').onclick=()=>{engine.clear();setPaused(reduce.matches);paint(0);};
  el('restart').onclick=()=>{engine.clear();go(0);setPaused(reduce.matches);paint(0);};
  function show(i) {
    if (current===i) return;
    engine.clear();
    current = i;
    picker.value = String(i);
    el('progress').value = i+1;
    el('counter').textContent = String(i+1).padStart(2,'0')+' / '+sections.length;
    el('back-step').disabled = i===0;
    el('next-step').disabled = i===sections.length-1;
    paint(0);
  }
  function go(i) {
    if (!sections[i]) return;
    history.replaceState(null,'','#'+sections[i].id);
    window.dispatchEvent(new Event('chapterchange'));
    sections[i].scrollIntoView({block:'start',behavior:'instant'});
    show(i);
  }
  picker.onchange = () => go(Number(picker.value));
  el('back-step').onclick = () => go(current-1);
  el('next-step').onclick = () => go(current+1);
  document.addEventListener('keydown',event=>{
    if (dialog.open || event.altKey || event.metaKey || event.ctrlKey || event.target.closest('select,input,textarea')) return;
    if (event.key==='ArrowRight' || event.key==='ArrowLeft') {
      event.preventDefault();
      go(current+(event.key==='ArrowRight'?1:-1));
    }
  });
  const update=journey.scroll(sections,(i,p)=>{
    if(dialog.open) return;
    show(i);
    const frames=lessons[i].length-6;
    const next=journey.phase(p,frames);
    if(!paused && !engine.active && phase!==next) paint(next);
    engine.camera(p,1,.018);
  });
  function followLink() {
    const i = sections.findIndex(section=>'#'+section.id===location.hash);
    if (i>=0) go(i);
    else update();
  }
  addEventListener('hashchange',followLink);
  setPaused(paused);
  followLink();
})();
