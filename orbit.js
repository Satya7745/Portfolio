// Latitude bands on a rippling sphere. Each point is projected onto the canvas
// after rotation, with depth controlling brightness and particle size.
(() => {
  const canvas = document.querySelector('.visual canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scene = canvas.parentElement;
  const nodes = [...scene.querySelectorAll('.node')];
  const tau = 2 * Math.PI;
  const {sin, cos} = Math;
  let paused = document.documentElement.hasAttribute('data-motion'), visible = true, frame, prev = 0, t = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0, active = -1;
  let width, height, light;
  const points = [];
  for (let i = 0; i <= 96; i++) {
    const v = Math.PI * (i / 96 - .5);
    const count = Math.round(230 * cos(v));
    for (let j = 0; j < count; j++) {
      const u = tau * j / count;
      points.push([cos(v)*cos(u), sin(v), cos(v)*sin(u), sin(3*u+4*v), cos(3*u+4*v), v, i%12]);
    }
  }
  const palettes = [false,true].map(day => Array.from({length:24},(_,i) =>
    Array.from({length:20},(_,j) => 'hsla('+(83+i*3.5)+',85%,'+(day?28:64)+'%,'+((j+1)/20)+')')));
  function draw(now) {
    const dt = Math.min(60, now-prev) / 1000;
    prev = now;
    if (!paused) t += dt;
    x += (targetX-x)*.075;
    y += (targetY-y)*.075;
    const r = height*.34;
    ctx.clearRect(-width/2,-height/2,width,height);
    const glow = ctx.createRadialGradient(0,0,r*.2,0,0,r*1.5);
    glow.addColorStop(0,light?'#83d88b26':'#0a433a70');
    glow.addColorStop(.55,light?'#aaff5a28':'#69fa4017');
    glow.addColorStop(1,'#60ff4000');
    ctx.fillStyle=glow;
    ctx.fillRect(-width/2,-height/2,width,height);
    const tilt=.58+.25*sin(t*.45)+y*.5;
    const spin=.7+t*.21+x*.65;
    const c=cos(spin), s=sin(spin), ct=cos(tilt), st=sin(tilt);
    const phase=sin(t*.8), phase2=cos(t*.8);
    const palette=palettes[+light];
    ctx.save();
    ctx.rotate(-.48);
    for (const [a,b,d,h,k,v,band] of points) {
      const wave = h*phase + k*phase2;
      const size = r*(1+.095*wave+.068*sin(7*v+wave*2+t));
      const depth = d*c-a*s;
      const px = (a*c+d*s)*size, py = (b*ct-depth*st)*size;
      const z = depth*ct+b*st;
      const bright = Math.max(0,Math.min(19,Math.floor(6+7*z+3*wave+(band===0?6:0))));
      const hue = Math.max(0,Math.min(23,Math.round(10+8*b-5*wave+4*z)));
      const w = Math.max(.7,height/550*(1.15+z*.55+(band===0?.8:0)));
      ctx.fillStyle=palette[hue][bright];
      ctx.fillRect(px,py,w,w);
    }
    ctx.restore();
    // Four signal paths link the sphere to corresponding case studies.
    for(let i=0;i<4;i++){
      const angle=[.66,-.43,-.68,.45][i];
      const a=r*[1.38,1.52,1.29,1.51][i], b=r*[.80,.59,.97,.88][i];
      const color=light?'#387122':['#c4ff72','#82ffdc','#bbff81','#97ffc2'][i];
      ctx.save();
      ctx.rotate(angle);
      ctx.strokeStyle=color;
      ctx.globalAlpha=active===i?.88:.33;
      ctx.lineWidth=active===i?1.5:.8;
      ctx.beginPath();
      ctx.ellipse(0,0,a,b,0,0,tau);
      ctx.stroke();
      ctx.globalAlpha=1;
      for (let j=0;j<3;j++){
        const u = t*(.24+i*.042)+i*1.8+j*2.094;
        const px=a*cos(u), py=b*sin(u);
        // A tapered arc makes each satellite's direction easy to follow.
        if (!j) {
          for (let tail=0;tail<10;tail++) {
            const end=u-tail*.044;
            ctx.beginPath();
            ctx.ellipse(0,0,a,b,0,end-.05,end);
            ctx.globalAlpha=(10-tail)*.085;
            ctx.lineWidth=(10-tail)*.26;
            ctx.stroke();
          }
          ctx.globalAlpha=1;
          ctx.lineWidth=1;
        }
        ctx.beginPath();
        ctx.fillStyle=color;
        ctx.shadowColor=color;
        ctx.shadowBlur=12;
        ctx.arc(px,py,j===0?4:2,0,tau);
        ctx.fill();
        ctx.shadowBlur=0;
        if (!j){
          ctx.beginPath();
          ctx.arc(px,py,7,0,tau);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  function loop(now) {
    if (now-prev>=32) draw(now);
    frame=requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(frame);
    light=document.documentElement.dataset.theme==='light';
    paused=document.documentElement.hasAttribute('data-motion');
    draw(performance.now());
    if (!paused && visible && !document.hidden) frame=requestAnimationFrame(loop);
  }
  function resize() {
    width=scene.clientWidth;
    height=scene.clientHeight;
    const scale=Math.min(devicePixelRatio,2);
    canvas.width=width*scale;
    canvas.height=height*scale;
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    sync();
  }
  scene.onpointermove=e=>{
    const bounds=scene.getBoundingClientRect();
    targetX=(e.clientX-bounds.left)/width-.5;
    targetY=(e.clientY-bounds.top)/height-.5;
  };
  scene.onpointerleave=()=>{ targetX=targetY=0; };
  nodes.forEach((n,i)=>{
    n.onpointerenter=n.onfocus=()=>{active=i;};
    n.onpointerleave=n.onblur=()=>{active=-1;};
  });
  resize();
  new ResizeObserver(resize).observe(scene);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(scene);
  new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-motion']});
  document.addEventListener('visibilitychange',sync);
})();

// A star-lit horizon beneath the agent map. Draw the dust once, then animate
// a much smaller population of foreground lights over that cached canvas.
(() => {
  const sky = document.querySelector('#horizon');
  const ctx = sky.getContext('2d');
  if (!ctx) return;
  const root = document.documentElement;
  const dust = document.createElement('canvas');
  const pen = dust.getContext('2d');
  const stars = [];
  const cursor = {x:0,y:0,active:false,power:0};
  const hero = sky.parentElement;
  function follow(event) {
    const rect = sky.getBoundingClientRect();
    cursor.x = event.clientX-rect.left;
    cursor.y = event.clientY-rect.top;
    cursor.active = cursor.y>=0 && cursor.y<=rect.height;
  }
  document.addEventListener('pointermove',follow,{passive:true});
  hero.addEventListener('pointerdown',follow,{passive:true});
  const release = () => {cursor.active=false;};
  document.addEventListener('pointerleave',release);
  document.addEventListener('pointercancel',release);
  document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')release();});
  window.addEventListener('scroll',release,{passive:true});
  window.addEventListener('blur',release);
  document.querySelector('dialog').addEventListener('close',release);
  let width, height, apex, center, day, scale, frame, visible = true, last = 0, time = 0;
  const arc = x => apex + Math.min(height*.79,width*.71) * ((x-center)/width)**2;
  const spread = x => Math.exp(-12*((x-center)/width)**2);

  function glow(context,x,y,rx,ry,color,opacity) {
    context.save();
    context.translate(x,y);
    context.scale(rx,ry);
    const gradient = context.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,color);
    gradient.addColorStop(.2,color+'96');
    gradient.addColorStop(1,color+'00');
    context.globalAlpha = opacity;
    context.fillStyle = gradient;
    context.fillRect(-1,-1,2,2);
    context.restore();
  }
  function build() {
    width = sky.clientWidth;
    height = sky.clientHeight;
    if (!width || !height) return;
    scale = Math.min(devicePixelRatio,1.5,Math.sqrt(3200000/(width*height)));
    day = root.dataset.theme === 'light';
    const compact = width <= 850;
    apex = height*(compact ? .895 : .815);
    center = width*(compact ? .5 : .54);
    sky.width = dust.width = Math.round(width*scale);
    sky.height = dust.height = Math.round(height*scale);
    for (const c of [pen,ctx]) c.setTransform(scale,0,0,scale,0,0);
    let seed = 197;
    const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const colors = day ? ['#384dc3','#4595ed','#ffffff'] : ['#3c9dff','#94eaff','#fff3df'];
    stars.length = 0;
    // Offset layers trace the same curved surface at different depths.
    for (const [size,color,alpha] of [[.19,'#1680ff',.065],[.08,'#52bbff',.12],[.032,'#7fdfff',.17],[.009,'#ebfaff',.38]]) {
      const g = pen.createLinearGradient(0,0,width,0);
      for (let i=0;i<=20;i++) g.addColorStop(i/20,color+Math.round(255*spread(i*width/20)).toString(16).padStart(2,'0'));
      pen.strokeStyle=g;
      pen.lineWidth=size*height;
      pen.globalAlpha=alpha;
      pen.beginPath();
      for(let i=0;i<=200;i++) pen.lineTo(i*width/200,arc(i*width/200)+size*height*.23);
      pen.stroke();
    }
    const count = Math.min(32000,Math.round(width*22));
    for (let i=0;i<count;i++) {
      const distant = i%8 === 0;
      const x = random()*width;
      const depth = random()**2.4;
      const y = distant ? random()*height : arc(x) + (random()-.5)*6 + (random()<.12 ? -.12 : .28)*height*depth;
      const color = colors[Math.floor(random()*3)];
      const radius = .5 + random()**5 * 1.6;
      pen.fillStyle = color;
      pen.globalAlpha = (.16+random()*.8)*(distant ? .37 : spread(x)*(.94-depth*.55));
      pen.fillRect(x,y,radius,radius);
      if(i%67===0) stars.push({x,y,color,phase:random()*6.28,speed:.4+random(),size:.55+random()**4*2,opacity:distant?.45:spread(x)});
    }
    // Lighter points away from the horizon give the cursor something to pull on.
    for (let i=0;i<Math.min(280,width*.25);i++) {
      stars.push({x:random()*width,y:random()*height,phase:random()*6.28,
        color:colors[i%3],speed:.38+random(),size:.5+random()*.48,opacity:.32});
    }
    glow(pen,center,apex,width*.18,height*.11,'#559cff',.45);
    glow(pen,center,apex,width*.11,height*.05,'#e1f6ff',.75);
    sync();
  }
  function draw() {
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(dust,0,0,width,height);
    ctx.globalCompositeOperation = day ? 'source-over' : 'lighter';
    const active = cursor.active && !document.querySelector('dialog[open]');
    cursor.power = root.hasAttribute('data-motion') ? 0 : cursor.power + ((active ? 1 : 0)-cursor.power)*.24;
    const power = cursor.power;
    const reach = Math.min(175,width*.29);
    const skyColor = day ? '#4074de' : '#38adff';
    if (power>.01) glow(ctx,cursor.x,cursor.y,reach,reach,skyColor,power*.24);
    let lines = 0;
    for (const star of stars) {
      const angle = time*star.speed + star.phase;
      let x = star.x+Math.sin(angle*.55)*12;
      let y = star.y+Math.cos(angle*.65)*5;
      let strength = star.opacity*(.63+.37*Math.sin(angle*1.8));
      const dx = cursor.x-x, dy = cursor.y-y;
      const distance = Math.sqrt(dx*dx+dy*dy);
      const pull = power*Math.max(0,1-distance/reach);
      if (pull>.01) {
        x += (dx*.8-dy*.45)*pull;
        y += (dy*.8+dx*.45)*pull;
        strength = Math.min(1,strength+pull*.94);
        if (pull>.24 && lines<10) {
          ctx.strokeStyle = day ? '#274cc5' : '#82dbff';
          ctx.globalAlpha = pull*.48;
          ctx.lineWidth = .8;
          ctx.beginPath();
          ctx.moveTo(cursor.x,cursor.y);
          ctx.lineTo(x,y);
          ctx.stroke();
          lines++;
        }
      }
      if (star.size>1) glow(ctx,x,y,star.size*6,star.size*6,star.color,strength*.7);
      ctx.globalAlpha = strength;
      ctx.fillStyle = day ? star.color : '#ffffff';
      ctx.beginPath();
      ctx.arc(x,y,star.size+pull*1.6,0,Math.PI*2);
      ctx.fill();
    }
    const x = center + Math.sin(time*.31)*width*.09*(1-power) + (cursor.x-center)*power*.45;
    const y = arc(x);
    const intensity = .8+.19*Math.cos(time*1.7);
    glow(ctx,x,y,92,16,'#8bceff',intensity);
    glow(ctx,x,y,38,2,'#ffffff',intensity);
    glow(ctx,x,y,2,23,'#ffffff',intensity);
    glow(ctx,x,y,11,11,'#ffffff',intensity);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  function loop(now) {
    if (now-last >= (cursor.active ? 25 : 40)) {
      time += Math.min(80,now-last)/1000;
      last = now;
      draw();
    }
    frame=requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || !width) return;
    draw();
    last=performance.now();
    if (!root.hasAttribute('data-motion')) frame=requestAnimationFrame(loop);
  }
  new ResizeObserver(build).observe(sky);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(sky);
  new MutationObserver(()=>day !== (root.dataset.theme === 'light') ? build() : sync())
    .observe(root,{attributes:true,attributeFilter:['data-theme','data-motion']});
  document.addEventListener('visibilitychange',sync);
})();

// Shuffle locally without repeating a fact until the full set has played.
(() => {
  const facts = [
    "Want to know Vijay’s best time trick? A 45-minute investigation now takes about 5.",
    "Vijay helped cut manual triage work by 60%. The copy and paste keys can breathe.",
    "Want to know something about Vijay? His team shaved about 40 minutes off triage.",
    "Vijay integrated 90+ agent tools. Someone’s going to need a bigger toolbox.",
    "Vijay’s escalation gateway has 28 tools. Think Swiss Army knife for security analysts.",
    "Who’s on call? Vijay built an agent that can find the right team for an incident.",
    "37 incident tools, one important rule. The human approves changes.",
    "A repeat incident? Vijay’s agent can dig up the last fix for an analyst to review.",
    "Vijay gave the workbench a memory. It can pull up similar past escalations.",
    "A case note walks into a Kusto query. Vijay’s gateway brings both to the analyst.",
    "An incident spans regions. Vijay’s tools help pinpoint which ones are affected.",
    "Can the agent close a case on its own? Vijay made sure it has to ask first.",
    "Before a ticket changes teams, Vijay’s agent asks a human for the green light.",
    "Vijay’s agents can draft a response while the analyst checks the evidence.",
    "Vijay turned “have we seen this before?” into a search across earlier cases.",
    "Want the query behind an answer? Vijay’s KQL agent shows its work.",
    "Ask in plain English. Vijay’s agent translates the question into Kusto queries.",
    "Vijay gives the query agent a schema so it knows which columns actually exist.",
    "Joins, filters, time series. Vijay taught one agent to handle all three.",
    "Vijay’s KQL agent returns the query, rows and summary. Receipts included.",
    "Before a query runs, Vijay’s agent checks it. Syntax gets a dress rehearsal.",
    "Vijay uses real query examples to help his agent turn questions into KQL.",
    "Vijay built a low-code studio where security engineers can design their own agents.",
    "In Vijay’s Agent Studio, each agent gets a job description and a set of allowed tools.",
    "Vijay’s agents leave an audit trail. Even software has to do its paperwork.",
    "Vijay uses managed identity so an investigation agent can leave passwords behind.",
    "Vijay designs handoffs between agents. Even AI needs to know when to pass the mic.",
    "Which deployment changed things? Vijay’s DevOps agent follows the evidence.",
    "Vijay built a read-only DevOps detective. It can inspect a build without editing it.",
    "Vijay’s agent connects Git commits, work items and logs to the same investigation.",
    "A wiki, a build and a bug walk into an incident. Vijay’s agent connects the dots.",
    "What did the AI miss? Vijay checks its answers against human labels.",
    "Vijay checks false alarms as well as missed detections. Both cost an analyst time.",
    "Vijay checks two things. Did the AI spot the data? Did it get the value right?",
    "When people disagree on a label, Vijay’s evaluation flags that too.",
    "A confident AI can still be wrong. Vijay checks confidence against human reviews.",
    "Vijay’s insider risk system prioritizes evidence. Investigators make the call.",
    "Vijay combines policy, activity and history to help investigators prioritize cases.",
    "Vijay works alongside analysts to find the slow parts of their day before building.",
    "From four internships to production AI, Vijay’s route started with cloud and code.",
    "Vijay has mentored 300+ students. That’s quite the crowd for office hours.",
    "Vijay builds AI at work and studies it at BITS Pilani. His homework has company.",
    "Vijay writes about why language models go off track and how to make them reliable.",
    "From machine learning to forward deployment, Vijay’s work moved closer to users.",
    "Vijay’s portfolio has nine credentials. Each comes with a verification link.",
    "Vijay holds four professional certifications, plus a course certificate and four badges.",
    "Vijay earned two Google Cloud certifications covering ML engineering and generative AI.",
    "Vijay’s four cloud badges cover agent deployment, search, prompts and generative AI.",
    "Curious about Vijay’s retrieval stack? Ask him about FAISS, Qdrant and Chroma.",
    "Want to peek under the hood? Catch a floating GitHub star to see Vijay’s code."
  ];
  const button = document.querySelector('#vijay-facts');
  const label = button.querySelector('span');
  const root = document.documentElement;
  let deck = [], timer;
  function next() {
    if (!deck.length) {
      deck = facts.slice();
      for (let i=deck.length-1;i>0;i--) {
        const j = Math.floor(Math.random()*(i+1));
        [deck[i],deck[j]] = [deck[j],deck[i]];
      }
      if (deck.at(-1)===label.textContent) deck.reverse();
    }
    label.textContent = deck.pop();
    if (!root.hasAttribute('data-motion')) {
      label.animate?.([{opacity:.2,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:330});
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (document.hidden || root.hasAttribute('data-motion')) return;
    timer = setTimeout(() => {
      if (button.closest('.in-view') && !button.matches(':hover,:focus-visible') && !document.querySelector('dialog[open]')) next();
      schedule();
    },9200);
  }
  button.onclick = () => { next(); schedule(); };
  next();
  schedule();
  document.addEventListener('visibilitychange',schedule);
  new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-motion']});
})();

// Cursor sparks are decorative. Only an explicit activation of a GitHub link navigates.
(() => {
  const root = document.documentElement;
  const layer = document.createElement('div');
  layer.className = 'star-trace';
  layer.setAttribute('aria-hidden','true');
  document.body.append(layer);
  const enabled = () => !root.hasAttribute('data-motion') && !document.querySelector('dialog[open]') && !!layer.animate;
  const colors = ['#75dcff','#befb84','#fff4c6','#a7acff'];
  const dark = ['#293ccb','#117545','#126baa','#6f35bd'];
  function spark(x,y,angle,distance,radius,duration) {
    const dot = document.createElement('i');
    const palette = root.dataset.theme==='light' ? dark : colors;
    dot.style.color = palette[Math.floor(Math.random()*palette.length)];
    dot.style.width = dot.style.height = radius+'px';
    dot.style.left = x-radius/2+'px';
    dot.style.top = y-radius/2+'px';
    layer.append(dot);
    const dx = Math.cos(angle)*distance, dy = Math.sin(angle)*distance;
    const motion = dot.animate([
      {transform:'translate(0,0) scale(1)',opacity:.98},
      {transform:'translate('+dx+'px,'+dy+'px) scale(.1)',opacity:0}
    ],{duration,easing:'cubic-bezier(.12,.66,.44,1)',fill:'forwards'});
    motion.onfinish = motion.oncancel = () => dot.remove();
  }
  let px = 0, py = 0, stamp = 0;
  document.addEventListener('pointermove',e=>{
    if (e.timeStamp-stamp<22 || !enabled() || Math.hypot(e.clientX-px,e.clientY-py)<5) return;
    stamp=e.timeStamp;
    px=e.clientX;py=e.clientY;
    spark(px,py,Math.random()*6.28,8+Math.random()*17,2+Math.random()*3,440);
  },{passive:true});
  function burst(x,y,n,range) {
    for (let i=0;i<n;i++) {
      spark(x,y,(i+Math.random())*Math.PI*2/n,range*(.32+.68*Math.random()),2+Math.random()*5,420+Math.random()*300);
    }
  }
  document.querySelector('.hero').addEventListener('click', e=>{
    if (!enabled() || e.target.closest('a,button')) return;
    burst(e.clientX,e.clientY,19,78);
  });
  for (const link of document.querySelectorAll('.git-star')) {
    link.style.setProperty('--period',14+Math.random()*8+'s');
    link.style.setProperty('--phase',-Math.random()*14+'s');
    link.addEventListener('click',e=>{
      if (!enabled() || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button!==0) return;
      e.preventDefault();
      if (link.dataset.opening) return;
      link.dataset.opening = 'true';
      const box=link.getBoundingClientRect();
      burst(box.left+box.width/2,box.top+box.height/2,44,162);
      link.animate([{scale:1},{scale:1.42,offset:.25},{scale:0,opacity:0}],{duration:420});
      setTimeout(()=>{delete link.dataset.opening;location.assign(link.href);},400);
    });
  }
  new MutationObserver(()=>{
    if (root.hasAttribute('data-motion')) {
      layer.getAnimations({subtree:true}).forEach(anim=>anim.cancel());
      layer.replaceChildren();
    }
  }).observe(root,{attributes:true,attributeFilter:['data-motion']});
})();
