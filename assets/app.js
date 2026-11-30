import * as THREE from 'three';
{
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const isTouch = matchMedia('(pointer:coarse)').matches;
const Q = isTouch ? 0.6 : 1;
const V3 = THREE.Vector3;

/* ================= DATA ================= */
// All content comes from the data/ folder, which the admin area edits.
const PALS=[['#16301f','#335e3a','#9dbb7c'],['#f0a35e','#e58aa6','#5f8c63'],['#0f3a66','#3f86c2','#e8f2f7'],['#1d5e86','#f08a2c','#f6cf5a'],['#5e1a2b','#c0502f','#e9c29a'],['#2d6b4a','#7fc0a0','#1d2e2a']];
let ART=[], FEATURED=[], MENU={categories:[]}, SITE={};
const imgURL = p => !p ? '' : /^(https?:|data:|blob:)/.test(p) ? p : p.replace(/^\/+/,'');
function hashStr(s){ let h=7; for(const c of String(s)) h=(h*31+c.charCodeAt(0))%2147483647; return h||1; }
function normPainting(p,i){
  const q=Object.assign({medium:'Acrylic on canvas',currency:'LKR',status:'Available',about:'',image:'',price:null,slot:0},p);
  q.id=String(q.id||('painting-'+(i+1))).toLowerCase().replace(/[^a-z0-9-]+/g,'-');
  q.title=String(q.title||'Untitled'); q.slot=Number(q.slot)||0;
  q.price = (q.price===''||q.price==null||isNaN(Number(q.price))) ? null : Number(q.price);
  const wc=Number(q.width_cm)||0, hc=Number(q.height_cm)||0;
  q.size = wc&&hc ? `${wc} × ${hc} cm` : 'Size to be added';
  q.w = wc ? wc/100 : .8; q.h = hc ? hc/100 : .6; q.ar = q.w/q.h;
  q.pal = Array.isArray(q.colors)&&q.colors.length>=3 ? q.colors : PALS[hashStr(q.id)%PALS.length];
  q.about = String(q.about||'').trim();
  return q;
}
async function loadData(){
  const get=u=>fetch(u,{cache:'no-cache'}).then(r=>{ if(!r.ok) throw new Error(u+' '+r.status); return r.json(); });
  const [p,m,s]=await Promise.all([get('data/paintings.json'),get('data/menu.json').catch(()=>({categories:[]})),get('data/site.json').catch(()=>({}))]);
  const seen=new Set();
  ART=(p.paintings||[]).map(normPainting).filter(q=>{ if(seen.has(q.id)) return false; seen.add(q.id); return true; });
  const used=new Set(); FEATURED=[];
  for(const q of ART.filter(q=>q.slot>=1&&q.slot<=14).sort((a,b)=>a.slot-b.slot)){ if(used.has(q.slot)){ q.slot=0; continue; } used.add(q.slot); FEATURED.push(q); }
  MENU=m||{categories:[]}; SITE=s||{};
}

const STOPS = [
 {t:'Welcome to Crab Cove', d:'The way in: a grass lane lined with banana plants, with coconut palms all around.', p:[-6.6,24.6], l:[-4.5,0,1.6]},
 {t:'The garden', d:'Potted plants on stones, ixora and red-tipped shrubs, right in front of the kabana.', p:[-3.4,17.2], l:[5,11,1.0]},
 {t:'The hammocks', d:'Two hammocks hang from the big branches of the old trees. Click or tap one to lie back and swing.', p:[-4.2,4.6], l:[-9.0,-0.75,1.6]},
 {t:'The kabana', d:'Open on all sides under a timber and metal roof. This is where Crab Cove serves its food.', p:[2.6,12.4], l:[4,-2,2.0]},
 {t:'Thushara Art Gallery', d:'The best of Thushara’s paintings, shown at the back of the kabana. Click or tap any painting to see its details.', p:[5.2,-2.0], l:[5.6,-7.6,2.0]},
 {t:'The back yard', d:'The kitchen, the store and a little gardening, with big trees along the edge.', p:[-4.2,-10.4], l:[3,-22,1.4]},
 {t:'The mangrove side', d:'No wall on this side, just mangroves and open green as far as you can see.', p:[-10.2,-11.5], l:[-30,-16,.6]},
 {t:'Toward the lagoon', d:'The back opens onto a mangrove path that leads down to the lagoon.', p:[1,-46], l:[1,-80,.2]},
];

/* ================= HELPERS ================= */
const S = 0.05, PX = x => x*S - 10.75, PZ = y => y*S - 27.5;   // plan px -> metres
let seed = 11; const R = () => (seed = (seed*16807) % 2147483647, (seed-1)/2147483646);
const rr = (a,b) => a + R()*(b-a);
const pick = a => a[Math.floor(R()*a.length)];
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
function cnv(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); return c; }
function blot(g,x,y,w,h,cols,n,r0,r1,al){ for(let i=0;i<n;i++){ g.globalAlpha=al*rr(.4,1); g.fillStyle=pick(cols); g.beginPath(); const r=rr(r0,r1); g.ellipse(x+R()*w,y+R()*h,r,r*rr(.5,1),R()*3,0,7); g.fill(); } g.globalAlpha=1; }
function grain(g,w,h,amt){ const id=g.getImageData(0,0,w,h), d=id.data; for(let i=0;i<d.length;i+=4){ const n=(Math.random()-.5)*amt; d[i]+=n; d[i+1]+=n; d[i+2]+=n; } g.putImageData(id,0,0); }

/* placeholder painting images (seeded per painting so they stay the same) */
const ARTC = {};
function artCanvas(p){
  if(ARTC[p.id]) return ARTC[p.id];
  let sd=[...p.id].reduce((a,c)=>a*31+c.charCodeAt(0),7)%2147483647||1; const rnd=()=>(sd=(sd*16807)%2147483647,(sd-1)/2147483646); const rg_=(a,b)=>a+rnd()*(b-a); const pk=a=>a[Math.floor(rnd()*a.length)];
  if(p._img){ const im=p._img, k=Math.min(1,1024/Math.max(im.naturalWidth,im.naturalHeight)); return ARTC[p.id]=cnv(Math.round(im.naturalWidth*k),Math.round(im.naturalHeight*k),g=>g.drawImage(im,0,0,g.canvas.width,g.canvas.height)); }
  const W=512, H=Math.round(512/(p.ar||1.33));
  return ARTC[p.id] = cnv(W,H,(g)=>{
    const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,p.pal[0]); gr.addColorStop(.55,p.pal[1]); gr.addColorStop(1,p.pal[2]); g.fillStyle=gr; g.fillRect(0,0,W,H);
    for(let i=0;i<24;i++){ const x=rnd()*W,y=rnd()*H,r=rg_(30,140); const rg=g.createRadialGradient(x,y,0,x,y,r); const col=pk(p.pal); rg.addColorStop(0,col+'66'); rg.addColorStop(1,col+'00'); g.fillStyle=rg; g.fillRect(x-r,y-r,r*2,r*2); }
    for(let i=0;i<420;i++){ g.strokeStyle=pk(p.pal)+'22'; g.lineWidth=rg_(3,9); const x=rnd()*W,y=rnd()*H,a=rnd()*6.3,l=rg_(10,40); g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); g.stroke(); }
    const hz=H*rg_(.5,.68); g.fillStyle=p.pal[0]+'aa'; g.beginPath(); g.moveTo(0,hz); for(let x=0;x<=W;x+=W/8) g.lineTo(x,hz-rg_(0,H*.12)); g.lineTo(W,H); g.lineTo(0,H); g.fill();
    g.fillStyle=p.pal[2]; g.globalAlpha=.85; g.beginPath(); g.arc(W*rg_(.25,.75),hz-H*rg_(.12,.28),W*rg_(.05,.09),0,7); g.fill(); g.globalAlpha=1;
    g.font='500 22px Figtree, sans-serif'; g.fillStyle='rgba(255,255,255,.72)'; g.textAlign='right'; g.fillText('Photo coming soon',W-18,H-18);
  });
}
const ARTU = {};
function artUrl(p){ if(p.image) return imgURL(p.image); return ARTU[p.id] || (ARTU[p.id] = artCanvas(p).toDataURL('image/jpeg',.82)); }
function preloadFeatured(){ return Promise.all(FEATURED.filter(p=>p.image&&!p._img).map(p=>new Promise(res=>{ const im=new Image(); const t=setTimeout(res,9000); im.onload=()=>{ clearTimeout(t); p._img=im; p.ar=im.naturalWidth/im.naturalHeight; res(); }; im.onerror=()=>{ clearTimeout(t); res(); }; im.src=imgURL(p.image); }))); }

/* ================= RENDERER ================= */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function tex(c, rep=[1,1], srgb=true, clampEdge=false){ const t=new THREE.CanvasTexture(c); const w=clampEdge?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping; t.wrapS=t.wrapT=w; t.repeat.set(rep[0],rep[1]); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=ANISO; return t; }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(66, innerWidth/innerHeight, 0.05, 700);
camera.rotation.order = 'YXZ';
const U = {time:{value:0}};

/* wind for leaves and grass, shared by colour and shadow materials */
function windify(mat, amp, tipOnly){
  mat.customProgramCacheKey = () => 'wind'+amp+(tipOnly?'t':'f');
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.time;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(0.0);
      #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xyz;
      #endif
      float kk = ${tipOnly ? 'max(position.y,0.0)*2.5' : '1.0'};
      float ww = sin(uTime*1.4 + ip.x*0.37 + ip.z*0.23) + 0.6*sin(uTime*2.9 + ip.y*1.3 + ip.z*0.7);
      transformed.x += ww*${amp.toFixed(3)}*kk;
      transformed.z += ww*${(amp*.7).toFixed(3)}*kk;`);
  };
}

/* ================= TEXTURES ================= */
const T = {};
T.sprig = tex(cnv(256,256,(g,w,h)=>{
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2+Math.random()*.5; g.save(); g.translate(w/2,h/2); g.rotate(a);
    const l=200+Math.random()*40|0; const gr=g.createLinearGradient(0,-20,0,20);
    gr.addColorStop(0,`rgb(${l-45},${l-25},${l-70})`); gr.addColorStop(.5,`rgb(${l},${Math.min(255,l+15)},${l-35})`); gr.addColorStop(1,`rgb(${l-55},${l-35},${l-80})`);
    g.fillStyle=gr; g.beginPath(); g.ellipse(w*.25,0,w*.21,w*.075,0,0,7); g.fill();
    g.strokeStyle=`rgba(90,110,60,.55)`; g.lineWidth=2; g.beginPath(); g.moveTo(w*.04,0); g.lineTo(w*.44,0); g.stroke(); g.restore(); }
}),[1,1],true,true);
T.grass = tex(cnv(128,128,(g,w,h)=>{ for(let i=0;i<24;i++){ const x=w*(.08+.84*Math.random()), lean=(Math.random()-.5)*w*.4, top=h*(.04+.45*Math.random()); const l=165+Math.random()*75|0; g.strokeStyle=`rgb(${l-30},${l},${l-70})`; g.lineWidth=2+Math.random()*3; g.beginPath(); g.moveTo(x,h); g.quadraticCurveTo(x+lean*.3,h*.6,x+lean,top); g.stroke(); } }),[1,1],true,true);
T.frond = tex(cnv(512,128,(g,w,h)=>{ const cy=h/2;
  for(let x=14;x<w-6;x+=6){ const t=x/w, len=h*.47*Math.pow(Math.sin(Math.PI*Math.min(1,t*1.08)),.5); for(const s of [-1,1]){ const l=55+Math.random()*45|0; g.strokeStyle=`rgb(${l+15},${l+65},${l-20})`; g.lineWidth=3.4*(1-t*.5); g.beginPath(); g.moveTo(x,cy); g.quadraticCurveTo(x+len*.35,cy+s*len*.5,x+len*.75,cy+s*len); g.stroke(); } }
  g.strokeStyle='#b9a66a'; g.lineWidth=5; g.beginPath(); g.moveTo(0,cy); g.lineTo(w,cy); g.stroke(); }),[1,1],true,true);
function bananaTex(dry){ return tex(cnv(512,160,(g,w,h)=>{ const cy=h/2;
  g.beginPath(); g.moveTo(0,cy); g.bezierCurveTo(w*.12,cy-h*.5,w*.8,cy-h*.52,w,cy); g.bezierCurveTo(w*.8,cy+h*.52,w*.12,cy+h*.5,0,cy); g.closePath();
  const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,dry?'#6e4f28':'#3c7426'); gr.addColorStop(.5,dry?'#9b7b45':'#5f9e35'); gr.addColorStop(1,dry?'#684a24':'#376c22'); g.fillStyle=gr; g.fill();
  g.save(); g.clip(); g.strokeStyle=dry?'rgba(60,40,20,.35)':'rgba(180,220,120,.3)'; g.lineWidth=1.3; for(let x=4;x<w;x+=6){ g.beginPath(); g.moveTo(x,cy); g.lineTo(x+22,0); g.moveTo(x,cy); g.lineTo(x+22,h); g.stroke(); } g.restore();
  g.strokeStyle=dry?'#c9b285':'#d9e5a8'; g.lineWidth=5; g.beginPath(); g.moveTo(0,cy); g.lineTo(w,cy); g.stroke();
  g.globalCompositeOperation='destination-out'; for(let i=0;i<9;i++){ const x=40+Math.random()*(w-80), s=Math.random()<.5?-1:1; g.beginPath(); g.moveTo(x,s<0?0:h); g.lineTo(x+5,cy+s*7); g.lineTo(x+9,s<0?0:h); g.fill(); } g.globalCompositeOperation='source-over';
 }),[1,1],true,true); }
T.banana = bananaTex(false); T.bananaDry = bananaTex(true);
T.bark = tex(cnv(128,256,(g,w,h)=>{ g.fillStyle='#6e5f50'; g.fillRect(0,0,w,h); for(let i=0;i<90;i++){ g.globalAlpha=.5; g.strokeStyle=pick(['#5a4c40','#857565','#4a3f35','#9a8a77']); g.lineWidth=2+Math.random()*5; const x=Math.random()*w; g.beginPath(); g.moveTo(x,0); g.bezierCurveTo(x+rr(-8,8),h*.3,x+rr(-8,8),h*.7,x+rr(-6,6),h); g.stroke(); } g.globalAlpha=1; }),[1,1]);
T.palmBark = tex(cnv(128,32,(g,w,h)=>{ g.fillStyle='#7c7060'; g.fillRect(0,0,w,h); for(let x=0;x<w;x+=8){ g.fillStyle='#4f463b'; g.fillRect(x,0,2,h); g.fillStyle='#9b8e79'; g.fillRect(x+3,0,2,h); } grain(g,w,h,26); }),[30,1]);
T.timber = tex(cnv(256,64,(g,w,h)=>{ g.fillStyle='#a97c52'; g.fillRect(0,0,w,h); for(let i=0;i<26;i++){ g.strokeStyle=pick(['rgba(110,72,40,.5)','rgba(140,98,60,.5)','rgba(190,150,105,.35)']); g.lineWidth=1+Math.random()*2; const y=Math.random()*h; g.beginPath(); g.moveTo(0,y); g.bezierCurveTo(w*.3,y+rr(-4,4),w*.6,y+rr(-4,4),w,y+rr(-3,3)); g.stroke(); } grain(g,w,h,18); }));
T.rope = tex(cnv(64,64,(g,w,h)=>{ g.fillStyle='#7d5d3b'; g.fillRect(0,0,w,h); for(let y=0;y<h;y+=8){ g.fillStyle='#a8845a'; g.fillRect(0,y+1,w,5); g.strokeStyle='#5a4129'; g.lineWidth=1.5; for(let x=-8;x<w;x+=6){ g.beginPath(); g.moveTo(x,y+7); g.lineTo(x+6,y+1); g.stroke(); } } grain(g,w,h,16); }));
T.cement = tex(cnv(512,512,(g,w,h)=>{ g.fillStyle='#4a4540'; g.fillRect(0,0,w,h); blot(g,0,0,w,h,['#5a544c','#38342f','#4f453b','#2f2c29','#625b52','#463a31'],520,12,70,.22); blot(g,0,0,w,h,['#2a2724','#6a6359'],900,1,4,.35); g.strokeStyle='rgba(30,28,26,.45)'; g.lineWidth=1; for(let i=0;i<5;i++){ let x=Math.random()*w,y=Math.random()*h; g.beginPath(); g.moveTo(x,y); for(let k=0;k<12;k++){ x+=rr(-14,14); y+=rr(-14,14); g.lineTo(x,y);} g.stroke(); } grain(g,w,h,10); }));
T.block = tex(cnv(256,256,(g,w,h)=>{ g.fillStyle='#66645f'; g.fillRect(0,0,w,h); for(let r=0;r<4;r++){ const off=r%2?64:0; for(let c=-1;c<3;c++){ const l=118+Math.random()*30|0; g.fillStyle=`rgb(${l},${l-1},${l-7})`; g.fillRect(c*128+off+3,r*64+3,122,58); } } blot(g,0,0,w,h,['#4b5145','#5a5a4c','#3f4239'],40,8,30,.25); grain(g,w,h,34); }));
function plasterTex(base,stains){ return tex(cnv(256,256,(g,w,h)=>{ g.fillStyle=base; g.fillRect(0,0,w,h); blot(g,0,0,w,h,stains,140,6,40,.12); grain(g,w,h,12); })); }
T.plasterW = plasterTex('#e7e3da',['#c9c2b3','#d8d2c4','#b9b2a2','#efece5']);
T.plasterG = plasterTex('#a3a19a',['#8f8d86','#b2b0a8','#7f7c74','#9a958a']);
T.net = tex(cnv(64,64,(g,w,h)=>{ g.fillStyle='#161616'; g.fillRect(0,0,w,h); g.strokeStyle='#2c2c2c'; g.lineWidth=1; for(let i=0;i<w;i+=4){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,h); g.moveTo(0,i); g.lineTo(w,i); g.stroke(); } }));
T.woven = tex(cnv(256,128,(g,w,h)=>{ g.strokeStyle='#efd590'; for(let i=0;i<80;i++){ g.lineWidth=2.5+Math.random()*2; g.beginPath(); const x=Math.random()*w,y=Math.random()*h; g.moveTo(x,y); g.bezierCurveTo(x+rr(-60,60),y+rr(-40,40),x+rr(-60,60),y+rr(-40,40),x+rr(-80,80),y+rr(-50,50)); g.stroke(); } }),[2,1]);
T.outside = tex(cnv(256,256,(g,w,h)=>{ g.fillStyle='#507434'; g.fillRect(0,0,w,h); blot(g,0,0,w,h,['#5e8a3a','#44682b','#6b8f40','#7a6a44','#5a7236'],500,4,26,.35); grain(g,w,h,16); }),[90,90]);
T.mud = tex(cnv(256,256,(g,w,h)=>{ g.fillStyle='#4a3a2b'; g.fillRect(0,0,w,h); blot(g,0,0,w,h,['#3a2c20','#5a4634','#2f2a22','#6a5a3a'],500,3,20,.35); blot(g,0,0,w,h,['#8a6a2e','#b08a42','#5e7a34'],400,1,3,.6); grain(g,w,h,14); }),[30,30]);
T.waterN = (()=>{ const N=256; const c=cnv(N,N,(g)=>{ const id=g.createImageData(N,N), d=id.data; const H=(x,y)=>Math.sin((x*2+y)*Math.PI*2/N*3)+.7*Math.sin((x-2*y)*Math.PI*2/N*5)+.4*Math.sin((3*x+y)*Math.PI*2/N*7)+.3*Math.sin((x+4*y)*Math.PI*2/N*4);
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const dx=H(x+1,y)-H(x-1,y), dy=H(x,y+1)-H(x,y-1); const nx=-dx*.9, ny=-dy*.9, nz=1, l=Math.hypot(nx,ny,nz); const i=(y*N+x)*4; d[i]=(nx/l*.5+.5)*255; d[i+1]=(ny/l*.5+.5)*255; d[i+2]=(nz/l*.5+.5)*255; d[i+3]=255; }
  g.putImageData(id,0,0); }); return tex(c,[40,40],false); })();
T.corr = (()=>{ const c=cnv(64,4,(g,w,h)=>{ const id=g.createImageData(w,h), d=id.data; for(let x=0;x<w;x++){ const s=Math.cos(x/w*Math.PI*2), nx=-s*.75, l=Math.hypot(nx,1); for(let y=0;y<h;y++){ const i=(y*w+x)*4; d[i]=(nx/l*.5+.5)*255; d[i+1]=128; d[i+2]=(1/l*.5+.5)*255; d[i+3]=255; } } g.putImageData(id,0,0); }); return tex(c,[1,1],false); })();

T.rice = tex(cnv(128,128,(g,w,h)=>{ g.fillStyle='#d6ae5c'; g.fillRect(0,0,w,h); blot(g,0,0,w,h,['#e8c97c','#c99a45','#f1dca0'],260,1,3,.8); blot(g,0,0,w,h,['#3f8a2e','#e0662b','#f2d14a','#7a4a22'],90,1.5,3,.95); }),[2,2]);
T.crumb = tex(cnv(64,64,(g,w,h)=>{ g.fillStyle='#b8702c'; g.fillRect(0,0,w,h); blot(g,0,0,w,h,['#d79a4a','#8e4f1c','#e8b660'],220,1,2.5,.8); }),[1,1]);
/* ================= MATERIALS ================= */
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({roughness:.9, metalness:0}, o));
const MAT = {
  timber: std({map:T.timber, color:'#d9b48a', roughness:.8}),
  rope: std({map:T.rope, roughness:.95}),
  cement: std({map:T.cement, roughness:.32, metalness:.05}),
  block: std({map:T.block, roughness:.95}),
  plasterW: std({map:T.plasterW}),
  plasterG: std({map:T.plasterG}),
  darkPanel: std({color:'#1f2022', roughness:.55}),
  glass: std({color:'#1c272c', roughness:.08, metalness:.4}),
  frame: std({color:'#e6e5e0', roughness:.6}),
  coverRed: std({color:'#6a1a28', roughness:.18}),
  coverBlack: std({color:'#141416', roughness:.18}),
  crate: std({color:'#18191b', roughness:.65}),
  brick: std({color:'#8a4a33', roughness:.95}),
  pot: std({color:'#7f7d78', roughness:.85}),
  rock: std({color:'#7b736b', roughness:.95}),
  soil: std({color:'#4a3022', roughness:1}),
  tyre: std({color:'#151515', roughness:.9}),
  plastic: std({color:'#8e5a3a', roughness:.45}),
  net: std({map:T.net, roughness:1}),
  metal: std({color:'#5d5f62', roughness:.45, metalness:.6}),
  cord: std({color:'#121212', roughness:.6}),
  bark: std({map:T.bark, color:'#b5a594'}),
  palmBark: std({map:T.palmBark}),
  coconut: std({color:'#6d6a2c', roughness:.6}),
  stem: std({color:'#5d6b34', roughness:.85}),
  roofTile: std({color:'#9e4d38', roughness:.8}),
  houseWall: std({map:T.plasterW, color:'#f2efe8'}),
  fabric: std({color:'#0f0f11', roughness:.95, side:THREE.DoubleSide}),
  white: std({color:'#efefea', roughness:.3}),
  lamp: std({map:T.woven, alphaTest:.35, side:THREE.DoubleSide, emissive:'#ffad55', emissiveMap:T.woven, emissiveIntensity:0, roughness:.8}),
  bulb: std({color:'#ffe2b0', emissive:'#ffcf8a', emissiveIntensity:0}),
  clay: std({color:'#8b4a2b', roughness:.75}),
  curry: std({color:'#a8361a', roughness:.22}),
  crab: std({color:'#d9582a', roughness:.4}),
  rice: std({map:T.rice, roughness:.8}),
  riceW: std({color:'#f3efe4', roughness:.85}),
  chicken: std({map:T.crumb, roughness:.85}),
  prawn: std({color:'#e8692f', roughness:.45}),
  veg: std({color:'#3f8a2e', roughness:.6}),
  lime: std({color:'#8cc63f', roughness:.5}),
  sauce: std({color:'#7a1a10', roughness:.2}),
  plate: std({color:'#f6f4ee', roughness:.25}),
  glass: std({color:'#e8f4f8', roughness:.05, metalness:.1, transparent:true, opacity:.28, depthWrite:false}),
  pet: std({color:'#cfe9f6', roughness:.08, transparent:true, opacity:.5, depthWrite:false}),
  beerB: std({color:'#4a2508', roughness:.12, metalness:.15}),
  beerG: std({color:'#1d5426', roughness:.12, metalness:.15}),
  arrack: std({color:'#b9822c', roughness:.1, metalness:.1, transparent:true, opacity:.88}),
  lager: std({color:'#e0a12e', roughness:.15, transparent:true, opacity:.85, depthWrite:false}),
  foam: std({color:'#fbf6ea', roughness:.9}),
  juice: std({color:'#c9e26a', roughness:.2, transparent:true, opacity:.85, depthWrite:false}),
  label: std({color:'#f2ead6', roughness:.7}),
  labelB: std({color:'#2a6fb0', roughness:.6}),
  labelK: std({color:'#1b1b1b', roughness:.5}),
  gold: std({color:'#c9a227', roughness:.3, metalness:.8}),
  tpot: std({color:'#a0522d', roughness:.8}),
  vineStem: std({color:'#4f7a2a', roughness:.8}),
};
const TILE = {timber:1.2, rope:.12, cement:5, block:.8, plasterW:3, plasterG:3, net:.3, houseWall:4, bark:2};
const NOSHADOW = new Set(['lamp','bulb','cord','fabric','glass','pet','lager','juice']);
MAT.lamp.userData.noShadow = true;

/* geometry buckets: everything that shares a material is merged into one mesh */
const BK = {};
function push(key, geo){ (BK[key] || (BK[key] = [])).push(geo); }
function uvWorld(geo,w,h,d,tile){ const uv=geo.attributes.uv; const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]; for(let f=0;f<6;f++) for(let i=0;i<4;i++){ const k=f*4+i; uv.setXY(k, uv.getX(k)*dims[f][0]/tile, uv.getY(k)*dims[f][1]/tile); } }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(1,1,1), Y = new V3(0,1,0);
function box(key,w,h,d,x,y,z,rx=0,ry=0,rz=0,M){ const g=new THREE.BoxGeometry(w,h,d); uvWorld(g,w,h,d,TILE[key]||1); _m.compose(new V3(x,y,z), _q.setFromEuler(_e.set(rx,ry,rz)), _s); g.applyMatrix4(_m); if(M) g.applyMatrix4(M); push(key,g); }
function cyl(key,rt,rb,h,x,y,z,seg=10,M){ const g=new THREE.CylinderGeometry(rt,rb,h,seg); const t=TILE[key]; if(t){ const uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i, uv.getX(i)*(Math.PI*2*rb)/t, uv.getY(i)*h/t); } g.translate(x,y,z); if(M) g.applyMatrix4(M); push(key,g); }
function beam(key,a,b,w,d){ const dir=b.clone().sub(a), len=dir.length(); const g=new THREE.BoxGeometry(w,len,d); uvWorld(g,w,len,d,TILE[key]||1); _m.compose(a.clone().add(b).multiplyScalar(.5), _q.setFromUnitVectors(Y, dir.normalize()), _s); g.applyMatrix4(_m); push(key,g); }
function limb(key,a,b,r0,r1){ const dir=b.clone().sub(a), len=dir.length(); const g=new THREE.CylinderGeometry(r1,r0,len,7,1); _m.compose(a.clone().add(b).multiplyScalar(.5), _q.setFromUnitVectors(Y, dir.normalize()), _s); g.applyMatrix4(_m); push(key,g); }
function mergeGeos(list){
  let nv=0, ni=0; for(const g of list){ nv+=g.attributes.position.count; ni+= g.index ? g.index.count : g.attributes.position.count; }
  const pos=new Float32Array(nv*3), nor=new Float32Array(nv*3), uv=new Float32Array(nv*2), idx=new Uint32Array(ni); let vo=0, io=0;
  for(const g of list){ const n=g.attributes.position.count; pos.set(g.attributes.position.array, vo*3); nor.set(g.attributes.normal.array, vo*3); if(g.attributes.uv) uv.set(g.attributes.uv.array, vo*2);
    if(g.index){ const a=g.index.array; for(let i=0;i<a.length;i++) idx[io+i]=a[i]+vo; io+=a.length; } else { for(let i=0;i<n;i++) idx[io+i]=vo+i; io+=n; }
    vo+=n; g.dispose(); }
  const o=new THREE.BufferGeometry(); o.setAttribute('position',new THREE.BufferAttribute(pos,3)); o.setAttribute('normal',new THREE.BufferAttribute(nor,3)); o.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.setIndex(new THREE.BufferAttribute(idx,1)); o.computeBoundingSphere(); return o;
}

/* collision */
const COL = {boxes:[], circles:[]};
const blockBox = (x0,x1,z0,z1) => COL.boxes.push([x0,x1,z0,z1]);
const blockCircle = (x,z,r) => COL.circles.push([x,z,r]);

/* instanced leaves, grass and flowers */
const LEAVES = [], FLOWERS = [], TUFTS = [];
const _c = new THREE.Color();
function addLeaf(x,y,z,s,col){ LEAVES.push(x,y,z,s,R()*6.28,R()*6.28,R()*6.28,col); }
const PAL = {
  tree:['#3b6828','#4a782e','#2e5422','#58893a','#44702c'],
  almond:['#4c8833','#5d9a3d','#3b7128','#6ba847','#82b34f'],
  mangrove:['#2c5526','#38652e','#264b25','#437334'],
  shrub:['#3f7a2e','#4d8a35','#356a28','#5a9440'],
  redtip:['#b4452f','#c9643c','#a8352a','#d4823f'],
  vine:['#8fbf3a','#9fcc45','#7aae32','#b4d65a'],
  young:['#7fae3c','#8fbd48','#6c9e33'],
  pothos:['#6aa632','#86bb3c','#4f8f2a','#b7cf55','#9cc548'],
};

/* ================= GROUND ================= */
function groundCanvas(){
  const K=2;
  return cnv(430*K,1100*K,(g,w,h)=>{
    g.scale(K,K);
    g.fillStyle='#5a8737'; g.fillRect(0,0,430,1100);
    blot(g,0,0,430,1100,['#6a9842','#4e7a2f','#79a44c','#567f34','#638f3b'],3600,3,12,.35);
    // red laterite: middle + back
    g.fillStyle='#a65b3c'; g.fillRect(0,0,430,706);
    blot(g,0,0,430,706,['#b4694a','#9a5034','#bd7656','#8f4a30','#a86044','#c08060'],3200,3,14,.35);
    blot(g,0,690,175,40,['#a65b3c','#9a5034','#7a8a44'],160,4,12,.5);
    // patchy grass in the open yard and along the north edge
    blot(g,40,80,210,265,['#6e8f3d','#7d9a49','#5e8237','#6a8a3a'],260,6,22,.55);
    blot(g,0,380,34,320,['#5d7a35','#4c6b2c'],140,4,12,.5);
    // forest path, darker
    blot(g,175,0,120,70,['#5a3a28','#6a4632','#4a3022'],160,4,14,.5);
    // worn track up the grass lane
    blot(g,70,705,40,395,['#9c8f58','#8a7d48','#a5673f','#b09a62'],700,3,10,.45);
    // garden lawn
    blot(g,180,706,250,154,['#72a646','#80b04f','#679a3e','#5f9038'],650,4,12,.4);
    g.fillStyle='#4b3123'; g.beginPath(); g.ellipse(360,805,62,45,0,0,7); g.fill();
    blot(g,300,762,120,88,['#3a2519','#5a3a28','#2e2018'],200,2,8,.5);
    // low ground: plain, patchy
    blot(g,180,860,250,130,['#5e6f37','#6b6a40','#4f6430','#7b7550','#6a5a3e'],800,4,16,.45);
    // shed floor
    g.fillStyle='#3d3b2e'; g.fillRect(180,1030,250,70); blot(g,180,1030,250,70,['#2e2d24','#4a4838'],120,3,10,.5);
    // crazy paving between kabana and kitchen
    g.fillStyle='#5f5a52'; g.fillRect(250,300,42,86);
    for(let y=301;y<384;y+=9) for(let x=251;x<290;x+=10){ g.fillStyle=pick(['#9a958c','#8b867d','#a39e94']); g.beginPath(); g.moveTo(x+rr(0,2),y+rr(0,2)); g.lineTo(x+rr(7,9),y+rr(0,2)); g.lineTo(x+rr(7,9),y+rr(6,8)); g.lineTo(x+rr(0,2),y+rr(6,8)); g.fill(); }
    // fallen leaves on the dirt
    blot(g,0,0,430,706,['#c9a24a','#8a6a2e','#d9b85c','#6e5a2a','#b38a3a'],2600,.5,1.6,.75);
    grain(g,w,h,12);
  });
}

/* ================= BUILD ================= */
function build(){
  // ----- ground -----
  const gt = tex(groundCanvas(),[1,1],true,true);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(21.5,55), std({map:gt}));
  ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);
  // outside the plot: grass on the right and front, mud with mangroves on the left and back, water beyond
  const flat=(w,d,cx,cz,y,img,tile,opts)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d), std(Object.assign({map:tex(img,[w/tile,d/tile])},opts))); m.rotation.x=-Math.PI/2; m.position.set(cx,y,cz); m.receiveShadow=true; scene.add(m); return m; };
  flat(289.25,327.5,155.4,136.25,-.02,T.outside.image,5.5);          // right side, behind the wall
  flat(36.75,272.5,-7.63,163.75,-.02,T.outside.image,5.5);           // front
  flat(15.6,80,-18.55,-12.25,-.03,T.mud.image,3,{roughness:.55});    // left: mangrove mud
  flat(56,24.6,2,-39.75,-.03,T.mud.image,3,{roughness:.55});         // back: mangrove mud to the lagoon
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900,900), std({color:'#3d6a6a', roughness:.06, metalness:.1, normalMap:T.waterN, normalScale:new THREE.Vector2(.16,.16)}));
  water.material.normalMap.repeat.set(70,70);
  water.rotation.x = -Math.PI/2; water.position.set(0,-.14,0); scene.add(water); WATER = water;
  // far shores
  box('mangroveFar', 600, 7, 6, 0, 2, -300); box('mangroveFar', 6, 7, 600, -300, 2, 0);

  // ----- the only wall: the right side -----
  const WH=2.0;
  box('block',.2,WH,55.4, 10.85,WH/2,0); blockBox(10.75,11,-28,28);
  wallVines(WH);

  buildKabana();
  buildGallery();
  buildGrounds();
  buildBack();
  buildOutside();
  buildVegetation();

  // ----- flush buckets -----
  for(const k in BK){
    let mat = MAT[k];
    if(!mat){ mat = k==='mangroveFar' ? std({color:'#1f3322'}) : std({}); }
    const mesh = new THREE.Mesh(mergeGeos(BK[k]), mat); if(mat.transparent) mesh.renderOrder=2;
    mesh.castShadow = !NOSHADOW.has(k) && k!=='mangroveFar'; mesh.receiveShadow = true; scene.add(mesh);
  }
  buildInstanced();
  buildParticles();
}

/* ----- kabana ----- */
const KX0=-1.05, KX1=10.25, KZ0=-8.5, KZ1=6.5, KCX=4.6, KCZ=-1, SLAB=.25, EAVE=2.95, PITCH=Math.tan(24*Math.PI/180);
const HALF=5.65, OVH=.65, RIDGE=EAVE+HALF*PITCH;
const GX0=2.25, GX1=9.75, GZ0=-8.0, GZ1=-4.0, GY=SLAB+.18;
let LAMP_LIGHTS = [], WATER = null;
function roofY(x){ return RIDGE - Math.abs(x-KCX)*PITCH; }
function buildKabana(){
  box('cement',12.5,SLAB,15,KCX,SLAB/2,KCZ);
  // posts
  const xs=[KX0+.25,KX1-.25], zs=[-8.2,-4.55,-0.9,2.75,6.2];
  for(const x of xs) for(const z of zs){ cyl('rope',.13,.14,EAVE-SLAB,x,SLAB+(EAVE-SLAB)/2,z,12); blockCircle(x,z,.18); }
  // every pillar has a plant at its foot; most have a money plant climbing it (kept low where a painting hangs)
  for(const x of xs) for(const z of zs){
    const inward = x<KCX ? 1 : -1, pz = (x===10.0 && z===-4.55) ? z-.27 : z + (z>KCZ ? -.27 : .27), px = x + inward*.05;
    pot(px,pz,.17,SLAB,false); blockCircle(px,pz,.2);
    for(let i=0;i<Math.round(55*Q)+12;i++){ const a=R()*6.28,d=rr(0,.24); addLeaf(px+Math.cos(a)*d, SLAB+.2+rr(0,.42), pz+Math.sin(a)*d, rr(.16,.26), pick(PAL.pothos)); }
    const hasArt = (z===-4.55||z===-0.9);
    if((x===10.0 && z===6.2)) continue;                 // already covered in vines at the garden corner
    if(!hasArt && R()<.15) continue;                     // a couple stay bare
    const top = hasArt ? 1.55 : rr(2.2,2.9), turns = rr(2.2,3.2), ph0=R()*6.28, pts=[];
    for(let i=0;i<=40;i++){ const t=i/40, a=ph0+t*turns*6.28, y=SLAB+.35+t*(top-SLAB-.35); pts.push(new V3(x+Math.cos(a)*.145, y, z+Math.sin(a)*.145)); }
    push('vineStem', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,.012,4,false));
    const nl=Math.round(150*Q*(top/2.6))+20;
    for(let i=0;i<nl;i++){ const t=R(), a=ph0+t*turns*6.28+rr(-.4,.4), y=SLAB+.35+t*(top-SLAB-.35); addLeaf(x+Math.cos(a)*rr(.15,.22), y+rr(-.06,.06), z+Math.sin(a)*rr(.15,.22), rr(.17,.26), pick(PAL.pothos)); }
  }
  for(const z of [zs[0],zs[4]]) box('timber',.12,RIDGE-EAVE,.12,KCX,(EAVE+RIDGE)/2,z);
  for(const x of xs) box('timber',.14,.2,15.8,x,EAVE+.1,KCZ);
  for(const z of zs) box('timber',12.6,.18,.12,KCX,EAVE+.05,z);
  box('timber',.14,.22,16.6,KCX,RIDGE-.06,KCZ);
  for(let z=KZ0-.6; z<=KZ1+.65; z+=1.0) for(const s of [-1,1]) beam('timber', new V3(KCX,RIDGE-.08,z), new V3(KCX+s*(HALF+OVH), RIDGE-.08-(HALF+OVH)*PITCH, z), .07,.14);
  for(let d=.6; d<HALF+OVH; d+=.9) for(const s of [-1,1]) box('timber',.07,.07,16.5,KCX+s*d,roofY(KCX+s*d)-.03,KCZ);
  for(const s of [-1,1]) box('timber',.04,.2,16.6,KCX+s*(HALF+OVH),RIDGE-(HALF+OVH)*PITCH-.05,KCZ);
  // roof sheets
  const zA=KZ0-.85, zB=KZ1+.85, L=HALF+OVH;
  const top=std({color:'#a9aeb1', roughness:.45, metalness:.5, normalMap:T.corr}); top.normalMap.repeat.set((zB-zA)/.15,1);
  const under=std({color:'#c7cacd', roughness:.42, metalness:.45, normalMap:T.corr, side:THREE.BackSide});
  for(const s of [-1,1]){
    const y0=RIDGE+.03, y1=RIDGE+.03-L*PITCH, x1=KCX+s*L;
    const p=[KCX,y0,zA, KCX,y0,zB, x1,y1,zA, x1,y1,zB];
    const uv=[0,1, 1,1, 0,0, 1,0];
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(s>0 ? [0,1,2, 1,3,2] : [0,2,1, 1,2,3]); g.computeVertexNormals();
    const m1=new THREE.Mesh(g,top); m1.castShadow=true; m1.receiveShadow=true; scene.add(m1);
    const m2=new THREE.Mesh(g,under); m2.receiveShadow=true; scene.add(m2);
  }
  // tables and chairs
  const tables=[[1.6,-2.4,'coverBlack','crab'],[1.6,0.9,'coverRed','rice'],[1.6,4.2,'coverBlack','plant'],[7.6,-2.4,'coverRed','chicken'],[7.6,0.9,'coverRed','arrack'],[7.6,4.2,'coverBlack','plant'],[4.6,4.5,'coverRed','feast']];
  for(const [x,z,c,s] of tables) table(x,z,c,s);
  // lamps
  const lamps=[[2.5,-2],[6.8,-2],[2.5,1.6],[6.8,1.6],[2.5,5],[6.8,5],[4.6,-5.5],[7.2,-6.2],[4.6,2.2]];
  for(const [x,z] of lamps){ const y=x===KCX?3.5:3.2; const ry=roofY(x)-.05; cyl('cord',.006,.006,ry-y-.2,x,(ry+y+.2)/2,z,4); push('lamp',new THREE.SphereGeometry(.21,14,10).translate(x,y,z)); push('bulb',new THREE.SphereGeometry(.05,8,6).translate(x,y,z)); }
  for(const [x,z] of [[2.5,0],[6.8,0],[5.5,-6],[4.6,4.4]]){ const L=new THREE.PointLight('#ffb066',0,15,2); L.position.set(x,3.0,z); scene.add(L); LAMP_LIGHTS.push(L); }
  // doormat and vines at the front garden corner
  box('tyre',.9,.02,.6,1.4,.01,7.0);
  for(let i=0;i<Math.round(520*Q);i++){ const t=R(); const onPost=R()<.45;
    if(onPost) addLeaf(10.0+rr(-.35,.35), rr(.3,3.0), 6.2+rr(-.35,.35), rr(.22,.34), pick(PAL.vine));
    else addLeaf(rr(7.5,11.0), roofY(rr(7.5,11))-rr(-.1,.5)*1.2, 6.4+rr(0,1.4)*t, rr(.24,.36), pick(PAL.vine)); }
  // hanging sign
  const sign=new THREE.Mesh(new THREE.BoxGeometry(.8,.2,.03), [MAT.timber,MAT.timber,MAT.timber,MAT.timber,new THREE.MeshStandardMaterial({map:tex(cnv(256,64,(g,w,h)=>{ g.fillStyle='#5e4027'; g.fillRect(0,0,w,h); g.fillStyle='#f3e3c2'; g.font='34px "Young Serif", Georgia, serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('Ayubowan',w/2,h/2+2); }),[1,1],true,true), roughness:.8}),MAT.timber]);
  sign.position.set(2.75,2.55,-4.25); sign.castShadow=true; scene.add(sign);
  cyl('cord',.005,.005,.36,2.5,2.83,-4.25,4); cyl('cord',.005,.005,.36,3.0,2.83,-4.25,4);
}
function chair(x,z,ang){
  const M=new THREE.Matrix4().compose(new V3(x,SLAB,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ang,0)), _s);
  box('timber',.44,.04,.42,0,.46,0,0,0,0,M);
  for(const [a,b] of [[-.19,-.18],[.19,-.18],[-.19,.18],[.19,.18]]) box('timber',.04,.46,.04,a,.23,b,0,0,0,M);
  for(const a of [-.19,.19]) box('timber',.04,.5,.04,a,.71,.18,0,0,0,M);
  for(const y of [.62,.74,.88]) box('timber',.44,.08,.025,0,y,.19,0,0,0,M);
}
const MENU_PICK=[]; let MENU_CARD_MAT=null;
function menuCard(x,z,ry){
  if(!MENU_CARD_MAT) MENU_CARD_MAT=std({side:THREE.DoubleSide, roughness:.7, map:tex(cnv(160,220,(g,w,h)=>{ g.fillStyle='#f6efe2'; g.fillRect(0,0,w,h); g.strokeStyle='#ff7a4d'; g.lineWidth=8; g.strokeRect(10,10,w-20,h-20); g.fillStyle='#13201a'; g.textAlign='center'; g.font='34px "Young Serif", Georgia, serif'; g.fillText('Menu',w/2,104); g.font='500 17px Figtree, sans-serif'; g.fillText('Crab Cove',w/2,142); g.fillStyle='#ff7a4d'; g.fillRect(w/2-20,160,40,4); }),[1,1],true,true)});
  const grp=new THREE.Group(); grp.position.set(x,SLAB+.79,z); grp.rotation.y=ry;
  for(const s of [-1,1]){ const m=new THREE.Mesh(new THREE.PlaneGeometry(.13,.18),MENU_CARD_MAT); m.position.set(0,.085,s*.025); m.rotation.x=s*.28; m.castShadow=true; m.userData.menu=true; grp.add(m); MENU_PICK.push(m); }
  scene.add(grp);
}
/* table dressing: food, drinks, plants */
const STEAM=[];
const TOP=SLAB+.789;
function lathe(key,pts,x,y,z,seg=18){ const g=new THREE.LatheGeometry(pts.map(([a,b])=>new THREE.Vector2(a,b)),seg); g.translate(x,y,z); push(key,g); }
function plate(x,z,r=.13){ cyl('plate',r,r*.78,.018,x,TOP+.009,z,24); return TOP+.018; }
function bottle(key,x,z,H,r,cap='gold',labelKey='label',lab=.35){
  lathe(key,[[0,0],[r,0],[r,H*.6],[r*.96,H*.65],[r*.42,H*.79],[r*.32,H*.94],[r*.38,H*.955],[r*.34,H*.99],[0,H*.99]],x,TOP,z);
  cyl(labelKey,r*1.02,r*1.02,H*.22,x,TOP+H*lab,z,18); cyl(cap,r*.36,r*.36,H*.03,x,TOP+H*.995,z,10);
}
function waterBottle(x,z){ const H=.3, r=.042; lathe('pet',[[0,0],[r,0],[r,H*.7],[r*.85,H*.8],[r*.35,H*.9],[r*.33,H*.96],[0,H*.96]],x,TOP,z); cyl('labelB',r*1.02,r*1.02,.07,x,TOP+.13,z,18); cyl('labelB',.015,.015,.025,x,TOP+H*.97,z,10); }
function tumbler(x,z,fill=null,h=.1,r=.034){ cyl('glass',r,r*.85,h,x,TOP+h/2,z,16); if(fill){ const f=h*(fill==='lager'?.82:fill==='arrack'?.35:.7); cyl(fill,r*.9,r*.8,f,x,TOP+f/2+.003,z,16); if(fill==='lager') cyl('foam',r*.9,r*.9,.012,x,TOP+f+.006,z,16); } }
function tablePlant(x,z,big=false){ const r=big?.075:.055; cyl('tpot',r,r*.75,r*1.5,x,TOP+r*.75,z,14); cyl('soil',r*.9,r*.9,.01,x,TOP+r*1.5,z,10);
  const n=Math.round((big?70:40)*Q)+10; for(let i=0;i<n;i++){ const a=R()*6.28,d=rr(0,big?.13:.09); addLeaf(x+Math.cos(a)*d, TOP+r*1.5+rr(.03,big?.26:.18), z+Math.sin(a)*d, rr(.08,.14), pick(PAL.shrub)); }
  if(big) for(let i=0;i<10;i++){ const a=R()*6.28,d=rr(0,.1); FLOWERS.push(x+Math.cos(a)*d, TOP+rr(.2,.3), z+Math.sin(a)*d, pick(['#d8302a','#f2b134','#e04a8a'])); } }
function crabPot(x,z){
  box('timber',.36,.02,.36,x,TOP+.01,z,0,.4,0);
  lathe('clay',[[0,0],[.1,0],[.155,.05],[.168,.09],[.15,.125],[.16,.135],[.16,.142],[.145,.142],[.14,.13]],x,TOP+.02,z,24);
  cyl('curry',.142,.142,.01,x,TOP+.145,z,24);
  for(let i=0;i<3;i++){ const a=i*2.1+rr(-.3,.3); const cx=x+Math.cos(a)*.06, cz=z+Math.sin(a)*.06;
    const g=new THREE.SphereGeometry(.035,10,8); g.scale(1,.55,.75); g.rotateY(a); g.translate(cx,TOP+.16,cz); push('crab',g);
    const c=new THREE.ConeGeometry(.018,.07,8); c.rotateZ(Math.PI/2-.4); c.rotateY(-a); c.translate(cx+Math.cos(a)*.04,TOP+.18,cz+Math.sin(a)*.04); push('crab',c); }
  for(let i=0;i<5;i++){ const a=R()*6.28; limb('crab',new V3(x+Math.cos(a)*.05,TOP+.155,z+Math.sin(a)*.05),new V3(x+Math.cos(a)*.15,TOP+.165,z+Math.sin(a)*.15),.008,.006); }
  STEAM.push([x,TOP+.16,z,1.3]);
}
function riceBowl(x,z){ lathe('plate',[[0,0],[.05,0],[.085,.04],[.09,.06],[.082,.06],[.078,.045]],x,TOP,z,20);
  const g=new THREE.SphereGeometry(.075,16,8,0,Math.PI*2,0,Math.PI/2); g.scale(1,.55,1); g.translate(x,TOP+.05,z); push('riceW',g); }
function friedRice(x,z){ const y=plate(x,z); const g=new THREE.SphereGeometry(.095,18,10,0,Math.PI*2,0,Math.PI/2); g.scale(1,.6,1); g.translate(x,y,z); push('rice',g);
  for(let i=0;i<5;i++) box('veg',.012,.004,.03,x+rr(-.06,.06),y+.05,z+rr(-.06,.06),0,R()*3,0); STEAM.push([x,y+.05,z,.9]); }
function chickenPlate(x,z){ const y=plate(x,z,.15);
  for(let i=0;i<8;i++){ const g=new THREE.DodecahedronGeometry(rr(.026,.04),0); g.scale(1.4,.8,1); g.rotateY(R()*3); g.translate(x+rr(-.07,.07),y+.025,z+rr(-.07,.07)); push('chicken',g); }
  const l=new THREE.SphereGeometry(.025,10,6,0,Math.PI); l.rotateX(-Math.PI/2); l.translate(x+.1,y+.005,z-.05); push('lime',l);
  cyl('plate',.035,.03,.025,x-.12,TOP+.0125,z+.12,14); cyl('sauce',.03,.03,.004,x-.12,TOP+.024,z+.12,14); STEAM.push([x,y+.04,z,1]); }
function prawnPlate(x,z){ const y=plate(x,z,.14);
  for(let i=0;i<7;i++){ const g=new THREE.TorusGeometry(.024,.01,6,10,Math.PI*1.25); g.rotateX(Math.PI/2+rr(-.3,.3)); g.rotateY(R()*6.28); g.translate(x+rr(-.06,.06),y+.012,z+rr(-.06,.06)); push('prawn',g); }
  for(let i=0;i<8;i++) box(pick(['veg','sauce','riceW']),.022,.006,.022,x+rr(-.08,.08),y+.008,z+rr(-.08,.08),0,R()*3,0); STEAM.push([x,y+.03,z,.85]); }
const TABLE_SETS={
  crab(x,z){ crabPot(x,z-.12); plate(x-.3,z-.4); plate(x+.3,z+.32); friedRice(x+.3,z-.4); riceBowl(x-.28,z+.3); waterBottle(x+.37,z+.02); tumbler(x+.25,z+.08,'juice'); tumbler(x-.36,z-.1); },
  rice(x,z){ friedRice(x-.28,z-.38); friedRice(x+.28,z+.34); tablePlant(x,z-.05); bottle('beerB',x+.34,z-.2,.29,.034); bottle('beerB',x+.37,z-.08,.29,.034); tumbler(x+.22,z-.28,'lager',.13,.035); tumbler(x-.3,z+.2,'lager',.13,.035); },
  chicken(x,z){ chickenPlate(x,z-.2); plate(x-.3,z+.3); plate(x+.3,z+.3); for(const [dx,dz] of [[-.32,-.45],[-.38,-.32],[-.27,-.3]]) bottle('beerG',x+dx,z+dz,.29,.034); tumbler(x+.3,z-.45,'juice'); tumbler(x+.2,z+.1,'lager',.13,.035); },
  arrack(x,z){ prawnPlate(x,z-.3); bottle('arrack',x+.05,z+.12,.3,.04,'gold','labelK',.4); for(const [dx,dz] of [[-.2,.05],[.25,.2],[-.15,.28]]) tumbler(x+dx,z+dz,'arrack',.075,.03); tablePlant(x+.3,z-.5); waterBottle(x-.35,z-.55); },
  plant(x,z){ tablePlant(x,z,true); waterBottle(x+.3,z+.25); tumbler(x+.2,z+.35); tumbler(x-.25,z-.3); },
  feast(x,z){ crabPot(x,z-.2); friedRice(x-.3,z+.25); chickenPlate(x+.28,z+.28); bottle('beerB',x-.36,z-.42,.29,.034); bottle('beerG',x+.36,z-.45,.29,.034); waterBottle(x-.38,z-.05); tumbler(x+.3,z-.1,'lager',.13,.035); },
};
function table(x,z,cover,set){
  const y=SLAB;
  box('timber',.95,.05,1.5,x,y+.75,z);
  for(const [a,b] of [[-.42,-.68],[.42,-.68],[-.42,.68],[.42,.68]]) box('timber',.06,.73,.06,x+a,y+.365,z+b);
  box(cover,1.03,.012,1.58,x,y+.782,z);
  for(const s of [-1,1]){ box(cover,1.03,.17,.01,x,y+.7,z+s*.79); box(cover,.01,.17,1.58,x+s*.515,y+.7,z); }
  for(const s of [-1,1]) for(const dz of [-.38,.38]) chair(x+s*.78,z+dz,s>0?Math.PI/2:-Math.PI/2);
  blockBox(x-1.05,x+1.05,z-.88,z+.88);
  menuCard(x,z+.6,Math.PI/2);
  if(set && TABLE_SETS[set]) TABLE_SETS[set](x,z);
}

/* ----- gallery ----- */
const PICK = [];
function paintTex(p){ return tex(artCanvas(p),[1,1],true,true); }
function painting(p, x,y,z, ry, tilt=0){
  const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.order='YXZ'; g.rotation.set(-tilt,ry,0);
  const side=new THREE.Mesh(new THREE.BoxGeometry(p.w,p.h,.035), std({color:p._img?'#e9e4da':p.pal[1], roughness:.7})); side.position.z=-.019; side.castShadow=true; side.receiveShadow=true;
  const front=new THREE.Mesh(new THREE.PlaneGeometry(p.w,p.h), std({map:paintTex(p), roughness:.55, emissive:'#ffffff', emissiveIntensity:0}));
  front.position.z=.001; front.receiveShadow=true; front.userData.p=p; PICK.push(front);
  g.add(side,front); scene.add(g); p.front=front;
}
function buildGallery(){
  box('cement',GX1-GX0,.18,GZ1-GZ0,(GX0+GX1)/2,SLAB+.09,(GZ0+GZ1)/2);
  // each kabana spot has a size limit; a painting keeps its shape and shrinks to fit if it is too big for its spot
  const LIM={1:[.95,1.0],2:[.95,1.0],3:[.95,1.0],4:[.95,1.0],5:[.95,1.0],6:[1.3,.95],7:[1.3,.95],8:[1.3,.95],9:[1.45,1.05],10:[1.4,.95],11:[.62,.85],12:[.62,.85],13:[.62,.85],14:[.62,.85]};
  const P = {};
  for(const p of FEATURED){ const [mw,mh]=LIM[p.slot]; const ar=p.ar||p.w/p.h; let w=p.w, h=w/ar; const k=Math.min(1,mw/w,mh/h); p.w=w*k; p.h=h*k; P[p.slot]=p; }
  // slots 1-5: hanging from the back tie beam
  [3.0,4.05,5.1,6.15,7.2].forEach((x,i)=>{ const p=P[i+1]; if(!p) return; const cy=2.95-.25-p.h/2; painting(p,x,cy,-7.95,0); for(const s of [-1,1]) cyl('cord',.005,.005,2.95-(cy+p.h/2),x+s*p.w*.35,(2.95+cy+p.h/2)/2,-7.95,4); });
  // slots 6-8: leaning along the back
  const tl=.2; [4.1,5.45,6.8].forEach((x,i)=>{ const p=P[i+6]; if(p) painting(p,x,GY+p.h/2*Math.cos(tl),-7.55-p.h/2*Math.sin(tl),0,tl); });
  // slot 9: the big one in front, on a low bench
  { const p=P[9], t=.14; box('timber',1.4,.06,.32,5.45,GY+.34,-4.78); for(const s of [-1,1]) box('timber',.06,.34,.28,5.45+s*.62,GY+.17,-4.78); blockBox(4.7,6.2,-4.95,-4.25);
    if(p) painting(p,5.45,GY+p.h/2*Math.cos(t),-4.4-p.h/2*Math.sin(t),0,t); }
  // slot 10: leaning at the side
  { const p=P[10], t=.15; if(p){ painting(p,9.05,GY+p.h/2*Math.cos(t),-6.0,-0.75,t); blockCircle(9.05,-6.0,.45); } }
  // slots 11-14: on the posts
  [[KX0+.41,-4.55,1],[KX0+.41,-0.9,1],[9.84,-4.55,-1],[9.84,-0.9,-1]].forEach(([x,z,s],i)=>{ const p=P[i+11]; if(p) painting(p,x,2.15,z,s*Math.PI/2); });
  // pots along the platform edge, a tall plant in the corner, curtain, basin
  for(const z of [-7.3,-6.5,-5.7,-4.9]){ pot(2.55,z,.16,GY,false); for(let i=0;i<Math.round(16*Q)+6;i++) addLeaf(2.55+rr(-.2,.2),GY+rr(.35,.75),z+rr(-.2,.2),rr(.16,.24),pick(PAL.shrub)); }
  { const top=pot(9.5,-7.6,.2,GY,false); for(let i=0;i<Math.round(60*Q)+14;i++){ const a=R()*6.28,d=rr(0,.3); addLeaf(9.5+Math.cos(a)*d, top+rr(.1,1.1), -7.6+Math.sin(a)*d, rr(.22,.34), pick(PAL.shrub)); } blockCircle(9.5,-7.6,.3); }
  const cg=new THREE.PlaneGeometry(1.5,2.5,24,1); const cp=cg.attributes.position; for(let i=0;i<cp.count;i++) cp.setZ(i,Math.sin(cp.getX(i)*14)*.05); cg.computeVertexNormals();
  const curtain=new THREE.Mesh(cg,MAT.fabric); curtain.position.set(7.9,GY+1.25,-8.3); scene.add(curtain);
  box('plasterG',.5,.8,.5,9.85,GY+.4,-4.3); cyl('white',.2,.14,.12,9.85,GY+.86,-4.3,14);
}
let FLAG=null;

/* ----- grounds: road, garden, low ground, shed, middle ----- */
function pot(x,z,r=.24,y0=0,rock=true){
  let y=y0; if(rock){ const g=new THREE.DodecahedronGeometry(.32,0); g.scale(1.3,.45,1); g.rotateY(R()*3); g.translate(x,y0+.12,z); push('rock',g); y=y0+.24; }
  cyl('pot',r,r*.72,r*1.05,x,y+r*.52,z,12); cyl('soil',r*.92,r*.92,.02,x,y+r*1.02,z,10);
  return y+r*1.04;
}
function bonsai(x,z,rock=true){ const top=pot(x,z,.24,0,rock); limb('bark',new V3(x,top,z),new V3(x+rr(-.15,.15),top+rr(.5,.9),z+rr(-.15,.15)),.04,.025);
  const cy=top+rr(.6,.95); for(let i=0;i<Math.round(22*Q)+6;i++){ const a=R()*6.28,d=rr(0,.32); addLeaf(x+Math.cos(a)*d,cy+rr(-.1,.18),z+Math.sin(a)*d,rr(.16,.24),pick(PAL.young)); } blockCircle(x,z,.35); }
function shrub(x,z,r=.7,h=.9,pal=PAL.shrub,flowers=0,fcol='#d33a2c',tip=null,block=true){
  const n=Math.round(95*r*r*Q)+12;
  for(let i=0;i<n;i++){ const a=R()*6.28, u=rr(-.25,1), k=rr(.55,1), rad=Math.sqrt(1-u*u);
    addLeaf(x+Math.cos(a)*rad*r*k, h*.55+u*h*.5*k, z+Math.sin(a)*rad*r*k, rr(.2,.32), (tip && u>.35) ? pick(tip) : pick(pal)); }
  for(let i=0;i<flowers;i++){ const a=R()*6.28, u=rr(.1,1), rad=Math.sqrt(1-u*u); FLOWERS.push(x+Math.cos(a)*rad*r*1.02, h*.55+u*h*.52, z+Math.sin(a)*rad*r*1.02, fcol); }
  if(block) blockCircle(x,z,r*.6);
}
function brickLine(pts){ for(let i=0;i<pts.length-1;i++){ const a=pts[i], b=pts[i+1]; const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz), n=Math.max(1,Math.round(len/.24)); const ang=Math.atan2(dx,dz); for(let k=0;k<n;k++){ const t=(k+.5)/n; box('brick',.1,.07,.22,a[0]+dx*t,.035,a[1]+dz*t,0,ang+rr(-.05,.05),0); } } }
function buildGrounds(){
  // crates along the north edge of the lane
  for(let z=8.6; z<26; z+=rr(1.0,1.6)){ if(R()<.25) continue; const n=R()<.2?2:1; for(let k=0;k<n;k++) box('crate',.42,.32,.6,-10.3+rr(-.04,.04),.16+k*.32,z,0,rr(-.08,.08),0); }
  for(const [x,z,ry] of [[-9.2,10.6,.9],[-9.4,12.1,.3]]) box('crate',.42,.32,.6,x,.16,z,0,ry,0);
  blockBox(-10.75,-9.95,7.8,27.4);
  // gate posts done in walls; shed (black shade-net)
  box('net',12.4,3.0,3.4,4.45,1.5,25.85); blockBox(-1.8,10.8,24.1,27.6);
  for(const x of [-1.75,4.45,10.6]) box('metal',.08,3.1,.08,x,1.55,24.15);
  // garden: brick edge with pots along the path side
  brickLine([[-1.75,7.62],[10.7,7.62]]);
  for(const x of [0.4,1.9,3.4,4.9,6.4,7.9,9.4]) bonsai(x,8.25,true);
  for(const [x,z] of [[0.6,10.8],[1.4,13.9],[-0.6,12.6]]) bonsai(x,z,true);
  { const pts=[]; for(let i=0;i<=40;i++){ const a=i/40*Math.PI*2; pts.push([7.25+Math.cos(a)*3.15, 12.75+Math.sin(a)*2.3]); } brickLine(pts); }
  shrub(6.4,12.0,.75,1.0,PAL.shrub,40,'#d8302a'); shrub(8.0,13.6,.85,1.1,PAL.redtip,0,'',PAL.redtip.concat(PAL.shrub)); shrub(8.6,11.4,.7,.9,PAL.shrub,0,'',PAL.redtip);
  shrub(6.9,14.3,.6,.8,PAL.shrub,28,'#e04a8a'); shrub(9.6,13.2,.55,.75,PAL.shrub,30,'#d8302a');
  shrub(-1.2,9.1,.55,.85,PAL.shrub,30,'#d8302a'); shrub(-1.25,11.3,.5,.8,PAL.shrub,0,'',PAL.redtip);
  youngTree(2.2,14.9,2.4); youngTree(9.6,9.6,2.6);
  // low ground: saplings and a couple of pots (kept as plain ground)
  youngTree(-1.2,17.4,1.8); youngTree(-0.9,20.1,1.6); youngTree(3.6,19.0,1.5);
  pot(9.6,17.6,.22,0,false); pot(9.4,19.8,.2,0,false); shrub(9.6,17.6,.3,.75,PAL.young,0,'',null,false);
  // bird bath by the path
  limb('bark',new V3(-8.4,0,5.4),new V3(-8.35,1.0,5.42),.06,.05); cyl('plasterG',.24,.2,.06,-8.35,1.02,5.42,14); blockCircle(-8.4,5.4,.2);
  // rocks around the old tree
  for(let i=0;i<6;i++){ const g=new THREE.DodecahedronGeometry(rr(.12,.22),0); g.translate(-8.0+rr(-.6,.6),.08,4.4+rr(-.6,.6)); push('rock',g); }
}
function youngTree(x,z,h){ limb('bark',new V3(x,0,z),new V3(x+rr(-.1,.1),h*.65,z+rr(-.1,.1)),.05,.03);
  const n=Math.round(60*Q)+10; for(let i=0;i<n;i++){ const a=R()*6.28,d=rr(0,h*.28); addLeaf(x+Math.cos(a)*d,h*rr(.55,1),z+Math.sin(a)*d,rr(.22,.32),pick(PAL.young)); } blockCircle(x,z,.15); }

/* ----- back: kitchen, store, yard ----- */
function monobloc(x,z,ang,stack=1){ const M=new THREE.Matrix4().compose(new V3(x,0,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ang,0)), _s);
  for(let k=0;k<stack;k++){ const o=k*.06; box('plastic',.46,.04,.44,0,.44+o,0,0,0,0,M); box('plastic',.46,.46,.04,0,.68+o,.22,-.12,0,0,M); for(const [a,b] of [[-.2,-.19],[.2,-.19],[-.2,.19],[.2,.19]]) box('plastic',.04,.44,.04,a,.22+o,b,0,0,0,M); } }
function buildBack(){
  // kitchen (white). Its huge black door is on the left side, facing the open yard, with a window beside it
  const kx=6.75, kz=-14, kh=2.8, kL=kx-3;
  box('plasterW',6,kh,5,kx,kh/2,kz); box('plasterG',6.8,.2,5.8,kx,kh+.1,kz);
  box('darkPanel',.06,2.45,2.9,kL-.03,1.23,kz-.75); box('frame',.08,.06,3.0,kL-.04,2.48,kz-.75); box('darkPanel',.04,2.4,.04,kL-.07,1.2,kz-.75);
  box('glass',.06,1.0,1.1,kL-.03,1.55,kz+1.55); box('frame',.08,1.1,.06,kL-.04,1.55,kz+1.0); box('frame',.08,1.1,.06,kL-.04,1.55,kz+2.1); box('frame',.08,.06,1.16,kL-.04,1.03,kz+1.55);
  box('plasterG',.5,.12,3.0,kL-.25,.06,kz-.75);
  box('glass',1.2,.9,.06,kx+1.2,1.55,kz+2.53); box('frame',1.3,.06,.08,kx+1.2,2.0,kz+2.54);
  blockBox(3.7,9.8,-16.55,-11.45);
  for(let i=0;i<Math.round(240*Q);i++){ const onTop=R()<.6; addLeaf(onTop?rr(3.4,10):3.45, onTop?kh+.2+rr(-.1,.25):rr(1.2,3.0), onTop?kz+2.85+rr(-.2,.15):kz+rr(1,2.8), rr(.22,.32), pick(PAL.vine)); }
  // store and washroom (grey). Door and window on the left side, facing the yard
  const bx=6.75, bz=-23, bh=2.7, bL=bx-3;
  box('plasterG',6,bh,5,bx,bh/2,bz); box('plasterG',6.5,.18,5.5,bx,bh+.09,bz);
  box('darkPanel',.06,2.0,.95,bL-.03,1.0,bz-1.1); box('frame',.08,.06,1.05,bL-.04,2.02,bz-1.1);
  box('glass',.06,.9,1.1,bL-.03,1.5,bz+.9); box('frame',.08,.06,1.2,bL-.04,2.0,bz+.9); box('frame',.08,.06,1.2,bL-.04,1.03,bz+.9);
  box('plasterG',.55,.15,1.15,bL-.28,.075,bz-1.1);
  for(const [x,z] of [[4.2,-25.2],[4.2,-20.8],[9.4,-20.8],[9.4,-25.2]]) cyl('metal',.008,.008,.6,x,bh+.45,z,4);
  blockBox(3.7,9.8,-25.55,-20.45);
  monobloc(2.6,-24.6,Math.PI/2,3); monobloc(2.3,-22.9,1.2); monobloc(1.9,-21.9,2.2); monobloc(2.5,-20.8,1.9);
  box('timber',.5,.05,.8,1.6,.7,-22.7); for(const [a,b] of [[-.2,-.35],[.2,-.35],[-.2,.35],[.2,.35]]) box('timber',.04,.7,.04,1.6+a,.35,-22.7+b); blockBox(1.2,3.0,-25,-20.4);
  // open yard: brick-edged bed with tyre planters, wooden rack
  { const x0=-5.25,x1=0,z0=-19,z1=-14.75; brickLine([[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]]);
    for(let z=z0+.3; z<z1; z+=.55){ const g=new THREE.TorusGeometry(.24,.09,8,16); g.rotateX(Math.PI/2); g.translate(x1+.45,.09,z); push('tyre',g); cyl('soil',.2,.2,.05,x1+.45,.12,z,10); if(R()<.8) for(let i=0;i<6;i++) addLeaf(x1+.45+rr(-.12,.12),rr(.2,.4),z+rr(-.12,.12),rr(.14,.2),pick(PAL.young)); }
    for(const [x,z] of [[-4,-17.6],[-2.6,-16.2],[-1.2,-17.8]]) shrub(x,z,.25,.5,PAL.young,0,'',null,false); }
  { const x=-7.8, z=-20; for(const [a,b] of [[-.8,-.3],[.8,-.3],[-.8,.3],[.8,.3]]) box('timber',.07,1.1,.07,x+a,.55,z+b); for(const y of [.6,1.05]) for(const s of [-1,1]) box('timber',1.75,.06,.06,x,y,z+s*.3); for(const y of [.6,1.05]) box('timber',1.75,.04,.6,x,y+.04,z); pot(x-.4,z,.15,1.09,false); pot(x+.3,z,.14,1.09,false); blockBox(x-.9,x+.9,z-.4,z+.4); }
  // rubble along the path to the back entrance
  for(let i=0;i<40;i++){ const g=new THREE.DodecahedronGeometry(rr(.06,.16),0); g.translate(rr(-1.0,-.4),.05,rr(-27,-23.5)); push('rock',g); }
  for(let i=0;i<5;i++) box('roofTile',.25,.02,.4,9.6+rr(-.2,.2),.2+i*.02,-26.4,rr(-.2,.2),0,1.1);
}

/* ----- outside: neighbours, power line ----- */
function house(x,z,w,d,h,ry){ const M=new THREE.Matrix4().compose(new V3(x,0,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),_s);
  box('houseWall',w,h,d,0,h/2,0,0,0,0,M); box('glass',w*.25,1.0,.06,-w*.2,h*.7,d/2+.03,0,0,0,M); box('glass',w*.25,1.0,.06,w*.2,h*.7,d/2+.03,0,0,0,M); box('glass',w*.25,1.0,.06,-w*.2,h*.25,d/2+.03,0,0,0,M);
  const g=new THREE.ConeGeometry(Math.hypot(w,d)/2*1.15,2.2,4,1); g.rotateY(Math.PI/4); g.scale(w/Math.hypot(w,d)*1.414,1,d/Math.hypot(w,d)*1.414); g.translate(0,h+1.1,0); g.applyMatrix4(M); push('roofTile',g); }
function buildOutside(){
  house(19.5,-4,8,7,6.2,.1); house(18.5,13,7,6,3.4,-.05);
  // power line across the lane
  cyl('metal',.11,.13,7.4,12.2,3.7,21.5,8); cyl('metal',.11,.13,7.4,-12.3,3.7,4.5,8);
  const a=new V3(12.2,7.1,21.5), b=new V3(-12.3,7.1,4.5); const pts=[]; for(let i=0;i<=24;i++){ const t=i/24; const p=a.clone().lerp(b,t); p.y-=Math.sin(t*Math.PI)*1.1; pts.push(p); }
  push('cord', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,.012,4,false));
}

/* ----- vegetation ----- */
function tree(o){
  const {x,z,h=7,r=4.5,tr=.4,off=[0,0],n=600,size=[.6,1.0],pal=PAL.tree,roots=false,flat=.75,block=true}=o;
  const base=new V3(x,0,z), top=new V3(x+off[0]*.35,h*.5,z+off[1]*.35);
  limb('bark',base,top,tr,tr*.7);
  const cc=new V3(x+off[0],h*.74,z+off[1]); const centers=[[cc,r*.55]];
  const k=Math.max(4,Math.round(r*1.3));
  for(let i=0;i<k;i++){ const a=R()*6.28, d=r*rr(.3,.68); const c=new V3(cc.x+Math.cos(a)*d, cc.y+rr(-.25,.25)*r*.45, cc.z+Math.sin(a)*d); centers.push([c,r*rr(.42,.62)]);
    limb('bark',top,new V3(c.x*.75+top.x*.25,c.y-.5,c.z*.75+top.z*.25),tr*.55,tr*.22); }
  const per=Math.round(n*Q/centers.length);
  for(const [c,cr] of centers) for(let j=0;j<per;j++){ const a=R()*6.28, u=rr(-.55,1), rad=Math.sqrt(1-u*u), d=cr*rr(.5,1);
    addLeaf(c.x+Math.cos(a)*rad*d, c.y+u*d*flat, c.z+Math.sin(a)*rad*d, rr(size[0],size[1]), pick(pal)); }
  if(o.arms) for(const dx of o.arms){ const y0=2.2;
    limb('bark',new V3(x,y0,z),new V3(x+dx*.55,3.35,z+rr(-.1,.1)),tr*.48,tr*.36);
    limb('bark',new V3(x+dx*.55,3.35,z),new V3(x+dx*1.05,3.62,z),tr*.36,tr*.26);
    limb('bark',new V3(x+dx*1.05,3.62,z),new V3(x+dx*1.6,4.5,z+rr(-.3,.3)),tr*.26,tr*.12);
    for(let j=0;j<Math.round(150*Q);j++){ const a=R()*6.28,d=rr(0,1.1); addLeaf(x+dx*1.65+Math.cos(a)*d, 4.7+rr(-.4,.6), z+Math.sin(a)*d*1.2, rr(size[0],size[1]), pick(pal)); } }
  if(roots){ for(let i=0;i<9;i++){ const a=i/9*6.28+rr(-.2,.2), rd=rr(.9,1.5); const pts=[new V3(x+Math.cos(a)*.1,rr(1.0,1.6),z+Math.sin(a)*.1), new V3(x+Math.cos(a)*rd*.6,rr(.7,1.0),z+Math.sin(a)*rd*.6), new V3(x+Math.cos(a)*rd,0,z+Math.sin(a)*rd)]; push('bark', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),8,.04,5,false)); } }
  if(block) blockCircle(x,z,roots?.9:tr+.12);
}
const SWAY = [];
function bentPlane(L,W,segL,lift,droop,fold){ const g=new THREE.PlaneGeometry(L,W,segL,2); g.rotateX(-Math.PI/2); g.translate(L/2,0,0); const p=g.attributes.position; for(let i=0;i<p.count;i++){ const t=p.getX(i)/L, zz=p.getZ(i); p.setY(i, p.getY(i) + lift*t*L - droop*t*t*L - Math.abs(zz)*fold); } g.computeVertexNormals(); return g; }
let FROND_MAT, BANANA_MAT, BANANA_DRY_MAT, FROND_DEPTH, BANANA_DEPTH;
function initPlantMats(){
  FROND_MAT = std({map:T.frond, alphaTest:.5, side:THREE.DoubleSide, roughness:.75});
  BANANA_MAT = std({map:T.banana, alphaTest:.5, side:THREE.DoubleSide, roughness:.6});
  BANANA_DRY_MAT = std({map:T.bananaDry, alphaTest:.5, side:THREE.DoubleSide, roughness:.9});
  FROND_DEPTH = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, map:T.frond, alphaTest:.5, side:THREE.DoubleSide});
  BANANA_DEPTH = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, map:T.banana, alphaTest:.5, side:THREE.DoubleSide});
}
function palm(x,z,h=9,lx=.6,lz=.2,block=true){
  const pts=[]; for(let i=0;i<=6;i++){ const t=i/6; pts.push(new V3(x+lx*t*t*h*.14, t*h, z+lz*t*t*h*.14)); }
  push('palmBark', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),20,.16,8,false));
  const top=pts[6]; const geos=[]; const n=13;
  for(let i=0;i<n;i++){ const g=bentPlane(rr(3.0,3.8),1.15,10,.55,rr(1.2,1.9),.3); g.rotateZ(rr(-.45,.3)); g.rotateY(i/n*6.28+rr(-.2,.2)); geos.push(g); }
  const crown=new THREE.Mesh(mergeGeos(geos),FROND_MAT); crown.position.copy(top); crown.castShadow=true; crown.customDepthMaterial=FROND_DEPTH; scene.add(crown);
  SWAY.push({o:crown, ph:R()*6, a:.035});
  for(let i=0;i<6;i++){ const a=i/6*6.28; push('coconut', new THREE.SphereGeometry(.13,8,6).translate(top.x+Math.cos(a)*.22,top.y-.25,top.z+Math.sin(a)*.22)); }
  if(block) blockCircle(x,z,.28);
}
function banana(x,z,h=3.6,block=true){
  const sh=h*.5; cyl('stem',.1,.14,sh,x,sh/2,z,8); if(R()<.6) cyl('stem',.07,.1,sh*.7,x+.25,sh*.35,z+.15,7);
  const geos=[], dry=[]; const n=7;
  for(let i=0;i<n;i++){ const g=bentPlane(rr(1.7,2.4),rr(.5,.65),10,.9,1.35,.5); g.rotateZ(rr(.25,.75)); g.rotateY(i/n*6.28+rr(-.3,.3)); geos.push(g); }
  for(let i=0;i<2;i++){ const g=bentPlane(1.3,.4,6,0,.2,.2); g.rotateZ(-1.25); g.rotateY(R()*6.28); g.translate(0,-.1,0); dry.push(g); }
  const m=new THREE.Mesh(mergeGeos(geos),BANANA_MAT); m.position.set(x,sh,z); m.castShadow=true; m.customDepthMaterial=BANANA_DEPTH; scene.add(m);
  const d=new THREE.Mesh(mergeGeos(dry),BANANA_DRY_MAT); d.position.set(x,sh,z); scene.add(d);
  SWAY.push({o:m, ph:R()*6, a:.06});
  if(block) blockCircle(x,z,.22);
}
const TA=[-8.8,-3.25], TB=[-8.8,1.75], HARM=2.0, HAMS=[], HAM_PICK=[];
function segGeo(a,b,r){ const dir=b.clone().sub(a), len=dir.length(); const g=new THREE.CylinderGeometry(r,r,len,5,1); _m.compose(a.clone().add(b).multiplyScalar(.5), _q.setFromUnitVectors(Y, dir.normalize()), _s); g.applyMatrix4(_m); return g; }
let HAM_TEX=null;
function hammock(x,zA,zB,ph){
  if(!HAM_TEX) HAM_TEX = tex(cnv(256,128,(g,w,h)=>{ const cols=['#d9412b','#f2b134','#2a7f8f','#f6efe2','#7a3d8c','#3c8d4a','#f6efe2','#e0702c']; let y=0, i=0; while(y<h){ const bh=rr(5,14); g.fillStyle=cols[i++%cols.length]; g.fillRect(0,y,w,bh); y+=bh; }
    g.globalAlpha=.16; g.strokeStyle='#000'; for(let x=0;x<w;x+=3){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,h); g.stroke(); } g.globalAlpha=1; grain(g,w,h,14); }),[3,1]);
  const yA=3.5, L=zB-zA, inset=.8, l=L-2*inset, yEnd=1.2, sag=.55, zM=(zA+zB)/2;
  const grp=new THREE.Group(); grp.position.set(x,yA,zM); scene.add(grp);
  const nu=28, nv=10, pos=[], uv=[], idx=[];
  for(let i=0;i<=nu;i++){ const u=i/nu, sU=1-(2*u-1)**2, wid=.1+.92*Math.pow(sU,.55);
    for(let j=0;j<=nv;j++){ const v=j/nv, c=1-(2*v-1)**2;
      pos.push((v-.5)*wid, yEnd-sag*sU-.17*c*Math.pow(sU,.7)-yA, -l/2+u*l); uv.push(u,v); } }
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a=i*(nv+1)+j, b=a+nv+1; idx.push(a,b,a+1, b,b+1,a+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  const fab=new THREE.Mesh(g, std({map:HAM_TEX, side:THREE.DoubleSide, roughness:.95})); fab.castShadow=true; fab.receiveShadow=true; grp.add(fab);
  const ropes=[];
  for(const s of [-1,1]){ const top=new V3(0,0,s*L/2), end=new V3(0,yEnd-yA,s*l/2);
    for(const dx of [-.05,0,.05]) ropes.push(segGeo(top,new V3(dx,end.y,end.z),.008));
    ropes.push(segGeo(new V3(0,end.y+.02,end.z-s*.05),new V3(0,end.y-.02,end.z+s*.03),.035)); }
  const rm=new THREE.Mesh(mergeGeos(ropes), std({color:'#d8c7a3', roughness:.9})); rm.castShadow=true; grp.add(rm);
  const h={g:grp, x, yA, zM, l, ph, ang:0, headZ:l/2*.62, headY:1.13};
  fab.userData.h=h; HAMS.push(h); HAM_PICK.push(fab);
  blockBox(x-.42,x+.42,zM-l/2,zM+l/2);
}
/* creepers on the right-hand wall: patches climbing from the ground, some spilling over the top */
function wallVines(WH){
  const WX=10.74;
  const patches=[[-25,2.6],[-19.5,3.2],[-13.5,2.4],[-8.2,3.6],[-4.6,3.0],[-0.9,3.4],[2.8,3.2],[6.6,3.8],[11.5,2.6],[16.5,3],[21.5,2.4],[25.8,2]];
  for(const [zc,wid] of patches){
    const stems=Math.round(wid*2.2);
    for(let s=0;s<stems;s++){
      let z=zc+rr(-wid/2,wid/2), y=0; const top=rr(1.2,WH+.12), pts=[new V3(WX,0,z)];
      while(y<top){ y=Math.min(top,y+rr(.12,.22)); z+=rr(-.14,.14); pts.push(new V3(WX-rr(0,.015),y,z)); }
      if(top>WH-.05){ pts.push(new V3(WX+.05,WH+.06,z+rr(-.1,.1))); pts.push(new V3(WX+.16,WH+.04,z+rr(-.15,.15))); }
      push('vineStem', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length*3,.009,4,false));
      const n=Math.round(top*26*Q)+6;
      for(let i=0;i<n;i++){ const p=pts[Math.floor(R()*pts.length)]; addLeaf(Math.min(p.x,WX)-rr(.01,.08), p.y+rr(-.08,.08), p.z+rr(-.14,.14), rr(.16,.26), pick(R()<.35?PAL.vine:PAL.pothos)); }
    }
    // a little hanging curtain where it reaches the top
    for(let i=0;i<Math.round(wid*30*Q);i++) addLeaf(WX-rr(0,.06), WH-rr(0,.7)*Math.pow(R(),1.5), zc+rr(-wid/2,wid/2), rr(.16,.24), pick(PAL.vine));
  }
}
/* the planting strip between the kabana and the wall */
function wallBed(){
  const X0=10.36, X1=10.73, Z0=-8.6, Z1=6.7;
  brickLine([[X0,Z0],[X0,Z1]]);
  box('soil',X1-X0,.04,Z1-Z0,(X0+X1)/2,.02,(Z0+Z1)/2);
  blockBox(X0,X1,Z0,Z1);
  for(let z=Z0+.3; z<Z1-.2; z+=rr(.45,.7)){
    const x=(X0+X1)/2+rr(-.04,.04), kind=R();
    if(kind<.3) shrub(x,z,rr(.2,.28),rr(.6,.95),PAL.redtip,0,'',PAL.redtip.concat(['#e0a43a','#c9643c']),false);       // crotons
    else if(kind<.55) shrub(x,z,rr(.2,.27),rr(.5,.8),PAL.shrub,Math.round(rr(6,14)),pick(['#d8302a','#f2b134','#e04a8a']),null,false);
    else if(kind<.8){ for(let i=0;i<Math.round(26*Q)+8;i++){ const a=R()*6.28,d=rr(0,.2); addLeaf(x+Math.cos(a)*d*.7, rr(.08,.55), z+Math.sin(a)*d, rr(.18,.3), pick(PAL.mangrove.concat(PAL.shrub))); } } // ferny clumps
    else { for(let i=0;i<7;i++){ const a=R()*6.28, l=rr(.6,1.1); limb('stem',new V3(x,0,z),new V3(x+Math.cos(a)*.18,l,z+Math.sin(a)*.18),.012,.006); for(let k=0;k<5;k++) addLeaf(x+Math.cos(a)*.18*(.6+k*.1), l*(.6+k*.08), z+Math.sin(a)*.18*(.6+k*.1), rr(.14,.2), pick(['#7a2a3a','#9c3550','#5e2a3c','#b8495f'])); } } // cordyline
  }
}
/* air plants hung from the side beams of the kabana, swaying a little */
let AIR_MAT=null, AIR_TIP=null, AIR_SHELL=null;
function airPlant(x,z,drop){
  if(!AIR_MAT){ AIR_MAT=std({color:'#a8bea2', roughness:.75}); AIR_TIP=std({color:'#d8607a', roughness:.6}); AIR_SHELL=std({color:'#6b4a2e', roughness:.9}); }
  const grp=new THREE.Group(); grp.position.set(x,EAVE,z); scene.add(grp);
  const cord=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,drop,4).translate(0,-drop/2,0), MAT.rope); grp.add(cord);
  const holder=R()<.5;
  if(holder){ const sh=new THREE.Mesh(new THREE.SphereGeometry(.1,12,8,0,Math.PI*2,Math.PI/2,Math.PI/2).translate(0,-drop+.03,0), AIR_SHELL); sh.castShadow=true; grp.add(sh); }
  const leaves=[], tips=[]; const n=20, base=-drop+(holder?.04:0), blush=R()<.45;
  for(let i=0;i<n;i++){ const a=i/n*6.28+rr(-.2,.2), tilt=rr(.25,1.25), L=rr(.17,.28);
    const g=new THREE.ConeGeometry(.011,L,4); g.translate(0,L/2,0); g.rotateZ(tilt); g.rotateY(a); g.translate(0,base,0);
    (blush && i%3===0 ? tips : leaves).push(g); }
  if(!holder){ for(let i=0;i<6;i++){ const a=R()*6.28, L=rr(.08,.15); const g=new THREE.ConeGeometry(.009,L*1.5,4); g.translate(0,-L*.75,0); g.rotateZ(rr(.2,.7)); g.rotateY(a); g.translate(0,base,0); leaves.push(g); } }
  const m=new THREE.Mesh(mergeGeos(leaves),AIR_MAT); m.castShadow=true; grp.add(m);
  if(tips.length) grp.add(new THREE.Mesh(mergeGeos(tips),AIR_TIP));
  SWAY.push({o:grp, ph:R()*6, a:.05});
}
function airPlants(){
  const bays=[-8.2,-4.55,-0.9,2.75,6.2];
  for(const x of [KX0+.25,KX1-.25]) for(let b=0;b<bays.length-1;b++){
    const z0=bays[b]+.45, z1=bays[b+1]-.45, k=x<KCX?3:2;
    for(let i=0;i<k;i++) airPlant(x+rr(-.05,.05), z0+(z1-z0)*(i+.5)/k+rr(-.15,.15), rr(.35,.9));
  }
}
function buildVegetation(){
  wallBed(); airPlants();
  initPlantMats();
  // the two big shade trees (bigger now, with strong side branches) and the two big mangrove trees on the north side of the path
  tree({x:TA[0],z:TA[1],h:9.6,r:6.0,tr:.6,off:[.9,0],n:1150,size:[.65,1.1],pal:PAL.tree,arms:[-HARM,HARM]});
  tree({x:TB[0],z:TB[1],h:9.2,r:5.7,tr:.56,off:[.7,.3],n:1080,size:[.65,1.1],pal:PAL.tree,arms:[-HARM,HARM]});
  hammock(TA[0]+HARM, TA[1], TB[1], .3);
  hammock(TA[0]-HARM, TA[1], TB[1], 2.1);
  tree({x:-9.85,z:-8.5,h:6.5,r:3.2,tr:.25,off:[.8,0],n:520,pal:PAL.mangrove,roots:true});
  tree({x:-9.7,z:-6.9,h:6,r:2.8,tr:.22,off:[1,.2],n:460,pal:PAL.mangrove,roots:true});
  // big trees along the edge of the open yard
  tree({x:-9.9,z:-24,h:7,r:4.4,tr:.38,off:[1.6,0],n:700,pal:PAL.almond,flat:.55});
  tree({x:-10.1,z:-18.6,h:6.6,r:4.0,tr:.34,off:[1.4,0],n:640,pal:PAL.almond,flat:.55});
  tree({x:-9.9,z:-13.2,h:7.2,r:4.2,tr:.38,off:[1.4,.4],n:660,pal:PAL.tree});
  // the open left side: mangroves on the mud, thicker further out, with gaps to see through
  for(let i=0;i<46;i++){ const x=-12.6-Math.pow(R(),.7)*13, z=rr(-51,29);
    tree({x,z,h:rr(4.2,6.8),r:rr(2.0,3.3),tr:.16,off:[rr(-.5,.5),rr(-.5,.5)],n:Math.round(170+(x<-18?60:0)),pal:PAL.mangrove,roots:true,size:[.55,.9],block:false}); }
  for(const [x,z,h,r] of [[-14,-24,8,4.5],[-15.5,9,7.5,4.2],[-14.5,22,8,4.6]]) tree({x,z,h,r,tr:.4,n:380,pal:PAL.tree,block:false});
  // bananas along the lane and around the yard
  for(let z=8.8; z<26.5; z+=rr(1.9,2.6)) banana(-10.5,z,rr(3.4,4.4));
  for(const [x,z,h] of [[-8.3,-22.4,2.8],[-4.6,-26.4,2.6],[10.2,-19.3,3.6],[10.1,-26.6,3.2],[10.2,-9.6,3.0],[9.9,-11.2,2.8]]) banana(x,z,h);
  // coconut palms: mostly over the walls, one in the low ground
  for(const [x,z,h,lx,lz] of [[13,-21,10,-.7,.2],[13.8,-8,11,-.5,-.2],[12.6,4,9.5,-.8,.1],[14.6,15,10.5,-.5,.3],[13.2,25,9,-.6,-.2],[-13.2,-1,10,.5,.2],[-17,13,11,.4,-.2],[-20,-20,10.5,.3,.2],[-5,34,9,.2,-.5],[6,33,10.5,-.2,-.6],[16,32,9,-.4,-.4],[-16,-30,10,.4,.5],[18,-30,11,-.3,.6]]) palm(x,z,h,lx,lz,false);
  palm(10.0,18.6,9,-.4,.2);
  // undergrowth along the north edge
  for(let z=-26; z<6; z+=rr(2.2,3.4)) shrub(-10.3,z,rr(.5,.8),rr(.7,1.1),PAL.shrub,0,'',null,false);
  // mangrove forest behind the back wall, leaving the path clear
  for(let i=0;i<34;i++){ let x=rr(-24,24), z=rr(-46,-29.5); if(x>-3.5 && x<5.5) x += x<1 ? -4.5 : 4.5;
    tree({x,z,h:rr(4.5,6.5),r:rr(2.2,3.2),tr:.16,off:[rr(-.4,.4),rr(-.4,.4)],n:200,pal:PAL.mangrove,roots:true,size:[.55,.85]}); }
  for(const [x,z] of [[-2.4,-31],[4.4,-34],[-2.2,-38],[4.6,-41],[-2,-44]]) tree({x,z,h:rr(4,5.5),r:2.2,tr:.14,n:170,pal:PAL.mangrove,roots:true,size:[.5,.8]});
}

/* ----- instanced leaves, flowers, grass ----- */
function buildInstanced(){
  const leafMat = std({map:T.sprig, alphaTest:.45, side:THREE.DoubleSide, roughness:.78});
  const leafDepth = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, map:T.sprig, alphaTest:.45, side:THREE.DoubleSide});
  windify(leafMat,.03); windify(leafDepth,.03);
  const n = LEAVES.length/8;
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1), leafMat, n);
  const o = new THREE.Object3D();
  for(let i=0;i<n;i++){ const b=i*8; o.position.set(LEAVES[b],LEAVES[b+1],LEAVES[b+2]); o.rotation.set(LEAVES[b+4],LEAVES[b+5],LEAVES[b+6]); o.scale.setScalar(LEAVES[b+3]*1.7); o.updateMatrix(); im.setMatrixAt(i,o.matrix); _c.set(LEAVES[b+7]); _c.offsetHSL(rr(-.01,.01),0,rr(-.04,.04)); im.setColorAt(i,_c); }
  im.castShadow = true; im.receiveShadow = true; im.customDepthMaterial = leafDepth; scene.add(im);
  // flowers
  const fn = FLOWERS.length/4;
  if(fn){ const fm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.04,0), std({roughness:.5}), fn);
    for(let i=0;i<fn;i++){ const b=i*4; o.position.set(FLOWERS[b],FLOWERS[b+1],FLOWERS[b+2]); o.rotation.set(0,0,0); o.scale.setScalar(rr(.8,1.4)); o.updateMatrix(); fm.setMatrixAt(i,o.matrix); fm.setColorAt(i,_c.set(FLOWERS[b+3])); }
    scene.add(fm); }
  // grass tufts in the green zones (plan coordinates)
  const inGrass = (px,py) => {
    if(px<170 && py>705) return !(px>66 && px<112) || R()<.15;
    if(px>180 && py>706 && py<860) return ((px-360)/66)**2 + ((py-805)/49)**2 > 1;
    if(px>180 && py>=860 && py<1030) return R()<.55;
    if(px>40 && px<250 && py>80 && py<345) return R()<.18;
    if(px<30 && py>380 && py<700) return R()<.5;
    return false; };
  const want = Math.round(5200*Q); let tries=0;
  while(TUFTS.length<want*4 && tries<want*8){ tries++; const px=R()*430, py=R()*1100; if(inGrass(px,py)) TUFTS.push(PX(px),PZ(py),rr(.6,1.2),R()*6.28); }
  const tg = mergeGeos([new THREE.PlaneGeometry(.34,.15).translate(0,.075,0), new THREE.PlaneGeometry(.34,.15).translate(0,.075,0).rotateY(Math.PI/2)]);
  const gm = std({map:T.grass, alphaTest:.4, side:THREE.DoubleSide, roughness:.95}); windify(gm,.03,true);
  const tn = TUFTS.length/4; const gi = new THREE.InstancedMesh(tg,gm,tn);
  const gcols=['#5f8f38','#6e9c40','#7aa64a','#557f31','#8aa955'];
  for(let i=0;i<tn;i++){ const b=i*4; o.position.set(TUFTS[b],0,TUFTS[b+1]); o.rotation.set(0,TUFTS[b+3],0); o.scale.set(TUFTS[b+2],TUFTS[b+2]*rr(.8,1.3),TUFTS[b+2]); o.updateMatrix(); gi.setMatrixAt(i,o.matrix); gi.setColorAt(i,_c.set(pick(gcols))); }
  gi.receiveShadow = true; scene.add(gi);
}

/* ----- particles: dust in the light, fireflies, stars ----- */
let DUST, FIRE, STARS;
function pointsMat(color,size){
  return new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    uniforms:{uTime:U.time, uCol:{value:new THREE.Color(color)}, uSize:{value:size}, uOp:{value:0}},
    vertexShader:`attribute float ph; uniform float uTime; uniform float uSize; varying float vA;
      void main(){ vec3 p = position + vec3(sin(uTime*.35+ph*7.)*.5, sin(uTime*.5+ph*3.)*.3, cos(uTime*.3+ph*5.)*.5);
        vec4 mv = modelViewMatrix*vec4(p,1.); vA = .5+.5*sin(uTime*(1.2+ph)+ph*20.); gl_PointSize = uSize*(300./-mv.z)*(.4+.6*vA); gl_Position = projectionMatrix*mv; }`,
    fragmentShader:`uniform vec3 uCol; uniform float uOp; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d); gl_FragColor=vec4(uCol*a, a*uOp*vA); }`});
}
function particles(n,fn,color,size){ const pos=new Float32Array(n*3), ph=new Float32Array(n); for(let i=0;i<n;i++){ const p=fn(); pos.set(p,i*3); ph[i]=R(); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('ph',new THREE.BufferAttribute(ph,1));
  const pts=new THREE.Points(g,pointsMat(color,size)); pts.frustumCulled=false; scene.add(pts); return pts; }
/* butterflies: wings flap in the shader, flight paths in JS */
let BUTTER=null; const BF=[];
function buildButterflies(){
  const wing = tex(cnv(256,160,(g,w,h)=>{
    const cx=w/2;
    for(const s of [-1,1]){
      g.fillStyle='#ffffff'; g.strokeStyle='#1b1b1b'; g.lineWidth=7;
      g.beginPath(); g.ellipse(cx+s*58,52,58,40,s*-.35,0,7); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(cx+s*40,112,38,34,s*.5,0,7); g.fill(); g.stroke();
      g.fillStyle='#1b1b1b'; for(let i=0;i<6;i++){ g.beginPath(); g.arc(cx+s*(98-i*7),28+i*6,4,0,7); g.fill(); }
      g.beginPath(); g.arc(cx+s*44,58,8,0,7); g.fill();
    }
    g.fillStyle='#1b1b1b'; g.fillRect(cx-4,18,8,124);
  }),[1,1],true,true);
  const geo=new THREE.PlaneGeometry(.27,.17,2,1); geo.rotateX(-Math.PI/2);
  const mat=std({map:wing, alphaTest:.5, side:THREE.DoubleSide, roughness:.6, emissive:"#ffffff", emissiveMap:wing, emissiveIntensity:.18});
  mat.customProgramCacheKey=()=>'butterfly';
  mat.onBeforeCompile=sh=>{ sh.uniforms.uTime=U.time; sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float fa = sin(uTime*17.0 + float(gl_InstanceID)*2.3)*0.95 + 0.35;
    float dd = abs(transformed.x);
    transformed.y += dd*sin(fa);
    transformed.x = sign(transformed.x)*dd*cos(fa);`); };
  const N=Math.round(60*(isTouch?.7:1));
  BUTTER=new THREE.InstancedMesh(geo,mat,N); BUTTER.frustumCulled=false; BUTTER.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const cols=['#f2a628','#f5df45','#ffffff','#7bb6ea','#ee6a3c','#f5df45','#3a3a3a','#f2a628'];
  const homes=[[4,13,1.2,2.2],[7,10,1,1.8],[0,16,1.3,2.4],[-4.5,14,1.1,1.8],[-7.5,-.75,1.6,3],[-5,12,1.2,3],[-2.6,-17,.9,2.4],[3,20,1,2.6],[-13,-6,1.8,3],[-14,15,1.6,3],[9,-6,1.8,1.4],[-1,24,1.1,2.5]];
  for(let i=0;i<N;i++){ const hm=homes[i%homes.length]; BF.push({hx:hm[0]+rr(-1,1),hz:hm[1]+rr(-1,1),hy:hm[2]+rr(-.3,.5),r:hm[3]*rr(.6,1.2),sp:rr(.25,.5),ph:R()*60,s:rr(.8,1.25)}); BUTTER.setColorAt(i,_c.set(cols[i%cols.length])); }
  scene.add(BUTTER);
}
const _bo=new THREE.Object3D();
function bfPos(b,t,out){ const k=t*b.sp+b.ph; out.x=b.hx+Math.sin(k)*b.r+Math.sin(k*2.3)*b.r*.3; out.z=b.hz+Math.cos(k*.83)*b.r+Math.sin(k*1.7)*.4; out.y=b.hy+Math.sin(k*3.1)*.25+Math.sin(k*.7)*.3; return out; }
const _p1=new V3(), _p2=new V3();
function updateButterflies(t){
  if(!BUTTER || !BUTTER.count) return;
  for(let i=0;i<BUTTER.count;i++){ const b=BF[i]; bfPos(b,t,_p1); bfPos(b,t+.05,_p2);
    _bo.position.copy(_p1); _bo.rotation.set(clamp((_p2.y-_p1.y)*6,-.5,.5),Math.atan2(-(_p2.x-_p1.x),-(_p2.z-_p1.z)),0,'YXZ'); _bo.scale.setScalar(b.s); _bo.updateMatrix(); BUTTER.setMatrixAt(i,_bo.matrix); }
  BUTTER.instanceMatrix.needsUpdate=true;
}
function buildSteam(){
  if(!STEAM.length) return;
  const per=Math.round(26*(isTouch?.7:1)), n=STEAM.length*per, pos=new Float32Array(n*3), ph=new Float32Array(n), sc=new Float32Array(n);
  let k=0; for(const [x,y,z,s] of STEAM) for(let i=0;i<per;i++,k++){ pos.set([x+rr(-.05,.05)*s,y,z+rr(-.05,.05)*s],k*3); ph[k]=R(); sc[k]=s; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('ph',new THREE.BufferAttribute(ph,1)); g.setAttribute('sc',new THREE.BufferAttribute(sc,1));
  const m=new THREE.ShaderMaterial({transparent:true, depthWrite:false, uniforms:{uTime:U.time, uOp:{value:1}},
    vertexShader:`attribute float ph; attribute float sc; uniform float uTime; varying float vA;
      void main(){ float life=fract(uTime*.32+ph); vec3 p=position+vec3(sin(uTime*1.3+ph*40.)*.035*life*sc, life*.5*sc, cos(uTime*1.1+ph*23.)*.035*life*sc);
        vec4 mv=modelViewMatrix*vec4(p,1.); vA=smoothstep(0.,.18,life)*(1.-life); gl_PointSize=(.05+life*.13)*sc*(300./-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform float uOp; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.05,d); gl_FragColor=vec4(vec3(1.),a*vA*.3*uOp); }`});
  STEAMP=new THREE.Points(g,m); STEAMP.frustumCulled=false; STEAMP.renderOrder=3; scene.add(STEAMP);
}
let STEAMP=null;
function buildParticles(){
  buildSteam();
  DUST = particles(260, ()=>[rr(-1.5,9.5),rr(.6,3.2),rr(-8,6)], '#ffe0a8', .035);
  const FZ=[[-1.5,10,.3,2.0,8,22,3],[-12,-5,.4,3.2,-6,4,4],[-10,2,.4,2.6,-26,-10,3],[-26,-12,.3,3.4,-50,28,6],[-14,14,.3,3.2,-50,-29,4],[-10.5,-3,.4,2.2,6,27,2],[-2,10.5,.3,1.6,17,24,1]];
  const wsum=FZ.reduce((a,z)=>a+z[6],0);
  FIRE = particles(Math.round(950*Q), ()=>{ let r=R()*wsum, z=FZ[0]; for(const q of FZ){ if((r-=q[6])<=0){ z=q; break; } } return [rr(z[0],z[1]),rr(z[2],z[3]),rr(z[4],z[5])]; }, '#d9ff7a', .12);
  buildButterflies();
  const sp=new Float32Array(1500*3); for(let i=0;i<1500;i++){ const a=R()*6.28, u=rr(.06,1), r=Math.sqrt(1-u*u); sp.set([Math.cos(a)*r*420,u*420,Math.sin(a)*r*420],i*3); }
  const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  STARS = new THREE.Points(sg,new THREE.PointsMaterial({color:'#ffffff',size:1.6,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false})); STARS.frustumCulled=false; scene.add(STARS);
}

/* ================= SKY & LIGHT ================= */
const skyMat = new THREE.ShaderMaterial({side:THREE.BackSide, depthWrite:false, depthTest:false,
  uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},bot:{value:new THREE.Color()},sunDir:{value:new V3(0,1,0)},sunCol:{value:new THREE.Color()},sunK:{value:1}},
  vertexShader:`varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform vec3 top,hor,bot,sunCol,sunDir; uniform float sunK; varying vec3 vD;
    void main(){ vec3 d=normalize(vD); float h=d.y; vec3 c = h>0. ? mix(hor,top,pow(clamp(h,0.,1.),.5)) : mix(hor,bot,clamp(-h*5.,0.,1.));
      float s=max(dot(d,normalize(sunDir)),0.); c += sunCol*(pow(s,1600.)*8.*sunK + pow(s,12.)*.32 + pow(s,3.)*.1);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
const sky = new THREE.Mesh(new THREE.SphereGeometry(450,32,16), skyMat); sky.renderOrder=-1; sky.frustumCulled=false; scene.add(sky);
const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16), skyMat));
const pmrem = new THREE.PMREMGenerator(renderer); let envRT=null;
const sun = new THREE.DirectionalLight('#ffffff',3); sun.castShadow=true;
const SM = isTouch ? 2048 : 4096; sun.shadow.mapSize.set(SM,SM);
Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:220}); sun.shadow.bias=-.0004; sun.shadow.normalBias=.04;
scene.add(sun, sun.target); sun.target.position.set(0,0,-4);
const hemi = new THREE.HemisphereLight('#ffffff','#444444',.5); scene.add(hemi);
scene.fog = new THREE.Fog('#ffffff',40,200);

const PRE = {
  sunset:{top:'#3c6fb4',hor:'#ffb27c',bot:'#5e5040',sunCol:'#ffcf8a',sunK:1,dir:[.42,.17,1],lc:'#ffb26c',li:3.1,hs:'#ffdcbc',hg:'#5a4632',hi:.45,fog:'#e2b08e',fn:45,ff:230,exp:1.0,lamps:.4,stars:0,fire:.55,dust:.55,bf:18},
  day:{top:'#2b79d0',hor:'#c6e3f6',bot:'#77766c',sunCol:'#fff3dc',sunK:.6,dir:[.35,1.4,.6],lc:'#fff3e2',li:3.0,hs:'#d4e8ff',hg:'#5c5240',hi:.5,fog:'#cfe1ec',fn:60,ff:280,exp:1.0,lamps:0,stars:0,fire:.45,dust:.15,bf:99},
  night:{top:'#040914',hor:'#1b2b48',bot:'#08090c',sunCol:'#a7bbef',sunK:.35,dir:[-.45,.9,-.45],lc:'#a8bcff',li:.38,hs:'#30426a',hg:'#0c0b09',hi:.28,fog:'#0e1627',fn:25,ff:140,exp:1.35,lamps:1,stars:1,fire:1.3,dust:0,bf:0},
};
let TIME='sunset';
function setTime(name){
  TIME=name; const P=PRE[name];
  skyMat.uniforms.top.value.set(P.top); skyMat.uniforms.hor.value.set(P.hor); skyMat.uniforms.bot.value.set(P.bot); skyMat.uniforms.sunCol.value.set(P.sunCol); skyMat.uniforms.sunK.value=P.sunK;
  const d=new V3(...P.dir).normalize(); skyMat.uniforms.sunDir.value.copy(d);
  sun.color.set(P.lc); sun.intensity=P.li; sun.position.copy(sun.target.position).addScaledVector(d,90);
  hemi.color.set(P.hs); hemi.groundColor.set(P.hg); hemi.intensity=P.hi;
  scene.fog.color.set(P.fog); scene.fog.near=P.fn; scene.fog.far=P.ff;
  renderer.toneMappingExposure=P.exp;
  MAT.lamp.emissiveIntensity=2.4*P.lamps; MAT.bulb.emissiveIntensity=8*P.lamps; for(const L of LAMP_LIGHTS) L.intensity=10*P.lamps;
  if(STARS) STARS.material.opacity=P.stars; if(FIRE) FIRE.material.uniforms.uOp.value=P.fire; if(DUST) DUST.material.uniforms.uOp.value=P.dust; if(BUTTER) BUTTER.count=Math.min(P.bf,BF.length); if(STEAMP) STEAMP.material.uniforms.uOp.value = name==='night' ? 1.25 : name==='day' ? .8 : 1;
  if(FIRE) FIRE.material.uniforms.uSize.value = name==='night' ? .12 : .08;
  if(envRT) envRT.dispose(); envRT = pmrem.fromScene(envScene,.03); scene.environment = envRT.texture;
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.t===name)));
}

/* ================= PLAYER ================= */
const PR=.3, EYE=1.6;
const me = {x:STOPS[0].p[0], z:STOPS[0].p[1], yaw:0, pitch:0, y:EYE, bob:0};
function floorY(x,z){ if(x>GX0 && x<GX1 && z>GZ0 && z<GZ1) return GY; if(x>KX0 && x<KX1 && z>KZ0 && z<KZ1) return SLAB; return 0; }
function collide(p){
  for(const [cx,cz,r] of COL.circles){ const dx=p.x-cx, dz=p.z-cz, d=Math.hypot(dx,dz), m=r+PR; if(d<m){ if(d>1e-4){ p.x=cx+dx/d*m; p.z=cz+dz/d*m; } else p.x=cx+m; } }
  for(const [x0,x1,z0,z1] of COL.boxes){ const qx=clamp(p.x,x0,x1), qz=clamp(p.z,z0,z1); const dx=p.x-qx, dz=p.z-qz, d=Math.hypot(dx,dz);
    if(d<PR){ if(d>1e-5){ p.x=qx+dx/d*PR; p.z=qz+dz/d*PR; } else { const l=p.x-x0, r=x1-p.x, t=p.z-z0, b=z1-p.z, m=Math.min(l,r,t,b); if(m===l) p.x=x0-PR; else if(m===r) p.x=x1+PR; else if(m===t) p.z=z0-PR; else p.z=z1+PR; } } }
  if(p.z>-27.3){ p.x=clamp(p.x,-11.8,10.45); p.z=Math.min(p.z,29.5); } else { p.x=clamp(p.x,-2.8,4.8); p.z=Math.max(p.z,-50.5); }
}
const yawTo = (fx,fz,tx,tz) => Math.atan2(-(tx-fx), -(tz-fz));
let seated=false;
const keys = {};
let joy=null, look=null, anim=null, started=false, hoverP=null, mouse=null, lie=null, VIEW='walk', pendingWalk=null;

function flyTo(x,z,yaw,pitch,dur=2.2,done){
  let dy = yaw - me.yaw; dy = Math.atan2(Math.sin(dy),Math.cos(dy));
  anim = {t:0,dur, x0:me.x,z0:me.z,y0:me.yaw,p0:me.pitch, x1:x,z1:z,y1:me.yaw+dy,p1:pitch, done};
}
function viewOf(stop){ const [x,z]=stop.p, [lx,lz,ly]=stop.l; const pitch=Math.atan2(ly-(floorY(x,z)+EYE), Math.hypot(lx-x,lz-z)); return [x,z,yawTo(x,z,lx,lz),pitch]; }

/* hammocks */
function lieTarget(h, ang=0){ const ly=h.headY-h.yA, c=Math.cos(ang), s=Math.sin(ang); return {x:h.x - ly*s, y:h.yA + ly*c, z:h.zM + h.headZ}; }
function lieDown(h){ endTour(); closePanel(); closeList(); const t=lieTarget(h); lie={h, settled:false}; flyTo(t.x,t.z,0,.28,1.6,()=>{ if(lie) lie.settled=true; }); $('#hamcard').hidden=false; $('#helpline').hidden=true; }
function getUp(){ if(!lie) return; const h=lie.h; lie=null; anim=null; me.x=h.x+.95; me.z=h.zM+1.2; collide(me); me.pitch=0; $('#hamcard').hidden=true; }
$('#hUp').onclick=getUp;

/* tap the ground to walk there */
const GROUND=new THREE.Plane(new V3(0,1,0),0), _hit=new V3();
let MARK=null;
function tapWalk(cx,cy){
  if(!started) return;
  ndc.set(cx/innerWidth*2-1, -(cy/innerHeight)*2+1); ray.setFromCamera(ndc,camera);
  let hit=null;
  GROUND.constant=-SLAB; if(ray.ray.intersectPlane(GROUND,_hit) && floorY(_hit.x,_hit.z)>=SLAB) hit=_hit.clone();
  if(!hit){ GROUND.constant=0; if(ray.ray.intersectPlane(GROUND,_hit)) hit=_hit.clone(); }
  if(!hit) return;
  const d=Math.hypot(hit.x-me.x,hit.z-me.z); if(d<.4 || d>30) return;
  const t={x:hit.x,z:hit.z}; collide(t);
  if(lie) getUp(); seated=false; endTour();
  if(!MARK){ MARK=new THREE.Mesh(new THREE.RingGeometry(.16,.24,32), new THREE.MeshBasicMaterial({color:'#ff7a4d',transparent:true,depthWrite:false})); MARK.rotation.x=-Math.PI/2; MARK.renderOrder=4; scene.add(MARK); }
  MARK.position.set(t.x,floorY(t.x,t.z)+.02,t.z); MARK.userData.t=1; MARK.visible=true;
  const dd=Math.hypot(t.x-me.x,t.z-me.z);
  flyTo(t.x,t.z,yawTo(me.x,me.z,t.x,t.z),0,clamp(dd/3.2,.6,3.2));
}
/* places: one tap to go there */
const PLACES=[
  {n:'Entrance', go:()=>goStop(0)},
  {n:'Garden', go:()=>goStop(1)},
  {n:'Hammock', go:()=>lieDown(HAMS[0])},
  {n:'Kabana', go:()=>goStop(3)},
  {n:'Take a seat', go:()=>sitDown()},
  {n:'Gallery', go:()=>goStop(4)},
  {n:'Back yard', go:()=>goStop(5)},
  {n:'Mangroves', go:()=>goStop(6)},
  {n:'Lagoon', go:()=>goStop(7)},
];
function goStop(i){ if(lie) getUp(); seated=false; closePanel(); closeList(); endTour(); const v=viewOf(STOPS[i]); flyTo(v[0],v[1],v[2],v[3],2.2); }
function sitDown(){ if(lie) getUp(); closePanel(); closeList(); endTour(); seated=true; const sx=.55, sz=-2.02; flyTo(sx,sz,yawTo(sx,sz,2.4,-2.6),-.3,2.0); }
function buildPlaces(){
  $('#places').innerHTML = PLACES.map((p,i)=>`<button data-i="${i}">${p.n}</button>`).join('');
  $('#places').querySelectorAll('button').forEach(b=>b.onclick=()=>{ PLACES[+b.dataset.i].go(); $('#places').querySelectorAll('button').forEach(x=>x.removeAttribute('aria-current')); b.setAttribute('aria-current','true'); });
}

/* ================= UI ================= */
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtPrice = p => p.price==null ? 'On request' : `${p.currency} ${Number(p.price).toLocaleString('en-US')}`;
const ui = { tour:-1 };
function showTour(i){
  if(lie) getUp(); seated=false; $('#places').hidden=true;
  ui.tour=i; const s=STOPS[i]; $('#tourcard').hidden=false; $('#tTour').setAttribute('aria-pressed','true');
  $('#tStep').textContent=`Stop ${i+1} of ${STOPS.length}`; $('#tTitle').textContent=s.t; $('#tText').textContent=s.d;
  $('#tPrev').disabled = i===0; $('#tNext').textContent = i===STOPS.length-1 ? 'Back to the start' : 'Next stop';
  const v=viewOf(s); flyTo(v[0],v[1],v[2],v[3]);
}
function endTour(){ if(started && ui.tour>=0) $('#places').hidden=false; ui.tour=-1; $('#tourcard').hidden=true; $('#tTour').setAttribute('aria-pressed','false'); }
$('#tNext').onclick=()=>showTour((ui.tour+1)%STOPS.length);
$('#tPrev').onclick=()=>{ if(ui.tour>0) showTour(ui.tour-1); };
$('#tEnd').onclick=endTour;
$('#tTour').onclick=()=> ui.tour<0 ? showTour(0) : endTour();
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>setTime(b.dataset.t));

let current=null;
function openPanel(p){
  current=p; closeList();
  $('#pImg').src=artUrl(p); $('#pImg').alt='Placeholder for '+p.title; $('#pTitle').textContent=p.title; $('#pMed').textContent=p.medium;
  $('#pSize').textContent=p.size; $('#pPrice').textContent=fmtPrice(p); const st=$('#pStat'); st.textContent=p.status; st.classList.toggle('sold',p.status!=='Available');
  $('#pAbout').textContent=p.about; $('#pAbout').hidden=!p.about; setCall($('#pCall'),p);
  const pn=$('#panel'); pn.classList.remove('reveal'); void pn.offsetWidth; pn.classList.add('reveal');
  $('#pNote').hidden=true; setEnq($('#pEnq'),$('#pNote'),p); $('#pPh').hidden=!!p.image; $('#panel').classList.add('open'); $('#panel').setAttribute('aria-hidden','false');
  PICK.forEach(m=>m.material.emissiveIntensity = m.userData.p===p ? .12 : 0);
}
function closePanel(){ current=null; $('#panel').classList.remove('open'); $('#panel').setAttribute('aria-hidden','true'); PICK.forEach(m=>m.material.emissiveIntensity=0); }
$('#pClose').onclick=closePanel;
function enquiryHref(p,similar){
  const link=location.origin+location.pathname+'#art-'+p.id, msg = similar ? `Hi, I saw "${p.title}" at Thushara Art Gallery. Do you have similar work, or take commissions? ${link}` : `Hi, I'm interested in the painting "${p.title}" at Thushara Art Gallery. ${link}`;
  const wa=String(SITE.artist_whatsapp||'').replace(/\D/g,''); if(wa) return 'https://wa.me/'+wa+'?text='+encodeURIComponent(msg);
  if(SITE.artist_email) return 'mailto:'+SITE.artist_email+'?subject='+encodeURIComponent('Painting: '+p.title)+'&body='+encodeURIComponent(msg);
  return ''; }
const telOf = v => String(v||'').replace(/[^\d+]/g,'');
function setCall(a,p){ const t=telOf(SITE.artist_phone); a.hidden = !t || p.status==='Sold'; if(t) a.href='tel:'+t; a.title=SITE.artist_phone||''; }
function setEnq(a,note,p){
  a.onclick=null; a.removeAttribute('aria-disabled');
  if(p.status==='Sold'){ a.removeAttribute('href'); a.textContent='Sold'; a.setAttribute('aria-disabled','true'); a.onclick=e=>e.preventDefault(); return; }
  a.textContent = p.status==='Reserved' ? 'Ask about it' : SITE.artist_whatsapp ? 'Message on WhatsApp' : 'Enquire to buy';
  const href=enquiryHref(p);
  if(href) a.href=href; else { a.removeAttribute('href'); a.onclick=e=>{ e.preventDefault(); note.textContent='The artist’s contact details will be added here soon.'; note.hidden=false; }; }
}
$('#pPage').onclick=()=>{ if(current) location.hash='art-'+current.id; };
$('#pGo').onclick=()=>{ if(current) walkTo(current); };
const narrow = () => innerWidth<=700;
function walkTo(p,dur=2.0,done){
  if(!p.front) return;
  if(lie) getUp(); seated=false;
  const wp=new V3(), wn=new V3(); p.front.getWorldPosition(wp); p.front.getWorldDirection(wn); wn.y=0; wn.normalize();
  // on a phone the details sheet covers the lower part of the screen, so stand back a little and keep the painting high in view
  const dist = Math.max(1.6, p.h*2.0) * (narrow()?1.35:1);
  const t={x:wp.x+wn.x*dist, z:wp.z+wn.z*dist}; collide(t);
  let pitch=Math.atan2(wp.y-(floorY(t.x,t.z)+EYE), Math.hypot(wp.x-t.x,wp.z-t.z)); if(narrow()) pitch-=.38;
  endTour(); flyTo(t.x,t.z,yawTo(t.x,t.z,wp.x,wp.z),pitch,dur,done);
}
function focusPainting(p){ closePanel(); PICK.forEach(m=>m.material.emissiveIntensity = m.userData.p===p ? .14 : 0); walkTo(p,RM.matches?.01:1.25,()=>openPanel(p)); }
function openList(){ closePanel(); $('#list').classList.add('open'); }
function closeList(){ $('#list').classList.remove('open'); }
$('#tList').onclick=()=> $('#list').classList.contains('open') ? closeList() : openList();
$('#lClose').onclick=closeList;
function fillList(){ $('#plist').innerHTML = FEATURED.map(p=>`<li><button data-id="${esc(p.id)}"><i style="background-image:url(${artUrl(p)})"></i><div>${esc(p.title)}<span>${esc(p.size)} · ${esc(fmtPrice(p))}</span></div></button></li>`).join('');
  $('#plist').querySelectorAll('button').forEach(b=>b.onclick=()=>{ const p=ART.find(q=>q.id===b.dataset.id); closeList(); walkTo(p,1.8,()=>openPanel(p)); }); }
function setMap(on){ $('#mapcard').hidden=!on; $('#tMap').setAttribute('aria-pressed',String(on)); try{ localStorage.setItem('cc-map',on?'1':'0'); }catch(e){} if(on) drawMap(); }
$('#tMap').onclick=()=>setMap($('#mapcard').hidden);
$('#mapX').onclick=()=>setMap(false);

/* minimap */
const mapC=$('#map'), mg=mapC.getContext('2d'); let mapBg=null;
function drawMapBg(){ const W=mapC.width, H=mapC.height, k=W/430;
  mapBg=cnv(W,H,(g)=>{
    g.scale(k,k);
    const rr2=(x,y,w,h,r)=>{ g.beginPath(); g.roundRect ? g.roundRect(x,y,w,h,r) : g.rect(x,y,w,h); };
    const speck=(x,y,w,h,cols,n,s)=>{ for(let i=0;i<n;i++){ g.fillStyle=cols[i%cols.length]; g.globalAlpha=.35; g.beginPath(); g.arc(x+Math.random()*w,y+Math.random()*h,s*(.5+Math.random()),0,7); g.fill(); } g.globalAlpha=1; };
    // red earth (back and middle)
    g.fillStyle='#c98e6a'; g.fillRect(0,0,430,706); speck(0,0,430,706,['#d9a07c','#b97a58','#d6a787'],420,5);
    // open yard: soft grass patches and the brick-edged bed
    g.fillStyle='rgba(126,160,86,.55)'; for(const [x,y,r] of [[110,150,60],[180,260,48],[80,300,44],[150,90,40]]){ g.beginPath(); g.ellipse(x,y,r,r*.7,0,0,7); g.fill(); }
    g.strokeStyle='#a5502f'; g.lineWidth=5; g.strokeRect(110,170,105,85); speck(114,174,97,77,['#5d8f35','#7fae3c'],30,5);
    // grass lane, garden, low ground, shed
    g.fillStyle='#8fb766'; g.fillRect(0,706,430,394); speck(0,706,430,394,['#a6c97a','#7aa552'],260,5);
    g.setLineDash([14,12]); g.strokeStyle='#e8d7a6'; g.lineWidth=9; g.lineCap='round'; g.beginPath(); g.moveTo(90,1095); g.bezierCurveTo(92,950,86,800,120,700); g.bezierCurveTo(140,640,140,560,150,460); g.stroke(); g.setLineDash([]);
    g.fillStyle='#a3c879'; g.fillRect(180,706,250,154);
    g.fillStyle='#6e4a33'; g.beginPath(); g.ellipse(360,805,62,45,0,0,7); g.fill(); g.strokeStyle='#b5653f'; g.lineWidth=5; g.stroke();
    for(let i=0;i<46;i++){ const a=Math.random()*6.28, d=Math.random()*52; g.fillStyle=['#e2453a','#f2b134','#ef6fa5','#ffffff'][i%4]; g.beginPath(); g.arc(360+Math.cos(a)*d,805+Math.sin(a)*d*.72,4.5,0,7); g.fill(); }
    for(let x=200;x<420;x+=30){ g.fillStyle='#8a8a86'; g.beginPath(); g.arc(x,722,7,0,7); g.fill(); g.fillStyle='#4e8a2e'; g.beginPath(); g.arc(x,719,6,0,7); g.fill(); }
    g.fillStyle='#b3b47f'; g.fillRect(180,860,250,130); speck(180,860,250,130,['#9a9a6a','#c2c08d'],60,6);
    g.fillStyle='#3e403a'; g.fillRect(180,1030,250,70); g.strokeStyle='rgba(255,255,255,.08)'; g.lineWidth=3; for(let x=180;x<440;x+=16){ g.beginPath(); g.moveTo(x,1030); g.lineTo(x-40,1100); g.stroke(); }
    // banana plants down the lane
    for(let y=730;y<1090;y+=46){ g.fillStyle='#5c9a34'; for(let i=0;i<5;i++){ const a=i*1.26; g.beginPath(); g.ellipse(12+Math.cos(a)*9,y+Math.sin(a)*9,11,4,a,0,7); g.fill(); } }
    // buildings with soft shadows
    const bld=(x,y,w,hh,fill,edge)=>{ g.fillStyle='rgba(0,0,0,.22)'; rr2(x+8,y+9,w,hh,6); g.fill(); g.fillStyle=fill; rr2(x,y,w,hh,6); g.fill(); g.strokeStyle=edge; g.lineWidth=4; g.stroke(); };
    bld(290,40,120,100,'#c9c5bc','#a9a49a'); bld(290,220,120,100,'#f4f1ea','#d4cfc5');
    g.fillStyle='#2b2b2b'; g.fillRect(286,233,6,58); g.fillRect(286,62,6,20);
    // kabana roof: two metal halves, ridge, corrugation
    g.fillStyle='rgba(0,0,0,.25)'; rr2(190,374,238,316,8); g.fill();
    g.fillStyle='#cfd3d5'; rr2(182,366,125,316,8); g.fill(); g.fillStyle='#b5babd'; rr2(307,366,125,316,8); g.fill();
    g.strokeStyle='rgba(255,255,255,.35)'; g.lineWidth=2; for(let y=376;y<680;y+=10){ g.beginPath(); g.moveTo(186,y); g.lineTo(428,y); g.stroke(); }
    g.strokeStyle='#8a5a3a'; g.lineWidth=6; g.beginPath(); g.moveTo(307,366); g.lineTo(307,682); g.stroke();
    // right wall with creepers and the planting strip
    g.fillStyle='#8f8a80'; g.fillRect(424,0,6,1100); for(let y=10;y<1100;y+=13){ if(Math.random()<.75){ g.fillStyle=['#6aa632','#86bb3c','#4f8f2a'][y%3]; g.beginPath(); g.arc(421+Math.random()*4,y,4+Math.random()*3,0,7); g.fill(); } }
    // trees: round canopies with a lit edge
    const tree=(x,y,r,c1,c2)=>{ g.fillStyle='rgba(0,0,0,.25)'; g.beginPath(); g.arc(x+r*.18,y+r*.22,r,0,7); g.fill(); const gr=g.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r); gr.addColorStop(0,c1); gr.addColorStop(1,c2); g.fillStyle=gr; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); };
    for(const [x,y,r] of [[17,70,40],[13,178,36],[17,286,38]]) tree(x,y,r,'#9cc75e','#4d7d2c');
    for(const [x,y] of [[18,380],[21,412]]) tree(x,y,22,'#5f8f45','#2f5a24');
    // hammocks between the two big trees, then the trees over them
    for(const x of [79,8]){ const gr=g.createLinearGradient(x-7,0,x+7,0); ['#d9412b','#f2b134','#2a7f8f','#f6efe2','#7a3d8c'].forEach((c,i,a)=>gr.addColorStop(i/(a.length-1),c)); g.fillStyle=gr; rr2(x-7,510,14,52,7); g.fill(); }
    for(const [x,y] of [[39,485],[39,585]]) tree(x,y,46,'#86b44f','#36652a');
    // labels
    const label=(t,x,y,col='#1d2a22')=>{ g.font='400 34px "Young Serif", Georgia, serif'; g.textAlign='center'; g.textBaseline='middle'; g.lineWidth=7; g.strokeStyle='rgba(255,255,255,.75)'; g.strokeText(t,x,y); g.fillStyle=col; g.fillText(t,x,y); };
    label('Kabana',307,560); label('Gallery',350,420); label('Kitchen',350,270); label('Store',350,90); label('Garden',282,770); label('Shed',305,1066,'#f4f1ea');
    g.save(); g.translate(48,880); g.rotate(-Math.PI/2); label('Lane',0,0); g.restore();
    // the way to the lagoon at the back
    g.fillStyle='rgba(47,96,98,.95)'; rr2(170,6,130,40,20); g.fill(); g.font='600 26px Figtree, sans-serif'; g.fillStyle='#eaf6f3'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('Lagoon ↑',235,27);
    g.strokeStyle='rgba(255,255,255,.55)'; g.lineWidth=4; rr2(2,2,426,1096,18); g.stroke();
  }); }
function drawMap(){ if($('#mapcard').hidden || !mapBg) return; const W=mapC.width, H=mapC.height, k=W/430; mg.clearRect(0,0,W,H);
  mg.save(); mg.beginPath(); mg.roundRect ? mg.roundRect(0,0,W,H,18*k) : mg.rect(0,0,W,H); mg.clip(); mg.drawImage(mapBg,0,0); mg.restore();
  const px=(me.x+10.75)/S*k, py=(me.z+27.5)/S*k; const cx=clamp(px,10,W-10), cy=clamp(py,10,H-10);
  const a=Math.atan2(-Math.cos(me.yaw), -Math.sin(me.yaw)), R=70*k;
  const gr=mg.createRadialGradient(cx,cy,0,cx,cy,R); gr.addColorStop(0,'rgba(255,122,77,.55)'); gr.addColorStop(1,'rgba(255,122,77,0)');
  mg.fillStyle=gr; mg.beginPath(); mg.moveTo(cx,cy); mg.arc(cx,cy,R,a-.6,a+.6); mg.closePath(); mg.fill();
  mg.fillStyle='rgba(0,0,0,.3)'; mg.beginPath(); mg.arc(cx+1.5,cy+2,11*k+2,0,7); mg.fill();
  mg.fillStyle='#ff7a4d'; mg.strokeStyle='#fff'; mg.lineWidth=3; mg.beginPath(); mg.arc(cx,cy,11*k+2,0,7); mg.fill(); mg.stroke(); }
mapC.addEventListener('click',e=>{ const r=mapC.getBoundingClientRect(); const px=(e.clientX-r.left)/r.width*430, py=(e.clientY-r.top)/r.height*1100; const t={x:PX(px),z:PZ(py)}; collide(t); if(lie) getUp(); endTour(); flyTo(t.x,t.z,me.yaw,0,1.4); });

/* ================= GALLERY PAGES ================= */
const FILTERS=[['all','All'],['available','Available'],['kabana','In the kabana'],['sold','Sold']];
let gFilter='all', gSort='featured', gQuery='';
function gMatch(p,f){ return f==='all' || (f==='available'&&p.status==='Available') || (f==='sold'&&p.status==='Sold') || (f==='kabana'&&!!p.slot); }
function cardTags(p){ return `<span class="tag${p.status==='Sold'?' sold':p.status==='Reserved'?' res':''}">${esc(p.status)}</span>${p.slot?'<span class="tag kab">In the kabana</span>':''}`; }
function renderGallery(){
  const av=ART.filter(p=>p.status==='Available').length;
  $('#gstats').innerHTML=`<li><b>${ART.length}</b><span>paintings</span></li><li><b>${av}</b><span>available</span></li><li><b>${FEATURED.length}</b><span>in the kabana</span></li>`;
  if(!$('#ghangs').children.length) $('#ghangs').innerHTML=[FEATURED[1],FEATURED[2],FEATURED[7]].filter(Boolean).map(p=>`<a href="#art-${esc(p.id)}" aria-label="${esc(p.title)}"><img src="${artUrl(p)}" alt="" width="${Math.round(p.w*100)}" height="${Math.round(p.h*100)}"></a>`).join('');
  $('#gchips').innerHTML=FILTERS.map(([k,l])=>`<button class="chip" data-f="${k}" aria-pressed="${k===gFilter}">${l}<small>${ART.filter(p=>gMatch(p,k)).length}</small></button>`).join('');
  $('#gchips').querySelectorAll('button').forEach(b=>b.onclick=()=>{ gFilter=b.dataset.f; renderGallery(); });
  let list=ART.filter(p=>gMatch(p,gFilter) && (!gQuery || (p.title+' '+p.about+' '+p.medium).toLowerCase().includes(gQuery)));
  if(gSort==='featured') list.sort((a,b)=>(a.slot?0:1)-(b.slot?0:1) || (a.slot||0)-(b.slot||0));
  else if(gSort==='az') list.sort((a,b)=>a.title.localeCompare(b.title));
  else list.sort((a,b)=>(a.price==null)-(b.price==null) || (a.price||0)-(b.price||0) || a.title.localeCompare(b.title));
  $('#gNote').textContent = ART.some(p=>!p.image) ? 'Paintings without a photo yet are shown with a placeholder picture.' : '';
  $('#ggrid').innerHTML = list.length ? list.map(p=>`<a class="card" href="#art-${esc(p.id)}"><span class="mat"><img src="${artUrl(p)}" alt="" loading="lazy" width="${Math.round(p.w*100)}" height="${Math.round(p.h*100)}"></span><span class="ct">${esc(p.title)}</span><span class="cm">${esc(p.size)} · ${esc(fmtPrice(p))}</span><span class="tags">${cardTags(p)}</span></a>`).join('')
    : `<p class="gempty">No paintings match that. <button class="chip" id="gclear">Show all</button></p>`;
  const c=$('#gclear'); if(c) c.onclick=()=>{ gFilter='all'; gQuery=''; $('#gq').value=''; renderGallery(); };
}
$('#gq').addEventListener('input',e=>{ gQuery=e.target.value.trim().toLowerCase(); renderGallery(); });
$('#gsort').addEventListener('change',e=>{ gSort=e.target.value; renderGallery(); });
let dCur=null;
function renderDetail(id){
  const i=ART.findIndex(p=>p.id===id), p=ART[i]; dCur=p;
  $('#dImg').src=artUrl(p); $('#dImg').alt='Placeholder image for '+p.title; $('#dTitle').textContent=p.title; $('#dMed').textContent=p.medium;
  $('#dSize').textContent=p.size; $('#dPrice').textContent=fmtPrice(p); $('#dStat').innerHTML=cardTags(p).replace('<span class="tag kab">In the kabana</span>','');
  $('#dWhere').textContent = p.slot ? 'On show in the kabana at Crab Cove' : 'Gallery collection';
  $('#dAbout').textContent=p.about; $('#dAboutBox').hidden=!p.about; $('#dSee').hidden=!p.slot; $('#dNote').hidden=true;
  setEnq($('#dEnq'),$('#dNote'),p); setCall($('#dCall'),p); $('#dPh').hidden=!!p.image;
  $('#dBuyLine').textContent = p.status==='Sold' ? 'This painting has found a home. Ask the artist about similar work or a commission.' : p.status==='Reserved' ? 'This painting is reserved for now. Contact the artist if you would like to be next in line.' : 'Every painting is an original. Call or message the artist to buy it and arrange payment and delivery.';
  if(p.status==='Sold'){ const e=$('#dEnq'), href=enquiryHref(p,true); if(href){ e.removeAttribute('aria-disabled'); e.onclick=null; e.href=href; e.textContent='Ask about similar work'; } }
  const pr=ART[(i-1+ART.length)%ART.length], nx=ART[(i+1)%ART.length];
  $('#dPrev').href='#art-'+pr.id; $('#dPrev').innerHTML=`← <span>Previous</span> ${esc(pr.title)}`;
  $('#dNext').href='#art-'+nx.id; $('#dNext').innerHTML=`${esc(nx.title)} <span>Next</span> →`;
  document.title = p.title+' · Thushara Art Gallery';
}
$('#dSee').onclick=()=>{ if(dCur && dCur.slot){ pendingWalk=dCur; location.hash='walk'; } };
$('#dCopy').onclick=async()=>{ const n=$('#dNote'); try{ await navigator.clipboard.writeText(location.href); n.textContent='Link copied.'; }catch(e){ n.textContent='Copy this link: '+location.href; } n.hidden=false; };

/* ================= MENU PAGE ================= */
const DISH_COLS=[['#c7522a','#e9a03b','#7a9a3a'],['#b83a1e','#f0c05a','#3e7b3a'],['#d98a2b','#f3dcae','#5a8f3a'],['#8a3a1a','#d9733a','#f3d08a'],['#e8c46a','#c0392b','#4f8a3a']];
const DPH={};
function dishPh(d){
  const key=d.name+'|'+d._cat; if(DPH[key]) return DPH[key];
  let sd=hashStr(key); const rnd=()=>(sd=(sd*16807)%2147483647,(sd-1)/2147483646); const c=DISH_COLS[sd%DISH_COLS.length];
  let blobs=''; for(let i=0;i<7;i++){ const a=rnd()*6.28, r=rnd()*60; blobs+=`<ellipse cx="${200+Math.cos(a)*r}" cy="${150+Math.sin(a)*r*.8}" rx="${28+rnd()*30}" ry="${20+rnd()*22}" fill="${c[i%3]}" opacity=".92" transform="rotate(${rnd()*180|0} ${200+Math.cos(a)*r} ${150+Math.sin(a)*r*.8})"/>`; }
  let herbs=''; for(let i=0;i<9;i++){ const a=rnd()*6.28, r=rnd()*70; herbs+=`<ellipse cx="${200+Math.cos(a)*r}" cy="${150+Math.sin(a)*r*.8}" rx="6" ry="3" fill="#3f7a2e" transform="rotate(${rnd()*180|0} ${200+Math.cos(a)*r} ${150+Math.sin(a)*r*.8})"/>`; }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#5b3a26"/><rect width="400" height="300" fill="#3d2618" opacity=".25"/><circle cx="206" cy="158" r="122" fill="#000" opacity=".25"/><circle cx="200" cy="150" r="122" fill="#f4f1ea"/><circle cx="200" cy="150" r="96" fill="#fbf9f5"/>${blobs}${herbs}<text x="388" y="290" text-anchor="end" font-family="sans-serif" font-size="14" fill="#fff" opacity=".75">Photo coming soon</text></svg>`;
  return DPH[key]='data:image/svg+xml,'+encodeURIComponent(svg);
}
const dishImg = d => d.image ? imgURL(d.image) : dishPh(d);
const dishPrice = d => (d.price===''||d.price==null||isNaN(Number(d.price))) ? '' : `${SITE.currency||'LKR'} ${Number(d.price).toLocaleString('en-US')}`;
const tagClass = t => ({Spicy:'spicy',Vegetarian:'',Popular:'pop',"Chef's special":'pop',New:'kab'})[t] ?? '';
function dishTags(d){ return (d.available===false?'<span class="tag sold">Not available today</span>':'')+(Array.isArray(d.tags)?d.tags:[]).map(t=>`<span class="tag ${tagClass(t)}">${esc(t)}</span>`).join(''); }
let mVeg=false, DISHES=[];
function waLink(num,msg){ const n=String(num||'').replace(/\D/g,''); return n ? 'https://wa.me/'+n+(msg?'?text='+encodeURIComponent(msg):'') : ''; }
function renderMenu(){
  const cats=(MENU.categories||[]).filter(c=>c&&c.name);
  DISHES=[]; cats.forEach((c,ci)=>(c.dishes||[]).forEach(d=>{ if(d&&d.name){ d._cat=c.name; d._ci=ci; DISHES.push(d); } }));
  $('#mLead').textContent = SITE.menu_intro || 'Fresh seafood and Sri Lankan favourites, served under the kabana.';
  const book=waLink(SITE.whatsapp,'Hi Crab Cove, I would like to reserve a table.') || (SITE.phone?'tel:'+String(SITE.phone).replace(/[^\d+]/g,''):'');
  $('#mActions').innerHTML = (book?`<a class="gbtn pri" href="${esc(book)}" target="_blank" rel="noopener">Reserve a table</a>`:'') + (SITE.map_url?`<a class="gbtn ghost" href="${esc(SITE.map_url)}" target="_blank" rel="noopener">Find us</a>`:'') + `<a class="gbtn ghost" href="#walk">Walk through</a>`;
  const picks=DISHES.filter(d=>Array.isArray(d.tags)&&d.tags.includes('Popular')).concat(DISHES).filter((d,i,a)=>a.indexOf(d)===i).slice(0,3);
  $('#mPlates').innerHTML = picks.map(d=>`<img src="${esc(dishImg(d))}" alt=""${d.image?'':' class="ph"'}>`).join('');
  const show=d=> !mVeg || (Array.isArray(d.tags)&&d.tags.includes('Vegetarian'));
  $('#mCats').innerHTML = cats.map((c,ci)=>`<a href="#menu" data-c="${ci}">${esc(c.name)}</a>`).join('');
  $('#mList').innerHTML = cats.map((c,ci)=>{ const ds=(c.dishes||[]).filter(d=>d&&d.name&&show(d)); if(!ds.length) return '';
    return `<section class="msec" id="msec-${ci}"><h2>${esc(c.name)}</h2>${c.note?`<p class="mnote">${esc(c.note)}</p>`:''}<div class="dishes">${ds.map(d=>`<button class="dcard${d.available===false?' out':''}" data-i="${DISHES.indexOf(d)}"><img src="${esc(dishImg(d))}" alt="" loading="lazy"><span><span class="dtop"><span class="dname">${esc(d.name)}</span><span class="dprice">${esc(dishPrice(d))}</span></span>${d.description?`<span class="ddesc">${esc(d.description)}</span>`:''}<span class="tags">${dishTags(d)}</span></span></button>`).join('')}</div></section>`; }).join('') || '<p class="gempty">No dishes match that.</p>';
  $('#mCats').querySelectorAll('a').forEach(a=>a.onclick=e=>{ e.preventDefault(); const t=$('#msec-'+a.dataset.c); if(t) t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); });
  $('#mList').querySelectorAll('.dcard').forEach(b=>b.onclick=()=>openDish(DISHES[+b.dataset.i]));
  const V=[];
  if(SITE.hours) V.push(['Opening hours',esc(SITE.hours)]);
  if(SITE.address) V.push(['Where',esc(SITE.address)+(SITE.map_url?`\n<a href="${esc(SITE.map_url)}" target="_blank" rel="noopener">Open in maps</a>`:'')]);
  const ct=[SITE.phone?`Phone: <a href="tel:${esc(String(SITE.phone).replace(/[^\d+]/g,''))}">${esc(SITE.phone)}</a>`:'', SITE.whatsapp?`<a href="${esc(waLink(SITE.whatsapp))}" target="_blank" rel="noopener">WhatsApp us</a>`:'', SITE.instagram?`<a href="${esc(SITE.instagram)}" target="_blank" rel="noopener">Instagram</a>`:''].filter(Boolean).join('\n');
  if(ct) V.push(['Contact',ct]);
  V.push(['Art on the walls','The paintings in the kabana are by Thushara.\n<a href="#gallery">See the full collection</a>']);
  $('#mVisit').innerHTML = V.map(([t,b])=>`<div><h3>${t}</h3><p>${b}</p></div>`).join('');
  $('#mNote').textContent = MENU.sample ? 'Sample dishes and placeholder pictures. The real menu is coming.' : (DISHES.some(d=>!d.image) ? 'Dishes without a photo yet are shown with a placeholder picture.' : '');
  spyCats();
}
$('#mVeg').onclick=()=>{ mVeg=!mVeg; $('#mVeg').setAttribute('aria-pressed',String(mVeg)); renderMenu(); };
function spyCats(){ const v=$('#mview'), secs=[...v.querySelectorAll('.msec')]; let cur=secs[0]; for(const s of secs) if(s.getBoundingClientRect().top<140) cur=s;
  v.querySelectorAll('.mcats a').forEach(a=>a.setAttribute('aria-current', String(!!cur && 'msec-'+a.dataset.c===cur.id))); }
$('#mview').addEventListener('scroll',()=>{ if(!spyCats.q){ spyCats.q=requestAnimationFrame(()=>{ spyCats.q=0; spyCats(); }); } },{passive:true});
function openDish(d){
  const dlg=$('#dish'); $('#dishImg').src=dishImg(d); $('#dishImg').alt=d.image?d.name:''; $('#dishName').textContent=d.name; $('#dishPrice').textContent=dishPrice(d);
  $('#dishDesc').textContent=d.description||''; $('#dishTags').innerHTML=dishTags(d); $('#dishPh').hidden=!!d.image;
  if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
}
$('#dishClose').onclick=()=>$('#dish').close();
$('#dish').addEventListener('click',e=>{ if(e.target===$('#dish')) $('#dish').close(); });

/* ================= ROUTES ================= */
function showView(v){ VIEW=v; $('#gview').hidden=v!=='gallery'; $('#aview').hidden=v!=='art'; $('#mview').hidden=v!=='menu'; if(v!=='menu' && $('#dish').open) $('#dish').close(); if(v!=='walk'){ for(const k in keys) keys[k]=false; $('#tip').hidden=true; document.body.style.overflow=''; } else document.title='Crab Cove · Restaurant and Thushara Art Gallery'; }
let lastArtImg=null;
document.addEventListener('click',e=>{ const a=e.target.closest && e.target.closest('a[href^="#art-"]'); lastArtImg = a ? a.querySelector('img') : null; },true);
const RM = matchMedia('(prefers-reduced-motion: reduce)');
function playEnter(morph){ const v=$('#aview'); v.classList.remove('enter','nomorph'); void v.offsetWidth; v.classList.add('enter'); if(!morph) v.classList.add('nomorph'); clearTimeout(playEnter.t); playEnter.t=setTimeout(()=>v.classList.remove('enter','nomorph'),1200); }
function decoded(img){ return Promise.race([img.decode ? img.decode().catch(()=>{}) : Promise.resolve(), sleep(400)]); }
function flip(fr,toEl,dur,src){
  const tr=toEl.getBoundingClientRect(); if(!tr.width||!fr.width) return;
  const o=document.createElement('img'); o.src=src||toEl.currentSrc||toEl.src; o.className='flipimg'; o.alt='';
  Object.assign(o.style,{left:tr.left+'px',top:tr.top+'px',width:tr.width+'px',height:tr.height+'px'});
  document.body.appendChild(o); toEl.style.opacity='0';
  const sx=fr.width/tr.width, sy=fr.height/tr.height, dx=fr.left-tr.left, dy=fr.top-tr.top;
  const an=o.animate([{transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`},{transform:'none'}],{duration:dur,easing:'cubic-bezier(.2,.8,.2,1)'});
  const end=()=>{ toEl.style.opacity=''; o.remove(); }; an.onfinish=end; an.oncancel=end; setTimeout(end,dur+400);
}
function gridImg(id){ return $('#ggrid').querySelector(`a[href="#art-${CSS.escape(id)}"] img`); }
async function route(){
  const h=location.hash.slice(1);
  const toArt = h.startsWith('art-') && ART.some(p=>p.id===h.slice(4));
  const motion = !RM.matches;
  // gallery -> painting: the clicked picture zooms from the grid into place, the page fades in behind it
  if(toArt && VIEW==='gallery'){
    const id=h.slice(4), from=(lastArtImg && $('#gview').contains(lastArtImg)) ? lastArtImg : gridImg(id);
    const fr = from ? from.getBoundingClientRect() : null, ok = fr && fr.width>0 && fr.bottom>0 && fr.top<innerHeight;
    route.gs=$('#gview').scrollTop; lastArtImg=null;
    showView('art'); renderDetail(id); $('#aview').scrollTop=0; route.last=h;
    const gv=$('#gview'); gv.hidden=false; gv.style.zIndex=19;
    $('#aview').animate([{opacity:0},{opacity:1}],{duration:motion?300:180,easing:'ease-out'}).onfinish=()=>{ gv.hidden=true; gv.style.zIndex=''; };
    playEnter(!(ok&&motion));
    if(ok && motion){ await decoded($('#dImg')); flip(fr,$('#dImg'),560); }
    return;
  }
  // painting -> gallery: the picture shrinks back into its spot in the grid
  if(h==='gallery' && VIEW==='art' && dCur){
    const id=dCur.id, dImg=$('#dImg'), fr=dImg.getBoundingClientRect(), src=dImg.currentSrc||dImg.src;
    showView('gallery'); renderGallery(); route.last=h; document.title='Thushara Art Gallery';
    const gv=$('#gview'); gv.scrollTop=route.gs||0; const to=gridImg(id);
    if(to){ const r=to.getBoundingClientRect(); if(r.bottom<60||r.top>innerHeight) to.scrollIntoView({block:'center'}); }
    const av=$('#aview'); av.hidden=false; av.style.zIndex=21;
    av.animate([{opacity:1},{opacity:0}],{duration:motion?220:160,easing:'ease-in'}).onfinish=()=>{ av.hidden=true; av.style.zIndex=''; };
    if(to && motion) flip(fr,to,480,src);
    return;
  }
  // painting -> next or previous painting
  if(toArt && VIEW==='art'){ const id=h.slice(4); renderDetail(id); $('#aview').scrollTop=0; route.last=h; playEnter(false); return; }
  if(h==='gallery'){ const first=VIEW!=='gallery'; showView('gallery'); renderGallery(); if(first && h!==route.last) $('#gview').scrollTop=route.gs||0; route.last=h; document.title='Thushara Art Gallery'; return; }
  if(h==='menu'){ const first=VIEW!=='menu'; showView('menu'); renderMenu(); if(first) $('#mview').scrollTop=0; route.last=h; document.title='Menu · Crab Cove'; return; }
  if(toArt){ if(VIEW==='gallery') route.gs=$('#gview').scrollTop; showView('art'); renderDetail(h.slice(4)); $('#aview').scrollTop=0; route.last=h; if(!RM.matches) playEnter(false); return; }
  route.last=h; showView('walk');
  await ensure3D(); if(VIEW!=='walk') return;
  if(pendingWalk){ const p=pendingWalk; pendingWalk=null; if(!started) begin(false); walkTo(p); setTimeout(()=>openPanel(p),2100); }
  else if(!started) $('#intro').hidden=false;
}
addEventListener('hashchange',route);

/* ================= INPUT ================= */
addEventListener('keydown',e=>{
  if(VIEW==='art'){ if(e.key==='ArrowLeft') location.hash=$('#dPrev').getAttribute('href').slice(1); if(e.key==='ArrowRight') location.hash=$('#dNext').getAttribute('href').slice(1); if(e.key==='Escape') location.hash='gallery'; return; }
  if(VIEW!=='walk') return;
  if(e.key==='Escape'){ closePanel(); closeList(); }
  if(!started || e.target.matches('input,select,textarea')) return; keys[e.code]=true; if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup',e=>{ keys[e.code]=false; });
addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; });
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitAt(cx,cy){ ndc.set(cx/innerWidth*2-1, -(cy/innerHeight)*2+1); ray.setFromCamera(ndc,camera); const h=ray.intersectObjects(PICK.concat(HAM_PICK,MENU_PICK),false)[0];
  if(!h || h.distance>14) return null; const u=h.object.userData; if(u.h && lie && lie.h===u.h) return null; return u.p ? {p:u.p} : u.menu ? {menu:true} : {h:u.h}; }
canvas.addEventListener('pointerdown',e=>{
  if(!started) return; canvas.focus({preventScroll:true});
  if(e.pointerType==='touch' && !joy && e.clientX<innerWidth*.45 && e.clientY>innerHeight*.4){ joy={id:e.pointerId,x0:e.clientX,y0:e.clientY,dx:0,dy:0,max:0,t0:performance.now()}; const j=$('#joy'); j.style.left=e.clientX+'px'; j.style.top=e.clientY+'px'; j.hidden=false; j.firstChild.style.transform=''; canvas.setPointerCapture(e.pointerId); return; }
  if(!look){ look={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false,touch:e.pointerType==='touch'}; canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging'); }
});
canvas.addEventListener('pointermove',e=>{
  if(joy && e.pointerId===joy.id){ let dx=e.clientX-joy.x0, dy=e.clientY-joy.y0; const l=Math.hypot(dx,dy); if(l>48){ dx*=48/l; dy*=48/l; } joy.dx=dx/48; joy.dy=dy/48; joy.max=Math.max(joy.max,Math.hypot(dx,dy)); $('#joy').firstChild.style.transform=`translate(${dx}px,${dy}px)`; return; }
  if(look && e.pointerId===look.id){ const s=look.touch?.0065:.0042; me.yaw-=(e.clientX-look.x)*s; me.pitch=clamp(me.pitch-(e.clientY-look.y)*s,-1.2,1.3); look.x=e.clientX; look.y=e.clientY; if(Math.hypot(e.clientX-look.sx,e.clientY-look.sy)>6){ look.moved=true; if(anim && !(lie && !lie.settled)) anim=null; } return; }
  if(e.pointerType==='mouse') mouse={x:e.clientX,y:e.clientY};
});
function endPointer(e){
  if(joy && e.pointerId===joy.id){ const tap=joy.max<10 && performance.now()-joy.t0<450; joy=null; $('#joy').hidden=true;
    if(tap){ const hit=hitAt(e.clientX,e.clientY); if(hit&&hit.p) focusPainting(hit.p); else if(hit&&hit.menu) location.hash='menu'; else if(hit&&hit.h) lieDown(hit.h); else tapWalk(e.clientX,e.clientY); } return; }
  if(look && e.pointerId===look.id){ if(!look.moved){ const hit=hitAt(e.clientX,e.clientY); if(hit&&hit.p) focusPainting(hit.p); else if(hit&&hit.menu) location.hash='menu'; else if(hit&&hit.h) lieDown(hit.h); else tapWalk(e.clientX,e.clientY); } look=null; canvas.classList.remove('dragging'); }
}
canvas.addEventListener('pointerup',endPointer); canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('pointerleave',()=>{ mouse=null; $('#tip').hidden=true; });
addEventListener('resize',()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });

/* ================= LOOP ================= */
const clock = new THREE.Clock(); let mapTick=0;
function frame(){
  requestAnimationFrame(frame);
  const dt=Math.min(clock.getDelta(),.05);
  if(VIEW!=='walk') return;
  U.time.value+=dt; const T_=U.time.value;
  if(anim){ anim.t+=dt/anim.dur; const t=Math.min(anim.t,1), e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
    me.x=anim.x0+(anim.x1-anim.x0)*e; me.z=anim.z0+(anim.z1-anim.z0)*e; me.yaw=anim.y0+(anim.y1-anim.y0)*e; me.pitch=anim.p0+(anim.p1-anim.p0)*e;
    if(t>=1){ const d=anim.done; anim=null; d&&d(); } }
  else if(started){
    let f=0,s=0; if(keys.KeyW||keys.ArrowUp) f+=1; if(keys.KeyS||keys.ArrowDown) f-=1; if(keys.KeyA) s-=1; if(keys.KeyD) s+=1;
    if(keys.ArrowLeft) me.yaw+=1.8*dt; if(keys.ArrowRight) me.yaw-=1.8*dt;
    if(joy){ f-=joy.dy; s+=joy.dx; }
    const mag=Math.hypot(f,s);
    if(mag>.05){ if(lie) getUp(); seated=false;
      if(mag>1){ f/=mag; s/=mag; } const sp=(keys.ShiftLeft||keys.ShiftRight)?4.2:2.3;
      const fx=-Math.sin(me.yaw), fz=-Math.cos(me.yaw), rx=Math.cos(me.yaw), rz=-Math.sin(me.yaw);
      me.x+=(fx*f+rx*s)*sp*dt; me.z+=(fz*f+rz*s)*sp*dt; collide(me); me.bob+=dt*sp*2.6; }
  }
  for(const h of HAMS){ const amp = lie && lie.h===h ? .085 : .028; h.ang=Math.sin(T_*1.9+h.ph)*amp; h.g.rotation.z=h.ang; }
  let ty=floorY(me.x,me.z)+(seated?1.2:EYE), rate=seated?4:10;
  if(lie){ const P=lieTarget(lie.h, lie.settled ? lie.h.ang : 0); ty=P.y; rate=4; if(lie.settled && !anim){ me.x=P.x; me.z=P.z; } }
  me.y+=(ty-me.y)*Math.min(1,dt*rate);
  camera.position.set(me.x, me.y+(lie?0:Math.sin(me.bob)*.02), me.z); camera.rotation.set(me.pitch, me.yaw, lie ? lie.h.ang*.6 : 0);
  sky.position.copy(camera.position); if(STARS) STARS.position.copy(camera.position);
  for(const w of SWAY){ w.o.rotation.z=Math.sin(T_*.9+w.ph)*w.a; w.o.rotation.x=Math.sin(T_*.7+w.ph*1.7)*w.a*.6; }
  if(FLAG){ const p=FLAG.geometry.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i); p.setZ(i,Math.sin(x*6-T_*3)*.04*(x+.45)); } p.needsUpdate=true; }
  if(WATER) WATER.material.normalMap.offset.set(T_*.004, T_*.002);
  updateButterflies(T_);
  if(MARK && MARK.visible){ MARK.userData.t-=dt*1.1; MARK.material.opacity=Math.max(0,MARK.userData.t); MARK.scale.setScalar(1+(1-MARK.userData.t)*.6); if(MARK.userData.t<=0) MARK.visible=false; }
  if(mouse && !look && started){ const hit=hitAt(mouse.x,mouse.y), p=hit&&hit.p||null; if(p!==hoverP){ hoverP=p; PICK.forEach(m=>m.material.emissiveIntensity = (m.userData.p===p||m.userData.p===current) ? .12 : 0); }
    canvas.classList.toggle('hot',!!hit);
    const tip=$('#tip'); if(hit){ tip.hidden=false; tip.style.left=mouse.x+'px'; tip.style.top=mouse.y+'px'; tip.innerHTML = p ? `<b>${esc(p.title)}</b> · click to view` : hit.menu ? '<b>Menu</b> · click to open' : '<b>Hammock</b> · click to lie back'; } else tip.hidden=true; }
  renderer.render(scene,camera);
  if((mapTick+=dt)>.08){ mapTick=0; drawMap(); }
}

/* ================= START ================= */
let built=null;
function ensure3D(){
  if(built) return built;
  $('#loader').hidden=false;
  built=(async()=>{
    await Promise.race([document.fonts.ready, sleep(1500)]);
    $('#ldmsg').textContent='Hanging the hammocks…'; await sleep(30);
    await preloadFeatured();
    build(); fillList(); buildPlaces(); drawMapBg(); setTime('sunset');
    const v=viewOf(STOPS[0]); me.x=v[0]; me.z=v[1]; me.yaw=v[2]; me.pitch=v[3];
    renderer.compile(scene,camera);
    $('#loader').hidden=true;
    $('#hint').textContent = isTouch ? 'Tap the ground to walk there, drag to look around, or use the place buttons to jump straight to the garden, the hammocks, a table or the gallery.' : 'Click the ground to walk there, drag to look around, or use W A S D. The place buttons take you straight to the garden, the hammocks, a table or the gallery.';
    $('#helpline').textContent = isTouch ? 'Tap the ground to walk there · drag to look · or pick a place below' : 'Click the ground to walk there · drag to look · WASD to walk · or pick a place below';
    requestAnimationFrame(frame);
  })().catch(err=>{ console.error(err); $('#ldmsg').textContent='This walkthrough needs a browser with 3D graphics turned on. The art gallery still works.'; });
  return built;
}
function begin(tour){ started=true; $('#intro').hidden=true; $('#hud').hidden=false; $('#places').hidden=false; let mo=false; try{ mo=localStorage.getItem('cc-map')==='1'; }catch(e){} setMap(mo); $('#helpline').hidden=false; canvas.focus({preventScroll:true}); if(tour) showTour(0); setTimeout(()=>{ $('#helpline').hidden=true; },9000); }
$('#bWalk').onclick=()=>begin(false); $('#bTour').onclick=()=>begin(true);
function applySite(){ if(SITE.hours) $('#introInfo').textContent='Open '+SITE.hours.split('\n')[0]; }
window.CC = { PLACES, tapWalk, sitDown, get seated(){return seated;}, setTime, showTour, begin, me, openPanel, get ART(){return ART;}, walkTo, flyTo, renderer, scene, camera, STOPS, viewOf, lieDown, getUp, HAMS, get anim(){return anim;}, set anim(v){anim=v;}, get lie(){return lie;}, get BUTTER(){return BUTTER;}, BF };
loadData().then(()=>{ applySite(); route(); }).catch(err=>{ console.error(err); $('#ldmsg').textContent='Could not load the site content. Please refresh.'; });
}
