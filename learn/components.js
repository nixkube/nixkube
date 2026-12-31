// Each article supplies its own labels and accessible, static explanation.
(() => {
  const $ = id => document.getElementById(id);
  const lessons = [...document.querySelectorAll('.lessons article')];
  const lab = $('lab'), diagram = $('diagram'), jump = $('jump');
  const {grid, hardware, slab} = architectureArt;
  const reduced=journey.reduced;
  const blue = 'var(--cyan-strong)';
  let current, step;
  const repeat = (count, label) => Array.from({length: count}, (_, i) => label + (i + 1));
  // Scenes are snapshots. Replay advances the same state as the manual controls.
  const models = {
    pod: ['Expand Pod', 'Collapse Pod'],
    scheduler: ['Request 2 CPUs', 'Request 5 CPUs', 'Request 1 CPU'],
    'kube-proxy': ['Connect', 'Next connection', 'New connection'],
    coredns: ['Resolve name', 'Clear answer'],
    deployment: ['Scale up', 'Scale again', 'Scale down'],
    replicaset: ['Lose web-b', 'Replace Pod', 'Start over'],
    statefulset: ['Remove db-0', 'Reattach disk', 'Start over'],
    daemonset: ['Add node', 'Place agent', 'Remove node']
  };

  const captions = {
    container:['Start with a packaged application image.', 'The runtime prepares an isolated environment.', 'The application starts inside a container.'],
    node:['One machine offers CPU and memory.', 'Pod A uses part of the node.', 'Pod B shares the same machine.'],
    cluster:['The control plane manages both workers.', 'Worker A joins the cluster.', 'Worker B adds more capacity.'],
    namespace:['One cluster contains two scopes.', 'Create web in test.', 'Production can also use the name web.'],
    'api-server':['kubectl submits a change.', 'The API server checks access and input.', 'The accepted change is stored in etcd.'],
    etcd:['The API server submits a write.', 'A majority agrees on the change.', 'The new state is committed.'],
    'controller-manager':['The target is three replicas.', 'The controller counts two live replicas.', 'A new Pod brings the count back to three.'],
    'cloud-controller-manager':['A Service requests a load balancer.', 'The controller contacts the provider.', 'The Service receives an external IP.'],
    'worker-nodes':['Two Pods need placement.', 'A worker hosts the frontend.', 'Another worker runs the queue consumer.'],
    kubelet:['A Pod is assigned to this worker.', 'The kubelet reads its specification.', 'The runtime starts the container.'],
    'container-runtime':['The kubelet requests a container.', 'The request crosses the CRI interface.', 'containerd starts the process.'],
    cni:['The runtime prepares a Pod sandbox.', 'A plugin sets up networking.', 'The Pod gets an IP address.'],
    job:['One successful completion is required.', 'A Pod runs the export.', 'The process exits successfully. The Job completes.'],
    cronjob:['The clock reaches midnight.', 'The controller creates a Job.', 'The Job starts an export Pod.']
  };

  function scene(id, labels, n) {
    const [source, a, b] = labels;
    const fan = ['node','cluster','namespace','worker-nodes'].includes(id);
    const view = {source, targets:[a,b], status:captions[id]?.[n], chain:!fan, active:n-1};
    switch (id) {
      case 'controller-manager':
        return {...view,source:'Target · 3',targets:['Controller',n===2?'3 running':'2 running']};
      case 'etcd':
        return {...view,targets:['etcd',n===2?'Revision 42':'Revision 41']};
      case 'kubelet':
        return {...view,targets:['Kubelet',n===2?'App started':'Runtime']};
      case 'pod':
        return {source:'Pod', targets:n ? ['App','Sidecar'] : ['2 containers'], status:n ?
          'One Pod IP · both containers mount the same logs volume.' : 'One scheduling unit. Expand to see what runs inside.'};
      case 'scheduler': {
        const cpu = [1,2,5][n];
        const candidates = [1,4].filter(c => c >= cpu);
        const chosen = candidates[0];
        return {source:'Scheduler', targets:['A · 1 free','B · 4 free'], active:[1,4].indexOf(chosen),
          status:chosen ? cpu+' CPU requested → worker '+(chosen===1?'A':'B')+'. First fit by CPU only.' :
          'Pending · neither worker has 5 CPUs free.'};
      }
      case 'kube-proxy':
        return {source, targets:['web-a','web-b','Not ready'], active:n-1, missing:2,
          status:n ? 'Connection → web-'+(n===1?'a':'b')+'. The unready Pod is skipped.' : 'Two ready backends. Try a new connection.'};
      case 'coredns':
        return {...view, active:n?1:-1, targets:['CoreDNS',n?'10.96.0.8':'No answer'],
          status:'catalog.shop.svc.cluster.local'+(n?' → 10.96.0.8 (ClusterIP)':' · waiting for lookup')};
      case 'deployment':
        return {source:'Deployment', targets:repeat(n+2,'web-'), status:'Deployment requests '+(n+2)+' → ReplicaSet → '+(n+2)+' running after reconciliation.'};
      case 'replicaset':
        return {source, targets:['web-a',n===2?'web-c':'web-b'], missing:n===1?1:-1,
          status:['2 of 2 running','1 of 2 running · web-b was lost.','2 of 2 running · web-c has a new identity.'][n]};
      case 'statefulset':
        if(!$('bound').checked) return {source,targets:['Pending',b],disks:true,missing:0,
          status:'Claim 0 is Pending. The replacement db-0 waits for a matching volume.'};
        return {source,targets:[a,b],disks:true,missing:n===1?0:-1,
          status:['Each Pod has its own persistent claim.','db-0 is gone. Its claim and disk remain.','New db-0 · same name, same disk 0.'][n]};
      case 'daemonset':
        return {source,targets:['A · agent','B · agent',...(n?[n===1?'C · empty':'C · agent']:[])],missing:n===1?2:-1,
          status:['Two eligible workers · two agents','Worker C joins · its agent is pending.','Three workers · one agent on each.'][n]};
      default: return view;
    }
  }

  // Map each drawing to a lesson, including related objects in other chapters.
  // Auxiliary symbols get a short description and a concrete use in this scene.
  const roles = {
    container:['Image','container-runtime','container'],
    pod:['pod','container','Sidecar'],
    node:['node','pod','pod'],
    cluster:['Control plane','worker-nodes','worker-nodes'],
    namespace:['cluster','namespace','namespace'],
    'api-server':['kubectl','api-server','etcd'],
    etcd:['api-server','etcd','Stored state'],
    scheduler:['scheduler','node','node'],
    'controller-manager':['Desired','controller-manager','Actual'],
    'cloud-controller-manager':['Service','cloud-controller-manager','External IP'],
    'worker-nodes':['scheduler','worker-nodes','worker-nodes'],
    kubelet:['Pod spec','kubelet','container-runtime'],
    'container-runtime':['kubelet','CRI','container-runtime'],
    cni:['container-runtime','cni','Pod IP'],
    'kube-proxy':['Service','pod','pod','pod'],
    coredns:['Client','coredns','Service IP'],
    deployment:['deployment','pod','pod','pod','pod'],
    replicaset:['replicaset','pod','pod'],
    statefulset:['statefulset','pod','pod'],
    daemonset:['daemonset','node','node','node'],
    job:['job','pod','Complete'],
    cronjob:['cronjob','job','pod']
  };
  const symbols = {
    Image:['An image packages application files and runtime defaults.', 'It gives each container a repeatable starting point.'],
    Sidecar:['A helper container runs alongside the main app.', 'It forwards logs without changing the web server.'],
    'Control plane':['The control plane manages cluster state.', 'It coordinates scheduling and recovery across workers.'],
    kubectl:['The Kubernetes command-line client sends requests to the API server.', 'Use it to inspect or change resources.'],
    'Stored state':['A committed record represents the accepted object.', 'It lets controllers retrieve the latest desired state.'],
    Desired:['The replica target is the number of Pods requested.', 'It gives the controller a goal.'],
    Actual:['The observed count tracks existing Pods.', 'The controller compares it with the target to find missing replicas.'],
    Service:['A Service gives clients a stable endpoint for a set of Pods.', 'It decouples clients from changing Pod addresses.'],
    'External IP':['A public or private load balancer address receives incoming traffic.', 'It gives clients outside the cluster a route to the Service.'],
    'Pod spec':['A Pod specification describes the containers and resources to run.', 'The kubelet uses it to start the right workload.'],
    CRI:['The Container Runtime Interface connects the kubelet to runtime software.', 'It allows different runtimes to implement the same operations.'],
    'Pod IP':['A network address identifies the Pod on the cluster network.', 'Other workloads can use it to reach the Pod.'],
    Client:['A client is a workload looking up a Service name.', 'It needs an address before opening a connection.'],
    'Service IP':['A ClusterIP is a stable virtual address for a Service.', 'It lets backend Pods change independently of the client.'],
    Complete:['The Job reached its required number of successful completions.', 'No additional Pods are needed.']
  };
  const inspector = $('inspector'), tip = $('tip'), expanded = $('expanded');
  const controls = lab.querySelector('.lab-controls');
  let manual=false,paused=false;
  function describe(node) {
    const key = node.dataset.key;
    const lesson = $(key);
    const title = lesson?.querySelector('h2').textContent || key;
    const [definition, purpose] = symbols[key] || [
      lesson.querySelector('.definition').textContent,
      lesson.querySelector('.definition + p').textContent.split('. ')[0].replace(/\.$/,'')+'.'
    ];
    return {title, definition, purpose, lesson:lesson || current};
  }

  const engine=journey.diagram(diagram,inspector,(node,selected)=>{
    controls.inert = !!node;
    $('dismiss').hidden = !selected;
    expanded.replaceChildren();
    if (!node) return;
    const {title,definition,purpose,lesson} = describe(node);
    const heading = document.createElement('strong');
    heading.textContent = title;
    tip.replaceChildren(heading,' '+definition+' '+purpose);
    node.setAttribute('aria-describedby','tip');
    if (selected) {
      const detail = lesson.querySelector('.definition + p').textContent;
      const explanation = document.createElement('p');
      explanation.textContent = detail.startsWith(purpose) ? detail.slice(purpose.length).trim() : detail;
      const example=lesson.querySelector('blockquote').cloneNode(true);
      const command=lesson.querySelector('.command').cloneNode(true);
      command.querySelector('[role=status]').textContent='';
      expanded.append(example,command,explanation);
      const docs = lesson.querySelector('a').cloneNode(true);
      expanded.append(docs);
    }
  });
  diagram.innerHTML=grid('mesh')+'<g class="camera"></g>';
  const camera=diagram.querySelector('.camera');
  const controlPlane=new Set(['api-server','etcd','scheduler','controller-manager','cloud-controller-manager','Control plane']);
  function render() {
    engine.clear();
    const id=current.id;
    const v=scene(id,current.dataset.scene.split(','),step);
    const count=v.targets.length;
    const kind=id==='coredns' ? 'lookup' :
      ['kubelet','container-runtime','cni'].includes(id) ? 'runtime' :
      ['replicaset','statefulset','daemonset'].includes(id) && step ? 'recovery' :
      ['pod','node','kube-proxy','worker-nodes'].includes(id) ? 'traffic' : 'management';
    $('channel').textContent={management:'Management',runtime:'Runtime · '+(id==='cni'?'CNI':'CRI'),traffic:'App / data',lookup:'DNS',recovery:'Recovery'}[kind];
    $('channel').style.color='var(--'+kind+')';
    const point=i=>v.chain ? [[105,205],[300,91],[495,205]][i+1] :
      i<0 ? [300,85] : [300+(i-(count-1)/2)*Math.min(220,510/count),211];
    function box(label,i) {
      const [x,y]=point(i);
      const key=roles[id][i+1];
      const active=v.active==null || v.active===i;
      const color=key==='coredns' ? 'var(--lookup)' : controlPlane.has(key) ||
        ['kubectl','deployment','replicaset','statefulset','daemonset','job','cronjob'].includes(key) ?
        'var(--management)' : 'var(--traffic)';
      const type=/etcd|Stored state|Image/.test(key) ? 'db' :
        controlPlane.has(key) || /node|runtime|kubelet|set|deployment/.test(key) ? 'plane' : 'pod';
      const absent=i>=0 && v.missing===i && id!=='kube-proxy';
      const art=id==='pod' && i<0 ? slab(78,10,3,color)+slab(64,35,-36,color,true) : hardware(type,color);
      const width=count===4 ? 122 : 166;
      return `<g class="part" role="button" tabindex="0" data-key="${key}" data-index="${i}"
          transform="translate(${x} ${y})" style="--accent:${color}">
        <rect class="hit" x="${-width/2}" y="-69" width="${width}" height="137" rx="20"/>
        <g class="lift">
          <g class="reveal" style="animation-delay:${(i+1)*65}ms">
            <g transform="scale(${count===4 ? .75 : .9})" opacity="${absent ? .3 : active || i<0 ? 1 : .72}">
              ${active && !absent ? '<ellipse rx="83" ry="39" cy="12" fill="var(--accent)" opacity=".13"/>' : ''}
              ${absent ? slab(61,9,2,blue) : art}
            </g>
            ${absent?'<path d="M-9 -24l18 18m0-18L-9-6" stroke="currentColor" stroke-width="3"/>':''}
            <text y="56">${label}</text>
            ${v.disks && i>=0 ? `<text y="81" fill="var(--cyan-strong)">${i===0 && !$('bound').checked?'PVC · waiting':'▰ disk '+i}</text>`:''}
          </g>
        </g></g>`;
    }
    const paths=v.targets.map((_,i)=>{
      const from=v.chain ? i-1 : -1;
      const [x,y]=point(from), [u,w]=point(i);
      const on=v.missing!==i && (v.active==null || (v.chain ? i<=v.active : i===v.active));
      const packet=on && (v.active===i || v.active==null) ?
        `<g transform="translate(${x} ${y})"><g class="packet" style="--dx:${u-x}px;--dy:${w-y}px">
          ${id==='scheduler' ? '<path d="M0 -12L13 -5V7L0 14L-13 7V-5Z" stroke="var(--bg)" stroke-width="2"/>' :
          '<circle r="6"/>'}
        </g></g>` : '';
      return `<g class="edge ${on?'live':''}" data-kind="${kind}" style="color:var(--${kind})" data-ends="${from} ${i}">
        <path class="${on?'flow':''}" d="M${x} ${y}L${u} ${w}" stroke="currentColor" stroke-width="${on?3:2}"/>
        ${packet}</g>`;
    }).join('');
    // Retain the previous positions during scaling so surviving replicas move
    // into their new slots and only newly created replicas rise into view.
    const scaling=id==='deployment' && camera.dataset.lesson===id && !reduced.matches && engine.running;
    const oldParts=scaling ? [...camera.querySelectorAll('.part')] : [];
    camera.dataset.lesson=id;
    camera.innerHTML=paths+box(v.source,-1)+v.targets.map(box).join('');
    const parts=camera.querySelectorAll('.part');
    oldParts.forEach((old,index)=>{
      const part=parts[index];
      if(part) {
        const dx=old.transform.baseVal[0].matrix.e-part.transform.baseVal[0].matrix.e;
        const layer=part.querySelector('.reveal');
        layer.classList.remove('reveal');
        layer.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX(0)'}],
          {duration:450,easing:'ease-out'});
      } else {
        old.inert=true;
        old.setAttribute('aria-hidden','true');
        old.removeAttribute('tabindex');
        old.removeAttribute('role');
        old.classList.remove('part');old.removeAttribute('data-unit');
        old.style.pointerEvents='none';
        camera.append(old);
        const exit=old.querySelector('.lift').animate(
          [{opacity:1},{opacity:0,transform:'translateY(25px) scale(.72)'}],
          {duration:320,fill:'forwards'});
        exit.onfinish=()=>old.remove();
      }
    });
    diagram.querySelectorAll('.part').forEach(part=>{
      part.dataset.unit=part.dataset.index;
      const info=describe(part);
      part.setAttribute('aria-label',info.title+' · '+part.querySelector('text').textContent+'. '+info.definition);
    });
    engine.bind();
    $('storage').hidden=id!=='statefulset';
    $('advance').disabled=id==='statefulset' && !$('bound').checked;
    $('scale').hidden=id!=='deployment';
    $('replicas').value=step+2;
    diagram.setAttribute('aria-label',current.querySelector('h2').textContent+'. '+v.status);
    $('result').textContent=v.status;
    $('advance').textContent=(models[id] || ['Run step','Run step','Start over'])[step];
    $('previous').disabled=jump.selectedIndex===0;
    $('next').disabled=jump.selectedIndex===lessons.length-1;
  }
  const playback=journey.playback(engine,1250,()=>{
    advance();
    if(step===(models[current.id]?.length || 3)-1) stop();
  });
  function stop() {
    playback.stop();
    $('replay').textContent='Replay';
  }
  function advance() {
    step=(step+1)%(models[current.id]?.length || 3);
    render();
  }
  function activate(article) {
    if (current===article) return;
    stop();
    current?.classList.remove('active');
    manual=false;
    $('bound').checked=true;
    current=article;
    article.classList.add('active');
    jump.value=article.id;
    $('progress').textContent=String(jump.selectedIndex+1).padStart(2,'0')+' / '+lessons.length;
    step=0;
    render();
  }
  lessons.forEach(a=>jump.add(new Option(a.querySelector('h2').textContent,a.id)));
  jump.onchange=()=>{location.hash=jump.value; activate($(jump.value)); $(jump.value).scrollIntoView();};
  for(const [button,offset] of [['previous',-1],['next',1]]) {
    $(button).onclick=()=>{
      jump.selectedIndex+=offset;
      jump.onchange();
    };
  }
  $('advance').onclick=()=>{ manual=true; stop(); advance(); };
  $('reset').onclick=()=>{ manual=true; stop(); $('bound').checked=true; step=0; render(); };
  $('replay').onclick=()=>{
    manual=true;
    $('bound').checked=true;
    if(playback.playing) return stop();
    step=0;
    render();
    $('replay').textContent='Stop';
    playback.start();
  };
  document.querySelector('.visual').addEventListener('click',async event=>{
      const button=event.target.closest('.command button');
      if(!button) return;
      const status=button.closest('.command').querySelector('[role=status]');
      try {
        await navigator.clipboard.writeText(button.nextElementSibling.textContent);
        status.textContent='Copied';
      } catch { status.textContent='Select the command to copy manually.'; }
      setTimeout(()=>status.textContent='',2200);
  });
  lab.hidden=false;
  $('bound').onchange=()=>{
    stop();manual=true;step=$('bound').checked?2:1;render();
  };
  $('replicas').oninput=e=>{stop();manual=true;step=Number(e.target.value)-2;render();};
  $('hold').onclick=()=>{
    paused=!paused;
    engine.pause(paused);
    $('hold').textContent=paused?'▶':'Ⅱ';
    $('hold').ariaLabel=paused?'Resume motion':'Pause motion';
  };
  $('expand').onclick=async()=>{
    if(document.fullscreenElement) return document.exitFullscreen();
    if(!lab.classList.contains('expanded') && lab.requestFullscreen){
      try {await lab.requestFullscreen();return;} catch {}
    }
    lab.classList.toggle('expanded');
  };
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !event.defaultPrevented) lab.classList.remove('expanded');
  });
  journey.scroll(lessons,(index,p)=>{
    if(document.fullscreenElement || lab.classList.contains('expanded')) return;
    const target=lessons[index];
    activate(target);
    const phase=journey.phase(p,models[target.id]?.length || 3);
    if(!manual && !paused && !engine.locked && !diagram.contains(document.activeElement) && phase!==step){
      step=phase;
      render();
    }
    lab.style.setProperty('--completion',100*(index+p)/lessons.length+'%');
    engine.camera(p,target.closest('section').id==='control-plane'?-1:1,.07);
  },()=>matchMedia('(max-width:850px) and (min-height:561px)').matches ?
      lab.getBoundingClientRect().bottom+65 : innerHeight*.42);
})();
