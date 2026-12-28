// What each scene does when you play with it. All case data here is made up.
(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(done => setTimeout(done, reduced.matches ? 0 : ms));
  const NS = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    parent.append(el);
    return el;
  };
  const restart = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
  const stageOf = id => $(`#${id} .art`);

  // ---- drawers: story, role match, and links that lead out of them
  const exam = $('#exam'), dossier = $('#dossier');
  document.addEventListener('click', event => {
    if (event.target.closest('[data-open-exam]')) exam.showModal();
    const close = event.target.closest('[data-close]');
    if (close) close.closest('dialog').close();
    if (event.target === exam || event.target === dossier) event.target.close();
    if (event.target.closest('dialog a[href^="#"]')) event.target.closest('dialog').close();
    const open = event.target.closest('[data-open-file]');
    if (open) {
      const room = open.closest('.room');
      const name = room.querySelector('h2').textContent;
      $('#dossier-tag').textContent = room.querySelector('.kicker').textContent;
      $('#dossier-title').textContent = name;
      $('#dossier-body').replaceChildren(...[...room.querySelector('.project-detail').children].map(n => n.cloneNode(true)));
      dossier.querySelector('[data-ask]').dataset.project = name;
      dossier.showModal();
      dossier.scrollTop = 0;
      window.sfx('pop');
    }
  });
  if (location.hash === '#match') exam.showModal();
  addEventListener('hashchange', () => { if (location.hash === '#match' && !exam.open) exam.showModal(); });

  // ---- the problem: 45 minutes, or a crew
  const face = $('.bigclock .ticks');
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, inner = i % 5 ? 82 : 74;
    make('line', {x1: 100 + Math.sin(a) * inner, y1: 100 - Math.cos(a) * inner, x2: 100 + Math.sin(a) * 85, y2: 100 - Math.cos(a) * 85}, face);
  }
  function clock(minutes) {
    const a = minutes / 60 * Math.PI * 2;
    $('#wedge').setAttribute('d', `M130 130V56A74 74 0 ${minutes > 30 ? 1 : 0} 1 ${130 + Math.sin(a) * 74} ${130 - Math.cos(a) * 74}Z`);
    $('#hand').setAttribute('transform', `rotate(${minutes * 6} 130 130)`);
    $('#mins').textContent = Math.round(minutes);
  }
  clock(45);
  const problem = $('#impact'), run = $('#run'), approve = $('#approve'), runNote = $('#run-note');
  const crew = all('.crew'), papers = all('.paper');
  const idle = runNote.textContent;
  let shown = 45, running = false;
  async function sweep(to) {
    const from = shown, start = performance.now(), length = reduced.matches ? 0 : 620;
    await new Promise(done => (function tick(now) {
      const t = length ? Math.min(1, (now - start) / length) : 1;
      shown = from + (to - from) * (1 - (1 - t) ** 3);
      clock(shown);
      if (t < 1) requestAnimationFrame(tick); else done();
    })(start));
  }
  async function runCrew() {
    if (running) return;
    running = true;
    run.disabled = true;
    problem.classList.remove('solved');
    approve.hidden = true;
    crew.forEach(c => c.classList.remove('on'));
    papers.forEach(p => p.classList.remove('done'));
    shown = 45; clock(45);
    runNote.textContent = 'The crew is waking up…';
    const jobs = ['reading the case notes', 'pulling tenant history', 'writing and running KQL', 'recalling similar cases', 'drafting for review'];
    for (const [i, minutes] of [36, 28, 19, 11, 5].entries()) {
      await wait(280);
      crew[i].classList.add('on');
      papers.slice(i * 2, i === 4 ? papers.length : i * 2 + 2).forEach(p => p.classList.add('done'));
      runNote.textContent = 'Agent ' + (i + 1) + ': ' + jobs[i] + '…';
      window.feed(jobs[i]);
      window.sfx('pop');
      await sweep(minutes);
    }
    running = false;
    run.disabled = false;
    run.textContent = 'Run it again';
    approve.hidden = false;
    runNote.textContent = 'The crew has stopped. Nothing goes out until you approve.';
    window.feed('waiting for your approval');
  }
  run.onclick = runCrew;
  approve.onclick = () => {
    approve.hidden = true;
    problem.classList.add('solved');
    runNote.textContent = 'Approved. The analyst woke up to a finished draft. (Made-up case and step timings; the 45 → 5 drop is real.)';
    window.feed('human approved the draft ✔');
    window.sfx('magic');
  };
  $('#wake').onclick = () => {
    problem.scrollIntoView({behavior: reduced.matches ? 'auto' : 'smooth'});
    setTimeout(runCrew, reduced.matches ? 0 : 900);
  };

  // ---- the Librarian: eight arms that never stop moving
  const arms = [...Array(8)].map((_, i) => ({
    angle: [-168, -142, -38, -12, 18, 62, 118, 162][i] * Math.PI / 180,
    path: make('path', {}, $('#tentacles')), tip: make('circle', {r: 11}, $('#tentacles')), reach: 1,
  }));
  let stretch = 1, stretchTo = 1;
  function wave(time) {
    stretch += (stretchTo - stretch) * .06;
    arms.forEach((arm, i) => {
      const sway = Math.sin(time / 650 + i * 1.7) * .3, length = 130 * stretch;
      const x0 = 320 + Math.cos(arm.angle) * 46, y0 = 225 + Math.sin(arm.angle) * 46;
      const mx = x0 + Math.cos(arm.angle + sway) * length * .6, my = y0 + Math.sin(arm.angle + sway) * length * .6;
      const x1 = x0 + Math.cos(arm.angle - sway * .7) * length, y1 = y0 + Math.sin(arm.angle - sway * .7) * length;
      arm.path.setAttribute('d', `M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}`);
      arm.tip.setAttribute('cx', x1); arm.tip.setAttribute('cy', y1);
    });
  }
  let waving = false;
  function loop(time) { if (waving) { wave(time); requestAnimationFrame(loop); } }
  new IntersectionObserver(([entry]) => {
    const on = entry.isIntersecting && !reduced.matches;
    if (on && !waving) requestAnimationFrame(loop);
    waving = on;
  }).observe($('#escalation'));
  wave(0);
  const tools = all('.tool'), lcd = $('#board-lcd'), plug = $('#plug');
  plug.onclick = async () => {
    plug.disabled = true;
    tools.forEach(t => t.classList.remove('on'));
    stretchTo = 1.22;
    const lines = ['Reading case notes', 'Pulling tenant history', 'Querying telemetry (KQL)', 'Finding similar cases'];
    for (let i = 0; i < 28; i++) {
      if (i % 7 === 0) { lcd.textContent = lines[i / 7] + '…'; window.feed('Librarian: ' + lines[i / 7].toLowerCase()); }
      tools[(i * 11) % 28].classList.add('on');
      if (i % 4 === 0) window.sfx('pop');
      await wait(90);
    }
    stretchTo = 1;
    lcd.textContent = 'Context ready for the analyst ✓';
    plug.disabled = false;
    window.sfx('magic');
  };

  // ---- the Spellwriter
  const queries = [
    'SigninLogs\n| where ResultType != 0\n| where TimeGenerated > ago(1d)\n| summarize Failures = count() by Location\n| order by Failures desc',
    'MailEvents\n| where Timestamp > ago(7d)\n| summarize Sent = count() by Sender\n| top 5 by Sent',
    'Alerts\n| where Timestamp > ago(1d)\n| summarize count() by bin(Timestamp, 1h)\n| render timechart',
  ];
  const printout = $('#printout'), letters = $('#letters'), brewery = stageOf('kql');
  let job = 0;
  all('[data-kql]').forEach(button => button.onclick = async () => {
    const mine = ++job;
    const query = queries[button.dataset.kql];
    const text = '> ' + button.textContent + '\n\n' + query + '\n\n✓ schema checked  ✓ ran';
    brewery.classList.add('cooking');
    window.feed('Spellwriter: brewing KQL');
    window.sfx('magic');
    const words = query.split(/[\s|()]+/).filter(w => w.length > 2);
    letters.replaceChildren();
    if (!reduced.matches) words.slice(0, 10).forEach((word, i) => {
      const t = make('text', {x: 250 + (i * 53) % 150, y: 290}, letters);
      t.textContent = word;
      t.style.cssText = `--x:${(i % 2 ? 1 : -1) * (20 + i * 9)}px;--r:${(i % 2 ? 1 : -1) * 14}deg;animation-delay:${i * .18}s;opacity:0`;
    });
    for (let n = 2; n <= text.length + 1 && mine === job; n += 2) {
      printout.textContent = text.slice(0, n);
      printout.parentElement.scrollTop = 1e4;
      await wait(16);
    }
    if (mine === job) { brewery.classList.remove('cooking'); window.feed('Spellwriter: query ran ✓'); }
  });

  // ---- the Workshop
  const fitted = new Set(), workshop = stageOf('studio');
  all('[data-add]').forEach(button => button.onclick = () => {
    const part = button.dataset.add;
    fitted.has(part) ? fitted.delete(part) : fitted.add(part);
    button.setAttribute('aria-pressed', fitted.has(part));
    $(`[data-part="${part}"]`).classList.toggle('on', fitted.has(part));
    const note = $('#studio-note'), blocked = fitted.size === 4 && !fitted.has('approval');
    note.textContent = fitted.size === 5 ? 'It is alive! Ready to work, with a human gate.'
      : blocked ? 'Locked: consequential actions need human approval.' : fitted.size + ' of 5 parts fitted';
    workshop.classList.toggle('built', fitted.size === 5);
    if (blocked) restart(workshop, 'blocked'); else workshop.classList.remove('blocked');
    if (fitted.size === 5) window.feed('Workshop: a new agent woke up');
    window.sfx(fitted.size === 5 ? 'magic' : blocked ? 'no' : 'pop');
  });

  // ---- the Bell Keeper never acts without a yes
  const tower = stageOf('incident'), pager = $('#pager-text');
  const [actions, confirm] = all('#incident .keys');
  let action, ringAgain;
  all('[data-act]').forEach(button => button.onclick = () => {
    action = button.dataset.act;
    clearTimeout(ringAgain);
    tower.classList.remove('calm');
    tower.classList.add('asking');
    pager.textContent = 'May I ' + action.toLowerCase() + ' this incident?';
    actions.hidden = true; confirm.hidden = false;
    confirm.querySelector('button').focus({preventScroll: true});
    window.feed('Keeper: asking permission');
    window.sfx('bell');
  });
  all('[data-confirm]').forEach(button => button.onclick = () => {
    const yes = button.dataset.confirm === 'yes';
    tower.classList.remove('asking');
    tower.classList.toggle('calm', yes);
    pager.textContent = yes ? action + ' confirmed by a human ✓' : 'Cancelled. Nothing changed.';
    confirm.hidden = true; actions.hidden = false;
    window.feed(yes ? 'Keeper: done, with your yes' : 'Keeper: stood down');
    window.sfx(yes ? 'magic' : 'no');
    if (yes) ringAgain = setTimeout(() => { tower.classList.remove('calm'); pager.textContent = 'SEV 2: mail flow degraded in 2 regions.'; }, 9000);
  });

  // ---- the Ghost can look, never touch
  const crypt = stageOf('devops');
  $('#force').onclick = () => {
    restart(crypt, 'denied');
    $('#force-note').textContent = 'Its hand went straight through. Every mutation is disabled.';
    window.feed('Ghost: cannot delete (read only)');
    window.sfx('no');
  };

  // ---- the Twins
  const slide = $('#slide'), mirror = stageOf('dlp');
  const rows = [...mirror.querySelectorAll('.sheet')].map(sheet => [...sheet.querySelectorAll('.row')]);
  slide.oninput = () => {
    const over = slide.value / 100, done = slide.value >= 96;
    mirror.style.setProperty('--over', over);
    mirror.classList.toggle('scanning', slide.value > 0 && !done);
    for (const sheet of rows) sheet.forEach((row, i) => row.classList.toggle('seen', over * 5 >= i + .5));
    if (done && !mirror.classList.contains('compared')) { window.feed('Twins: 3 differences found'); window.sfx('magic'); }
    mirror.classList.toggle('compared', done);
    $('#dlp-note').textContent = done ? '1 missed · 1 false positive · 1 value differs' : slide.value > 0 ? 'comparing…' : 'sample data';
  };

  // ---- the Watcher ranks, you decide
  const watch = stageOf('insider');
  all('[data-call]').forEach(button => button.onclick = () => {
    const escalated = button.dataset.call === 'Escalated';
    watch.classList.toggle('escalated', escalated);
    watch.classList.toggle('dismissed', !escalated);
    $('#call-note').textContent = button.dataset.call + ' by you. The agent only ranked it.';
    window.feed('Watcher: your call recorded');
    window.sfx(escalated ? 'bell' : 'pop');
  });

  // ---- potion shelf: pick an ingredient, light up the agents that use it
  const labels = $('.labels'), skills = new Map();
  for (const room of all('.room'))
    for (const tag of room.querySelectorAll('.project-stack span')) {
      if (!skills.has(tag.textContent)) skills.set(tag.textContent, []);
      skills.get(tag.textContent).push(room);
    }
  const found = document.createElement('p');
  found.className = 'found';
  found.setAttribute('role', 'status');
  for (const [skill, rooms] of [...skills].sort((a, b) => b[1].length - a[1].length)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = skill;
    button.setAttribute('aria-pressed', false);
    button.onclick = () => {
      labels.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === button));
      all('.room').forEach(room => room.classList.toggle('lit', rooms.includes(room)));
      found.replaceChildren('Used by ', ...rooms.flatMap((room, i) => {
        const link = document.createElement('a');
        link.href = '#' + room.id;
        link.textContent = room.dataset.name;
        return i ? [', ', link] : [link];
      }));
      window.sfx('pop');
    };
    labels.append(button);
  }
  labels.after(found);

  // ---- jars and charms
  all('.card').forEach(card => card.onclick = () => {
    card.setAttribute('aria-expanded', card.getAttribute('aria-expanded') !== 'true');
    window.sfx('pop');
  });
  all('.medal').forEach(medal => medal.onclick = () => { restart(medal, 'swing'); window.sfx('bell'); });

  // ---- the constellation joins up its own stars
  const box = $('.constellation'), line = $('#lines path');
  function join() {
    const base = box.getBoundingClientRect();
    const points = [0, 1, 2, 5, 4, 3, 6, 7, 8].map(i => {
      const seal = box.querySelectorAll('.seal')[i];
      return `${seal.offsetLeft + seal.offsetWidth / 2} ${seal.offsetTop + seal.parentElement.offsetTop + (i % 3 === 1 && innerWidth > 900 ? 26 : 0) - 6}`;
    });
    if (base.width) line.setAttribute('d', 'M' + points.join('L'));
  }
  new ResizeObserver(join).observe(box);

  // ---- sunrise
  $('#stamp').onclick = () => {
    const dawn = $('#contact');
    restart(dawn, 'hired');
    $('#stamp').textContent = 'Excellent choice ✓';
    window.speak('Excellent choice. The address is right below.');
    window.feed('★ human hired (your call)');
    window.sfx('magic');
    if (reduced.matches) return;
    const from = $('#stamp').getBoundingClientRect();
    for (let i = 0; i < 110; i++) {
      const scrap = document.createElement('i');
      scrap.className = 'scrap';
      scrap.style.color = ['#ffb648', '#7df2b0', '#b794ff', '#ff7fb6', '#fff3c4'][i % 5];
      document.body.append(scrap);
      const x = from.left + from.width / 2, y = from.top;
      const angle = Math.random() * Math.PI * 2, far = 80 + Math.random() * Math.min(520, innerWidth * .55);
      const tx = x + Math.cos(angle) * far, ty = y + Math.sin(angle) * far * .7;
      scrap.animate([
        {transform: `translate(${x}px,${y}px) scale(1.2)`, opacity: 1},
        {transform: `translate(${tx}px,${ty}px) scale(1)`, opacity: 1, offset: .55},
        {transform: `translate(${tx}px,${ty + 160}px) scale(.2)`, opacity: 0},
      ], {duration: 1400 + Math.random() * 900, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'forwards'}).onfinish = () => scrap.remove();
    }
  };
})();
