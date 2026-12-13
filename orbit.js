// Latitude bands on a rippling sphere. Each point is projected onto the canvas
// after rotation, with depth controlling brightness and particle size.
(() => {
  const canvas = document.querySelector('canvas');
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
