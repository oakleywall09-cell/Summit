import * as THREE from 'three';

const canvas=document.querySelector('#game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));
renderer.setSize(innerWidth,innerHeight,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
renderer.shadowMap.enabled=false;

const scene=new THREE.Scene();
scene.background=new THREE.Color(0xb8d4e6);
scene.fog=new THREE.Fog(0xb8d4e6,145,440);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,700);
camera.position.set(0,9,18);
scene.add(new THREE.HemisphereLight(0xe8f5ff,0x536779,2.05));
const sun=new THREE.DirectionalLight(0xfff1d9,2.4);
sun.position.set(-65,105,55);scene.add(sun);
const fill=new THREE.DirectionalLight(0x9ec9ef,.65);fill.position.set(65,35,-90);scene.add(fill);

const mountain=new THREE.Group();scene.add(mountain);
const HALF=112, TOP=104, BASE=-140;
function heightAt(x,z){
  const t=THREE.MathUtils.clamp((TOP-z)/(TOP-BASE),0,1);
  const edge=Math.pow(Math.abs(x)/HALF,2.35);
  const smooth=t*t*(3-2*t);
  const shoulder=5.5*Math.sin(t*Math.PI*1.1)*Math.exp(-edge*1.7);
  const roll=1.15*Math.sin(z*.075+x*.035)+.55*Math.sin(z*.16-x*.09);
  return 2+82*(1-smooth)+shoulder-18*edge*smooth+roll*(.25+.75*smooth);
}
const NX=120,NZ=220,positions=[],indices=[],colors=[],uvs=[];
for(let iz=0;iz<=NZ;iz++){
 const z=TOP+(BASE-TOP)*iz/NZ;
 for(let ix=0;ix<=NX;ix++){
  const x=-HALF+2*HALF*ix/NX,y=heightAt(x,z);
  positions.push(x,y,z);uvs.push(ix/NX*8,iz/NZ*14);
  const shade=THREE.MathUtils.clamp(.91+.055*Math.sin(x*.11+z*.035)+.035*Math.sin(z*.21-x*.06),.78,1);
  colors.push(.91*shade,.945*shade,.98*shade);
 }
}
for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){
 const a=iz*(NX+1)+ix,b=a+1,c=a+NX+1,d=c+1;
 indices.push(a,c,b,b,c,d);
}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
geo.setIndex(indices);geo.computeVertexNormals();
const snow=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.88,metalness:0});
const slope=new THREE.Mesh(geo,snow);mountain.add(slope);
// Close all four terrain edges and the underside to prevent views beneath the mountain.
const shellMat=new THREE.MeshStandardMaterial({color:0xdce8ef,roughness:.96,side:THREE.DoubleSide});
function skirt(points){const p=[],ix=[];for(let i=0;i<points.length;i++){const a=points[i];p.push(a[0],a[1],a[2],a[0],-24,a[2]);if(i<points.length-1){const n=i*2;ix.push(n,n+1,n+2,n+1,n+3,n+2);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();mountain.add(new THREE.Mesh(g,shellMat));}
const leftEdge=[],rightEdge=[],topEdge=[],bottomEdge=[];
for(let i=0;i<=NZ;i++){const z=TOP+(BASE-TOP)*i/NZ;leftEdge.push([-HALF,heightAt(-HALF,z),z]);rightEdge.push([HALF,heightAt(HALF,z),z]);}
for(let i=0;i<=NX;i++){const x=-HALF+2*HALF*i/NX;topEdge.push([x,heightAt(x,TOP),TOP]);bottomEdge.push([x,heightAt(x,BASE),BASE]);}
skirt(leftEdge);skirt(rightEdge);skirt(topEdge);skirt(bottomEdge);
const underside=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2,TOP-BASE),shellMat);underside.rotation.x=-Math.PI/2;underside.position.set(0,-24,(TOP+BASE)/2);mountain.add(underside);

// A calm, level run-out at the foot of the mountain.
const base=new THREE.Mesh(new THREE.PlaneGeometry(250,190),new THREE.MeshStandardMaterial({color:0xe6eff4,roughness:.95}));
base.rotation.x=-Math.PI/2;base.position.set(0,1.55,-205);scene.add(base);

// Finish arch: two timber posts, a crossbar and a clear orange finish panel.
const finish=new THREE.Group();scene.add(finish);finish.position.set(0,2,-129);
const timber=new THREE.MeshStandardMaterial({color:0x34414a,roughness:.7});
const orange=new THREE.MeshStandardMaterial({color:0xf07838,roughness:.55,emissive:0x401607});
function box(parent,w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
box(finish,.34,5.6,.34,timber,-8,2.8,0);box(finish,.34,5.6,.34,timber,8,2.8,0);
box(finish,16.4,.42,.5,timber,0,5.55,0);box(finish,15.8,1.35,.12,orange,0,4.72,.3);
const sign=document.createElement('canvas');sign.width=512;sign.height=96;const ctx=sign.getContext('2d');ctx.fillStyle='#f07838';ctx.fillRect(0,0,512,96);ctx.fillStyle='#fff';ctx.font='900 62px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('FINISH',256,50);
const signTex=new THREE.CanvasTexture(sign);const signMesh=new THREE.Mesh(new THREE.PlaneGeometry(15.6,1.25),new THREE.MeshBasicMaterial({map:signTex}));signMesh.position.set(0,4.72,.39);finish.add(signMesh);

const rider=new THREE.Group();scene.add(rider);
const suit=new THREE.MeshStandardMaterial({color:0xc94b2c,roughness:.76});
const dark=new THREE.MeshStandardMaterial({color:0x202b34,roughness:.8});
const helmetMat=new THREE.MeshStandardMaterial({color:0xe9edf0,roughness:.35,metalness:.08});
const lens=new THREE.MeshStandardMaterial({color:0x182d3d,metalness:.45,roughness:.22});
const bootMat=new THREE.MeshStandardMaterial({color:0x151c22,roughness:.6});
function capsule(parent,r,len,mat,x,y,z,rx=0,rz=0){const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,4,8),mat);m.position.set(x,y,z);m.rotation.set(rx,0,rz);parent.add(m);return m;}
const torso=capsule(rider,.32,.65,suit,0,1.22,0,-.18);
const hips=box(rider,.48,.28,.34,dark,0,.79,0);
const head=new THREE.Mesh(new THREE.SphereGeometry(.25,16,12),helmetMat);head.position.set(0,1.82,-.02);rider.add(head);
const goggles=box(rider,.39,.105,.08,lens,0,1.84,-.215);
const hood=capsule(rider,.105,.43,dark,0,1.49,.04,-.1);
const pack=box(rider,.43,.55,.23,dark,0,1.23,.29);pack.rotation.x=-.08;
box(rider,.31,.12,.045,suit,0,1.36,.42);
for(const side of [-1,1]){box(rider,.025,.55,.018,dark,side*.17,1.23,-.17);box(rider,.22,.12,.2,dark,side*.39,1.08,-.13);box(rider,.29,.2,.09,bootMat,side*.16,.53,-.11);box(rider,.22,.045,.34,helmetMat,side*.16,.25,-.1);}
const helmetRim=new THREE.Mesh(new THREE.TorusGeometry(.225,.035,6,20),dark);helmetRim.position.set(0,1.82,-.01);helmetRim.rotation.x=Math.PI/2;rider.add(helmetRim);
const visor=new THREE.Mesh(new THREE.BoxGeometry(.43,.035,.1),lens);visor.position.set(0,1.96,-.17);rider.add(visor);
for(let i=0;i<3;i++)box(rider,.055,.018,.02,dark,-.1+i*.1,2.045,0);
const arms=[];
for(const side of [-1,1]){
 const upper=capsule(rider,.105,.48,suit,side*.37,1.3,-.02,side*.5,side*.15);
 const glove=new THREE.Mesh(new THREE.SphereGeometry(.12,12,10),bootMat);glove.scale.set(1,.85,1.15);glove.position.set(side*.59,1.1,-.23);rider.add(glove);arms.push(upper);
 const leg=capsule(rider,.14,.48,dark,side*.16,.52,.02,.18,side*.04);
 const boot=box(rider,.22,.2,.38,bootMat,side*.16,.23,-.08);const binding=box(rider,.28,.08,.48,helmetMat,side*.16,.17,-.12);
}
const skis=[];const skiTips=[];
for(const side of [-1,1]){
 const ski=box(rider,.16,.075,2.5,bootMat,side*.19,.09,-.1);ski.rotation.y=side*.015;skis.push(ski);
 const tip=new THREE.Mesh(new THREE.SphereGeometry(.08,8,6),dark);tip.scale.set(1,.6,1.7);tip.position.set(side*.19,.13,-1.35);rider.add(tip);skiTips.push(tip);
}
const boardMat=new THREE.MeshStandardMaterial({color:0x253744,roughness:.42,metalness:.16});const board=box(rider,.48,.09,2.8,boardMat,0,.08,-.1);board.visible=true;const boardStripe=box(rider,.16,.012,2.35,suit,0,.132,-.1);boardStripe.visible=true;skis.forEach(o=>o.visible=false);skiTips.forEach(o=>o.visible=false);
const poleMat=new THREE.MeshStandardMaterial({color:0x66727b,metalness:.55,roughness:.4});
for(const side of [-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.018,.025,1.3,6),poleMat);p.position.set(side*.65,.65,-.55);p.rotation.x=-.22;rider.add(p);}

const state={x:0,z:91,speed:0,heading:0,turn:0,brake:false,jump:0,air:0,started:false,finished:false,mode:'SNOWBOARD'};
const keys=new Set();
const menu=document.querySelector('#main-menu');
document.body.classList.add('menu-open');
function start(){state.started=true;menu.classList.add('hidden');document.body.classList.remove('menu-open');canvas.focus();}
document.querySelector('#play-button').addEventListener('click',start);
function switchMode(){state.mode=state.mode==='SKI'?'SNOWBOARD':'SKI';document.querySelector('#mode').textContent=state.mode;board.visible=state.mode==='SNOWBOARD';boardStripe.visible=board.visible;skis.forEach(o=>o.visible=!board.visible);skiTips.forEach(o=>o.visible=!board.visible);}
document.querySelector('#touch-switch').addEventListener('click',switchMode);
function keyName(e){return e.code||e.key;}
addEventListener('keydown',e=>{const k=keyName(e);if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();if(k==='KeyC'&&!e.repeat)switchMode();if(k==='KeyR'){reset();return;}keys.add(k);});
addEventListener('keyup',e=>keys.delete(keyName(e)));
addEventListener('blur',()=>keys.clear());
document.querySelectorAll('#touch-controls [data-key]').forEach(btn=>{
 const k=btn.dataset.key;
 const down=e=>{e.preventDefault();keys.add(k);btn.classList.add('is-pressed');};
 const up=e=>{e.preventDefault();keys.delete(k);btn.classList.remove('is-pressed');};
 btn.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(n=>btn.addEventListener(n,up));
});
function reset(){state.x=0;state.z=91;state.speed=0;state.heading=0;state.jump=0;state.air=0;state.finished=false;state.turn=0;}
const clock=new THREE.Clock();
const targetCam=new THREE.Vector3(),look=new THREE.Vector3();
function frame(){
 requestAnimationFrame(frame);
 const dt=Math.min(clock.getDelta(),.04);
 if(state.started&&!state.finished){
  const left=keys.has('KeyD')||keys.has('ArrowLeft'),right=keys.has('KeyA')||keys.has('ArrowRight');
  const forward=keys.has('KeyW')||keys.has('ArrowUp'),brake=keys.has('KeyS')||keys.has('ArrowDown');
  state.turn=(right?1:0)-(left?1:0);state.brake=brake;
  const gravity=7.8;
  state.speed+=gravity*dt;
  if(forward)state.speed+=10*dt;
  if(brake)state.speed-=25*dt;
  state.speed=THREE.MathUtils.clamp(state.speed,0,38);
  state.heading=THREE.MathUtils.damp(state.heading,state.turn*.42,4.2,dt);
  state.x+=Math.sin(state.heading)*state.speed*dt*.7;
  state.z-=state.speed*dt*.82;
  state.x=THREE.MathUtils.clamp(state.x,-76,76);
  if(keys.has('Space')&&state.air===0){state.air=1;state.jump=1.3;}
  if(state.air){state.jump-=3.5*dt;if(state.jump<=0){state.jump=0;state.air=0;}}
  if(state.z<=-129){state.z=-129;state.speed=0;state.finished=true;document.querySelector('.location').textContent='RUN COMPLETE • FINISH';}
 }
 const ground=heightAt(state.x,state.z);
 rider.position.set(state.x,ground+.1+state.jump,state.z);
 rider.rotation.y=state.heading;
 rider.rotation.z=-state.turn*.13;
 torso.rotation.x=-.18+Math.min(state.speed/100,.22);
 const wedge=state.brake&&state.mode==='SKI'?Math.min(state.speed/18,1)*.28:0;
 skis[0].rotation.y=-wedge;skis[1].rotation.y=wedge;board.rotation.y=state.turn*.09;
 const camBack=state.z+13.5,camY=ground+6.5+state.jump*.3;
 targetCam.set(state.x-state.heading*2,camY,camBack);
 camera.position.lerp(targetCam,1-Math.exp(-3.2*dt));
 look.set(state.x,ground-7,state.z-22);
 camera.lookAt(look);
 renderer.render(scene,camera);
 document.querySelector('#speed').textContent=Math.round(state.speed*3.6);
 document.querySelector('#elevation').textContent=Math.max(0,Math.round(ground-1.5));
 window.__SUMMIT_SPEED__=state.speed;
 window.__SUMMIT_HEADING__=state.heading;
 window.__SUMMIT_SKI_WEDGE__=wedge;
 window.__SUMMIT_RIDER_X__=state.x;
 window.__SUMMIT_RIDER_Z__=state.z;
 window.__SUMMIT_FINISH_Z__=-129;
 window.__SUMMIT_MOUNTAIN_SEGMENTS__=NX*NZ;window.__SUMMIT_MOUNTAIN_WIDTH__=HALF*2;window.__SUMMIT_MOUNTAIN_HEIGHT__=82;window.__SUMMIT_MOUNTAIN_CLOSED__=true;
 window.__SUMMIT_RENDERER__={singlePass:true,shadows:false};
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));}
addEventListener('resize',resize);
window.__SUMMIT_READY__=true;
window.__SUMMIT_GAME_STATE__=state;
window.__SUMMIT_RESET__=reset;
frame();
