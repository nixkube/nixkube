// Shared lifecycle for the three SVG renderers. Scroll always belongs to the browser.
const journey = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function diagram(svg, panel, show) {
    let active, locked, leave, paused=false, visible=false;
    const render = node => {
      clearTimeout(leave);
      active=node;
      svg.classList.toggle('inspecting',!!active);
      svg.querySelectorAll('[data-unit]').forEach(part=>{
        part.classList.toggle('chosen',part===node);
        part.setAttribute('aria-pressed',String(part===locked));
        part.removeAttribute('aria-describedby');
      });
      svg.querySelectorAll('[data-ends]').forEach(edge=>{
        edge.classList.toggle('related',!!node && edge.dataset.ends.split(' ').includes(node.dataset.unit));
      });
      panel.hidden=!node;
      panel.classList.toggle('pinned',!!locked);
      if(node) node.setAttribute('aria-describedby',panel.id);
      show(node,!!locked);
      panel.scrollTop=0;
    };
    function clear(restore=false) {
      const previous=locked;
      locked=null;
      if(restore) previous?.focus({preventScroll:true});
      render(null);
    }
    function toggle(part) {
      if(part===locked) return clear();
      locked=part;
      render(part);
    }
    function later() {
      clearTimeout(leave);
      leave=setTimeout(()=>{if(!locked) render(null);},400);
    }
    panel.addEventListener('pointerenter',()=>clearTimeout(leave));
    panel.addEventListener('pointerleave',later);
    panel.querySelector('[data-close]').onclick=()=>clear(true);
    panel.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();clear(true);}
    });
    svg.addEventListener('keydown',e=>{
      if(e.key==='Escape' && active){e.preventDefault();clear(true);}
    });
    function bind() {
      svg.setAttribute('role','group');
      svg.querySelectorAll('[data-unit]').forEach(part=>{
        part.setAttribute('tabindex','0');
        part.setAttribute('role','button');
        part.setAttribute('aria-pressed','false');
        part.onpointerenter=e=>{if(e.pointerType==='mouse' && !locked) render(part);};
        part.onpointerleave=later;
        part.onfocus=()=>{if(!locked && part.matches(':focus-visible')) render(part);};
        part.onblur=()=>{if(!locked) render(null);};
        part.onclick=e=>{e.stopPropagation();toggle(part);};
        part.onkeydown=e=>{
          if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(part);}
        };
      });
    }
    function motion() {
      const frozen=paused || !visible || document.hidden || reduced.matches;
      svg.classList.toggle('motion-off',frozen);
      svg.getAnimations({subtree:true}).forEach(a=>{
        if(!a.animationName && !a.transitionProperty) frozen ? a.pause() : a.play();
      });
    }
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;motion();}).observe(svg);
    document.addEventListener('visibilitychange',motion);
    reduced.addEventListener('change',motion);
    return {bind,clear, pause(value){paused=value;motion();},
      get active(){return active;},get locked(){return locked;},
      get running(){return !paused && visible && !document.hidden && !active;},
      camera(p,direction=1,amount=.05){
        if(active || paused || reduced.matches) return;
        svg.style.setProperty('--pan',direction*(p-.5)*amount*300+'px');
        svg.style.setProperty('--zoom',1+amount*Math.sin(p*Math.PI));
      }
    };
  }

  function scroll(chapters,update,anchor) {
    let pending=false;
    function sync(){
      pending=false;
      const margin=parseFloat(getComputedStyle(chapters[0]).scrollMarginTop)||0;
      const line=anchor ? anchor() : margin+(innerHeight-margin)*.4;
      let index=0;
      while(index+1<chapters.length && chapters[index+1].getBoundingClientRect().top<=line) index++;
      if(scrollY+innerHeight>=document.documentElement.scrollHeight-2) index=chapters.length-1;
      const rect=chapters[index].getBoundingClientRect();
      update(index,Math.max(0,Math.min(1,(line-rect.top)/rect.height)));
    }
    function schedule(){
      if(!pending) requestAnimationFrame(sync);
      pending=true;
    }
    for(const event of ['pageshow','resize','scroll']) addEventListener(event,schedule,{passive:true});
    sync();
    return sync;
  }
  // Single playback clock for looping chapters and finite simulation replays.
  function playback(engine,delay,tick){
    let timer;
    function stop(){clearInterval(timer);timer=undefined;}
    function start(){
      stop();
      timer=setInterval(()=>{if(engine.running) tick();},delay);
    }
    return {start,stop,get playing(){return timer!==undefined;}};
  }
  function phase(progress,total){return Math.min(total-1,Math.floor(progress*total));}
  return {diagram,scroll,phase,reduced,playback};
})();
