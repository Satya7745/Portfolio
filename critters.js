// The night-shift crew: one little creature, drawn once, recoloured for every job.
(() => {
  const BODY = 'M-42 40V-6C-42-34-23-50 0-50S42-34 42-6V40Q31.5 28 21 40Q10.5 52 0 40Q-10.5 28-21 40Q-31.5 52-42 40Z';
  const markup = (color, hat, ghost) => `<g class="bob">
    <path class="stem" d="M0-48q2-14 14-18"/><circle class="bulb" cx="15" cy="-67" r="5"/>
    <path class="body" d="${BODY}" fill="${color}"${ghost ? ' fill-opacity=".8"' : ''}/>
    <g class="lids"><ellipse class="eye" cx="-15" cy="-12" rx="11" ry="14"/><ellipse class="eye" cx="15" cy="-12" rx="11" ry="14"/>
      <g class="look"><circle class="pupil" cx="-15" cy="-11" r="6"/><circle class="pupil" cx="15" cy="-11" r="6"/><circle class="eye" cx="-13" cy="-14" r="2"/><circle class="eye" cx="17" cy="-14" r="2"/></g></g>
    <ellipse class="cheek" cx="-27" cy="7" rx="7" ry="4"/><ellipse class="cheek" cx="27" cy="7" rx="7" ry="4"/>
    <path class="mouth" d="M-9 9q9 10 18 0"/>
    ${hat === 'wizard' ? '<path class="hat" d="M-38-40Q0-52 38-40L22-46L2-104L-20-46Z"/><path class="star" d="M2-78l3 7 7 1-6 5 2 7-6-4-6 4 2-7-6-5 7-1z"/>' : ''}
  </g>`;

  document.querySelectorAll('.critter').forEach((g, i) => {
    g.style.setProperty('--d', (-(i * .37) % 3) + 's');
    g.innerHTML = markup(g.dataset.critter, g.dataset.hat, g.dataset.ghost);
  });
  window.CRITTER_BODY = BODY;
  window.critterMarkup = markup;

  // Every pair of eyes follows the pointer.
  let x = innerWidth / 2, y = innerHeight / 3, queued = false;
  function look() {
    queued = false;
    for (const g of document.querySelectorAll('.critter')) {
      const box = g.getBoundingClientRect();
      if (!box.width || box.bottom < 0 || box.top > innerHeight) continue;
      const dx = x - (box.left + box.width / 2), dy = y - (box.top + box.height / 2), far = Math.hypot(dx, dy) || 1;
      const pupils = g.querySelector('.look');
      if (pupils) pupils.style.translate = `${dx / far * 4.5}px ${dy / far * 5}px`;
    }
  }
  const aim = e => { x = e.clientX; y = e.clientY; if (!queued) { queued = true; requestAnimationFrame(look); } };
  addEventListener('pointermove', aim, {passive: true});
  addEventListener('pointerdown', aim, {passive: true});
})();
