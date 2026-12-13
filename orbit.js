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
    glow(pen,center,apex,width*.18,height*.11,'#559cff',.45);
    glow(pen,center,apex,width*.11,height*.05,'#e1f6ff',.75);
    sync();
  }
  function draw() {
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(dust,0,0,width,height);
    ctx.globalCompositeOperation = day ? 'source-over' : 'lighter';
    for (const star of stars) {
      const angle = time*star.speed + star.phase;
      const x = star.x+Math.sin(angle*.55)*12;
      const y = star.y+Math.cos(angle*.65)*5;
      const strength = star.opacity*(.63+.37*Math.sin(angle*1.8));
      if (star.size>1) glow(ctx,x,y,star.size*6,star.size*6,star.color,strength*.7);
      ctx.globalAlpha = strength;
      ctx.fillStyle = day ? star.color : '#ffffff';
      ctx.beginPath();
      ctx.arc(x,y,star.size,0,Math.PI*2);
      ctx.fill();
    }
    const x = center + Math.sin(time*.31)*width*.09;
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
    if (now-last >= 40) {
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
