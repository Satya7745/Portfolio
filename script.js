const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

// Only a public endpoint belongs here. API credentials stay on the server.
const endpoint = location.origin === 'https://satya7745.github.io'
  ? 'https://satya7745-portfolio-ai.dazzlingdrake5.chatgpt.site/api/chat'
  : '/api/chat';
const dialog = $('#assistant'), log = $('#log'), form = $('#assistant form'), input = $('#ask-field');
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
  const row = document.createElement('p');
  row.className = 'thinking';
  row.textContent = 'Your agent is fetching it';
  log.append(row);
  log.scrollTop = log.scrollHeight;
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
// Any "ask" control opens the room. Ones tied to a project ask about it right away.
document.addEventListener('click', event => {
  const button = event.target.closest('[data-ask]');
  if (!button) return;
  document.querySelectorAll('dialog[open]').forEach(open => { if (open !== dialog) open.close(); });
  if (!dialog.open) dialog.showModal();
  if (matchMedia('(pointer:fine)').matches) input.focus();
  if (button.dataset.project) {
    input.value = 'How does the ' + button.dataset.project + ' work?';
    if (!pending) form.requestSubmit();
  }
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
  const trip = window.courier?.depart(input);
  form.querySelector('button').disabled = true;
  input.value = '';
  const questionRow = message(question, true);
  const busy = thinkingIndicator();
  const timer = setTimeout(() => pending?.abort('timeout'), 30000);
  try {
    const answer = await askAssistant(question, signal);
    await trip?.arrive(true);
    if (signal.aborted) return;
    historyTurns = [...historyTurns.slice(-3), {question, answer}];
    const row = message(answer);
    window.courier?.reveal(row, answer);
  } catch (error) {
    if (signal.reason === 'closed') trip?.cancel(); else await trip?.arrive(false);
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
