(() => {
  const page = document.documentElement;
  const toggle = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const select = selector => [...document.querySelectorAll(selector)];
  let stopped = page.dataset.motion === 'off';

  function syncMotion() {
    const disabled = stopped || reduced.matches;
    if (disabled) {
      page.dataset.motion = 'off';
      select('.project-item').forEach(item => item._slide?.finish());
    } else {
      delete page.dataset.motion;
    }
    toggle.hidden = reduced.matches;
    toggle.classList.toggle('stopped', disabled);
    toggle.title = disabled ? 'Play animations' : 'Pause all animations';
    toggle.setAttribute('aria-label', toggle.title);
    drawTimeline();
  }
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    try { localStorage.motion = stopped ? 'off' : 'on'; } catch {}
    syncMotion();
  });
  reduced.addEventListener('change', syncMotion);

  // Tie the rail to the reader's position, accounting for changes in accordion height.
  const timeline = document.querySelector('.timeline');
  const milestones = select('.timeline article');
  const rail = timeline.querySelector('.rail');
  function drawTimeline() {
    const top = timeline.getBoundingClientRect().top;
    const height = timeline.offsetHeight;
    if (top > innerHeight || top + height < 0) return;
    const cursor = page.dataset.motion ? height : innerHeight * .62 - top;
    const start = milestones[0].offsetTop + 45;
    const end = milestones.at(-1).offsetTop + 45;
    rail.style.height = (end-start) + 'px';
    rail.style.setProperty('--fill', Math.min(1, Math.max(0, (cursor-start)/(end-start))));
    for (const article of milestones) {
      article.classList.toggle('reached', cursor >= article.offsetTop + 44);
    }
  }
  let frame;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; drawTimeline(); });
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(document.body);
  syncMotion();

  // Keep the actual figures available as text. Only decorative copies roll.
  for (const value of select('.metrics strong')) {
    const nodes = [...value.childNodes].filter(node => node.nodeType === Node.TEXT_NODE);
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      for (const char of node.textContent) {
        if (!/\d/.test(char)) {
          fragment.append(char);
          continue;
        }
        const digit = document.createElement('span');
        digit.className = 'digit';
        digit.textContent = char;
        const strip = document.createElement('span');
        strip.setAttribute('aria-hidden', 'true');
        strip.dataset.tape = [3,2,1,0].map(step => (+char+10-step)%10).join('\n');
        digit.append(strip);
        fragment.append(digit);
      }
      node.replaceWith(fragment);
    }
  }
  for (const path of select('.skill-art path,.skill-art circle')) path.setAttribute('pathLength', '1');
  for (const group of select('.metrics,.expertise,.timeline-copy>div,.project-stack,.project-story,.visual,.credential-grid,.project-list,.links,#starters')) {
    [...group.children].forEach((item,i) => item.style.setProperty('--index',i));
  }
  // Keep the medal glint near the pointer. It never changes the hit area.
  const grid = document.querySelector('.credential-grid');
  grid.addEventListener('pointermove', event => {
    if (page.dataset.motion || event.pointerType !== 'mouse') return;
    const card = event.target.closest('.credential-row');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--x', (event.clientX - rect.left)+'px');
    card.style.setProperty('--y', (event.clientY - rect.top)+'px');
  });
  if (!('IntersectionObserver' in window)) return;
  const reveal = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('entered');
      reveal.unobserve(target);
    }
  }, {rootMargin:'0px 0px -2% 0px'});
  select('.caption, section:not(.hero) h2, .metrics, .project-trigger, .timeline article, .bio, .expertise>div, .credential-row, #contact, footer')
    .forEach(el => reveal.observe(el));

  // Only run the continuous loops while their sections are in view.
  const loops = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) target.classList.toggle('in-view',isIntersecting);
  });
  select('.hero, .metrics, .project-item, .architecture-mini, .timeline, .bio, .expertise, .credential-grid, #contact, footer')
    .forEach(el => loops.observe(el));
})();
