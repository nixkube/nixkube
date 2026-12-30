const architectureArt = (() => {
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

  return { slab, hardware, grid };
})();
