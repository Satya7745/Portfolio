// Product-style touches for the first screen. The typing agent itself lives in courier.js.
(() => {
  // A plain round assistant mark in place of the cartoon creature.
  window.critterMarkup = () => '<circle r="34" fill="#1d4ed8"/><path fill="#fff" d="M0-19Q3-3 19 0Q3 3 0 19Q-3 3-19 0Q-3-3 0-19Z"/>';
  window.sfx = () => {};

  // Suggested questions drop into the search bar.
  document.querySelectorAll('[data-fill]').forEach(chip => chip.onclick = () => {
    const field = document.querySelector('#hero-field');
    field.value = chip.textContent;
    field.focus();
    field.dispatchEvent(new Event('input'));
  });

  // Filter the project cards.
  const filters = [...document.querySelectorAll('.filters button')];
  filters.forEach(button => button.onclick = () => {
    filters.forEach(b => b.setAttribute('aria-pressed', b === button));
    document.querySelectorAll('.card').forEach(card => { card.hidden = button.dataset.kind !== 'all' && card.dataset.kind !== button.dataset.kind; });
  });

  // Numbers count up once.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('[data-count]').forEach(el => {
      const end = +el.dataset.count, start = performance.now();
      (function tick(now) {
        const t = Math.min(1, (now - start) / 900);
        el.textContent = Math.round(end * (1 - (1 - t) ** 3)) + (el.dataset.after || '');
        if (t < 1) requestAnimationFrame(tick);
      })(start);
    });
  }
})();
