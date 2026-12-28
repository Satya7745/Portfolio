// The living night: sky that turns to dawn, a crew that patrols the page and catches bugs,
// a live feed of what they are up to, and a mascot who shows you around.
(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  // ---- synthesized sound, off until asked for
  let audio, sound = false;
  window.sfx = name => {
    if (!sound) return;
    const now = audio.currentTime;
    const tone = (from, to, length, volume, type = 'sine', delay = 0) => {
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, now + delay);
      osc.frequency.exponentialRampToValueAtTime(to, now + delay + length);
      gain.gain.setValueAtTime(volume, now + delay);
      gain.gain.exponentialRampToValueAtTime(.001, now + delay + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(now + delay); osc.stop(now + delay + length + .02);
    };
    if (name === 'pop') tone(320, 900, .09, .12, 'triangle');
    if (name === 'zap') tone(1400, 90, .18, .09, 'sawtooth');
    if (name === 'bell') { tone(880, 870, .7, .12); tone(1320, 1310, .5, .06); }
    if (name === 'magic') [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, .28, .08, 'sine', i * .07));
    if (name === 'no') tone(180, 110, .25, .12, 'square');
  };
  $('#sound').onclick = event => {
    sound = !sound;
    if (sound) { audio ||= new AudioContext(); audio.resume(); }
    event.currentTarget.textContent = sound ? 'Sound on' : 'Sound off';
    event.currentTarget.setAttribute('aria-pressed', sound);
    window.sfx('magic');
  };

  // ---- live feed
  const feedList = $('#feed ol');
  const panel = $('#feed');
  let restFeed;
  window.feed = line => {
    panel.classList.remove('quiet');
    clearTimeout(restFeed);
    restFeed = setTimeout(() => panel.classList.add('quiet'), 3500);
    const li = document.createElement('li');
    li.textContent = line;
    feedList.append(li);
    while (feedList.children.length > 4) feedList.firstChild.remove();
  };

  // ---- the mascot says its line, then gets out of the way
  const say = $('#say');
  let typing, hush;
  window.speak = text => {
    clearInterval(typing);
    clearTimeout(hush);
    say.classList.remove('quiet');
    hush = setTimeout(() => say.classList.add('quiet'), 6000);
    if (reduced.matches) { say.textContent = text; return; }
    let n = 0;
    typing = setInterval(() => {
      say.textContent = text.slice(0, ++n);
      if (n >= text.length) clearInterval(typing);
    }, 20);
  };

  // ---- the name drops in one letter at a time
  let letter = 0;
  all('.hero h1 span').forEach(span => {
    const letters = [...span.textContent].map(ch => {
      const i = document.createElement('i');
      i.textContent = ch === ' ' ? '\u00a0' : ch;
      i.style.setProperty('--i', letter++);
      i.setAttribute('aria-hidden', 'true');
      return i;
    });
    span.replaceChildren(...letters);
  });

  // ---- reveal scenes, announce them
  root.classList.add('js');
  const seen = new Set();
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
    }
  }, {rootMargin: '0px 0px -12% 0px'});
  all('.scene, .chapter, .ticket').forEach(el => reveal.observe(el));
  all('.chapter.rise').forEach(el => reveal.observe(el));
  let current;
  const narrate = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting || target === current) continue;
      current = target;
      document.body.classList.toggle('at-top', target.id === 'top');
      window.speak(target.dataset.say);
      if (!seen.has(target)) { seen.add(target); window.feed('arrived: ' + target.dataset.name.toLowerCase()); }
    }
  }, {rootMargin: '-45% 0px -45% 0px'});
  all('.scene').forEach(el => narrate.observe(el));
  const lanterns = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('on');
  }), {rootMargin: '0px 0px -30% 0px'});
  all('.ticket').forEach(el => lanterns.observe(el));

  // ---- the sky follows the scroll from midnight to sunrise
  const stops = [[0, [10, 6, 32], [35, 17, 80]], [.45, [19, 9, 48], [62, 25, 96]], [.82, [30, 14, 66], [130, 50, 110]], [1, [58, 34, 102], [255, 140, 96]]];
  const moon = $('#moon'), sun = $('#sun'), progress = $('#progress');
  function sky() {
    const p = Math.min(1, Math.max(0, scrollY / (root.scrollHeight - innerHeight || 1)));
    const b = stops.findIndex(s => s[0] >= p) || 1, [from, to] = [stops[b - 1], stops[b]];
    const t = (p - from[0]) / (to[0] - from[0]);
    for (const [name, k] of [['--sky1', 1], ['--sky2', 2]])
      root.style.setProperty(name, `rgb(${from[k].map((v, i) => Math.round(v + (to[k][i] - v) * t))})`);
    // The moon arcs across and sets; the sun comes up for the last stretch.
    const vw = innerWidth, vh = innerHeight;
    moon.style.translate = `${vw * (.74 - .7 * p)}px ${vh * (.09 - .2 * Math.sin(Math.PI * p))}px`;
    moon.style.opacity = .92 * Math.max(0, Math.min(1, (.8 - p) / .2));
    moon.style.scale = 1 - Math.min(.62, p * 3);
    const dawn = Math.max(0, (p - .82) / .18);
    sun.style.translate = `-50% ${100 - dawn * 82}%`;
    sun.style.opacity = dawn;
    progress.style.scale = p + ' 1';
  }
  addEventListener('scroll', sky, {passive: true});
  addEventListener('resize', sky);
  sky();

  // ---- the swarm: stars, fireflies, patrolling agents and the bugs they hunt
  const canvas = $('#swarm'), ink = canvas.getContext('2d');
  const body = new Path2D(window.CRITTER_BODY);
  let W = 0, H = 0;
  function size() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    canvas.width = W * ratio; canvas.height = H * ratio;
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (reduced.matches) draw(0);
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  const small = matchMedia('(max-width:620px)').matches;
  const stars = Array.from({length: small ? 50 : 120}, () => ({x: Math.random(), y: Math.random(), r: rand(.4, 1.6), t: rand(0, 7)}));
  const flies = Array.from({length: small ? 10 : 24}, () => ({x: Math.random(), y: Math.random(), t: rand(0, 7), s: rand(.3, 1)}));
  const agents = ['#b794ff', '#7df2b0', '#6fc3ff', '#ff9a4d', '#ff7fb6'].slice(0, small ? 2 : 5).map((color, i) =>
    ({name: ['Librarian', 'Spellwriter', 'Keeper', 'Ghost', 'Watcher'][i], color, side: i % 2 === 1, x: i % 2 ? innerWidth - 40 : 40, y: 140 + i * 110, vx: 0, vy: 0, t: i * 2, goal: null, bug: null, joy: 0}));
  let bugs = [], sparks = [], caught = 0;

  // Width of the strip at each side that holds no text.
  const lane = () => Math.max(small ? 26 : 56, (W - 1144) / 2);
  const inLane = (x, side) => side ? Math.max(W - lane(), Math.min(W - 14, x)) : Math.min(lane(), Math.max(14, x));
  function release(x, y) {
    if (bugs.length >= (small ? 2 : 4)) return;
    const side = x === undefined ? Math.random() < .5 : x > W / 2;
    bugs.push({x: x ?? (side ? W + 20 : -20), y: y ?? rand(90, H - 150), side, vx: (side ? -1 : 1) * rand(.3, .8), vy: rand(-.5, .5), t: rand(0, 7), age: 0});
    window.feed('⚠ a bug crawled in');
  }
  function catchBug(bug, who) {
    if (!bugs.includes(bug)) return;
    bugs = bugs.filter(b => b !== bug);
    for (let i = 0; i < 22; i++) sparks.push({x: bug.x, y: bug.y, vx: rand(-4, 4), vy: rand(-4, 4), life: 1, color: who?.color || '#ffd166'});
    caught++;
    $('#caught').textContent = caught;
    const badge = $('.caught');
    badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
    window.feed(who ? `✔ ${who.name} caught a bug` : '✔ you caught a bug');
    window.sfx('zap');
  }
  addEventListener('pointerdown', event => {
    if (event.target.closest('button,a,input,textarea,dialog,label')) return;
    const bug = bugs.find(b => Math.hypot(b.x - event.clientX, b.y - event.clientY) < 34);
    if (bug) catchBug(bug);
  });

  function step() {
    for (const bug of bugs) {
      bug.age++; bug.t += .12;
      bug.vx += rand(-.07, .07); bug.vy += rand(-.07, .07);
      bug.vx = Math.max(-1.3, Math.min(1.3, bug.vx)); bug.vy = Math.max(-1, Math.min(1, bug.vy));
      bug.x += bug.vx; bug.y += bug.vy;
      const lo = bug.side ? W - lane() : 16, hi = bug.side ? W - 16 : lane();
      if (bug.age > 40 && (bug.x < lo && bug.vx < 0 || bug.x > hi && bug.vx > 0)) bug.vx *= -1;
      if (bug.y < 80 && bug.vy < 0 || bug.y > H - 24 && bug.vy > 0) bug.vy *= -1;
      // A free agent takes the job once you have had a moment to get there first.
      if (bug.age > 200 && !agents.some(a => a.bug === bug)) {
        const free = agents.filter(a => !a.bug && a.side === bug.side).sort((a, b) => Math.hypot(a.x - bug.x, a.y - bug.y) - Math.hypot(b.x - bug.x, b.y - bug.y))[0];
        if (free) { free.bug = bug; window.feed(`${free.name} is on it`); }
      }
    }
    for (const agent of agents) {
      agent.t += .03;
      if (agent.bug && !bugs.includes(agent.bug)) agent.bug = null;
      // Patrol the margins so the words stay readable.
      if (!agent.goal || Math.random() < .004)
        agent.goal = {x: agent.side ? rand(W - lane() * .8, W - 24) : rand(24, lane() * .8), y: rand(100, H - 190)};
      const to = agent.bug || agent.goal;
      const dx = to.x - agent.x, dy = to.y - agent.y, far = Math.hypot(dx, dy) || 1;
      const pull = agent.bug ? .3 : .045;
      agent.vx = (agent.vx + dx / far * pull) * .95;
      agent.vy = (agent.vy + dy / far * pull) * .95;
      agent.x = inLane(agent.x + agent.vx, agent.side); agent.y += agent.vy;
      if (agent.bug && far < 26) { catchBug(agent.bug, agent); agent.bug = null; agent.joy = 60; }
      if (agent.joy) agent.joy--;
    }
    for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vy += .08; s.life -= .024; }
    sparks = sparks.filter(s => s.life > 0);
  }

  function dot(x, y, r, color, alpha = 1) {
    ink.globalAlpha = alpha; ink.fillStyle = color;
    ink.beginPath(); ink.arc(x, y, r, 0, 7); ink.fill();
    ink.globalAlpha = 1;
  }
  function draw(time) {
    ink.clearRect(0, 0, W, H);
    for (const s of stars) dot(s.x * W, (s.y * H * 1.4 - scrollY * .04 % (H * 1.4) + H * 1.4) % (H * 1.4), s.r, '#fff', .35 + .35 * Math.sin(time / 700 + s.t));
    for (const f of flies) {
      const x = f.x * W + Math.sin(time / 2400 * f.s + f.t) * 60, y = f.y * H + Math.cos(time / 1900 * f.s + f.t) * 40;
      const glow = .5 + .5 * Math.sin(time / 500 + f.t * 3);
      dot(x, y, 7, '#e9ff8a', .08 * glow); dot(x, y, 1.8, '#f4ffc0', glow);
    }
    for (const bug of bugs) {
      ink.save(); ink.translate(bug.x, bug.y);
      ink.strokeStyle = '#ff5d73'; ink.lineWidth = 2.5; ink.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const side = i < 3 ? -1 : 1, leg = (i % 3 - 1) * 8, kick = Math.sin(bug.t * 2 + i * 2) * 4;
        ink.beginPath(); ink.moveTo(side * 9, leg * .6); ink.lineTo(side * 18, leg + kick); ink.stroke();
      }
      dot(0, 0, 19, '#ff5d73', .18); dot(0, 0, 11, '#c2224a');
      dot(-4, -3, 3, '#ffe36e'); dot(4, -3, 3, '#ffe36e'); dot(-4, -3, 1.3, '#220'); dot(4, -3, 1.3, '#220');
      ink.restore();
    }
    for (const agent of agents) {
      ink.save();
      ink.translate(agent.x, agent.y + Math.sin(agent.t * 2) * 5 - (agent.joy ? Math.abs(Math.sin(agent.joy / 6)) * 14 : 0));
      ink.rotate(Math.max(-.3, Math.min(.3, agent.vx * .08)));
      const scale = small ? .3 : .42;
      ink.scale(scale, scale);
      ink.fillStyle = agent.color; ink.globalAlpha = .92; ink.fill(body); ink.globalAlpha = 1;
      const gx = Math.max(-4, Math.min(4, agent.vx * 3)), gy = Math.max(-4, Math.min(4, agent.vy * 3));
      for (const side of [-1, 1]) { dot(side * 15, -12, 12, '#fff'); dot(side * 15 + gx, -12 + gy, 6, '#1a0d30'); }
      ink.strokeStyle = '#1a0d30'; ink.lineWidth = 4; ink.beginPath(); ink.arc(0, 7, 9, .3, 2.84); ink.stroke();
      ink.strokeStyle = '#fff'; ink.lineWidth = 3; ink.beginPath(); ink.moveTo(0, -48); ink.lineTo(12, -66); ink.stroke();
      dot(13, -68, 6, agent.bug ? '#ff5d73' : '#7df2b0');
      ink.restore();
    }
    for (const s of sparks) dot(s.x, s.y, 2.6 * s.life + .6, s.color, s.life);
  }

  let last = 0;
  function frame(time) {
    requestAnimationFrame(frame);
    // Physics at a steady 60 steps a second, whatever the screen does.
    let due = Math.min(4, Math.floor((time - last) / 16.6));
    if (due < 1) return;
    last = time;
    while (due--) step();
    draw(time);
  }
  addEventListener('resize', size);
  size();
  if (!reduced.matches) {
    requestAnimationFrame(frame);
    setTimeout(() => release(W - 40, H * .6), 2500);
    setInterval(() => { if (!document.hidden) release(); }, 9000);
  }
  window.swarm = {release, get bugs() { return bugs; }, get caught() { return caught; }};
  window.feed('crew clocked in');
})();
