import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.querySelector('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#91dcf7');
scene.fog = new THREE.Fog('#b8e9f4', 38, 105);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 180);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

scene.add(new THREE.HemisphereLight(0xe9fbff, 0x739c70, 2.15));
const sun = new THREE.DirectionalLight(0xfff1d2, 3.2);
sun.position.set(-13, 24, 14); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -25; sun.shadow.camera.right = 25; sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -32; sun.shadow.bias = -.0003;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xa7e7ff, .85); fill.position.set(15, 8, -18); scene.add(fill);

const worlds = [
  { name:'Sunshine Valley', desc:'Wildflowers & rolling green hills', emoji:'🌼', sky:'#91dcf7', fog:'#b8e9f4', grass:'#85c978', side:'#559b65', top:'#a0d77f', flower:'#ff9ba7', accent:'#ffd26d', unlocked:true },
  { name:'Candy Clouds', desc:'A sweet little sky-high escape', emoji:'🍬', sky:'#b5a4f3', fog:'#e2d7ff', grass:'#e8a5c8', side:'#bb78ac', top:'#ffc4d8', flower:'#fff0a8', accent:'#8de5ed', unlocked:false },
  { name:'Crystal Forest', desc:'Glowing groves & hidden gems', emoji:'💎', sky:'#80c9d6', fog:'#c4f1e6', grass:'#679e9c', side:'#3f727c', top:'#83c5a6', flower:'#9be4e9', accent:'#a8a3ff', unlocked:false },
  { name:'Ocean Paradise', desc:'Sunny shores & tumbling falls', emoji:'🐚', sky:'#70d5e8', fog:'#b9f4ed', grass:'#68c6ad', side:'#3d918d', top:'#b3e693', flower:'#ff95ad', accent:'#72dffc', unlocked:false },
  { name:'Rainbow Kingdom', desc:'The brightest place of all', emoji:'🌈', sky:'#a6a2f2', fog:'#e7d9ff', grass:'#a394df', side:'#7663bd', top:'#c3a9eb', flower:'#ff9fc7', accent:'#ffe181', unlocked:false }
];
const characterChoices = [ { name:'Pip the Bunny', emoji:'🐰', color:'#f4d9bd', nose:'#ee8f9c' }, { name:'Benny the Bear', emoji:'🐻', color:'#bd8b62', nose:'#493b3b' }, { name:'Lulu the Cat', emoji:'🐱', color:'#efb18d', nose:'#dd8291' }, { name:'Toby the Fox', emoji:'🦊', color:'#f28b4f', nose:'#5b3d3a' } ];
const saved = JSON.parse(localStorage.getItem('happyHoppersSave') || '{}');
let starCount = saved.stars || 0, coinCount = saved.coins || 0;
let currentWorld = Math.min(saved.world || 0, 4), currentCharacter = saved.character || 0;
let settings = Object.assign({ music: .35, sound: .7, sensitivity: 1, quality: true }, saved.settings || {});
let active = false, paused = false, startedBefore = !!saved.started, gameTime = 0;
const platforms = [], pickups = [], animated = [], props = [];
const mats = {};
const material = (color, roughness=.82, extra={}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mat = color => mats[color] || (mats[color] = material(color));
const sphereGeo = new THREE.SphereGeometry(1, 18, 14);
const boxGeo = new THREE.BoxGeometry(1,1,1);
const cylinderGeo = new THREE.CylinderGeometry(1,1,1,24);
function mesh(geo, m, parent=scene) { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; }
function sphere(parent, color, pos, scale) { const o=mesh(sphereGeo,mat(color),parent); o.position.set(...pos); o.scale.set(...scale); return o; }
function box(parent,color,pos,scale,round=false) { const o=mesh(boxGeo,mat(color),parent); o.position.set(...pos); o.scale.set(...scale); return o; }
function rand(seed) { let x=Math.sin(seed*127.1+311.7)*43758.5453; return x-Math.floor(x); }

// A little hand-built bunny, made entirely from lightweight, expressive shapes.
const player = new THREE.Group(); scene.add(player);
const body = new THREE.Group(); player.add(body);
const furMat = material('#f4d9bd');
sphere(body,'#f4d9bd',[0,.66,0],[.43,.52,.34]);
sphere(body,'#fff1dc',[0,.56,-.27],[.27,.30,.12]);
sphere(body,'#f4d9bd',[0,1.28,0],[.39,.38,.34]);
// ears pivot for a tiny bounce
const earL = new THREE.Group(), earR = new THREE.Group(); earL.position.set(-.22,1.51,0); earR.position.set(.22,1.51,0); body.add(earL,earR);
const earA=sphere(earL,'#f4d9bd',[0,.35,0],[.135,.43,.11]); earA.rotation.z=-.12;
const earAi=sphere(earL,'#efadab',[0,.35,.079],[.072,.30,.025]); earAi.rotation.z=-.12;
const earB=sphere(earR,'#f4d9bd',[0,.35,0],[.135,.43,.11]); earB.rotation.z=.12;
const earBi=sphere(earR,'#efadab',[0,.35,.079],[.072,.30,.025]); earBi.rotation.z=.12;
sphere(body,'#fff',[ -.145,1.32,-.295],[.105,.125,.052]); sphere(body,'#fff',[.145,1.32,-.295],[.105,.125,.052]);
sphere(body,'#4b5962',[-.13,1.32,-.342],[.048,.065,.024]); sphere(body,'#4b5962',[.16,1.32,-.342],[.048,.065,.024]);
sphere(body,'#f28c98',[.015,1.18,-.34],[.065,.047,.034]);
sphere(body,'#fff',[.032,1.2,-.37],[.018,.012,.009]);
// rosy cheeks, feet and tail
sphere(body,'#f3a8a2',[-.29,1.2,-.275],[.075,.045,.027]); sphere(body,'#f3a8a2',[.29,1.2,-.275],[.075,.045,.027]);
sphere(body,'#fff4dc',[-.22,.19,-.02],[.22,.14,.31]); sphere(body,'#fff4dc',[.22,.19,-.02],[.22,.14,.31]);
sphere(body,'#fff1dc',[0,.69,.34],[.16,.17,.16]);
const scarf=mesh(new THREE.TorusGeometry(.31,.055,8,24),mat('#ff887b'),body); scarf.position.set(0,1.01,.01); scarf.rotation.x=Math.PI/2;
const scarfTail=mesh(new THREE.ConeGeometry(.11,.34,8),mat('#ff887b'),body); scarfTail.position.set(.24,.83,.12); scarfTail.rotation.z=-.48;

function setCharacter(index) {
 currentCharacter=index; const c=characterChoices[index];
 [body.children[0], body.children[1], body.children[2],earL.children[0],earL.children[1],earR.children[0],earR.children[1]].forEach(o=>o.material=mat(c.color));
 body.children[9].material=mat(c.nose);
 document.querySelector('#preview-name').textContent=c.name.toUpperCase();
 document.querySelector('.preview-emoji').textContent=c.emoji;
}
setCharacter(currentCharacter);

const makeFlower=(parent,x,z,palette,s=1)=>{
 const g=new THREE.Group(); g.position.set(x,.05,z); parent.add(g);
 const stem=mesh(new THREE.CylinderGeometry(.018,.028,.3*s,6),mat('#4d9f69'),g); stem.position.y=.15*s;
 sphere(g,palette,[0,.32*s,0],[.07*s,.07*s,.07*s]);
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const p=sphere(g,palette,[Math.cos(a)*.09*s,.32*s+Math.sin(a)*.035*s,Math.sin(a)*.09*s],[.055*s,.05*s,.055*s]);}
 return g;
};
function makeTree(parent,x,z,palette,seed){
 const g=new THREE.Group(); g.position.set(x,0,z); parent.add(g);
 const trunk=mesh(new THREE.CylinderGeometry(.12,.18,1.15,8),mat('#956b52'),g); trunk.position.y=.57;
 const crown=sphere(g,palette,[0,1.5,0],[.66,.75,.64]);
 sphere(g,palette,[-.32,1.26,.04],[.42,.53,.42]); sphere(g,palette,[.31,1.28,-.02],[.43,.52,.43]);
 if(seed%3===0){let fruit=sphere(g,'#ffdf85',[.27,1.55,.38],[.12,.13,.12]);}
 return g;
}
function makeCloud(x,y,z,s,opacity=.92){ const g=new THREE.Group();g.position.set(x,y,z);scene.add(g); for(let i=0;i<5;i++){let o=mesh(sphereGeo,new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,transparent:true,opacity}),g);o.position.set((i-2)*s*.42,Math.sin(i*1.7)*s*.09,Math.cos(i)*s*.14);o.scale.set(s*(.38+(i%2)*.12),s*(.27+(i%3)*.08),s*.26);} animated.push({obj:g,kind:'cloud',speed:.035+Math.random()*.045}); }
for(let i=0;i<17;i++) makeCloud((rand(i+4)-.5)*75,8+rand(i+55)*12,-25-rand(i+88)*75,1.2+rand(i+26)*2.8,.7);

function addIsland(x,z,r,themeIndex,shape='circle'){
 const theme=worlds[themeIndex]; const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 let top,edge;
 if(shape==='round'){
  top=mesh(new THREE.CylinderGeometry(r,r*.93,.75,32,1),mat(theme.top),g);top.position.y=-.38;
  edge=mesh(new THREE.CylinderGeometry(r*.94,r*.72,1.55,32,1),mat(theme.side),g);edge.position.y=-1.45;
 }else{
  top=mesh(new THREE.CylinderGeometry(r,r*.94,.7,28,1),mat(theme.top),g);top.position.y=-.36;
  edge=mesh(new THREE.CylinderGeometry(r*.94,r*.73,1.5,28,1),mat(theme.side),g);edge.position.y=-1.42;
 }
 const underside=mesh(new THREE.ConeGeometry(r*.74,2.1,24),mat(theme.side),g);underside.position.y=-3.05;underside.rotation.x=Math.PI;
 // chunks and roots below each floating island
 for(let j=0;j<6;j++){let a=j*1.04;let rock=sphere(g,theme.side,[Math.cos(a)*r*.56,-2.05-Math.sin(j*3)*.3,Math.sin(a)*r*.56],[.7,.8,.65]);}
 platforms.push({x,z,r,top:0,shape});
 // land details and flowers
 for(let j=0;j<Math.floor(r*2.1);j++){
  const a=rand(j+themeIndex*71+Math.round(x*3))*Math.PI*2, d=Math.sqrt(rand(j+109+Math.round(z*8)))*r*.88;
  let px=Math.cos(a)*d,pz=Math.sin(a)*d;
  if(Math.hypot(px,pz)<1.45) continue;
  if(j%5===0&&r>4) makeTree(g,px,pz,j%2?theme.grass:theme.accent,j);
  else if(j%3!==0) makeFlower(g,px,pz,j%2?theme.flower:theme.accent,.65+rand(j+12)*.6);
 }
 return g;
}
// Main valley and a chain of stepping-stone islands form the real explorable route.
addIsland(0,0,9,0,'round');
addIsland(1,-12,5,0); addIsland(-2,-22,5,0); addIsland(2,-32,5,0);
addIsland(0,-45,8,1,'round'); addIsland(4,-57,5,1); addIsland(-1,-67,5,1); addIsland(3,-77,5,1);
addIsland(0,-91,8,2,'round'); addIsland(-4,-103,5,2); addIsland(1,-113,5,2); addIsland(-3,-123,5,2);
addIsland(0,-137,8,3,'round'); addIsland(4,-149,5,3); addIsland(-1,-159,5,3); addIsland(3,-169,5,3);
addIsland(0,-183,9,4,'round'); addIsland(1,-196,5,4);

function addPickup(type,x,y,z,theme=0){
 const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);
 if(type==='star'){
  const shape=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2===0?.43:.19;const px=Math.cos(a)*r,py=Math.sin(a)*r;i?shape.lineTo(px,py):shape.moveTo(px,py);}shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.11,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.035});
  const o=mesh(geo,new THREE.MeshStandardMaterial({color:'#ffcf64',emissive:'#ff9f24',emissiveIntensity:.48,metalness:.12,roughness:.28}),g);o.rotation.y=Math.PI;g.userData.spin=o;
  const glow=mesh(new THREE.SphereGeometry(.59,12,10),new THREE.MeshBasicMaterial({color:'#ffd764',transparent:true,opacity:.14}),g);glow.castShadow=false;
 }else{
  const o=mesh(new THREE.TorusGeometry(.25,.105,10,22),new THREE.MeshStandardMaterial({color:'#ffd264',metalness:.48,roughness:.28,emissive:'#a96c13',emissiveIntensity:.16}),g);o.rotation.y=Math.PI/2;g.userData.spin=o;
 }
 g.userData={type,baseY:y,spin:g.userData.spin,phase:Math.random()*6.28,got:false}; pickups.push(g);animated.push({obj:g,kind:'pickup'});return g;
}
// Scattered collectibles are placed on walkable tops and along the hopping route.
const routes=[ [0,0,9,0],[1,-12,5,0],[-2,-22,5,0],[2,-32,5,0],[0,-45,8,1],[4,-57,5,1],[-1,-67,5,1],[3,-77,5,1],[0,-91,8,2],[-4,-103,5,2],[1,-113,5,2],[-3,-123,5,2],[0,-137,8,3],[4,-149,5,3],[-1,-159,5,3],[3,-169,5,3],[0,-183,9,4],[1,-196,5,4] ];
routes.forEach(([cx,cz,r,wi],i)=>{
 const n=i===0?5:3;
 for(let j=0;j<n;j++){
  const a=(j/n)*Math.PI*2+i*.72, d=1.2+rand(i*37+j+8)*(r-2.1);
  addPickup(j===0||j===2?'star':'coin',cx+Math.cos(a)*d,.95+((j%2)*.25),cz+Math.sin(a)*d,wi);
 }
 if(i%2===1) addPickup('star',cx,.98,cz-1.5,wi);
});
// Little rope-free challenge bars and stepping bumpers on some islands.
for(let i=0;i<7;i++){
 const z=-9-i*20, x=(i%2?2:-2);
 const post1=mesh(new THREE.CylinderGeometry(.13,.17,1.4,10),mat('#f7ac72'));post1.position.set(x-1.8,.7,z);
 const post2=mesh(new THREE.CylinderGeometry(.13,.17,1.4,10),mat('#f7ac72'));post2.position.set(x+1.8,.7,z);
 const bar=mesh(new THREE.CylinderGeometry(.13,.13,3.8,12),mat('#ffdb82'));bar.rotation.z=Math.PI/2;bar.position.set(x,.83,z);bar.castShadow=true;
}
// Candy colored mushrooms and crystal spires decorate later islands.
for(let i=0;i<16;i++){
 const wi=Math.floor(i/4)+1, p=routes[wi*4+Math.floor(rand(i+5)*3)]||routes[wi*4]; if(!p)continue;
 const x=p[0]+(rand(i+77)-.5)*5,z=p[1]+(rand(i+92)-.5)*5;
 if(wi===2||wi===4){const crystal=mesh(new THREE.OctahedronGeometry(.55+rand(i+4)*.45,0),new THREE.MeshStandardMaterial({color:worlds[wi].accent,emissive:worlds[wi].accent,emissiveIntensity:.34,roughness:.25,metalness:.1}));crystal.position.set(x,.68,z);crystal.scale.y=1.8;animated.push({obj:crystal,kind:'crystal'});}
 else {const stem=mesh(new THREE.CylinderGeometry(.16,.21,.65,10),mat('#fff0d0'));stem.position.set(x,.32,z);const cap=sphere(scene,worlds[wi].flower,[x,.72,z],[.45,.26,.45]);}
}

// Tiny friendly visitors wave as you pass.
const friends=[];
function makeFriend(x,z,emoji,color){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);sphere(g,color,[0,.55,0],[.42,.49,.34]);sphere(g,'#fff',[ -.13,.71,-.29],[.095,.11,.04]);sphere(g,'#fff',[.13,.71,-.29],[.095,.11,.04]);sphere(g,'#4b5962',[-.12,.71,-.325],[.04,.055,.02]);sphere(g,'#4b5962',[.14,.71,-.325],[.04,.055,.02]);sphere(g,'#ef969a',[0,.57,-.33],[.055,.04,.025]);g.userData={emoji};friends.push(g);}
makeFriend(4,1,'🦊','#f49a65');makeFriend(-4,-43,'🐻','#b98158');makeFriend(3,-90,'🐸','#82c975');makeFriend(-3,-136,'🐢','#79bca0');

// A glowing finish gate marks the far end of the journey.
const gate=new THREE.Group();scene.add(gate);gate.position.set(1,0,-199);
const archL=mesh(new THREE.TorusGeometry(2.1,.18,12,30,Math.PI),new THREE.MeshStandardMaterial({color:'#ffcc6d',emissive:'#f7a345',emissiveIntensity:.3}),gate);archL.rotation.z=Math.PI;
const gatePostA=mesh(new THREE.CylinderGeometry(.14,.2,3.5,10),mat('#fff2bf'),gate);gatePostA.position.set(-2,1.1,0);
const gatePostB=gatePostA.clone();gate.add(gatePostB);gatePostB.position.x=2;

// Physics and controls.
const playerState={x:0,z:3,y:0,vy:0,vx:0,vz:0,grounded:true,jumps:0,facing:0,slide:0};
const keys={};let pointerMove={x:0,y:0},joyActive=false;
let yaw=0,cameraSensitivity=settings.sensitivity;
let soundOn=true,audioCtx=null;
function beep(freq=520,duration=.12,type='sine',volume=.08){if(!soundOn||settings.sound<=0)return;try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(freq*1.5,audioCtx.currentTime+duration);g.gain.setValueAtTime(volume*settings.sound,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration);}catch{}}
function save(){localStorage.setItem('happyHoppersSave',JSON.stringify({stars:starCount,coins:coinCount,world:currentWorld,character:currentCharacter,settings,started:true}));}
function updateHUD(){document.querySelector('#star-count').textContent=starCount;document.querySelector('#coin-count').textContent=coinCount;document.querySelector('#quest-progress').style.width=`${Math.min((starCount%5)*20,100)}%`;document.querySelector('#quest-text').textContent=starCount%5===4?'One more star for a surprise!':'Find the sky stars';}
updateHUD();
function toast(msg){const t=document.querySelector('#toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.add('hidden'),2100);}
function changeWorld(index){currentWorld=index;scene.background.set(worlds[index].sky);scene.fog.color.set(worlds[index].fog);document.querySelector('.weather-pill span:last-child').textContent=worlds[index].name;document.querySelector('#panel-screen').classList.add('hidden');save();toast(`${worlds[index].emoji} ${worlds[index].name}!`); if(index===0){playerState.x=0;playerState.z=3;}else{const coords=[-45,-91,-137,-183];playerState.x=0;playerState.z=coords[index-1]||0;}playerState.y=0;playerState.vy=0;}
function onGround(x,z){let best=-Infinity;for(const p of platforms){const dx=x-p.x,dz=z-p.z;let inside=p.shape==='round'?Math.hypot(dx,dz)<p.r-.18:Math.hypot(dx,dz)<p.r-.18;if(inside)best=Math.max(best,p.top);}return best;}
function moveToWorld(index){const unlocked=index===0||starCount>=index*3; if(!unlocked){toast(`Collect ${index*3-starCount} more stars to unlock!`);return;}changeWorld(index);active=true;paused=false;document.querySelector('#main-menu').classList.add('hidden');document.querySelector('#pause-screen').classList.add('hidden');document.querySelector('#hud').classList.remove('hidden');document.querySelector('#mobile-controls').classList.toggle('hidden',innerWidth>760);if(!startedBefore){document.querySelector('#tutorial').classList.remove('hidden');startedBefore=true;save();}}
function jump(){if(!active||paused)return;if(playerState.jumps<2){playerState.vy=playerState.jumps===0?8.1:7.5;playerState.grounded=false;playerState.jumps++;beep(430,.12,'sine',.045);}}
window.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!e.repeat)jump();if(e.code==='Escape'||e.code==='KeyP'){if(active)togglePause();}});
window.addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&active&&!paused){canvas.setPointerCapture(e.pointerId);pointerMove.down=true;pointerMove.x=e.clientX;pointerMove.y=e.clientY;}});
canvas.addEventListener('pointermove',e=>{if(pointerMove.down){yaw-=(e.clientX-pointerMove.x)*.004*cameraSensitivity;pointerMove.x=e.clientX;pointerMove.y=e.clientY;}});
canvas.addEventListener('pointerup',()=>pointerMove.down=false);
function bindJoystick(){const joy=document.querySelector('#joystick'),knob=document.querySelector('#joy-knob');const update=e=>{const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const l=Math.hypot(dx,dy),max=r.width*.32;if(l>max){dx=dx/l*max;dy=dy/l*max;}knob.style.transform=`translate(${dx}px,${dy}px)`;pointerMove.x=dx/max;pointerMove.y=dy/max;};joy.addEventListener('pointerdown',e=>{joyActive=true;joy.setPointerCapture(e.pointerId);update(e);});joy.addEventListener('pointermove',e=>{if(joyActive)update(e);});const end=()=>{joyActive=false;pointerMove.x=0;pointerMove.y=0;knob.style.transform='';};joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);document.querySelector('#jump-button').addEventListener('pointerdown',e=>{e.preventDefault();jump();});}
bindJoystick();

function togglePause(){paused=!paused;document.querySelector('#pause-screen').classList.toggle('hidden',!paused);}
document.querySelector('#play-btn').addEventListener('click',()=>moveToWorld(currentWorld));
document.querySelector('#pause-btn').addEventListener('click',togglePause);
document.querySelector('#resume-btn').addEventListener('click',togglePause);
document.querySelector('#dismiss-tutorial').addEventListener('click',()=>document.querySelector('#tutorial').classList.add('hidden'));
document.querySelector('#open-settings').addEventListener('click',()=>openPanel('settings'));
document.querySelector('#open-characters').addEventListener('click',()=>openPanel('characters'));
document.querySelector('.sound-toggle').addEventListener('click',e=>{soundOn=!soundOn;e.currentTarget.textContent=soundOn?'♫':'♪';toast(soundOn?'Sound on':'Sound off');});
document.querySelector('#pause-worlds').addEventListener('click',()=>{paused=false;document.querySelector('#pause-screen').classList.add('hidden');openPanel('worlds');});
document.querySelector('#home-btn').addEventListener('click',()=>{active=false;paused=false;document.querySelector('#pause-screen').classList.add('hidden');document.querySelector('#hud').classList.add('hidden');document.querySelector('#mobile-controls').classList.add('hidden');document.querySelector('#main-menu').classList.remove('hidden');});
document.querySelectorAll('[data-panel]').forEach(el=>el.addEventListener('click',()=>openPanel(el.dataset.panel)));
document.querySelector('#close-panel').addEventListener('click',()=>document.querySelector('#panel-screen').classList.add('hidden'));
function openPanel(which){const content=document.querySelector('#panel-content');let html='';
 if(which==='worlds'){
  html=`<div class="panel-kicker">PICK YOUR NEXT POSTCARD</div><h2>Where to, hopper?</h2><p class="panel-intro">Each island has its own little surprises.</p><div class="world-grid">${worlds.map((w,i)=>{const ok=i===0||starCount>=i*3;return `<button class="world-card ${i===currentWorld?'active':''} ${ok?'':'locked'}" data-world="${i}" style="background:linear-gradient(120deg,${w.top},${w.sky}88)">${ok?'':`<span class="lock-label">🔒 ${i*3} STARS</span>`}<strong>${w.name}</strong><small>${w.desc}</small><span class="world-emoji">${w.emoji}</span></button>`}).join('')}</div>`;
 }else if(which==='characters'){
  html=`<div class="panel-kicker">A PAL FOR THE PATH</div><h2>Pick your hopper</h2><p class="panel-intro">Every friend has a little personality.</p><div class="character-grid">${characterChoices.map((c,i)=>`<button class="character-card ${i===currentCharacter?'selected':''}" data-character="${i}"><span class="avatar">${c.emoji}</span><b>${c.name.split(' the ')[0]}</b><small>${i===currentCharacter?'YOUR BEST BUD':'READY TO HOP'}</small></button>`).join('')}</div><button class="primary-btn panel-primary" id="character-done">That’s my pal <span class="btn-arrow">→</span></button>`;
 }else{
  html=`<div class="panel-kicker">MAKE YOURSELF AT HOME</div><h2>Little settings</h2><p class="panel-intro">Make the adventure feel just right.</p><div class="settings-list"><div class="setting-row"><label>Music volume<small>Cozy background tunes</small></label><span class="value">${Math.round(settings.music*100)}%</span><input data-setting="music" type="range" min="0" max="100" value="${settings.music*100}"></div><div class="setting-row"><label>Sound effects<small>Hops, stars & surprises</small></label><span class="value">${Math.round(settings.sound*100)}%</span><input data-setting="sound" type="range" min="0" max="100" value="${settings.sound*100}"></div><div class="setting-row"><label>Camera sensitivity<small>How quickly the view turns</small></label><span class="value">${Math.round(settings.sensitivity*100)}%</span><input data-setting="sensitivity" type="range" min="30" max="180" value="${settings.sensitivity*100}"></div></div><p class="panel-intro">Progress saves automatically on this device.</p>`;
 }
 content.innerHTML=html;document.querySelector('#panel-screen').classList.remove('hidden');
 content.querySelectorAll('[data-world]').forEach(b=>b.addEventListener('click',()=>{const i=Number(b.dataset.world);if(i!==0&&starCount<i*3){toast(`Collect ${i*3-starCount} more stars to unlock!`);return;}moveToWorld(i);}));
 content.querySelectorAll('[data-character]').forEach(b=>b.addEventListener('click',()=>{setCharacter(Number(b.dataset.character));content.querySelectorAll('.character-card').forEach(c=>c.classList.toggle('selected',c===b));save();}));
 const done=content.querySelector('#character-done');if(done)done.addEventListener('click',()=>document.querySelector('#panel-screen').classList.add('hidden'));
 content.querySelectorAll('[data-setting]').forEach(input=>input.addEventListener('input',()=>{const k=input.dataset.setting;settings[k]=Number(input.value)/100;input.parentElement.querySelector('.value').textContent=`${Math.round(input.value)}%`;if(k==='sensitivity')cameraSensitivity=settings.sensitivity;save();}));
}

// Initial camera, gameplay loop and interaction detection.
player.position.set(playerState.x,0,playerState.z);
camera.position.set(0,7.5,12);camera.lookAt(0,1,-1);
const clock=new THREE.Clock();let saveTimer=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);gameTime+=dt;
 // ambience and pickup sparkle animations continue behind menus
 for(const a of animated){if(a.kind==='cloud'){a.obj.position.x+=a.speed*dt;if(a.obj.position.x>45)a.obj.position.x=-45;}else if(a.kind==='pickup'&&!a.obj.userData.got){a.obj.rotation.y+=dt*1.2;a.obj.position.y=a.obj.userData.baseY+Math.sin(gameTime*2+a.obj.userData.phase)*.13;}else if(a.kind==='crystal'){a.obj.rotation.y+=dt*.35;}}
 friends.forEach((f,i)=>{f.position.y=.025+Math.sin(gameTime*2+i)*.035;f.rotation.y=Math.sin(gameTime*.7+i)*.1;});
 if(active&&!paused){
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-pointerMove.y;
  const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+pointerMove.x;
  const mag=Math.hypot(forward,side);let speed=(keys.ShiftLeft||keys.ShiftRight?7.8:5.2)*(mag>1?1/mag:1);
  const f=Math.sin(yaw),c=Math.cos(yaw);const targetX=(side*c+forward*f)*speed,targetZ=(side*f-forward*c)*speed;
  const smooth=Math.min(1,dt*12);playerState.vx+=(targetX-playerState.vx)*smooth;playerState.vz+=(targetZ-playerState.vz)*smooth;
  if(mag>.12){playerState.x+=playerState.vx*dt;playerState.z+=playerState.vz*dt;playerState.facing=Math.atan2(playerState.vx,-playerState.vz);}
  if((keys.ControlLeft||keys.KeyC)&&playerState.grounded)playerState.slide=Math.max(0,playerState.slide-dt);else playerState.slide=Math.max(0,playerState.slide-dt*1.5);
  playerState.vy-=19*dt;playerState.y+=playerState.vy*dt;
  const ground=onGround(playerState.x,playerState.z);
  if(ground!==-Infinity&&playerState.y<=ground&&playerState.vy<0){playerState.y=ground;playerState.vy=0;playerState.grounded=true;playerState.jumps=0;}else playerState.grounded=false;
  if(playerState.y < -12){playerState.x=0;playerState.z=Math.round(playerState.z/45)*45+3;playerState.y=0;playerState.vy=0;toast('Whoops! Let’s try that hop again ✨');}
  player.position.set(playerState.x,playerState.y,playerState.z);player.rotation.y=playerState.facing;
  const run=mag>.12&&playerState.grounded;body.position.y=run?Math.abs(Math.sin(gameTime*13))*.11:Math.sin(gameTime*2)*.025;body.rotation.z=run?Math.sin(gameTime*6)*.035:0;
  earL.rotation.z=Math.sin(gameTime*8)*.09;earR.rotation.z=-Math.sin(gameTime*8)*.09;
  // Camera follows smoothly behind the hopper; mouse drag rotates around the path.
  const desired=new THREE.Vector3(playerState.x+Math.sin(yaw)*8,playerState.y+6.4,playerState.z+Math.cos(yaw)*10);
  camera.position.lerp(desired,1-Math.exp(-dt*3.2));camera.lookAt(playerState.x,playerState.y+1.15,playerState.z-2.1);
  for(const p of pickups){if(p.userData.got)continue;const dx=p.position.x-playerState.x,dy=p.position.y-(playerState.y+1),dz=p.position.z-playerState.z;if(dx*dx+dy*dy+dz*dz<1.35){p.userData.got=true;p.visible=false;if(p.userData.type==='star'){starCount++;beep(720,.18,'sine',.08);toast('A sky star! You’re doing amazing ✨');}else{coinCount++;beep(880,.1,'triangle',.045);}updateHUD();save();}}
  friends.forEach((f,i)=>{if(Math.hypot(f.position.x-playerState.x,f.position.z-playerState.z)<2.1){if(!f.userData.met){f.userData.met=true;toast(['Pip says: you’ve got this! 🦊','A new friend! 🐻','Ribbit! Nice hopping! 🐸','You make a great team! 🐢'][i]);beep(520,.17,'triangle',.04);}}});
  if(Math.hypot(playerState.x-gate.position.x,playerState.z-gate.position.z)<2.5){toast('You found the Rainbow Gate! What a journey! 🌈');gate.rotation.y=Math.sin(gameTime)*.08;}
  saveTimer+=dt;if(saveTimer>5){saveTimer=0;save();}
 }
 renderer.render(scene,camera);
}
animate();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));document.querySelector('#mobile-controls').classList.toggle('hidden',!active||innerWidth>760);});
