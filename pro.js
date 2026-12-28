// The first screen behaves like an agent: it plans, calls tools, waits for approval and answers questions in place.
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The typing agent drawn by courier.js, as a glowing assistant mark.
  window.critterMarkup = () => '<defs><linearGradient id="orb" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#8b6cff"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs><circle r="34" fill="url(#orb)"/><path fill="#fff" d="M0-19Q3-3 19 0Q3 3 0 19Q-3 3-19 0Q-3-3 0-19Z"/>';
  window.sfx = () => {};

  const trace = $('#trace'), decide = $('#decide'), graph = $('.graph'), clock = $('#run-clock'), mode = $('#mode'), pauseButton = $('#pause');
  const stopped = Symbol('stopped');
  let token = 0, paused = false, seconds = 45 * 60;

  // Waiting that respects Pause and ends quietly when a newer run takes over.
  async function sleep(ms, run) {
    let left = still ? 0 : ms;
    do {
      const step = Math.min(40, left);
      await new Promise(done => setTimeout(done, step));
      if (run !== token) throw stopped;
      if (!paused) left -= step;
    } while (left > 0);
  }

  function line(kind, text = '') {
    const row = document.createElement('p'), label = document.createElement('b'), body = document.createElement('span');
    row.className = kind;
    label.textContent = kind === 'code' ? '' : kind;
    body.textContent = text;
    row.append(label, body);
    trace.append(row);
    trace.scrollTop = trace.scrollHeight;
    return body;
  }
  async function say(kind, text, run) {
    const body = line(kind);
    for (let i = 3; !still && i < text.length; i += 3) {
      body.textContent = text.slice(0, i);
      trace.scrollTop = trace.scrollHeight;
      await sleep(16, run);
    }
    body.textContent = text;
    trace.scrollTop = trace.scrollHeight;
  }

  function light(on = [], edges = [], done = []) {
    all('[data-node]').forEach(node => {
      node.classList.toggle('on', on.includes(node.dataset.node));
      node.classList.toggle('done', done.includes(node.dataset.node));
    });
    all('[data-edge]').forEach(edge => edge.classList.toggle('live', edges.includes(+edge.dataset.edge)));
  }

  function showTime(value) {
    seconds = value;
    const whole = Math.round(value);
    clock.textContent = `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
    clock.classList.toggle('solved', whole <= 300);
  }
  async function countTo(minutes, run) {
    const from = seconds, to = minutes * 60;
    for (let i = 1; !still && i < 12; i++) {
      showTime(from + (to - from) * i / 12);
      await sleep(40, run);
    }
    showTime(to);
  }

  // Resolves with the visitor's choice, or null if nobody decides in time.
  async function approval(run) {
    let answer = null;
    const note = document.createElement('span'), yes = document.createElement('button'), no = document.createElement('button');
    note.textContent = 'Your call: close this incident?';
    yes.type = no.type = 'button';
    yes.className = 'yes';
    yes.textContent = 'Approve';
    no.textContent = 'Reject';
    yes.onclick = () => { answer = true; };
    no.onclick = () => { answer = false; };
    decide.replaceChildren(note, yes, no);
    // With reduced motion there is no loop to move on to, so it simply waits.
    for (let waited = 0; answer === null && (still || waited < 12000); waited += 100) {
      await sleep(100, run);
      if (still) await new Promise(done => setTimeout(done, 100));
    }
    decide.replaceChildren();
    return answer;
  }

  async function demo() {
    const run = ++token;
    try {
      trace.replaceChildren();
      decide.replaceChildren();
      mode.textContent = 'demo run · illustrative';
      showTime(45 * 60);
      light(['alert'], [0]);
      await say('alert', 'New security incident received', run);
      await sleep(350, run);
      light(['core'], [0], ['alert']);
      await say('plan', 'Gather context, query telemetry, enrich, then ask a person', run);
      await countTo(38, run);
      light(['core', 'incident'], [1], ['alert']);
      await say('call', 'incident_mcp.get_context()', run);
      await sleep(500, run);
      await say('ok', 'Context collected · 37 tools available', run);
      await countTo(29, run);
      light(['core', 'kql'], [2], ['alert', 'incident']);
      await say('call', 'kql_agent.ask("sign-ins in the last 24 hours")', run);
      await say('code', 'SigninLogs | where TimeGenerated > ago(24h) | take 50', run);
      await sleep(350, run);
      await say('ok', 'Query ran on Kusto', run);
      await countTo(18, run);
      light(['core', 'escalation'], [3], ['alert', 'incident', 'kql']);
      await say('call', 'escalation_mcp.enrich()', run);
      await sleep(500, run);
      await say('ok', 'Case summary ready · 28 tools available', run);
      await countTo(8, run);
      light(['analyst'], [4, 5, 6], ['alert', 'incident', 'kql', 'escalation']);
      await say('wait', 'Nothing runs without your approval', run);
      const choice = await approval(run);
      if (choice) {
        light([], [], ['alert', 'incident', 'kql', 'escalation', 'analyst']);
        await countTo(5, run);
        await say('done', 'Approved by you. By hand: 45 minutes. With agents: about 5.', run);
      } else {
        light([], [], ['alert', 'incident', 'kql', 'escalation']);
        await say('hold', choice === false ? 'Rejected. No action taken.' : 'No approval, so nothing was executed.', run);
      }
      if (still) return;
      await sleep(5000, run);
      demo();
    } catch (error) {
      if (error !== stopped) throw error;
    }
  }

  pauseButton.onclick = () => {
    paused = !paused;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    graph[paused ? 'pauseAnimations' : 'unpauseAnimations']();
  };

  // A visitor's question takes over the workspace.
  // Only a public endpoint belongs here. API credentials stay on the server.
  const endpoint = location.origin === 'https://satya7745.github.io'
    ? 'https://satya7745-portfolio-ai.dazzlingdrake5.chatgpt.site/api/chat'
    : '/api/chat';
  let history = [], busy = false;
  window.agentAsk = async (question, field) => {
    if (busy) return;
    busy = true;
    ++token;
    paused = false;
    pauseButton.hidden = clock.hidden = true;
    graph.unpauseAnimations();
    mode.textContent = 'answering you';
    decide.replaceChildren();
    trace.replaceChildren();
    line('you', question);
    light(['core', 'incident', 'kql', 'escalation'], [1, 2, 3]);
    const trip = window.courier?.depart(field);
    field.value = '';
    field.dispatchEvent(new Event('input'));
    let answer, problem;
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({question, history: history.slice(-4)}), signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw Error(String(response.status));
      const data = await response.json();
      if (typeof data.answer !== 'string' || !data.answer.trim() || data.answer.length > 800) throw Error();
      answer = data.answer;
    } catch (error) {
      problem = error.message === '429'
        ? 'The chat has reached its usage limit. Please try again later.'
        : 'I couldn’t respond. Please try again in a moment.';
    }
    await trip?.arrive(!problem);
    light([], [], problem ? [] : ['incident', 'kql', 'escalation']);
    const body = line(problem ? 'hold' : 'agent', problem || answer);
    if (answer) {
      history = [...history.slice(-3), {question, answer}];
      window.courier?.reveal(body, answer);
    }
    const again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'Replay the demo run';
    again.onclick = () => { pauseButton.hidden = clock.hidden = false; pauseButton.textContent = 'Pause'; demo(); };
    decide.replaceChildren(again);
    // On narrow screens the workspace sits below the search bar.
    if ($('.workspace').getBoundingClientRect().top > innerHeight * .6) $('.workspace').scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'center'});
    busy = false;
  };

  // Suggested questions run straight away.
  all('[data-fill]').forEach(chip => chip.onclick = () => {
    if (busy) return;
    const field = $('#hero-field');
    field.value = chip.textContent;
    field.dispatchEvent(new Event('input'));
    field.form.requestSubmit();
  });

  // Glows follow the pointer.
  addEventListener('pointermove', event => {
    const root = document.documentElement.style;
    root.setProperty('--mx', event.clientX + 'px');
    root.setProperty('--my', event.clientY + 'px');
    const card = event.target.closest?.('.card');
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--x', event.clientX - box.left + 'px');
    card.style.setProperty('--y', event.clientY - box.top + 'px');
  });

  const filters = all('.filters button');
  filters.forEach(button => button.onclick = () => {
    filters.forEach(b => b.setAttribute('aria-pressed', b === button));
    all('.card').forEach(card => { card.hidden = button.dataset.kind !== 'all' && card.dataset.kind !== button.dataset.kind; });
  });

  if (!still) all('[data-count]').forEach(el => {
    const end = +el.dataset.count, start = performance.now();
    (function tick(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 1400));
      el.textContent = Math.round(end * (1 - (1 - t) ** 3)) + (el.dataset.after || '');
      if (t < 1) requestAnimationFrame(tick);
    })(start);
  });

  demo();
})();
