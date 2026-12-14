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

const projects = all('.project-item');
function expand(item, open, animate = false) {
  item.querySelector('button').setAttribute('aria-expanded', open);
  const detail = item.querySelector('.project-detail');
  if (animate && !root.hasAttribute('data-motion') && detail.animate) {
    const height = detail.getBoundingClientRect().height;
    item._slide?.cancel();
    detail.hidden = false;
    const end = open ? detail.offsetHeight : 0;
    const pad = getComputedStyle(detail).paddingTop;
    detail.style.overflow = 'clip';
    const slide = detail.animate([
      {height:height+'px',opacity:open?0:1,paddingBlock:height?pad:'0px',marginBottom:height?'26px':'0'},
      {height:end+'px',opacity:open?1:0,paddingBlock:open?pad:'0px',marginBottom:open?'26px':'0'}
    ], {duration:open?430:280,easing:'cubic-bezier(.22,.85,.3,1)'});
    item._slide = slide;
    slide.onfinish = () => {
      if (item._slide !== slide) return;
      detail.hidden = !open;
      detail.style.overflow = '';
      item._slide = null;
    };
  } else {
    item._slide?.cancel();
    item._slide = null;
    detail.style.overflow = '';
    detail.hidden = !open;
  }
  detail.inert = !open;
}
projects.forEach(item => {
  expand(item, false);
  item.querySelector('button').onclick = () => expand(item, item.querySelector('button').getAttribute('aria-expanded') !== 'true', true);
});
function navigate() {
  const target = document.getElementById(location.hash.slice(1));
  if (projects.includes(target)) expand(target, true);
  target?.scrollIntoView();
}
addEventListener('hashchange', navigate);
all('.node').forEach(link => link.onclick = () => expand($(link.hash), true));
if (location.hash) navigate();

// Only a public endpoint belongs here. API credentials stay on the server.
const endpoint = location.origin === 'https://satya7745.github.io'
  ? 'https://satya7745-portfolio-ai.dazzlingdrake5.chatgpt.site/api/chat'
  : '/api/chat';
const dialog = $('dialog'), log = $('#log'), form = $('#assistant form'), input = $('#assistant input');
const welcome = $('#welcome'), clearChat = $('#clear');
let historyTurns = [], pending;

function message(content, question = false) {
  const p = document.createElement('p');
  if (question) p.className = 'question';
  p.textContent = content;
  log.append(p);
  log.scrollTop = log.scrollHeight;
  return p;
}
// A local activity indicator. It makes no requests and exposes no model internals.
function thinkingIndicator() {
  const row = document.createElement('div');
  row.className = 'thinking';
  const label = document.createElement('span');
  label.textContent = 'Thinking…';
  const ns = 'http://www.w3.org/2000/svg';
  const graph = document.createElementNS(ns,'svg');
  graph.setAttribute('viewBox','0 0 252 80');
  graph.setAttribute('aria-hidden','true');
  const layers = [1,3,5,4,3,1].map((count,i)=>Array.from({length:count},(_,j)=>({
    x:11+i*46, y:40+(j-(count-1)/2)*16
  })));
  // One path per layer keeps the pulses in sync as the network branches.
  layers.slice(1).forEach((layer,i)=>{
    const d = layers[i].flatMap(a=>layer.map(b=>
      'M'+a.x+' '+a.y+' L'+b.x+' '+b.y)).join(' ');
    const lines = document.createElementNS(ns,'path');
    lines.setAttribute('d',d);
    const pulse = lines.cloneNode();
    pulse.classList.add('flow-pulse');
    pulse.style.animationDelay = i*.26+'s';
    graph.append(lines,pulse);
  });
  layers.forEach((layer,i)=>layer.forEach(({x,y})=>{
    const dot = document.createElementNS(ns,'circle');
    dot.setAttribute('cx',x);
    dot.setAttribute('cy',y);
    dot.setAttribute('r',i===0 || i===layers.length-1 ? 5 : 3.3);
    dot.style.animationDelay = i*.26+'s';
    graph.append(dot);
  }));
  row.append(graph,label);
  log.append(row);
  log.scrollTop=log.scrollHeight;
  return row;
}
function showWelcome(visible) {
  welcome.hidden = !visible;
  log.hidden = clearChat.hidden = visible;
  if (visible) welcome.scrollTop = 0;
}
function reset() {
  pending?.abort();
  historyTurns = [];
  log.replaceChildren();
  showWelcome(true);
  input.value = '';
  if (dialog.open) $('#starters button').focus({preventScroll:true});
}
reset();
clearChat.onclick = reset;
$('#close').onclick = () => dialog.close();
dialog.onclose = () => pending?.abort('closed');
dialog.onclick = event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
};
all('[data-ask]').forEach(button => {
  button.onclick = () => {
    dialog.showModal();
    if (matchMedia('(pointer:fine)').matches) input.focus();
    const project = button.closest('article');
    if (project) {
      input.value = 'How does the ' + project.querySelector('strong').textContent + ' work?';
      if (!pending) form.requestSubmit();
    }
  };
});
all('#starters button').forEach(button => button.onclick = () => {
  input.value = button.dataset.question || button.textContent;
  form.requestSubmit();
});

async function askAssistant(question, signal) {
  const response = await fetch(endpoint, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({question,history:historyTurns.slice(-4)}), signal
  });
  if (!response.ok) throw Error(String(response.status));
  const data = await response.json();
  if (typeof data.answer !== 'string' || !data.answer.trim() || data.answer.length > 800) throw Error();
  return data.answer;
}
form.onsubmit = async e => {
  e.preventDefault();
  const question = input.value.trim();
  if (pending || !question) return;
  pending = new AbortController();
  const signal = pending.signal;
  showWelcome(false);
  form.querySelector('button').disabled = true;
  input.value = '';
  const questionRow = message(question, true);
  const busy = thinkingIndicator();
  const timer = setTimeout(() => pending?.abort('timeout'), 30000);
  try {
    const answer = await askAssistant(question, signal);
    if (signal.aborted) return;
    historyTurns = [...historyTurns.slice(-3), {question, answer}];
    message(answer);
  } catch (error) {
    if (signal.reason === 'closed') {
      questionRow.remove();
      if (!input.value) input.value = question;
      if (!historyTurns.length) showWelcome(true);
    } else if (!signal.aborted || signal.reason === 'timeout') {
      const errorRow = message(error.message === '429'
        ? 'The chat has reached its usage limit. Please try again later.'
        : 'I couldn’t respond. Please try again in a moment.');
      if (error.message !== '429') {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'inline';
        retry.textContent = 'Try again';
        retry.onclick = () => {
          if (pending) return;
          input.value = question;
          errorRow.remove();
          form.requestSubmit();
        };
        errorRow.append(retry);
        log.scrollTop = log.scrollHeight;
      }
    }
  } finally {
    clearTimeout(timer);
    busy.remove();
    pending = null;
    form.querySelector('button').disabled = false;
    if (dialog.open && !signal.aborted && matchMedia('(pointer:fine)').matches) input.focus();
  }
};
