const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const nav = $('#nav');
const menu = $('#menuButton');

$('#theme').onclick = () => {
  const value = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = value;
  try { localStorage.theme = value; } catch {}
};

function showMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.querySelector('use').setAttribute('href', open ? '#icon-close' : '#menu');
}
menu.onclick = () => showMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});

const links = all('nav a');
const progress = $('#progress');
function track() {
  const ratio = scrollY / Math.max(1, root.scrollHeight - innerHeight);
  progress.style.transform = 'scaleX(' + ratio + ')';
  const current = links.filter(a => $(a.hash).getBoundingClientRect().top < 130).pop();
  for (const a of links) {
    if (a === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll', track, {passive:true});
addEventListener('resize', track);
track();
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('arrived');
      observer.unobserve(entry.target);
    }
  });
  all('.project-trigger, .timeline article, .bio, .expertise, .metrics').forEach(el => observer.observe(el));
}

const projects = all('.project-item');
function expand(item, open) {
  item.querySelector('button').setAttribute('aria-expanded', open);
  item.querySelector('.project-toggle').textContent = open ? '−' : '+';
  item.querySelector('.project-detail').hidden = !open;
}
projects.forEach(item => {
  expand(item, false);
  item.querySelector('button').onclick = () => expand(item, item.querySelector('.project-detail').hidden);
});
function navigate() {
  const target = document.getElementById(location.hash.slice(1));
  if (projects.includes(target)) expand(target, true);
  if (target?.tagName === 'DETAILS') target.open = true;
  target?.scrollIntoView();
}
addEventListener('hashchange', navigate);
all('.node').forEach(link => link.onclick = () => expand($(link.hash), true));
if (location.hash) navigate();

// Leave empty for same-origin deployments. Pages can use a trusted HTTPS API.
const remote = '';
const localOnly = !remote && (location.hostname.endsWith('.github.io') || location.protocol === 'file:');
const dialog = $('dialog'), log = $('#log'), form = $('form'), input = $('input');
const starters = $('#starters');
let historyTurns = [], pending, paragraphs;
if (localOnly) $('#privacy').textContent = 'Local portfolio search · Questions stay in this browser.';

function message(content, label = '', question = false) {
  const p = document.createElement('p');
  if (question) p.className = 'question';
  if (label) {
    const small = document.createElement('small');
    small.textContent = label;
    p.append(small);
  }
  p.append(document.createTextNode(content));
  log.append(p);
  log.scrollTop = log.scrollHeight;
  return p;
}
function reset() {
  pending?.abort();
  historyTurns = [];
  log.replaceChildren();
  message('Ask me about Satya’s projects, engineering decisions or experience.');
  starters.hidden = false;
  input.value = '';
  if (dialog.open) input.focus();
}
reset();
$('#clear').onclick = reset;
$('#close').onclick = () => dialog.close();
dialog.onclose = () => pending?.abort();
all('[data-ask]').forEach(button => {
  button.onclick = () => {
    dialog.showModal();
    const project = button.closest('article');
    if (project) {
      input.value = 'How does the ' + project.querySelector('strong').textContent + ' work?';
      if (!pending) form.requestSubmit();
    }
  };
});
all('#starters button').forEach(button => button.onclick = () => {
  input.value = button.textContent;
  form.requestSubmit();
});

function words(text) {
  const skip = /^(what|where|which|about|that|with|have|does|from|satya|vijay|akella|his|how|are|the|and|for|did|can|you|tell|work|built|build|who|this|your|has|was)$/;
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) || []).filter(w => w.length>2 && !skip.test(w)));
}
async function search(question, signal) {
  if (!paragraphs) {
    const res = await fetch('context.txt',{signal});
    if (!res.ok) throw Error();
    paragraphs = (await res.text()).trim().split(/\r?\n\s*\n/);
  }
  const q = words(question);
  if (q.has("projects")) return "Satya’s seven projects include two investigation agents, Agent Studio, two MCP integrations, DLP validation and insider risk analysis. Explore Selected work for architecture details.";
  const ranked = paragraphs.map(text => {
    const terms = words(text);
    let score = 0;
    for (const word of q) if (terms.has(word)) score += word.length;
    return {score, text};
  }).sort((a,b) => b.score-a.score);
  if (ranked[0]?.score || !q.size) return ranked[0].text;
  return 'I couldn’t find a match. Try “MCP tools”, “KQL”, “certifications” or “contact”.';
}
async function gemini(question, signal) {
  const response = await fetch(remote || '/api/chat', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({question,history:historyTurns.slice(-2)}), signal
  });
  if (!response.ok) throw Error();
  const data = await response.json();
  if (!data.answer || typeof data.answer !== 'string') throw Error();
  return data.answer;
}
form.onsubmit = async e => {
  e.preventDefault();
  const question = input.value.trim();
  if (pending || !question) return;
  pending = new AbortController();
  const signal = pending.signal;
  starters.hidden = true;
  form.querySelector('button').disabled = true;
  input.value = '';
  message(question, '', true);
  const busy = message('Searching Satya’s portfolio…');
  try {
    let answer, source = 'Gemini';
    if (!localOnly) {
      try {
        answer = await gemini(question, AbortSignal.any([signal, AbortSignal.timeout(18000)]));
      } catch { if (signal.aborted) return; }
    }
    if (!answer) {
      source = localOnly ? 'Portfolio search' : 'Gemini unavailable · Portfolio search';
      answer = await search(question, signal);
    }
    if (signal.aborted) return;
    historyTurns = [...historyTurns.slice(-1), {question,answer:answer.slice(0,800)}];
    message(answer, source);
  } catch {
    if (!signal.aborted) message('Search is unavailable. Please try again or browse the projects below.');
  } finally {
    busy.remove();
    pending = null;
    form.querySelector('button').disabled = false;
    if (!historyTurns.length) starters.hidden = false;
    if (dialog.open) input.focus();
  }
};
