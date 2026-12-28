// An agent that reads along while you type, then carries your words off to find the answer.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    el.setAttribute('aria-hidden', 'true');
    if (text) el.textContent = text;
    return el;
  };
  const creature = cls => {
    const el = make('div', cls);
    el.innerHTML = `<svg viewBox="-50 -76 100 130">${window.critterMarkup('#7df2b0')}</svg>`;
    return el;
  };

  // Where each word, and the caret, sit inside a textarea. A hidden twin does the measuring.
  function layout(field, caret) {
    const text = field.value, style = getComputedStyle(field), twin = make('div', 'twin-text');
    for (const key of ['font', 'letterSpacing', 'lineHeight', 'padding', 'textIndent', 'textTransform']) twin.style[key] = style[key];
    twin.style.width = field.clientWidth + 'px';
    twin.textContent = text + '\u200b';
    field.parentElement.append(twin);
    const base = twin.getBoundingClientRect(), node = twin.firstChild, range = document.createRange();
    const scale = base.width / twin.offsetWidth || 1;
    const line = parseFloat(style.lineHeight) || 30;
    const box = (from, to) => {
      range.setStart(node, from); range.setEnd(node, to);
      const r = range.getClientRects()[0] || base;
      return {x: (r.left - base.left) / scale, y: (r.top - base.top) / scale - field.scrollTop, w: r.width / scale, h: r.height / scale};
    };
    const words = [...text.matchAll(/\S+/g)].map(m => ({text: m[0], start: m.index, ...box(m.index, m.index + m[0].length)}));
    const at = box(caret, caret + 1);
    // The top of the line the caret is on.
    const top = at.y - (line - at.h) / 2;
    twin.remove();
    return {words, x: at.x, top, line};
  }

  const walkers = new Map();
  function attach(field) {
    const home = field.parentElement;
    const pal = creature('walker'), tag = make('b', 'walker-tag'), mark = make('i', 'reading');
    pal.append(tag);
    home.append(mark, pal);
    function update() {
      if (!field.clientWidth) return;
      field.style.height = 'auto';
      const line = parseFloat(getComputedStyle(field).lineHeight);
      field.style.height = Math.min(field.scrollHeight, line * 3) + 'px';
      const caret = field.selectionEnd ?? field.value.length;
      const m = layout(field, caret);
      const count = m.words.filter(w => w.start < caret).length;
      const word = m.words[count - 1];
      const x = Math.max(4, Math.min(field.clientWidth - 8, m.x));
      pal.style.translate = `${field.offsetLeft + x}px ${field.offsetTop + Math.max(0, m.top)}px`;
      const letter = field.value[caret - 1];
      tag.textContent = !count ? 'type, I am reading' : `word ${count}${letter && letter.trim() ? ' · ' + letter : ''}`;
      tag.classList.toggle('left', x > field.clientWidth * .6);
      pal.classList.toggle('busy', count > 0);
      // Light up the word being read.
      if (word) {
        mark.style.translate = `${field.offsetLeft + word.x}px ${field.offsetTop + word.y + word.h + 1}px`;
        mark.style.width = word.w + 'px';
      }
      mark.hidden = !word || word.y < -4 || word.y > field.clientHeight;
    }
    field.addEventListener('input', () => {
      update();
      if (!reduced.matches) pal.firstElementChild.animate([{translate: '0 0'}, {translate: '0 -7px'}, {translate: '0 0'}], 170);
    });
    for (const type of ['keyup', 'click', 'focus', 'scroll']) field.addEventListener(type, update);
    field.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
      event.preventDefault();
      field.form.requestSubmit();
    });
    new ResizeObserver(update).observe(home);
    walkers.set(field, {pal, mark, update});
    document.fonts.ready.then(update);
    update();
  }

  let flight;
  function depart(field) {
    flight?.cancel();
    const walker = walkers.get(field);
    const rest = () => { field.style.height = ''; walker?.update(); };
    if (reduced.matches || !walker) return {arrive: async () => rest(), cancel: rest};

    const m = layout(field, field.value.length), base = field.getBoundingClientRect();
    const host = field.closest('dialog') || document.body;
    const words = m.words.slice(0, 40).map(w => ({text: w.text, x: base.left + w.x, y: base.top + Math.max(0, Math.min(base.height - w.h, w.y)), w: w.w, h: w.h}));
    const things = [], courier = creature('courier'), font = getComputedStyle(field).font;
    const add = el => { things.push(el); host.append(el); return el; };
    let live = true, trail;
    add(courier);
    walker.pal.classList.add('away');
    walker.mark.hidden = true;

    const at = (x, y, s = 1) => `translate(${x - 34}px,${y - 62}px) scale(${s})`;
    const fly = (frames, duration, easing = 'ease-in-out') => {
      const animation = courier.animate(frames.map(([x, y, s]) => ({transform: at(x, y, s)})), {duration, easing, fill: 'forwards'});
      return animation.finished.catch(() => {});
    };
    const start = walker.pal.getBoundingClientRect();
    let here = [start.left + start.width / 2, start.top + start.height / 2];

    const out = (async () => {
      // 1. Run along the sentence, scooping up every word.
      const gather = Math.min(1100, 260 + words.length * 85);
      const chips = words.map(w => {
        const chip = add(make('span', 'chip-word', w.text));
        chip.style.font = font;
        chip.style.left = w.x + 'px';
        chip.style.top = w.y + 'px';
        return chip;
      });
      chips.forEach((chip, i) => chip.animate(
        [{translate: '0 0', scale: 1, opacity: 1}, {translate: '0 -16px', scale: 1.25, opacity: 1, offset: .4}, {translate: '0 -30px', scale: .1, opacity: 0}],
        {delay: gather * (i + .6) / (words.length + .2), duration: 300, fill: 'forwards'}));
      const stops = words.map(w => [w.x + w.w / 2, w.y - 2]);
      if (stops.length) {
        await fly([here, ...stops], gather, 'linear');
        here = stops.at(-1);
        await wait(120);
      }
      chips.forEach(chip => chip.remove());
      if (!live) return;
      courier.classList.add('loaded');
      // 2. Off into the night: to the moon if it is up, otherwise deep into the sky.
      const moon = document.querySelector('[data-hunt]') || document.querySelector('#moon'), box = moon?.getBoundingClientRect();
      const up = moon && +getComputedStyle(moon).opacity > .3 && box.bottom > 40 && box.left < innerWidth - 40;
      const spot = up ? [box.left + box.width / 2, box.top + box.height / 2] : [innerWidth * .24, innerHeight * .24];
      const far = [Math.max(105, Math.min(innerWidth - 105, spot[0])), Math.max(105, Math.min(innerHeight - 130, spot[1]))];
      trail = setInterval(() => {
        const r = courier.getBoundingClientRect();
        const dot = add(make('i', 'trail'));
        dot.style.left = r.left + r.width / 2 + (Math.random() - .5) * 18 + 'px';
        dot.style.top = r.top + r.height * .7 + (Math.random() - .5) * 18 + 'px';
        setTimeout(() => dot.remove(), 700);
      }, 35);
      await fly([[...here, 1], [(here[0] + far[0]) / 2, Math.min(here[1], far[1]) - 110, .85], [...far, .62]], 620);
      clearInterval(trail);
      here = far;
      if (!live) return;
      // 3. Search out there, with the words circling.
      const hunt = add(make('div', 'hunt'));
      hunt.style.left = far[0] + 'px';
      hunt.style.top = far[1] + 'px';
      const picks = words.filter(w => w.text.length > 2).slice(0, 6);
      picks.forEach((w, i) => {
        const orbit = make('span', 'orbit-word', w.text);
        orbit.style.setProperty('--a', i * 360 / picks.length + 'deg');
        hunt.append(orbit);
      });
      hunt.append(make('b', 'hunt-label', 'searching the portfolio…'));
    })();

    const trip = {
      async arrive(found = true) {
        await out;
        if (!live) return;
        await wait(550);
        if (!live) return;
        things.filter(el => el.className === 'hunt').forEach(el => el.remove());
        // 4. Fly home with the answer.
        const log = (host.querySelector('[data-home]') || host.querySelector('#log'))?.getBoundingClientRect() || base;
        const home = [log.left + 46, log.bottom - 34];
        courier.classList.toggle('loaded', found);
        courier.classList.toggle('empty', !found);
        await fly([[...here, .62], [(here[0] + home[0]) / 2, Math.min(here[1], home[1]) - 90, .9], [...home, 1]], 640, 'cubic-bezier(.3,.7,.2,1)');
        if (!live) return;
        courier.animate([{opacity: 1}, {opacity: 0}], {delay: 180, duration: 260, fill: 'forwards'}).finished.then(trip.cancel, () => {});
        await wait(160);
      },
      cancel() {
        live = false;
        clearInterval(trail);
        things.forEach(el => el.remove());
        walker.pal.classList.remove('away');
        rest();
      },
    };
    flight = trip;
    return trip;
  }

  // The answer arrives a word at a time.
  function reveal(row, text) {
    if (reduced.matches) return;
    const parts = text.split(/(\s+)/), step = Math.min(34, 1500 / parts.length);
    row.replaceChildren(...parts.map((part, i) => {
      if (!part.trim()) return document.createTextNode(part);
      const span = document.createElement('span');
      span.className = 'said';
      span.textContent = part;
      span.style.animationDelay = i * step + 'ms';
      return span;
    }));
  }

  window.courier = {depart, reveal};
  document.querySelectorAll('textarea[data-walker]').forEach(attach);
  document.querySelector('#assistant')?.addEventListener('close', () => flight?.cancel());

  // The search bar on the first screen hands its question to the chat.
  const bar = document.querySelector('#askbar'), heroField = document.querySelector('#hero-field');
  bar.addEventListener('submit', event => {
    event.preventDefault();
    const question = heroField.value.trim();
    if (!question) return heroField.focus();
    if (window.agentAsk) return window.agentAsk(question, heroField);
    heroField.value = '';
    walkers.get(heroField).update();
    const dialog = document.querySelector('#assistant'), field = document.querySelector('#ask-field');
    if (!dialog.open) dialog.showModal();
    field.value = question;
    // Let the window settle, show the words, then send.
    setTimeout(() => {
      walkers.get(field).update();
      setTimeout(() => field.form.requestSubmit(), 250);
    }, 380);
  });
})();
