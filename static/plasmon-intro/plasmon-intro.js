// Self-contained classic script. All field coordinates and delays are illustrative.
(() => {
  'use strict';
  const PAPER = '#f8f5ef', INK = '#28222c', MUTED = '#655e68', BERRY = '#85385e';
  const NEG = [52, 99, 140], POS = [211, 102, 72], ZERO = [248, 245, 239];
  const MONO = 'ui-monospace, Menlo, Consolas, monospace';
  const SERIF = '"Iowan Old Style", Baskerville, Georgia, serif';
  const TOTAL = 8000, TAU = Math.PI * 2, MATCH = 0.48;
  const clamp = v => Math.max(0, Math.min(1, v));
  const mix = (a, b, p) => a + (b - a) * p;
  const phase = (t, a, b) => clamp((t - a) / (b - a));
  const ease = p => p * p * (3 - 2 * p);
  const ramp = (t, a, b) => ease(phase(t, a, b));
  const interp = (a, b, p) => [mix(a[0], b[0], p), mix(a[1], b[1], p)];

  // A radially outgoing Gaussian-windowed carrier. On the positive-x scan ray, r = x.
  function field(r, delay) {
    const offset = r - (0.025 + 0.88 * delay);
    return Math.exp(-0.5 * (offset / 0.13) ** 2 - 0.65 * r) * Math.cos(TAU * offset / 0.105);
  }
  function color(value) {
    const sign = value < 0 ? NEG : POS, magnitude = Math.abs(value) ** 0.83;
    return ZERO.map((base, i) => Math.round(mix(base, sign[i], magnitude)));
  }
  function line(c, points, stroke, width = 1, dash = []) {
    c.beginPath(); c.setLineDash(dash);
    points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); c.setLineDash([]);
  }
  function polygon(c, points, fill, stroke, width = 1) {
    c.beginPath(); points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); c.closePath();
    c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function dot(c, x, y, radius, fill, stroke, width = 1) {
    c.beginPath(); c.arc(x,y,radius,0,TAU);
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
  }
  function label(c, s, x, y, size = 13, align = 'left', ink = MUTED, font = MONO) {
    c.fillStyle = ink; c.textAlign = align; c.font = size + 'px ' + font;
    c.fillText(s, x, y);
  }
  function layer(c, opacity, draw) {
    if (opacity <= 0) return;
    c.save(); c.globalAlpha *= opacity; draw(); c.restore();
  }
  function gradient(c, x1, y1, x2, y2, stops) {
    const g = c.createLinearGradient(x1,y1,x2,y2);
    stops.forEach(([at,col]) => g.addColorStop(at,col)); return g;
  }
  function travel(points, progress) {
    const lengths = points.slice(1).map(([x,y],i) => Math.hypot(x-points[i][0],y-points[i][1]));
    let d = clamp(progress) * lengths.reduce((a,b) => a+b,0);
    for (let i=0; i<lengths.length; i++) {
      if (d <= lengths[i]) return interp(points[i], points[i+1], d / (lengths[i] || 1));
      d -= lengths[i];
    }
    return points.at(-1);
  }
  let mapTexture;
  function texture() {
    if (mapTexture) return mapTexture;
    const img = document.createElement('canvas'); img.width=640; img.height=320;
    const c=img.getContext('2d'), data=c.createImageData(img.width,img.height);
    for (let j=0; j<img.height; j++) for (let i=0; i<img.width; i++) {
      const rgb=color(field((i+.5)/img.width,1-(j+.5)/img.height));
      data.data.set([...rgb,255],4*(j*img.width+i));
    }
    c.putImageData(data,0,0); mapTexture=img; return img;
  }

  function geometry(small,t) {
    const W=small?420:940, H=small?410:390;
    const zoom=0.83+0.17*ramp(t,.95,2.35);
    const L=(small?143:269)*zoom;
    const ox=small?170:472, oy=small?254:247;
    const project=(x,y) => [ox+L*(x-.34*y),oy+L*(-.12*x+.31*y)];
    const plot=small?{x:63,y:107,w:324,h:230}:{x:294,y:64,w:542,h:238};
    const net=small?{x:23,y:41,k:.72}:{x:58,y:147,k:1.03};
    return {small,W,H,L,ox,oy,project,plot,net,zoom};
  }
  const nodePoints=[[0,0],[0,46],[39,-12],[39,24],[39,60],[83,6],[83,46]];
  function network(c,g,t) {
    const {x,y,k}=g.net;
    c.save(); c.translate(x,y); c.scale(k,k);
    const active=Math.max(Math.sin(Math.PI*phase(t,.18,.87)),Math.sin(Math.PI*phase(t,7.12,7.62)));
    for (const [i,j] of [[0,2],[0,3],[0,4],[1,2],[1,3],[1,4],[2,5],[2,6],[3,5],[3,6],[4,5],[4,6]]) {
      line(c,[nodePoints[i],nodePoints[j]],j===5?'#a3788a':'#b9adaf',j===5?1.45:1.1);
    }
    nodePoints.forEach(([a,b],i) => {
      const chosen=i===5, seed=chosen?active:0.4*Math.sin(Math.PI*phase(t,.03+i*.04,.54+i*.04));
      if(seed>0) dot(c,a,b,6+7*seed,null,'rgba(133,56,94,'+(1-seed*.7)+')',.8);
      dot(c,a,b,chosen?5.4:3.8,chosen?BERRY:PAPER,chosen?BERRY:'#806b77',1.2);
    });
    c.restore();
    label(c,'AI agent',x,g.small?y-20:y+92,g.small?15:16,'left',INK,SERIF);
  }
  function nodeAnchor(g) {return [g.net.x+83*g.net.k,g.net.y+6*g.net.k];}

  let latticePath;
  function lattice() {
    if (latticePath) return latticePath;
    latticePath = new Path2D();
    const side=.045, height=Math.sqrt(3)*side;
    for(let col=-9;col<22;col++) for(let row=-12;row<12;row++) {
      const x=col*1.5*side, y=(row+(col%2)*.5)*height;
      for(let k=0;k<=3;k++){
        const a=x+side*Math.cos(k*Math.PI/3), b=y+side*Math.sin(k*Math.PI/3);
        if(k===0)latticePath.moveTo(a,b);else latticePath.lineTo(a,b);
      }
    }
    return latticePath;
  }
  function sheet(c,g,t,delay) {
    const {project:p,L,ox,oy}=g;
    const corners=[p(-.50,-.82),p(1.38,-.82),p(1.38,.77),p(-.50,.77)];
    const down=([x,y])=>[x,y+4];
    polygon(c,[corners[2],corners[3],down(corners[3]),down(corners[2])],'#aaa1a4','#867e85',.7);
    polygon(c,[corners[1],corners[2],down(corners[2]),down(corners[1])],'#8c858c','#867e85',.7);
    c.save(); c.transform(L,-.12*L,-.34*L,.31*L,ox,oy);
    c.beginPath(); c.rect(-.50,-.82,1.88,1.59); c.clip();
    c.fillStyle=gradient(c,-.5,-.8,1,.8,[[0,'#d8d4d4'],[.46,'#eeeae5'],[1,'#d0cbcb']]);
    c.fillRect(-.50,-.82,1.88,1.59);
    c.strokeStyle='rgba(87,77,89,.29)';c.lineWidth=.0038;c.stroke(lattice());
    const launch=ramp(t,2.37,2.65);
    if(launch>0) {
      // A radial gradient samples the same E(r,t) as every map pixel.
      const center=.025+.88*delay, edge=center+.40;
      const wave=c.createRadialGradient(0,0,0,0,0,edge);
      for(let i=0;i<=160;i++){
        const e=field(i*edge/160,delay);
        wave.addColorStop(i/160,'rgba('+(e<0?NEG:POS).join(',')+','+(Math.abs(e)**.83*launch*.97)+')');
      }
      c.fillStyle=wave;c.fillRect(-.50,-.82,1.88,1.59);
    }
    c.restore();
    line(c,[...corners,corners[0]],'#827981',1);
    const shadow=c.createRadialGradient(ox,oy,0,ox,oy,24*g.zoom);
    shadow.addColorStop(0,'rgba(45,38,48,.22)');shadow.addColorStop(1,'rgba(45,38,48,0)');
    c.save();c.translate(ox,oy);c.scale(1,.23);c.translate(-ox,-oy);
    dot(c,ox,oy,24*g.zoom,shadow);c.restore();
  }

  function instrument(c,g,t,scanX) {
    const {ox,oy,zoom:z,small}=g, p=g.project(scanX,0);
    const dy=-17*(1-ramp(t,1.44,2.08));
    const tx=p[0]-10*(1-ramp(t,1.32,1.96)), ty=p[1]+dy-3;
    const stage=[tx-103*z,ty-138*z], anchor=nodeAnchor(g);
    const elbow=small?108:256;
    const route=[anchor,[elbow,anchor[1]],[elbow,stage[1]-13],[stage[0]-12,stage[1]-13],stage];
    layer(c,1-ramp(t,1.56,2.20)*.75,()=>line(c,route,'#a9788d',1.3));
    if(t>.57 && t<1.56) {
      const point=travel(route,phase(t,.57,1.46));
      dot(c,...point,7,'rgba(133,56,94,.13)'); dot(c,...point,3,BERRY);
    }
    c.save(); c.translate(tx,ty); c.scale(z,z);
    // Cantilever and piezo holder, drawn as faceted metal sections.
    polygon(c,[[-136,-151],[-108,-165],[-70,-148],[-95,-132]],'#c1babe','#5b545d');
    polygon(c,[[-136,-151],[-95,-132],[-95,-115],[-136,-133]],'#948c94','#5b545d');
    polygon(c,[[-95,-132],[-70,-148],[-70,-132],[-95,-115]],'#756d76','#574f59');
    for(let j=0;j<3;j++) line(c,[[-129+j*6,-145+j*2.7],[-129+j*6,-135+j*2.7]],'#d8d2d2',1);
    polygon(c,[[-88,-140],[-71,-149],[21,-112],[5,-104]],'#e6e2e0','#625a65',.9);
    polygon(c,[[-88,-140],[5,-104],[5,-99],[-88,-133]],'#969099','#5e5760',.85);
    polygon(c,[[5,-104],[21,-112],[21,-107],[5,-99]],'#b3acb3','#625a65',.8);
    const metal=gradient(c,-16,0,18,0,[[0,'#544f59'],[.22,'#98929a'],[.42,'#e5e2df'],[.55,'#f6f3ef'],[.73,'#a5a0a8'],[1,'#625e68']]);
    c.beginPath(); c.moveTo(-14,-105);c.bezierCurveTo(-12,-74,-5,-28,0,0);
    c.bezierCurveTo(4,-36,13,-78,16,-106); c.closePath();c.fillStyle=metal;c.fill();c.strokeStyle='#5f5863';c.lineWidth=.9;c.stroke();
    c.beginPath();c.ellipse(1,-105.5,15,3,-.07,0,TAU);c.fillStyle='#bcb6bb';c.fill();c.stroke();
    c.restore();
    layer(c,(1-ramp(t,3.78,4.12))*.96,()=>{
      const a=small?[tx+39,ty-123]:[tx+68,ty-112];
      line(c,[[tx+9,ty-64],[a[0]-9,a[1]+11],[a[0]+8,a[1]+11]],'#968b92',.8);
      label(c,'Near-field tip',a[0],a[1]+4,small?15:17,'left',INK,SERIF);
      const b=g.project(.55,.77);
      line(c,[[b[0],b[1]+5],[b[0]+16,b[1]+28],[b[0]+36,b[1]+28]],'#968b92',.8);
      label(c,'Graphene',b[0]+42,b[1]+33,small?15:17,'left',INK,SERIF);
    });
    const pulse=phase(t,1.96,2.52);
    if(pulse>0 && pulse<1) {
      const q=interp([tx+(small?117:183),ty-85],[tx+2,ty-6],pulse), points=[];
      c.save();c.translate(...q);c.rotate(-.47);
      for(let x=-33;x<=33;x++) points.push([x,11*Math.exp(-((x/16)**2))*Math.sin(x*.26)]);
      line(c,points,INK,1.9);c.restore();
    }
    layer(c,ramp(t,1.85,2.03)*(1-ramp(t,2.57,2.8)),()=>label(c,'THz pulse',tx+(small?77:138),ty-77,small?13:14));
    layer(c,ramp(t,.66,1)*(1-ramp(t,2.6,2.92)),()=>{
      c.save();c.translate(ox,oy);c.scale(1,.36);
      dot(c,0,0,12,null,BERRY,1.8);c.restore();
    });
  }

  function axes(c,plot,small) {
    const {x,y,w,h}=plot;
    for(let i=0;i<=8;i++) {
      const a=x+w*i/8;
      line(c,[[a,y+h],[a,y+h+(i%2?3:5)]],'#756d74',.9);
    }
    for(let i=0;i<=4;i++) {
      const b=y+h*i/4;line(c,[[x-5,b],[x,b]],'#756d74',.9);
    }
    line(c,[[x,y-3],[x,y+h],[x+w+3,y+h]],INK,1.15);
    label(c,'Position x',x+w/2,y+h+30,small?19:20,'center',INK,SERIF);
    c.save();c.translate(x-22,y+h/2);c.rotate(-Math.PI/2);
    label(c,'Delay t',0,0,small?19:20,'center',INK,SERIF);c.restore();
  }
  function legend(c,x,y,size) {
    label(c,'Field',x,y,size,'left',MUTED);
    const a=x+size*3.9,w=size*5;
    label(c,'−',a-5,y,size,'right',INK);
    c.fillStyle=gradient(c,a,0,a+w,0,[[0,'rgb('+NEG+')'],[.5,PAPER],[1,'rgb('+POS+')']]);
    c.fillRect(a,y-size*.68,w,size*.53);
    label(c,'+',a+w+5,y,size,'left',INK);
  }
  function map(c,g,t,scanX,delay) {
    const {plot,small}=g,{x,y,w,h}=plot;
    const morph=ramp(t,4.62,5.36);
    const grow=phase(t,5.34,6.48);
    const from=g.project(0,0), to=g.project(1,0);
    const start=interp(from,[x,y+h],morph),end=interp(to,[x+w,y+h],morph);
    const lift=morph*MATCH*h;
    const stripeStart=[start[0],start[1]-lift], stripeEnd=[end[0],end[1]-lift];
    const anchorY=y+(1-MATCH)*h;
    if(grow>0){
      const img=texture();
      // Expand from the handoff delay, adding discrete acquired rows on each side.
      const extent=Math.ceil(grow*60)/60;
      const top=anchorY-extent*(anchorY-y),bottom=anchorY+extent*(y+h-anchorY);
      c.drawImage(img,0,(top-y)/h*img.height,img.width,(bottom-top)/h*img.height,
        x,top,w,bottom-top);
      if(grow<.99){
        line(c,[[x,top],[x+w,top]],'#b9aab2',.75);
        line(c,[[x,bottom],[x+w,bottom]],'#b9aab2',.75);
      }
    }
    layer(c,ramp(t,3.88,4.16),()=>{
      line(c,[start,end],INK,1.1);
      [start,end].forEach(p=>line(c,[[p[0],p[1]-4],[p[0],p[1]+4]],INK,1.15));
    });
    layer(c,ramp(t,4.06,4.46)*(1-ramp(t,5.40,5.65)),()=>{
      const steps=92, length=phase(t,4.04,4.55);
      for(let i=0;i<Math.ceil(steps*length);i++){
        const a=interp(stripeStart,stripeEnd,i/steps),b=interp(stripeStart,stripeEnd,(i+1)/steps);
        line(c,[a,b],'rgb('+color(field((i+.5)/steps,delay))+')',6);
      }
    });
    layer(c,ramp(t,3.85,4.08)*(1-ramp(t,4.61,4.93)),()=>{
      for(let j=0;j<=Math.floor(scanX/.105);j++){
        const sx=j*.105;
        dot(c,...g.project(sx,0),2.8,'rgb('+color(field(sx,delay))+')',INK,.7);
      }
      const point=g.project(scanX,0);
      dot(c,...point,4.5,PAPER,BERRY,1.4);
      const tag=g.project(.82,0);
      label(c,'Scan line',tag[0]+5,tag[1]+23,small?14:15,'center',INK,SERIF);
    });
    layer(c,morph,()=>{
      axes(c,plot,small);
      legend(c,x+w-(small?137:146),y-16,small?12:13);
    });
  }

  function drawScene(c,g,t) {
    const handoff=ramp(t,4.55,5.29);
    const delay = t<3.94 ? MATCH*phase(t,2.43,3.94)
      : MATCH+.095*Math.sin(TAU*phase(t,3.94,4.64));
    const step=7*phase(t,3.97,4.63);
    const scanX=.105*(Math.floor(step)+ease(clamp((step%1)*1.65)));
    layer(c,1-handoff,()=>sheet(c,g,t,delay));
    layer(c,1-handoff,()=>instrument(c,g,t,scanX));
    map(c,g,t,scanX,delay);
    const a=nodeAnchor(g),{x,y,w,h}=g.plot;
    const m=[x+w*(.025+.88*.90),y+h*.10];
    const returnRoute=g.small?
      [m,[m[0],y-35],[a[0]+18,y-35],[a[0]+18,a[1]],a]:
      [m,[m[0],y-29],[x-41,y-29],[x-41,a[1]],a];
    layer(c,.67*ramp(t,6.66,6.97)*(1-ramp(t,7.42,7.75)),()=>{
      line(c,returnRoute,'#a47a8c',1,[3,4]);
      dot(c,...m,4.4,PAPER,BERRY,1.35);
    });
    if(t>=6.82 && t<7.47) {
      const p=travel(returnRoute,phase(t,6.82,7.47));
      dot(c,...p,6.5,'rgba(133,56,94,.14)');dot(c,...p,2.9,BERRY);
    }
    const netOpacity=1-(g.small?.88:.64)*ramp(t,1.42,2.36)*(1-ramp(t,6.40,6.88));
    layer(c,netOpacity,()=>network(c,g,t));
  }

  const styles=`
    :host{position:fixed;inset:0;z-index:9999;display:block;background:#f8f5ef;color:#28222c;
      font-family:"Helvetica Neue",Arial,sans-serif;color-scheme:light;-webkit-font-smoothing:antialiased}
    :host([hidden]){display:none!important}
    *{box-sizing:border-box}
    .frame{max-width:1190px;height:100%;margin:auto;display:flex;flex-direction:column;
      padding:0 clamp(20px,5.5vw,80px)}
    header,footer{display:flex;align-items:center;justify-content:space-between;gap:15px}
    header{border-bottom:1px solid #d8d0cd;min-height:67px}
    .brand{display:flex;align-items:center;gap:11px;font-size:16px;letter-spacing:-.04em;font-weight:600}
    .brand svg{color:#85385e}
    button{border:1px solid #c8bfc2;background:transparent;color:inherit;border-radius:28px;
      padding:0 14px;min-height:44px;font:13px "Helvetica Neue",Arial,sans-serif;cursor:pointer}
    button:hover{background:#eee6e8}button:focus-visible{outline:2px solid #85385e;outline-offset:3px}
    main{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center}
    .head{padding-top:10px}
    .topic,.meta{font:11px/1.5 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.095em}
    .topic{color:#85385e;text-transform:uppercase}
    h1{font:normal clamp(35px,4.6vw,66px)/1.09 "Iowan Old Style",Baskerville,Georgia,serif;
       letter-spacing:-.052em;margin:9px 0 0}
    .drawing{position:relative;height:min(48vh,445px);min-height:0;margin:8px 0}
    canvas{width:100%;height:100%;display:block}
    .caption{display:flex;align-items:baseline;gap:15px;margin-bottom:8px}
    .caption span{color:#85385e;font:12px ui-monospace,Menlo,monospace}
    .caption strong{font:normal clamp(17px,2vw,23px)/1.22 "Iowan Old Style",Baskerville,Georgia,serif}
    footer{position:relative;min-height:53px;border-top:1px solid #d8d0cd;color:#655e68}
    .track{position:absolute;top:-1px;left:0;right:0;height:2px;transform-origin:left;background:#85385e}
    .meta{font-size:10px;letter-spacing:.035em}
    @media(max-width:600px){header{min-height:60px}.drawing{height:min(49vh,440px);margin:10px -8px}
      h1{max-width:12em}.caption{gap:10px}.caption strong{font-size:18px}.brand{font-size:15px}}
    @media(max-height:530px){header{min-height:44px}footer{min-height:30px}.head{padding-top:4px}
      h1{font-size:26px;margin-top:3px}.drawing{height:auto;flex:1;margin:0}.caption{margin:3px 0}.topic{font-size:9px}}
  `;
  const brand='<svg aria-hidden="true" width="30" height="23" viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1 13h5c2 0 3-4 4-4s2 7 3 7 2-14 3-14 2 20 3 20 2-13 3-13 2 4 4 4h5"/></svg>';
  const titles=['Select a scan position','Launch the wavepacket','Sample position and delay','Resolve the propagating mode'];
  class PlasmonIntro extends HTMLElement {
    constructor() {
      super();this.attachShadow({mode:'open'});
      this.shadowRoot.innerHTML='<style>'+styles+'</style><div class="frame"><header><div class="brand">'+brand+'Suheng Xu</div><button type="button">Skip intro &nbsp;→</button></header><main><div class="head"><div class="topic">Terahertz near-field microscopy</div><h1>Imaging a graphene plasmon</h1></div><div class="drawing"><canvas role="img" aria-label="An AI agent selects a scan position. A terahertz pulse launches a wave on graphene. Measurements form upward-right diagonal bands in a position-delay map."></canvas></div><div class="caption"><span></span><strong></strong></div></main><footer><div class="track"></div><div class="meta">Illustrative field</div><div class="meta clock"></div></footer></div>';
      const $=q=>this.shadowRoot.querySelector(q);
      this.canvas=$('canvas');this.context=this.canvas.getContext('2d');
      this.button=$('button');this.count=$('.caption span');this.caption=$('.caption strong');
      this.track=$('.track');this.clock=$('.clock');
      this.button.onclick=()=>this.skip();
      this.onKey=e=>{if(e.key==='Escape' && this.active){e.preventDefault();this.skip();}};
      this.media=window.matchMedia('(prefers-reduced-motion: reduce)');
      this.motionChange=()=>{if(this.active && this.media.matches)this.dismiss('reduced-motion');};
      this.tick=now=>{
        if(!this.active)return;
        const elapsed=Math.max(0,now-this.started);
        if(elapsed>=TOTAL){this.dismiss('complete');return;}
        this.render(elapsed/1000);
        this.frame=requestAnimationFrame(this.tick);
      };
    }
    connectedCallback(){
      if(!this.active)this.hidden=true;
      this.media.addEventListener('change',this.motionChange);
    }
    disconnectedCallback(){this.media.removeEventListener('change',this.motionChange);this.dismiss('removed');}
    start(){
      if(this.active)return;
      this.active=true; this.started=performance.now();
      if(this.media.matches){this.dismiss('reduced-motion');return;}
      this.priorFocus=document.activeElement;
      this.hidden=false;this.style.opacity='1';this.stage=-1;
      document.addEventListener('keydown',this.onKey);
      this.button.focus({preventScroll:true});this.render(0);
      this.frame=requestAnimationFrame(this.tick);
      this.deadline=setTimeout(()=>this.dismiss('complete'),Math.max(0,TOTAL-(performance.now()-this.started)));
    }
    skip(){this.dismiss('skipped');}
    dismiss(reason='dismissed'){
      if(!this.active)return;
      this.active=false;cancelAnimationFrame(this.frame);clearTimeout(this.deadline);
      document.removeEventListener('keydown',this.onKey);
      const focused=this.matches(':focus-within');
      this.hidden=true;
      if(focused && this.priorFocus?.isConnected)this.priorFocus.focus({preventScroll:true});
      this.priorFocus=null;
      this.dispatchEvent(new CustomEvent('plasmon-intro-end',{bubbles:true,composed:true,
        detail:{reason,elapsedMs:performance.now()-this.started}}));
    }
    render(t){
      const bounds=this.canvas.getBoundingClientRect();
      if(!bounds.width || !bounds.height)return;
      const dpr=Math.min(window.devicePixelRatio || 1,2);
      const cw=Math.max(1,Math.round(bounds.width*dpr)),ch=Math.max(1,Math.round(bounds.height*dpr));
      if(cw!==this.canvas.width || ch!==this.canvas.height){this.canvas.width=cw;this.canvas.height=ch;}
      const c=this.context, g=geometry(bounds.width<570,t), scale=Math.min(cw/g.W,ch/g.H);
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);
      c.setTransform(scale,0,0,scale,(cw-g.W*scale)/2,(ch-g.H*scale)/2);
      drawScene(c,g,t);
      const stage=t<1.5?0:t<4?1:t<6.5?2:3;
      if(stage!==this.stage){
        this.stage=stage;this.count.textContent='0'+(stage+1)+' / 04';
        this.caption.textContent=titles[stage];
      }
      this.clock.textContent=t.toFixed(1)+' / 8.0 s';
      this.track.style.transform='scaleX('+clamp(t/8)+')';
      this.style.opacity=String(1-ramp(t,7.56,8));
    }
    // Generate the reduced-motion artwork with the identical texture and axis renderer.
    static finalMap(){
      const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=820;
      const c=canvas.getContext('2d');c.scale(2,2);
      c.fillStyle=PAPER;c.fillRect(0,0,640,410);
      const plot={x:72,y:61,w:538,h:277};
      c.drawImage(texture(),plot.x,plot.y,plot.w,plot.h);axes(c,plot,false);
      legend(c,455,40,14);label(c,'Illustrative field',72,40,14);
      return canvas.toDataURL('image/png');
    }
  }
  if(!customElements.get('plasmon-intro'))customElements.define('plasmon-intro',PlasmonIntro);
})();
