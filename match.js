// Compare only the text submitted here. The chat history stays separate.
(() => {
  const section = document.querySelector('#match');
  const find = selector => section.querySelector(selector);
  const editor = find('.match-start'), panel = find('#match-report');
  const form = find('#match-form'), field = find('#job-text');
  const status = find('#match-status'), cancel = find('#match-cancel');
  const samples = [
  "AI Engineer • Security Operations\nBuild MCP tools for incident investigation. Use RAG to generate KQL from natural language. Evaluate model output against human labels. Design human approval for sensitive actions. Experience deploying on AWS Bedrock is a plus.",
  "Senior Embedded Systems Engineer\nRequires 8+ years of C++ firmware development, hands-on PCB design, real-time operating systems and automotive CAN bus debugging. Experience with ISO 26262 is mandatory."
];
  const sources = {
    impact:'Production impact', escalation:'Escalation Intelligence MCP', incident:'Incident Management MCP',
    kql:'Natural-Language-to-KQL Agent',studio:'Security Response Agent Studio',
    devops:'DevOps Investigation Agent',dlp:'DLP validation',insider:'Insider Risk Intelligence',
    about:'Education and mentoring',experience:'Career timeline',credentials:'Certifications',expertise:'Technical skills'
  };
  const labels = {direct:'Direct evidence',related:'Related experience',unverified:'Needs confirmation'};
  let pending;
  function element(type,content,style) {
    const node = document.createElement(type);
    node.textContent = content;
    if (style) node.className = style;
    return node;
  }
  function update() {
    field.setCustomValidity('');
    find('#job-limit').textContent=field.value.length.toLocaleString('en-US')+' / 6,000';
    if (!pending) status.textContent='';
  }
  field.addEventListener('input',update);
  form.onreset = () => requestAnimationFrame(()=>{ update(); field.focus(); });
  section.querySelectorAll('[data-sample]').forEach(button=>{
    button.onclick = () => {
      field.value=samples[Number(button.dataset.sample)];
      update();
      field.focus({preventScroll:true});
      if (innerWidth<850) form.scrollIntoView({block:'center'});
    };
  });
  function showReport(show) {
    panel.hidden=!show;
    editor.hidden=show;
    section.setAttribute('aria-labelledby',show?'report-role':'match-title');
    (show ? find('#report-role') : field).focus({preventScroll:true});
    section.scrollIntoView({block:'start'});
  }
  function render(report) {
    const {role,summary,rows,questions} = report;
    if (!role || !summary || !rows?.length || questions?.length!==3) throw Error();
    find('#report-role').textContent=role;
    find('#report-summary').textContent=summary;
    const counts = find('#match-counts'), list = find('#match-rows');
    counts.replaceChildren();
    list.replaceChildren();
    const brief = ['Interview brief — Akella Satya Vijay',role,summary,'','Selected requirements'];
    for (const [level,name] of Object.entries(labels)) {
      const group=rows.filter(row=>row.level===level);
      if (!group.length) continue;
      counts.append(element('span',group.length+' · '+name,level));
      for (const item of group) {
        const row=element('div','','match-row '+level);
        const requirement=element('div','');
        requirement.append(element('span',name,'match-level'),element('h3',item.quote));
        const proof=element('div','');
        proof.append(element('p',item.detail));
        brief.push('',name+' — '+item.quote,item.detail);
        if(level!=='unverified' && Object.hasOwn(sources,item.source)) {
          const link=element('a',sources[item.source]);
          link.append(section.querySelector('.match-samples svg').cloneNode(true));
          link.href='#'+item.source;
          proof.append(link);
          brief.push(sources[item.source]+' — https://satya7745.github.io/Portfolio/'+link.hash);
        }
        row.append(requirement,proof);
        list.append(row);
      }
    }
    find('#match-questions').replaceChildren(...questions.map(q=>element('li',q)));
    brief.push('','Questions for Satya',...questions.map((q,i)=>(i+1)+'. '+q),'',
      'AI-generated from selected public evidence. Confirm details with Satya.',
      'https://satya7745.github.io/Portfolio/#contact');
    find('#match-save').onclick=()=>{
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([brief.join('\n')],{type:'text/plain;charset=utf-8'}));
      link.download='Satya-Vijay-interview-brief.txt';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),15000);
    };
    showReport(true);
  }
  find('#match-edit').onclick=()=>showReport(false);
  find('#match-reset').onclick=()=>{
    form.reset();
    showReport(false);
    for(const id of ['report-role','report-summary','match-rows','match-questions','match-counts']) find('#'+id).replaceChildren();
    find('#match-save').onclick=null;
  };
  function busy(active) {
    section.querySelectorAll('button[data-sample],#match-form button:not(#match-cancel)').forEach(b=>b.disabled=active);
    field.readOnly=active;
    cancel.hidden=!active;
    form.classList.toggle('matching',active);
  }
  cancel.onclick = () => pending?.abort('cancel');
  form.onsubmit = async event => {
    event.preventDefault();
    if(pending) return;
    if (innerWidth<850) {
      field.blur();
      form.scrollIntoView({block:'center'});
    }
    const description = field.value.replace(/\s+/g,' ').trim();
    if(description.length<40 || field.value.length>6000) {
      field.setCustomValidity('Add 40–6,000 characters describing the responsibilities and required skills.');
      field.reportValidity();
      return;
    }
    if (/\S+@\S+\.\S+|-----BEGIN .*PRIVATE KEY-----|\b(?:sk-|AIza|AQ\.)[\w-]{20,}/i.test(description)) {
      field.setCustomValidity('Please remove contact details or private keys before comparing.');
      field.reportValidity();
      return;
    }
    pending=new AbortController();
    const {signal}=pending;
    busy(true);
    status.textContent='Comparing requirements with portfolio evidence…';
    const timer=setTimeout(()=>pending?.abort('timeout'),55000);
    try {
      const response = await fetch(endpoint.replace(/chat$/,'match'),{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({description}),signal
      });
      if (!response.ok) throw Error(String(response.status));
      const report=await response.json();
      if (!signal.aborted) render(report);
      status.textContent='';
    } catch (error) {
      status.textContent=signal.reason==='cancel'?'Comparison cancelled.':
        error.message==='429'?'The comparison limit has been reached. Please try again later.':
        ['400','413','422'].includes(error.message)?'Include the role title and specific duties or skills. You can also try a sample role.':
        'The comparison couldn’t finish. Your text is still here. Please try again.';
    } finally {
      clearTimeout(timer);
      pending=null;
      busy(false);
    }
  };
  // Keep the floating controls clear of the submit and export actions.
  if ('IntersectionObserver' in window) {
    const nearBottom = new Set();
    let observer;
    function watchEdge() {
      observer?.disconnect();
      nearBottom.clear();
      observer = new IntersectionObserver(entries=>{
        for (const entry of entries) {
          if (entry.isIntersecting) nearBottom.add(entry.target);
          else nearBottom.delete(entry.target);
        }
        section.classList.toggle('actions-at-edge',nearBottom.size>0);
      },{rootMargin:Math.min(0,98-innerHeight)+'px 0px 0px 0px'});
      section.querySelectorAll('.match-actions,.match-tools').forEach(el=>observer.observe(el));
    }
    watchEdge();
    window.addEventListener('resize',watchEdge);
  }
  update();
})();
