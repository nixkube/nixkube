(() => {
  const el = id => document.getElementById(id);
  const chapters = [...document.querySelectorAll('.chapter')];
  const map = el('map'), modal = el('overview'), jump = el('jump');
  const colors = { control: 'var(--cyan)', local: 'var(--blue)', app: 'var(--amber)' };

  // Geometry is drawn in local coordinates so the same hardware works at every scale.
  function slab(w, h, y, accent, glass = false) {
    const d = w * .5;
    const lights = [0,1,2].map(i =>
      `<circle cx="${(w*.65-i*w*.14)}" cy="` + (h*.5+d*(.35+i*.14)) + `" r="` + w*.033 + `" fill="${accent}"/>`).join('');
    return `<g transform="translate(0 ${y})" stroke-linejoin="round" stroke="${accent}" stroke-width="1.3">
      <path d="M-${w} 0 L0 ${d} ${w} 0 v${h} L0 ${(d+h)} -${w} ${h}Z" fill="var(--glass)"/>
      <path d="M0 ${d} l-${w} -${d} v${h} l${w} ${d}Z" fill="${accent}" opacity=".28"/>
      <path d="M0 -${d} L${w} 0 0 ${d} -${w} 0Z" fill="var(--metal)"/>
      <path d="M0 -${d} L${w} 0 0 ${d} -${w} 0Z" fill="${accent}" opacity="${(glass ? .38 : .09)}"/>
      ${(glass ? '' : lights)}
</g>`;
  }

  function hardware(key, accent) {
    const disk = key === 'db' || key === 'registry';
    const tower = ['plane','api','a','b','c','failed'].includes(key);
    const crown = disk
      ? [0,-14,-28].map(y=>`<g transform="translate(0 ${y})" stroke="${accent}" stroke-width="2"><path d="M-30 -24v14a30 13 0 0 0 60 0v-14" fill="var(--metal)"/><ellipse cy="-24" rx="30" ry="13" fill="var(--glass)"/></g>`).join('')
      : tower ? slab(61,14,-17,accent)+slab(61,14,-37,accent)
      : slab(33,32,-48,accent,true);
    return `<g class="hardware"> <ellipse rx="79" ry="38" cy="19" fill="${accent}" opacity=".08"/>
      `+slab(65,14,3,accent)+crown+`</g>`;
  }

  function grid(id) {
    return `<defs><pattern id="${id}" width="90" height="45" patternUnits="userSpaceOnUse">
      <path d="M0 0L90 45M90 0L0 45" stroke="var(--grid)" fill="none"/>
      <circle cx="45" cy="22.5" r="1.8" fill="var(--wire)" opacity=".5"/></pattern></defs>
      <rect width="100%" height="100%" fill="url(#${id})"/>`;
  }

  function trace(d, kind, attrs='') {
    const color = colors[kind];
    const pattern = { control:'42 0', local:'2 8', app:'12 6' }[kind];
    return `<g fill="none" stroke="${color}" stroke-linecap="round" ${attrs}>
      <path d="${d}" stroke-width="3" stroke-dasharray="${pattern}" opacity=".64"/>
      <path class="pulse" d="${d}" stroke-width="5" stroke-dasharray="10 74"/></g>`;
  }

  const teal = colors.control;
  el('art').innerHTML = grid('sky') + `<g text-anchor="middle">
    <ellipse cx="390" cy="382" rx="370" ry="245" stroke="var(--wire)" stroke-dasharray="3 10" fill="none"/>
    <text class="micro" x="390" y="30">CONTROL PLANE</text>
    `+trace('M390 267L146 389M390 267L634 389M390 267V535','control')+
    trace('M20 535L390 720 760 535','app')+
    [[146,401],[390,525],[634,401]].map(([x,y],i)=>`<g transform="translate(`+x+' '+y+`)"><g class="appear" style="--delay:`+(i+1)*140+`ms">
      `+slab(106,22,26,'var(--wire)')+slab(106,22,-3,colors.local)+slab(106,13,-25,teal)+
      [-39,39].map(dx=>`<g transform="translate(${dx} 0)">`+slab(31,39,-65,colors.app,true)+`</g>`).join('')+`
      <text class="micro" y="128">WORKER 0${(i+1)}</text></g></g>`).join('')+`    <g transform="translate(390 242)"><g class="appear">
    `+slab(157,26,35,'var(--wire)')+slab(157,19,3,teal)+slab(157,9,-22,teal)+`
    <g class="float">`+slab(98,99,-134,teal,true)+`
    <g transform="translate(0 -134) scale(1 .5)" stroke="var(--text)" stroke-width="7" fill="none">
    <circle r="44"/><circle r="12"/>`+Array.from({length:7},(_,i)=>`<path transform="rotate(`+i*360/7+`)" d="M0 -12V-59"/>`).join('')+`</g>
    <path d="M-80 -72v66m12 -60V0m12 -60V6" stroke="var(--cyan)" stroke-width="5"/>
    </g></g></g></g>`;
  const components = {
    plane: ['Control plane','The API, storage and decision-making loops keep the cluster converging on the requested state.'],
    a: ['Worker A','A node with space for catalog-a. Its kubelet watches assignments and reports status.'],
    b: ['Worker B','Another machine can run a second replica, reducing the effect of losing one host.'],
    c: ['Worker C','Available capacity gives the scheduler more options during recovery.'],
    api: ['API server','The shared interface for Kubernetes objects. Watches deliver updates to clients, which submit changes back here.'],
    db: ['etcd','The API server persists cluster state in this consistent key-value store. Application data needs its own storage.'],
    ctrl: ['Controllers','Control loops watch objects and request changes through the API server.'],
    sched: ['Scheduler','Filters and ranks eligible nodes and submits a binding to the API server.'],
    cli: ['kubectl','Reads catalog.yaml and submits an API request using the selected context and credentials.'],
    auth: ['Authenticate','The API server establishes the caller’s identity from credentials such as a client certificate.'],
    allow: ['Authorize','An authorizer such as RBAC checks whether this identity can perform the requested operation in this namespace.'],
    admit: ['Admission','Admission plugins can mutate or reject a write before persistence. A policy might require a resource limit.'],
    deploy: ['Deployment','The Deployment controller creates or updates a ReplicaSet through the API to match the Pod template.'],
    rs: ['ReplicaSet','The ReplicaSet controller creates Pod objects through the API when the active count falls below the target.'],
    agent: ['kubelet','The node agent reconciles assigned Pod specs and reports container and Pod status.'],
    runtime: ['Runtime','A CRI implementation like containerd manages sandboxes, images and container processes.'],
    registry: ['Registry','Distributes image layers to the runtime when a pull is needed.'],
    cni: ['CNI plugin','Configures the Pod network interface and routing and usually delegates address allocation to IPAM.'],
    pod: ['catalog-a','A Pod groups containers on one node. Its network identity can change when it is replaced.'],
    side: ['Sidecar','An optional helper can call the app on localhost because both containers share the Pod network namespace.'],
    app: ['Application +','Inspect the process and filesystem inside this container.'],
    image: ['Image layers','The image supplies the read-only files used to start the application.'],
    process: ['App process','The catalog server listens on port 8080. Its exit ends this container instance.'],
    layer: ['Writable layer','Local writes disappear when this container is replaced. Use appropriate volumes for data that must persist.'],
    dns: ['CoreDNS','Watches the Kubernetes API to answer cluster DNS questions. A regular Service name resolves to its cluster IP.'],
    slices: ['Slice controller','Publishes endpoint addresses and conditions as EndpointSlice objects through the API.'],
    proxy: ['kube-proxy','Watches Services and EndpointSlices and configures packet handling. Some CNI implementations provide an alternative.'],
    client: ['Client','A caller opens a connection to a destination address after name resolution.'],
    vip: ['Service IP','A virtual destination. Node forwarding rules translate it to a backend address.'],
    lb: ['Load balancer','Accepts incoming connections and distributes them to healthy targets.'],
    ingress: ['Ingress proxy','Matches HTTP hosts and paths and forwards to the selected backend. The proxy implements rules configured by a controller.'],
    failed: ['A offline','The node stops reporting health. Eviction timing depends on node conditions and Pod tolerations.'],
    fresh: ['New Pod','A replacement is a new object. After binding, the new node’s kubelet runs it.'],
    old: ['v1 · zone A','An existing replica can continue serving during the rollout.'],
    second: ['v1 · zone B','A second failure zone limits the effect of a single zone outage.'],
    surge: ['v2 · zone C','With spare capacity a new replica can become ready before the controller removes an old one.']
  };

  // Positions are SVG units. Each tuple describes the direction of an update or request.
  const scenes = [
    { nodes:{plane:[410,125],a:[145,390],b:[410,450],c:[675,390]},
      control:['plane a','plane b','plane c'] },
    { nodes:{ctrl:[140,105],sched:[680,105],api:[410,260],db:[140,455],agent:[680,455]},
      control:['ctrl api','sched api','api db','api agent'] },
    { nodes:{cli:[145,275],api:[410,275],db:[675,275]}, control:['cli api'], quiet:['db'] },
    { title:'API SERVER  /  WRITE REQUEST', nodes:{auth:[110,270],allow:[318,270],admit:[522,270],db:[720,270]},
      control:['auth allow','allow admit','admit db'] },
    { title:'CONTROLLER RECONCILIATION', nodes:{deploy:[145,285],api:[410,285],rs:[675,285]},
      control:['deploy api','rs api'] },
    { title:'BINDING  /  CATALOG-A → WORKER A', nodes:{sched:[185,130],api:[580,130],a:[145,428],b:[410,428],c:[675,428]},
      control:['sched api','api a'], quiet:['b','c'] },
    { title:'WORKER A  /  NODE AGENT', depth:1, nodes:{api:[150,150],agent:[610,150],runtime:[610,425],pod:[150,425]},
      control:['api agent'],local:['agent runtime','runtime pod'] },
    { title:'WORKER A  /  POD SANDBOX', depth:1, nodes:{registry:[120,280],runtime:[410,280],cni:[700,120],pod:[700,440]},
      local:['registry runtime','runtime cni','runtime pod'] },
    { title:'POD  /  CATALOG-A  ·  LOCALHOST:8080', depth:2, nodes:{side:[200,270],app:[620,270]},app:['side app'] },
    { nodes:{slices:[139,85],api:[410,85],dns:[139,269],proxy:[410,269],client:[139,460],vip:[410,460],pod:[681,460]},
      control:['slices api','api dns','api proxy'],local:['client dns','proxy vip'],app:['client vip','vip pod'] },
    { title:'HTTPS  /  CATALOG', nodes:{client:[95,270],lb:[305,270],ingress:[515,270],pod:[725,270]},
      app:['client lb','lb ingress','ingress pod'] },
    { nodes:{rs:[140,105],api:[410,105],sched:[680,105],failed:[140,440],agent:[410,440],fresh:[680,440]},
      control:['rs api','sched api','api agent'],local:['agent fresh'],quiet:['failed'] },
    { title:'ROLLING UPDATE  /  TWO REPLICAS + SURGE', nodes:{vip:[410,150],old:[145,425],second:[410,425],surge:[675,425]},
      app:['vip old','vip second','vip surge'] },
    { nodes:{cli:[107,82],ctrl:[410,82],sched:[713,82],db:[107,269],api:[410,269],agent:[713,269],
        client:[107,464],lb:[309,464],ingress:[511,464],pod:[713,464]},
      control:['cli api','ctrl api','sched api','api db','api agent'],local:['agent pod'],app:['client lb','lb ingress','ingress pod'] }
  ];
  const inside = { title:'CONTAINER  /  CATALOG', depth:3,
    nodes:{image:[130,210],process:[410,210],layer:[690,210]}, local:['image process','process layer'] };


  let index = 0, depth = 0, selected;
  const current = () => modal.open ? scenes.at(-1) : scenes[index];

  function draw(scene = current()) {
    el('detail').hidden = true;
    const zoom = (scene.depth || 0) - depth;
    depth = scene.depth || 0;
    const paths = [], descriptions = [];
    for (const [kind,color] of Object.entries(colors)) {
      for (const edge of scene[kind] || []) {
        const [from,to] = edge.split(' ');
        const [x,y] = scene.nodes[from], [u,v] = scene.nodes[to];
        const angle = Math.atan2(v-y,u-x)*180/Math.PI;
        const mid = y===v ? y : (y+v)/2+14;
        const cx = y===v ? (x+u)/2 : x+(mid-y)*(u-x)/(v-y);
        descriptions.push(`${components[from][0]} → ${components[to][0]} (${kind})`);
        paths.push(trace(`M${x} ${y}L${u} ${v}`, kind, `data-from="${from}" data-to="${to}" data-kind="${kind}"`)
          + `<path transform="translate(${cx} ${mid}) rotate(${angle})" d="M-8 -9L10 0 -8 9Z" fill="${color}"/>`);
      }
    }

    const machines = Object.entries(scene.nodes).map(([key,[x,y]],i) => {
      const label = components[key][0];
      const accent = key==='failed' ? 'var(--red)' :
        /^(client|lb|ingress|pod|app|vip|old|second|surge|fresh|side|process)$/.test(key) ? colors.app :
        /^(cni|runtime|registry|dns|image|layer)$/.test(key) ? colors.local : teal;
      const size = depth===2 ? 1.9 : depth ? 1.32 : 1;
      return `<g transform="translate(${x} ${y})" class="machine ${scene.quiet?.includes(key)?'quiet':''}"
          role="button" tabindex="0" data-key="${key}" aria-label="${label}">
        <rect x="-90" y="-78" width="180" height="${104+size*70}" fill="transparent"/>
        <g class="appear" style="--delay:${i*85}ms">
          <g transform="scale(${size})">${hardware(key,accent)}</g>
          <g transform="translate(0 ${size*52})">
            <rect class="nameplate" x="-94" width="188" height="42" rx="12" fill="var(--bg)" stroke="var(--line-strong)"/>
            <text y="29">${label}</text>
          </g>
        </g></g>`;
    });
    map.setAttribute('aria-label', descriptions.join('. '));
    map.innerHTML = grid('mesh') + `<g text-anchor="middle" class="scene ${zoom>0?'in':zoom<0?'out':''}">
      ${scene.title ? `<text class="micro" x="410" y="36">${scene.title}</text>` : ''}
      ${paths.join('')}${machines.join('')}</g>`;
  }

  function inspect(target) {
    selected = target.dataset.key;
    if (selected === 'app') draw(inside);
    const [label,description] = components[selected];
    el('component').textContent = selected==='app' ? 'Inside catalog' : label;
    el('explanation').textContent = depth===3 ? description+' Close to return to the Pod.' : description;
    el('detail').hidden = false;
    el('dismiss').focus({preventScroll:true});
  }
  map.onclick = event => {
    const item = event.target.closest('.machine');
    if (item) inspect(item);
  };
  map.onkeydown = event => {
    if (['Enter',' '].includes(event.key) && event.target.matches('.machine')) {
      event.preventDefault();
      inspect(event.target);
    }
  };
  el('dismiss').onclick = () => {
    el('detail').hidden = true;
    if (depth===3) { draw(); selected='app'; }
    map.querySelector(`[data-key="${selected}"]`)?.focus({preventScroll:true});
  };

  chapters.forEach((section,i) => jump.add(new Option(section.querySelector('h2').textContent,i)));
  function show(i) {
    index = i;
    jump.value = i;
    el('reading').value = modal.open ? scenes.length : i+1;
    el('position').textContent = modal.open ? 'Full architecture' : String(i+1).padStart(2,'0')+' / '+scenes.length;
    el('prev').disabled = i===0;
    el('next').disabled = i===scenes.length-1;
    draw();
  }
  function go(i) {
    if (!chapters[i]) return;
    chapters[i].scrollIntoView({block:'start',behavior:'instant'});
    show(i);
  }
  jump.onchange = () => go(Number(jump.value));
  el('prev').onclick = () => go(index-1);
  el('next').onclick = () => go(index+1);
  el('replay').onclick = () => { depth=0; draw(); };
  el('pause').onclick = () => {
    const paused = document.body.classList.toggle('still');
    const button = el('pause');
    button.textContent = paused ? '▶' : 'Ⅱ';
    button.title = button.ariaLabel = paused ? 'Resume motion' : 'Pause motion';
  };
  el('full').onclick = () => {
    if (modal.open) return modal.close();
    modal.append(el('console'));
    el('full').textContent = 'Close overview';
    modal.showModal();
    show(index);
    el('full').focus();
  };
  modal.onclose = () => {
    document.querySelector('.stage').prepend(el('console'));
    el('full').textContent = 'View Full Architecture';
    show(index);
    el('full').focus({preventScroll:true});
  };
  document.addEventListener('keydown', event => {
    if (event.key==='Escape' && !el('detail').hidden) {
      event.preventDefault();
      el('dismiss').click();
      return;
    }
    if (modal.open || event.altKey || event.metaKey || event.ctrlKey || event.target.closest('select,input,textarea')) return;
    if (chapters[0].getBoundingClientRect().top > innerHeight*.8 || chapters.at(-1).getBoundingClientRect().bottom < 0) return;
    if (['ArrowRight','ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      go(index+(event.key==='ArrowRight'?1:-1));
    }
  });

  let pending = false, entered = false;
  function update() {
    pending = false;
    if (modal.open) return;
    const margin = parseFloat(getComputedStyle(chapters[0]).scrollMarginTop);
    const line = margin+(innerHeight-margin)*.4;
    let i = 0;
    while (i+1<chapters.length && chapters[i+1].getBoundingClientRect().top<=line) i++;
    const visible = chapters[0].getBoundingClientRect().top < innerHeight*.82;
    if (index!==i || (visible && !entered)) show(i);
    entered = visible;
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  show(0);
  update();
})();
