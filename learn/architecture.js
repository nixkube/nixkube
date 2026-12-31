(() => {
  const el = id => document.getElementById(id);
  const chapters = [...document.querySelectorAll('.chapter')];
  const map = el('map'), modal = el('overview'), jump = el('jump');
  const colors = { control:'var(--management)',local:'var(--runtime)',app:'var(--traffic)',dns:'var(--lookup)',recovery:'var(--recovery)' };

  const { slab, hardware, grid } = architectureArt;
  function trace(d, kind, attrs='') {
    const color = colors[kind];
    const pattern = { control:'42 0', local:'2 8', app:'12 6',dns:'3 6',recovery:'12 5' }[kind];
    return `<g fill="none" stroke="${color}" stroke-linecap="round" ${attrs}>
      <path d="${d}" stroke-width="3" stroke-dasharray="${pattern}" opacity=".64"/>
      <path class="pulse" d="${d}" stroke-width="5" stroke-dasharray="10 74"/></g>`;
  }

  const teal = colors.control;
  el('art').innerHTML = grid('sky') + `<g text-anchor="middle">
    <ellipse cx="390" cy="382" rx="370" ry="245" stroke="var(--wire)" stroke-dasharray="3 10" fill="none"/>
    <text class="micro" x="390" y="30">CONTROL PLANE</text>
    `+['146 389','390 535','634 389'].map((end,i)=>trace('M390 267L'+end,'control','data-ends="plane '+'abc'[i]+'"')).join('')+
    trace('M20 535L390 720 760 535','app')+
    [[146,401],[390,525],[634,401]].map(([x,y],i)=>`<g data-unit="${"abc"[i]}" aria-label="Worker ${i+1}" transform="translate(`+x+' '+y+`)"><g class="appear" style="--delay:`+(i+1)*140+`ms">
      `+slab(106,22,26,'var(--wire)')+slab(106,22,-3,colors.local)+slab(106,13,-25,teal)+
      [-39,39].map(dx=>`<g transform="translate(${dx} 0)">`+slab(31,39,-65,colors.app,true)+`</g>`).join('')+`
      <text class="micro" y="128">WORKER 0${(i+1)}</text></g></g>`).join('')+`    <g data-unit="plane" aria-label="Control plane" transform="translate(390 242)"><g class="appear">
    `+slab(157,26,35,'var(--wire)')+slab(157,19,3,teal)+slab(157,9,-22,teal)+`
    <g class="float">`+slab(98,99,-134,teal,true)+`
    <g transform="translate(0 -134) scale(1 .5)" stroke="var(--text)" stroke-width="7" fill="none">
    <circle r="44"/><circle r="12"/>`+Array.from({length:7},(_,i)=>`<path transform="rotate(`+i*360/7+`)" d="M0 -12V-59"/>`).join('')+`</g>
    <path d="M-80 -72v66m12 -60V0m12 -60V6" stroke="var(--cyan)" stroke-width="5"/>
    </g></g></g></g>`;
  const components=architectureDescriptions;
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
      control:['slices api','api dns','api proxy'],dns:['client dns'],local:['proxy vip'],app:['client vip','vip pod'] },
    { title:'HTTPS  /  CATALOG', nodes:{client:[95,270],lb:[305,270],ingress:[515,270],pod:[725,270]},
      app:['client lb','lb ingress','ingress pod'] },
    { nodes:{rs:[140,105],api:[410,105],sched:[680,105],failed:[140,440],agent:[410,440],fresh:[680,440]},
      control:['rs api','sched api','api agent'],recovery:['agent fresh'],quiet:['failed'] },
    { title:'ROLLING UPDATE  /  TWO REPLICAS + SURGE', nodes:{vip:[410,150],old:[145,425],second:[410,425],surge:[675,425]},
      app:['vip old','vip second','vip surge'] },
    { nodes:{cli:[107,82],ctrl:[410,82],sched:[713,82],db:[107,269],api:[410,269],agent:[713,269],
        client:[107,464],lb:[309,464],ingress:[511,464],pod:[713,464]},
      control:['cli api','ctrl api','sched api','api db','api agent'],local:['agent pod'],app:['client lb','lb ingress','ingress pod'] }
  ];
  const inside = { title:'CONTAINER  /  CATALOG', depth:3,
    nodes:{image:[130,210],process:[410,210],layer:[690,210]}, local:['image process','process layer'] };


  let index=0,depth=0;
  const engine=architectureInspector(map,true,()=>{draw(inside);el('outside').textContent='Pod';el('outside').hidden=false;});
  const hero=architectureInspector(el('art'),true);
  hero.bind();
  const autoscale={title:'AUTOSCALING  /  TARGET CPU 60%',nodes:{metrics:[130,260],hpa:[410,260],api:[690,260]},control:['metrics hpa','hpa api']};
  const quorum={title:'ETCD  /  TWO OF THREE VOTES',nodes:{api:[410,105],leader:[410,290],follower:[150,425],offline:[670,425]},control:['api leader','leader follower'],quiet:['offline']};
  let overview=false;
  const current = () => modal.open && overview ? scenes.at(-1) : scenes[index];

  function draw(scene = current()) {
    engine.clear();
    el('outside').hidden=true;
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
        paths.push(trace(`M${x} ${y}L${u} ${v}`, kind, `data-ends="${from} ${to}" data-from="${from}" data-to="${to}" data-kind="${kind}"`)
          + `<path transform="translate(${cx} ${mid}) rotate(${angle})" d="M-8 -9L10 0 -8 9Z" fill="${color}"/>`);
      }
    }

    const machines = Object.entries(scene.nodes).map(([key,[x,y]],i) => {
      const label = components[key][0];
      const accent = key==='failed'||key==='fresh'||key==='offline' ? colors.recovery : key==='dns' ? colors.dns :
        /^(a|b|c|agent|client|lb|ingress|pod|app|vip|old|second|surge|fresh|side|process)$/.test(key) ? colors.app :
        /^(cni|runtime|registry|dns|image|layer)$/.test(key) ? colors.local : teal;
      const size = depth===2 ? 1.9 : depth ? 1.32 : 1;
      return `<g transform="translate(${x} ${y})" class="machine ${scene.quiet?.includes(key)?'quiet':''}"
          role="button" tabindex="0" data-unit="${key}" data-key="${key}" aria-label="${label}">
        <rect x="-90" y="-78" width="180" height="${104+size*70}" fill="transparent"/>
        <g class="unit-body"><g class="appear" style="--delay:${i*85}ms">
          <g transform="scale(${size})">${hardware(key,accent)}</g>
          <g transform="translate(0 ${size*52})">
            <rect class="nameplate" x="-94" width="188" height="42" rx="12" fill="var(--bg)" stroke="var(--line-strong)"/>
            <text y="29">${label}</text>
          </g>
        </g></g></g>`;
    });
    map.setAttribute('aria-label', descriptions.join('. '));
    map.innerHTML = grid('mesh') + `<g text-anchor="middle" class="lens"><g class="scene ${zoom>0?'in':zoom<0?'out':''}">
      ${scene.title ? `<text class="micro" x="410" y="36">${scene.title}</text>` : ''}
      ${paths.join('')}${machines.join('')}</g></g>`;
    engine.bind();
  }

  el('outside').onclick=()=>draw();
  for(const [id,scene] of Object.entries({autoscale,quorum})){
    el(id).onclick=()=>{
      const target=id==='quorum'?13:12;
      if(index!==target) go(target);
      draw(scene);
      el('outside').textContent='Back';
      el('outside').hidden=false;
      map.querySelector('[data-unit]').focus({preventScroll:true});
    };
  }
  chapters.forEach((section,i) => jump.add(new Option(section.querySelector('h2').textContent,i)));
  function show(i) {
    index = i;
    jump.value = i;
    el('reading').value = modal.open && overview ? scenes.length : i+1;
    el('position').textContent = modal.open && overview ? 'Full architecture' : String(i+1).padStart(2,'0')+' / '+scenes.length;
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
  el('reset').onclick=()=>{if(modal.open) modal.close();go(0);};
  el('replay').onclick = () => { depth=0; draw(); };
  el('pause').onclick = () => {
    const paused = document.body.classList.toggle('still');
    engine.pause(paused);hero.pause(paused);
    const button = el('pause');
    button.textContent = paused ? '▶' : 'Ⅱ';
    button.title = button.ariaLabel = paused ? 'Resume motion' : 'Pause motion';
  };
  el('big').onclick=()=>openMap(false);
  el('full').onclick=()=>openMap(true);
  function openMap(all) {
    overview=all;
    if (modal.open) return modal.close();
    modal.append(el('console'));
    el('full').textContent = 'Close';
    modal.showModal();
    show(index);
    el('full').focus();
  };
  modal.onclose = () => {
    document.querySelector('.stage').prepend(el('console'));
    el('full').textContent = 'Overview';
    show(index);
    el(overview?'full':'big').focus({preventScroll:true});
  };
  document.addEventListener('keydown', event => {
    if (modal.open || event.altKey || event.metaKey || event.ctrlKey || event.target.closest('select,input,textarea')) return;
    if (chapters[0].getBoundingClientRect().top > innerHeight*.8 || chapters.at(-1).getBoundingClientRect().bottom < 0) return;
    if (['ArrowRight','ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      go(index+(event.key==='ArrowRight'?1:-1));
    }
  });

  show(0);
  journey.scroll(chapters,(i,p)=>{
    if(modal.open) return;
    if(index!==i) show(i);
    engine.camera(p,-1,.025);
  });
})();
