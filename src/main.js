import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { Sky } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/postprocessing/ShaderPass.js';

const canvas = document.querySelector('#game');
const isTouchDevice = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouchDevice, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouchDevice ? 1.2 : 1.45));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb8cddd);
scene.fog = new THREE.FogExp2(0xb8cddd, 0.00135);

// Procedural alpine sky reflection environment for snow, glass and equipment.
const envCanvas=document.createElement('canvas');
envCanvas.width=1024;envCanvas.height=512;
const envCtx=envCanvas.getContext('2d');
const skyGradient=envCtx.createLinearGradient(0,0,0,512);
skyGradient.addColorStop(0,'#315776');
skyGradient.addColorStop(.34,'#7fa8c4');
skyGradient.addColorStop(.67,'#d5e3e9');
skyGradient.addColorStop(1,'#9aaeb7');
envCtx.fillStyle=skyGradient;envCtx.fillRect(0,0,1024,512);
const sunGlow=envCtx.createRadialGradient(735,112,5,735,112,145);
sunGlow.addColorStop(0,'rgba(255,250,226,1)');
sunGlow.addColorStop(.10,'rgba(255,245,215,.82)');
sunGlow.addColorStop(.38,'rgba(255,245,220,.18)');
sunGlow.addColorStop(1,'rgba(255,245,220,0)');
envCtx.fillStyle=sunGlow;envCtx.fillRect(570,0,330,270);
const haze=envCtx.createLinearGradient(0,210,0,390);
haze.addColorStop(0,'rgba(255,255,255,0)');
haze.addColorStop(.55,'rgba(255,255,255,.12)');
haze.addColorStop(1,'rgba(255,255,255,0)');
envCtx.fillStyle=haze;envCtx.fillRect(0,190,1024,220);
// Thin, broken high-altitude cloud bands: soft alpha layers avoid a painted-on look.
let skySeed=8173;
const skyRand=()=>{skySeed=(skySeed*1664525+1013904223)>>>0;return skySeed/4294967296;};
for(let i=0;i<115;i++){
 const x=skyRand()*1024,y=42+skyRand()*215,w=35+skyRand()*145,h=5+skyRand()*18;
 const cloud=envCtx.createRadialGradient(x,y,1,x,y,w);
 cloud.addColorStop(0,`rgba(246,250,252,${.025+skyRand()*.055})`);
 cloud.addColorStop(.52,'rgba(232,241,247,.035)');
 cloud.addColorStop(1,'rgba(232,241,247,0)');
 envCtx.fillStyle=cloud;envCtx.fillRect(x-w,y-h,w*2,h*2);
}
const alpineEnv=new THREE.CanvasTexture(envCanvas);
alpineEnv.mapping=THREE.EquirectangularReflectionMapping;
alpineEnv.colorSpace=THREE.SRGBColorSpace;
scene.environment=alpineEnv;
scene.environmentIntensity=.72;
scene.background=new THREE.Color(0x9cb9cf);
scene.backgroundIntensity=.82;
// Physically based atmospheric scattering: daylight gradient, haze and solar disc.
const sky=new Sky();
sky.scale.setScalar(450000);
sky.material.depthWrite=false;
sky.renderOrder=-10;
sky.material.uniforms.turbidity.value=5.9;
sky.material.uniforms.rayleigh.value=2.65;
sky.material.uniforms.mieCoefficient.value=.0034;
sky.material.uniforms.mieDirectionalG.value=.79;
sky.material.uniforms.sunPosition.value.copy(new THREE.Vector3(-180,260,120).normalize());
scene.add(sky);

// High alpine cloud wisps sit between the camera and distant skyline. Each
// soft volume is a layered alpha texture rather than a hard polygon sheet.
const cloudCanvas=document.createElement('canvas');
cloudCanvas.width=512;cloudCanvas.height=256;
const cloudCtx=cloudCanvas.getContext('2d');
const cloudBlobs=[
 [72,142,96,38,.16],[145,118,112,48,.20],[225,132,120,42,.18],
 [305,110,105,40,.16],[385,138,112,44,.19],[452,112,74,34,.13],
 [185,175,94,28,.10],[335,174,88,26,.11]
];
for(const [x,y,rx,ry,alpha] of cloudBlobs){
 const g=cloudCtx.createRadialGradient(x,y,4,x,y,rx);
 g.addColorStop(0,`rgba(250,253,255,${alpha})`);
 g.addColorStop(.42,`rgba(235,244,249,${alpha*.72})`);
 g.addColorStop(.78,`rgba(221,235,243,${alpha*.22})`);
 g.addColorStop(1,'rgba(221,235,243,0)');
 cloudCtx.fillStyle=g;cloudCtx.fillRect(x-rx,y-ry,rx*2,ry*2);
}
const cloudTexture=new THREE.CanvasTexture(cloudCanvas);
const cloudMaterial=new THREE.SpriteMaterial({
 map:cloudTexture,color:0xeaf3f7,transparent:true,opacity:.88,
 depthWrite:false,fog:true
});
const alpineClouds=[];
let cloudSeed=63821;
const cloudRand=()=>{cloudSeed=(cloudSeed*1664525+1013904223)>>>0;return cloudSeed/4294967296;};
for(let i=0;i<18;i++){
 const a=i/18*Math.PI*2+(cloudRand()-.5)*.22;
 const radius=270+cloudRand()*170;
 const x=Math.cos(a)*radius,z=Math.sin(a)*radius;
 const cloud=new THREE.Sprite(cloudMaterial);
 cloud.position.set(x,112+cloudRand()*54,z);
 const width=100+cloudRand()*115;
 cloud.scale.set(width,25+cloudRand()*24,1);
 cloud.material=cloudMaterial;
 cloud.userData={baseX:x,baseY:cloud.position.y,baseZ:z,
  phase:cloudRand()*Math.PI*2,drift:1.1+cloudRand()*.8};
 scene.add(cloud);alpineClouds.push(cloud);
}
window.__SUMMIT_CLOUD_LAYER_COUNT__=alpineClouds.length;

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 1800 );
camera.position.set(0, 16, 28);

// Desktop cinematic pipeline: SSAO restores contact depth around terrain,
// trees and equipment; restrained bloom only lifts direct sun glints. Mobile
// keeps the lean forward renderer to protect frame rate and battery.
let postComposer=null;
let summitSsao=null;
let summitGrade=null;
if(!isTouchDevice){
 postComposer=new EffectComposer(renderer);
 postComposer.addPass(new RenderPass(scene,camera));
 summitSsao=new SSAOPass(scene,camera,innerWidth,innerHeight);
 summitSsao.kernelRadius=8;
 summitSsao.minDistance=.004;
 summitSsao.maxDistance=.16;
 postComposer.addPass(summitSsao);
 const summitBloom=new UnrealBloomPass(
  new THREE.Vector2(innerWidth,innerHeight),.13,.42,.88
 );
 postComposer.addPass(summitBloom);
 summitGrade=new ShaderPass({
  uniforms:{
   tDiffuse:{value:null},
   uTime:{value:0},
   uVignette:{value:.19},
   uGrain:{value:.012}
  },
  vertexShader:`varying vec2 vUv;
   void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform sampler2D tDiffuse;
   uniform float uTime;
   uniform float uVignette;
   uniform float uGrain;
   varying vec2 vUv;
   float summitFilmHash(vec2 p){
    return fract(sin(dot(p,vec2(127.1,311.7))+uTime*0.071)*43758.5453);
   }
   void main(){
    vec4 color=texture2D(tDiffuse,vUv);
    vec3 c=color.rgb;
    float luma=dot(c,vec3(.2126,.7152,.0722));
    vec3 coolShadow=vec3(.965,.985,1.015);
    vec3 warmLight=vec3(1.018,1.006,.982);
    float shadowWeight=1.0-smoothstep(.12,.78,luma);
    float highlightWeight=smoothstep(.38,.96,luma);
    c*=mix(vec3(1.0),coolShadow,shadowWeight*.22);
    c*=mix(vec3(1.0),warmLight,highlightWeight*.24);
    vec2 centered=vUv-.5;
    float vignette=1.0-uVignette*dot(centered,centered)*2.0;
    c*=clamp(vignette,.82,1.0);
    float grain=(summitFilmHash(gl_FragCoord.xy)-.5)*uGrain;
    c+=grain;
    gl_FragColor=vec4(c,color.a);
   }`
  });
 postComposer.addPass(summitGrade);
 postComposer.addPass(new OutputPass());
 window.__SUMMIT_CINEMATIC_GRADE__=true;
 postComposer.setPixelRatio(Math.min(devicePixelRatio,1.12));
 window.__SUMMIT_POST_PROCESSING__={ssao:true,bloom:true};
}else{
 window.__SUMMIT_POST_PROCESSING__={ssao:false,bloom:false};
 window.__SUMMIT_CINEMATIC_GRADE__=false;
}

const hemi = new THREE.HemisphereLight(0xdceafa, 0x53616a, 1.32);
scene.add(hemi);
// Cool alpine sky-fill lifts the shaded faces without flattening the warm sun key.
const alpineFill=new THREE.DirectionalLight(0xc8def0,.42);
alpineFill.position.set(175,95,-205);
scene.add(alpineFill);
const sun = new THREE.DirectionalLight(0xffedcf, 3.15);
sun.position.set(-180, 260, 120);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouchDevice ? 1024 : 2048, isTouchDevice ? 1024 : 2048);
sun.shadow.camera.left = -185; sun.shadow.camera.right = 185;
sun.shadow.camera.top = 185; sun.shadow.camera.bottom = -185;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 650;
sun.shadow.bias = -0.00012;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 4;
sun.target.position.set(0,0,-100);
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun.target);
scene.add(sun);
// The Sky shader renders the solar disc and atmospheric scattering.

const mat = (color, roughness=1, metalness=0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const snowMat = new THREE.MeshPhysicalMaterial({ color: 0xe5edf1, roughness: 0.82, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.62, envMapIntensity: 0.9 });
const iceMat = mat(0xb8d2df, 0.36, 0.08);
const rockMat = mat(0x59646a);
const darkRock = mat(0x39454c);
const pineMats = [mat(0x17352f), mat(0x21483d), mat(0x2b5548)];
const trunkMat = mat(0x51463b);
const woodMat = mat(0x76533a);
const roofMat = mat(0x34424a);
const glassMat = new THREE.MeshStandardMaterial({color:0x9bc6d8, roughness:0.18, metalness:0.2});
const orangeMat = mat(0xe46b25, 0.55);
const jacketMat = mat(0xd83f2f, 0.75);
const pantsMat = mat(0x202a35, 0.8);
const blackMat = mat(0x111820, 0.65);
const helmetMat = mat(0xf0f3f4, 0.35);

// Deterministic multi-scale alpine terrain. The mountain is built from several
// connected massifs, knife-edge ridges, glacial bowls and carved drainage lines
// rather than a single smooth Gaussian hill.
const gauss = (x,z,cx,cz,sx,sz,power=1) =>
  Math.exp(-Math.pow(Math.pow((x-cx)/sx,2)+Math.pow((z-cz)/sz,2),power));
// Hand-authored ridge spines: control points define the skyline and the
// shoulders between peaks, instead of relying on round procedural hill blobs.
const authoredRidges = [
 {height:25,width:13,points:[[-205,-285],[-162,-245],[-118,-204],[-72,-171],[-24,-151],[22,-145],[74,-163],[124,-201],[174,-247],[218,-291]]},
 {height:17,width:10,points:[[-238,-155],[-194,-124],[-151,-91],[-116,-48],[-78,-8]]},
 {height:19,width:11,points:[[240,-260],[204,-215],[174,-168],[151,-121],[128,-72],[112,-22]]},
 {height:12,width:9,points:[[-155,-292],[-119,-257],[-88,-222],[-61,-184]]}
];
const ridgeDistance=(x,z,points)=>{
 let best=Infinity;
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1];
  const t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
  const px=a[0]+dx*t,pz=a[1]+dz*t;
  best=Math.min(best,Math.hypot(x-px,z-pz));
 }
 return best;
};
const hash2 = (ix,iz) => {
  const n=Math.sin(ix*127.1+iz*311.7+19.19)*43758.5453123;
  return n-Math.floor(n);
};
const valueNoise = (x,z,scale) => {
  const fx=x/scale,fz=z/scale,ix=Math.floor(fx),iz=Math.floor(fz);
  const tx=fx-ix,tz=fz-iz;
  const sx=tx*tx*(3-2*tx),sz=tz*tz*(3-2*tz);
  const a=hash2(ix,iz),b=hash2(ix+1,iz),c=hash2(ix,iz+1),d=hash2(ix+1,iz+1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,sx),THREE.MathUtils.lerp(c,d,sx),sz)*2-1;
};
const terrain = (x,z) => {
  // Main summit and the broken ridgeline descending toward the resort.
  const crown=98*gauss(x,z,18,-210,94,128,1.12);
  const westPeak=73*gauss(x,z,-118,-138,70,102,1.08);
  const eastPeak=82*gauss(x,z,142,-165,78,116,1.10);
  const farPeak=61*gauss(x,z,-8,-345,108,88,1.08);
  const southShoulder=27*gauss(x,z,28,-42,180,145,1.12);
  // A narrow, elevated spine links the high peaks.
  const ridgeAxis=x-(.47*(z+205)+18);
  const ridgeWarp=valueNoise(x+31,z-17,58)*13+valueNoise(x-9,z+23,27)*5;
  const spineDistance=Math.abs(ridgeAxis+ridgeWarp);
  const spine=28*Math.exp(-(spineDistance*spineDistance)/720)*
    Math.exp(-Math.pow((z+205)/205,4));
  // Broad glacial bowls and drainage cuts shape the skiable faces.
  const westBowl=-18*gauss(x,z,-72,-92,62,68,1.05);
  const eastBowl=-21*gauss(x,z,91,-95,68,80,1.05);
  const centralGully=-11*gauss(x,z,8,-162,17,115,1.0);
  // Multi-octave ridged noise creates fractured rock and wind-carved snow.
  const warpX=valueNoise(x,z,92)*21+valueNoise(x+41,z-18,38)*7;
  const warpZ=valueNoise(x-27,z+13,84)*18;
  const n1=valueNoise(x+warpX,z+warpZ,48);
  const n2=valueNoise(x+warpX*.55,z+warpZ*.55,19);
  const n3=valueNoise(x,z,7.5);
  const ridge1=(1-Math.abs(n1))**2;
  const ridge2=(1-Math.abs(n2))**2;
  const rough=n1*2.4+n2*1.2+n3*.62+ridge1*7.2+ridge2*3.0;
  const edge=THREE.MathUtils.smoothstep(310-Math.max(Math.abs(x),Math.abs(z)),0,75);
  const sculptedRidges=authoredRidges.reduce((sum,r)=>{
    const d=ridgeDistance(x,z,r.points);
    return sum+r.height*Math.exp(-(d*d)/(r.width*r.width*1.8))*edge;
  },0);
  // Cirque headwalls and stepped rock bands create sharper alpine breaks.
  const cirqueWest=10*Math.exp(-Math.pow((Math.hypot(x+72,z+93)-54)/8,2));
  const cirqueEast=8*Math.exp(-Math.pow((Math.hypot(x-91,z+95)-62)/9,2));
  const massif=crown+westPeak+eastPeak+farPeak+southShoulder+spine+westBowl+eastBowl+centralGully;
  const cliffBands=(Math.sin((x*.19+z*.11)+valueNoise(x,z,34)*2.4)>.82?1:0)*
    Math.max(0,Math.min(1,(massif-25)/48))*2.2;
  const massifTotal=massif+sculptedRidges+cirqueWest+cirqueEast+cliffBands;
  return Math.max(1.5,2.2+massifTotal*edge+rough*edge);
};

// Soft, layered valley mist adds depth between the foreground forest and
// distant ridges. Low-opacity camera-facing volumes drift slowly with wind.
const mistCanvas=document.createElement('canvas');
mistCanvas.width=mistCanvas.height=256;
const mistCtx=mistCanvas.getContext('2d');
const mistGradient=mistCtx.createRadialGradient(128,128,8,128,128,124);
mistGradient.addColorStop(0,'rgba(225,239,246,.42)');
mistGradient.addColorStop(.34,'rgba(214,231,240,.24)');
mistGradient.addColorStop(.72,'rgba(202,222,233,.075)');
mistGradient.addColorStop(1,'rgba(202,222,233,0)');
mistCtx.fillStyle=mistGradient;mistCtx.fillRect(0,0,256,256);
const mistTexture=new THREE.CanvasTexture(mistCanvas);
const mistMaterial=new THREE.SpriteMaterial({map:mistTexture,color:0xe5f0f5,transparent:true,opacity:.48,depthWrite:false,blending:THREE.NormalBlending});
let mistSeed=7921;
const mistRand=()=>{mistSeed=(mistSeed*1664525+1013904223)>>>0;return mistSeed/4294967296;};
const valleyMist=[];
for(let i=0;i<13;i++){
 const x=(mistRand()-.5)*340,z=-160+mistRand()*265;
 const sprite=new THREE.Sprite(mistMaterial);
 sprite.position.set(x,terrain(x,z)+5+mistRand()*8,z);
 const scale=55+mistRand()*65;
 sprite.scale.set(scale,scale*.30,1);
 sprite.material=mistMaterial;
 sprite.userData={baseX:x,baseY:sprite.position.y,baseZ:z,phase:mistRand()*Math.PI*2,drift:.35+mistRand()*.55};
 scene.add(sprite);valleyMist.push(sprite);
}
window.__SUMMIT_VALLEY_MIST_COUNT__=valleyMist.length;
window.__SUMMIT_DYNAMIC_SHADOWS__=true;

const size = 620, seg = isTouchDevice ? 320 : 380;
const positions = [], colors = [], uvs = [], indices = [];
const color = new THREE.Color();
for (let iz=0; iz<=seg; iz++) {
  const z = -size/2 + size*iz/seg;
  for (let ix=0; ix<=seg; ix++) {
    const x = -size/2 + size*ix/seg;
    const y = terrain(x,z);
    positions.push(x,y,z);
    uvs.push(x/34, z/34);
    const shade = THREE.MathUtils.smoothstep(y, 8, 105);
    color.setRGB(0.76+shade*0.12, 0.83+shade*0.11, 0.87+shade*0.10);
    const variation = 0.985 + 0.015*Math.sin(x*0.17+z*0.11);
    colors.push(color.r*variation,color.g*variation,color.b*variation);
    if(ix<seg && iz<seg) {
      const a=iz*(seg+1)+ix, b=a+1, c=a+seg+1, d=c+1;
      indices.push(a,c,b,b,c,d);
    }
  }
}
const terrainGeo = new THREE.BufferGeometry();
terrainGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
terrainGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
terrainGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
terrainGeo.setIndex(indices);
terrainGeo.computeVertexNormals();
// Blend clean snow with exposed alpine rock on steep faces.
const terrainColors = terrainGeo.attributes.color;
const terrainNormals = terrainGeo.attributes.normal;
for (let i=0; i<terrainColors.count; i++) {
  const steepness = 1 - Math.max(0, terrainNormals.getY(i));
  const rock = THREE.MathUtils.smoothstep(steepness, 0.24, 0.61);
  const altitude = THREE.MathUtils.smoothstep(terrainGeo.attributes.position.getY(i), 10, 78);
  const snow = new THREE.Color(0xe4edf1);
  const stone = new THREE.Color(0x59666d).lerp(new THREE.Color(0x879397), altitude*.42);
  snow.lerp(stone, rock*.88);
  terrainColors.setXYZ(i, snow.r, snow.g, snow.b);
}
terrainColors.needsUpdate = true;

// Fine-grain snow surface texture generated locally; no external asset dependency.
const snowCanvas = document.createElement('canvas');
snowCanvas.width = snowCanvas.height = 1024;
const snowCtx = snowCanvas.getContext('2d');
snowCtx.fillStyle = '#e9f1f4';
snowCtx.fillRect(0,0,1024,1024);
let snowSeed = 4137;
const snowRand = () => { snowSeed=(snowSeed*1664525+1013904223)>>>0; return snowSeed/4294967296; };
for (let i=0; i<104000; i++) {
  const v = Math.floor(190 + snowRand()*55);
  snowCtx.fillStyle = `rgba(${v},${v+Math.min(255-v,5)},${Math.min(255,v+8)},${0.10+snowRand()*.20})`;
  const r = .35 + snowRand()*1.15;
  snowCtx.beginPath(); snowCtx.arc(snowRand()*1024,snowRand()*1024,r,0,Math.PI*2); snowCtx.fill();
}
// Fine wind-polished striations and shallow powder ripples, kept low contrast.
for(let i=0;i<3500;i++){
 const x=snowRand()*1024,y=snowRand()*1024,len=10+snowRand()*68;
 snowCtx.strokeStyle=`rgba(255,255,255,${.025+snowRand()*.075})`;
 snowCtx.lineWidth=.35+snowRand()*.85;
 snowCtx.beginPath();snowCtx.moveTo(x,y);snowCtx.quadraticCurveTo(x+len*.48,y+(snowRand()-.5)*2,x+len,y+(snowRand()-.5)*3);snowCtx.stroke();
}
for(let i=0;i<1040;i++){
 const x=snowRand()*1024,y=snowRand()*1024;
 snowCtx.fillStyle=`rgba(111,139,151,${.018+snowRand()*.035})`;
 snowCtx.beginPath();snowCtx.ellipse(x,y,2+snowRand()*8,.45+snowRand()*.8,-.08,0,Math.PI*2);snowCtx.fill();
}
// Fine wind-carved sastrugi: broken, gently curved ridges with alternating
// bright crests and cool lee-side shadows. The restrained contrast keeps the
// snow readable at distance while adding texture close to the camera.
for(let i=0;i<2300;i++){
 const x=snowRand()*1024,y=snowRand()*1024,len=8+snowRand()*96;
 const bend=(snowRand()-.5)*7,alpha=.018+snowRand()*.042;
 snowCtx.lineWidth=.35+snowRand()*.8;
 snowCtx.strokeStyle=`rgba(255,255,255,${alpha})`;
 snowCtx.beginPath();snowCtx.moveTo(x,y);snowCtx.quadraticCurveTo(x+len*.5,y+bend,x+len,y+bend*.45);snowCtx.stroke();
 if(i%3===0){
  snowCtx.strokeStyle=`rgba(105,132,148,${alpha*.42})`;
  snowCtx.lineWidth=.45;
  snowCtx.beginPath();snowCtx.moveTo(x+1,y+1.3);snowCtx.quadraticCurveTo(x+len*.5,y+bend+1.5,x+len,y+bend*.45+1);snowCtx.stroke();
 }
}
// Sparse ice grains catch the sun as tiny, non-repeating crystalline flecks.
for(let i=0;i<2900;i++){
 const x=snowRand()*1024,y=snowRand()*1024,r=.25+snowRand()*.7;
 snowCtx.fillStyle=`rgba(255,255,255,${.07+snowRand()*.12})`;
 snowCtx.beginPath();snowCtx.moveTo(x,y-r*1.8);snowCtx.lineTo(x+r,y);snowCtx.lineTo(x,y+r*1.8);snowCtx.lineTo(x-r,y);snowCtx.closePath();snowCtx.fill();
}
const snowTexture = new THREE.CanvasTexture(snowCanvas);
snowTexture.wrapS = snowTexture.wrapT = THREE.RepeatWrapping;
snowTexture.repeat.set(1,1);
snowTexture.colorSpace = THREE.SRGBColorSpace;
snowTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(),12);
const mountainMaterial = new THREE.MeshPhysicalMaterial({
 map:snowTexture,vertexColors:true,roughness:0.88,roughnessMap:snowTexture,
 bumpMap:snowTexture,bumpScale:0.34,metalness:0,clearcoat:0.055,
 clearcoatRoughness:0.72,envMapIntensity:1.08
});
// Add restrained, world-space microstructure so the snow and exposed rock do
// not read as one giant tiled texture. This is shader detail, not extra geometry.
mountainMaterial.onBeforeCompile = shader => {
 shader.vertexShader = shader.vertexShader.replace(
  '#include <common>',
  '#include <common>\nvarying vec3 vSummitWorldPosition;\nvarying vec3 vSummitWorldNormal;'
 );
 shader.vertexShader = shader.vertexShader.replace(
  '#include <beginnormal_vertex>',
  '#include <beginnormal_vertex>\nvSummitWorldNormal = normalize(mat3(modelMatrix) * objectNormal);'
 );
 shader.vertexShader = shader.vertexShader.replace(
  '#include <begin_vertex>',
  '#include <begin_vertex>\nvSummitWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;'
 );
 shader.fragmentShader = shader.fragmentShader.replace(
  '#include <common>',
  `#include <common>
varying vec3 vSummitWorldPosition;
varying vec3 vSummitWorldNormal;
float summitHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float summitNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(summitHash(i), summitHash(i + vec2(1.0,0.0)), f.x),
             mix(summitHash(i + vec2(0.0,1.0)), summitHash(i + vec2(1.0,1.0)), f.x), f.y);
}`
 );
 shader.fragmentShader = shader.fragmentShader.replace(
  '#include <color_fragment>',
  `#include <color_fragment>
  vec2 summitP = vSummitWorldPosition.xz;
  float summitBroad = summitNoise(summitP * 0.19);
  float summitFine = summitNoise(summitP * 2.8);
  float summitWind = sin((summitP.x + summitP.y * 0.38) * 1.35
                         + summitNoise(summitP * 0.055) * 5.0);
  float summitSlope = 1.0 - abs(normalize(vSummitWorldNormal).y);
  float summitRock = smoothstep(0.24, 0.64, summitSlope);
  float summitGrain = (summitFine - 0.5) * 0.065 + (summitBroad - 0.5) * 0.035;
  float summitWindCut = smoothstep(0.78, 0.98, summitWind) * 0.032;
  float summitWindShadow = smoothstep(0.76, 0.98, -summitWind) * 0.018;
  float summitSastrugi = sin(summitP.x * 0.34 + summitP.y * 0.075
    + summitNoise(summitP * 0.045) * 4.2);
  float summitRidgeLight = smoothstep(0.72, 0.96, summitSastrugi) * (1.0 - summitRock);
  float summitRidgeShade = smoothstep(0.72, 0.96, -summitSastrugi) * (1.0 - summitRock);
  float summitStrataNoise = summitNoise(vec2(summitP.x * 0.11 + summitP.y * 0.035, summitP.y * 0.16));
  float summitRockBands = smoothstep(0.54, 0.72, summitNoise(vec2(summitP.x * 0.075 + summitP.y * 0.19, summitP.y * 0.075)));
  float summitRockGrain = (summitFine - 0.5) * 0.11 + (summitStrataNoise - 0.5) * 0.055;
  float summitExposedRock = summitRock * smoothstep(0.18, 0.55, summitRockBands + summitStrataNoise * 0.12);
  vec3 snowShadowTint = vec3(0.91, 0.96, 1.0);
  vec3 rockTint = vec3(0.78, 0.81, 0.82);
  diffuseColor.rgb *= 1.0 + summitGrain + summitWindCut - summitWindShadow;
  diffuseColor.rgb *= 1.0 + summitRidgeLight * 0.035 - summitRidgeShade * 0.022;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * rockTint * (1.0 + summitRockGrain), summitExposedRock * 0.72);
  diffuseColor.rgb *= mix(vec3(1.0), snowShadowTint, (summitWindShadow + summitRidgeShade * 0.45) * (1.0 - summitRock));`
 );
 shader.fragmentShader = shader.fragmentShader.replace(
  '#include <roughnessmap_fragment>',
  `#include <roughnessmap_fragment>
  float summitSurfaceSlope = 1.0 - abs(normalize(vSummitWorldNormal).y);
  float summitSurfaceGrain = summitNoise(vSummitWorldPosition.xz * 1.7);
  float summitCrust = smoothstep(0.18, 0.62, summitNoise(vSummitWorldPosition.xz * 0.13));
  float summitPolish = smoothstep(0.74, 0.96, sin(vSummitWorldPosition.x * 0.34
    + vSummitWorldPosition.z * 0.075));
  roughnessFactor = clamp(roughnessFactor + summitSurfaceSlope * 0.055
    - summitCrust * 0.035 - summitPolish * 0.045
    + summitSurfaceGrain * 0.025, 0.64, 1.0);
`
 );
};
mountainMaterial.customProgramCacheKey = () => 'summit-world-snow-rock-v2';
window.__SUMMIT_SNOW_SURFACE_DETAIL__=true;
const mountain = new THREE.Mesh(terrainGeo,mountainMaterial);
mountain.receiveShadow = true;
scene.add(mountain);

// Real CC0 environment assets. Model geometry/materials are shared by clones.
const treePlacements = [];
const rockPlacements = [];
const bushPlacements = [];
function addRock(x,z,s=1) { rockPlacements.push({x,z,s}); }
function addTree(x,z,scale=1) { treePlacements.push({x,z,scale}); }

let seed=9217;
const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<1250;i++){
  const x=(rand()-.5)*520,z=(rand()-.5)*520;
  const y=terrain(x,z);
  const runCorridor=Math.abs(x-(z*.12+5))<13 && z<80;
  if(y>9&&y<72&&!runCorridor) addTree(x,z,.72+rand()*.72);
}
for(let i=0;i<170;i++){
  const x=(rand()-.5)*440,z=(rand()-.5)*420;
  if(terrain(x,z)>15) addRock(x,z,.7+rand()*2.2);
}
for(let i=0;i<310;i++){
  const x=(rand()-.5)*470,z=(rand()-.5)*470;
  const y=terrain(x,z);
  const runCorridor=Math.abs(x-(z*.12+5))<10&&z<80;
  if(y>5&&y<42&&!runCorridor)bushPlacements.push({x,z,scale:.55+rand()*.9});
}

// Put full-detail scenery where the rider and chase camera see it first.
// The remaining forest and boulders use efficient instanced geometry.
const nearSpawn=(a,b)=>Math.hypot(a.x-18,a.z+195)-Math.hypot(b.x-18,b.z+195);
treePlacements.sort(nearSpawn);
rockPlacements.sort(nearSpawn);

// Low-detail fallback is used only if a remote CC0 model cannot be loaded.
function addFallbackTree(x,z,scale=1) {
  const y=terrain(x,z), g=new THREE.Group();
  g.position.set(x,y,z);g.scale.setScalar(scale);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.3,2.4,7),trunkMat);
  trunk.position.y=1.2;trunk.castShadow=true;trunk.receiveShadow=true;g.add(trunk);
  for(let i=0;i<4;i++){
    const crown=new THREE.Mesh(new THREE.ConeGeometry(1.65-i*.28,3.4-i*.45,8),pineMats[i%3]);
    crown.position.y=2.1+i*.82;crown.castShadow=true;crown.receiveShadow=true;g.add(crown);
  }
  scene.add(g);
}
function addFallbackRock(x,z,s=1) {
  const mesh=new THREE.Mesh(new THREE.DodecahedronGeometry(s,1),rockMat);
  mesh.position.set(x,terrain(x,z)+s*.28,z);mesh.scale.set(1.35,.65,1);
  mesh.rotation.y=rand()*6;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
}
function addModelClones(url, placements, targetHeight, limit, onFallback) {
  const loader=new GLTFLoader();
  loader.load(url, gltf=>{
    const source=gltf.scene;
    source.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(source);
    const height=Math.max(.001,bounds.max.y-bounds.min.y);
    const scaleBase=targetHeight/height;
    const count=Math.min(limit,placements.length);
    for(let i=0;i<count;i++){
      const p=placements[i], instance=source.clone(true);
      const scale=scaleBase*(p.scale||p.s||1);
      instance.scale.setScalar(scale);
      instance.position.set(
        p.x-(bounds.min.x+bounds.max.x)*.5*scale,
        terrain(p.x,p.z)-bounds.min.y*scale,
        p.z-(bounds.min.z+bounds.max.z)*.5*scale
      );
      instance.rotation.y=rand()*Math.PI*2;
      instance.traverse(node=>{
        if(node.isMesh){node.castShadow=false;node.receiveShadow=true;}
      });
      scene.add(instance);
    }
    window.__SUMMIT_PRIMARY_MODELS_LOADED__=(window.__SUMMIT_PRIMARY_MODELS_LOADED__||0)+count;
    console.info(`SUMMIT loaded ${count} CC0 models:`,url);
  },undefined,error=>{
    console.warn('SUMMIT model load failed; using fallback geometry:',url,error);
    placements.slice(0,Math.min(limit,placements.length)).forEach(p=>onFallback(p.x,p.z,p.scale||p.s||1));
  });
}
// Use two distinct, locally bundled CC0 conifer models in the near and
// mid-ground forest. Shared source geometry keeps clone memory overhead low.
addModelClones(
  './assets/environment/pine/pine_sapling_small_1k.gltf',
  treePlacements.slice(0,120), 7.8, 120, addFallbackTree
);
addModelClones(
  './assets/environment/pine/pine_sapling_small_1k.gltf',
  treePlacements.slice(120,220), 8.6, 100, addFallbackTree
);
addModelClones(
  './assets/environment/boulder/boulder_01_1k.gltf',
  rockPlacements, 3.2, 32, addFallbackRock
);

// Wind-shaped snow deposition around obstacles. These are actual raised,
 // asymmetric snow forms following the terrain, not flat white decals.
function buildSnowDrifts(){
 const verts=[],uv=[],indices=[];
 const obstacles=[
  ...treePlacements.map(p=>({x:p.x,z:p.z,r:1.05*(p.scale||1),h:.5*(p.scale||1)})),
  ...rockPlacements.map(p=>({x:p.x,z:p.z,r:1.0*(p.s||1),h:.36*(p.s||1)})),
  ...bushPlacements.map(p=>({x:p.x,z:p.z,r:.9*p.scale,h:.4*p.scale}))
 ];
 const radial=12,rings=5;
 // Prevailing wind moves loose powder toward the lee side; gusts are handled
 // by the live particle system, while terrain deposits remain persistent.
 const wind=new THREE.Vector2(.82,.57).normalize();
 for(const o of obstacles){
  const base=verts.length/3;
  const centerY=terrain(o.x,o.z)+o.h*.10;
  verts.push(o.x,centerY,o.z);uv.push(o.x/5,o.z/5);
  for(let k=1;k<=rings;k++){
   const t=k/rings;
   for(let j=0;j<radial;j++){
    const a=j/radial*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
    const along=ca*wind.x+sa*wind.y;
    const across=-ca*wind.y+sa*wind.x;
    const leeStretch=along>0?1+along*.62:1;
    const windwardBank=along<-.35?1+(-along-.35)*.24:1;
    const rx=o.r*leeStretch*windwardBank;
    const rz=o.r*(.88+Math.max(0,along)*.42);
    const x=o.x+ca*rx*t,z=o.z+sa*rz*t;
    const mound=o.h*Math.pow(Math.max(0,1-t*t),1.48);
    const shoulder=o.h*.20*Math.exp(-Math.pow((along+.12)/.34,2))*Math.max(0,-along);
    const ripple=1+.045*Math.sin(a*5+o.x*.17+o.z*.11);
    const y=terrain(x,z)+(mound+shoulder)*ripple;
    verts.push(x,y,z);uv.push(x/4.5,z/4.5);
   }
  }
  for(let j=0;j<radial;j++)indices.push(base,base+1+j,base+1+(j+1)%radial);
  for(let k=0;k<rings-1;k++)for(let j=0;j<radial;j++){
   const a=base+1+k*radial+j,b=base+1+k*radial+(j+1)%radial;
   const c=a+radial,d=b+radial;
   indices.push(a,b,c,b,d,c);
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 const material=new THREE.MeshPhysicalMaterial({
  color:0xf1f6f8,map:snowTexture,bumpMap:snowTexture,bumpScale:.075,
  roughness:.76,clearcoat:.16,clearcoatRoughness:.56,envMapIntensity:1.08,
  side:THREE.DoubleSide
 });
 const drifts=new THREE.Mesh(geo,material);
 drifts.receiveShadow=true;drifts.castShadow=true;scene.add(drifts);
}
function buildSnowBushes(){
 const group=new THREE.Group();
 const stemMat=new THREE.MeshStandardMaterial({color:0x34483c,roughness:.95});
 const snowTip=new THREE.MeshPhysicalMaterial({color:0xeaf2f5,roughness:.78,clearcoat:.08});
 for(const p of bushPlacements){
  const g=new THREE.Group();g.position.set(p.x,terrain(p.x,p.z),p.z);g.scale.setScalar(p.scale);
  for(let k=0;k<5;k++){
   const a=k/5*Math.PI*2+rand()*.3,len=.65+rand()*.55;
   const branch=new THREE.Mesh(new THREE.CylinderGeometry(.025,.055,len,5),stemMat);
   branch.position.set(Math.cos(a)*.22,len*.36,Math.sin(a)*.22);
   branch.rotation.z=Math.cos(a)*.72;branch.rotation.x=Math.sin(a)*.72;g.add(branch);
   const cap=new THREE.Mesh(new THREE.SphereGeometry(.19+rand()*.12,7,5),snowTip);
   cap.position.set(Math.cos(a)*.43,len*.65,Math.sin(a)*.43);cap.scale.y=.55;cap.castShadow=true;g.add(cap);
  }
  const crown=new THREE.Mesh(new THREE.SphereGeometry(.36,8,6),snowTip);
  crown.position.y=.52;crown.scale.set(1,.7,1);crown.castShadow=true;g.add(crown);
  group.add(g);
 }
 scene.add(group);
}
buildSnowBushes();


// Efficient but deliberately varied distant forest. Three silhouettes are
// distributed by a stable placement hash: narrow alpine fir, layered spruce,
// and wind-bent broad crown. Snow caps are separate instanced geometry.
function addInstancedForest(placements, detailedCount) {
 const distant=placements.slice(detailedCount);if(!distant.length)return;
 const dummy=new THREE.Object3D();
 const trunkGeo=new THREE.CylinderGeometry(.12,.24,1,7);
 const trunk=new THREE.InstancedMesh(trunkGeo,trunkMat,distant.length);
 const species=[
  {crown:new THREE.ConeGeometry(1,1,9),snow:new THREE.ConeGeometry(.78,.18,9),layers:4,spread:1.0,height:1.0,lean:.04},
  {crown:new THREE.SphereGeometry(1,10,7),snow:new THREE.SphereGeometry(1,8,6),layers:3,spread:1.12,height:.82,lean:.10},
  {crown:new THREE.ConeGeometry(1,1,7),snow:new THREE.SphereGeometry(1,8,5),layers:5,spread:.82,height:1.16,lean:.17}
 ];
 const batches=species.map(sp=>({
  sp,
  crowns:Array.from({length:sp.layers},(_,k)=>new THREE.InstancedMesh(sp.crown,
   pineMats[(k+(sp.layers===3?1:0))%pineMats.length],distant.length)),
  snow:Array.from({length:sp.layers},()=>new THREE.InstancedMesh(sp.snow,snowMat,distant.length))
 }));
 const counts=new Array(3).fill(0);
 distant.forEach((p,i)=>{
  const scale=(p.scale||1),y=terrain(p.x,p.z),rot=rand()*Math.PI*2;
  const speciesIndex=Math.floor(hash2(Math.round(p.x*2),Math.round(p.z*2))*3);
  const batch=batches[speciesIndex],sp=batch.sp,slot=counts[speciesIndex]++;
  dummy.position.set(p.x,y+.5*scale,p.z);dummy.rotation.set(0,rot,0);dummy.scale.set(.9*scale,1.5*scale,.9*scale);dummy.updateMatrix();trunk.setMatrixAt(i,dummy.matrix);
  for(let k=0;k<sp.layers;k++){
   const t=k/(sp.layers-1||1),h=(2.0+t*5.2)*sp.height*scale;
   const radius=(1.55-t*.20)*sp.spread*scale;
   const crown=batch.crowns[k];
   dummy.position.set(p.x+Math.sin(rot)*sp.lean*h*.12,y+h,p.z+Math.cos(rot)*sp.lean*h*.12);
   dummy.rotation.set(sp.lean*.45,rot,0);dummy.scale.set(radius,1.65*scale*sp.height*(1-t*.22),radius);dummy.updateMatrix();crown.setMatrixAt(slot,dummy.matrix);
   const cap=batch.snow[k];
   dummy.position.y+=.78*scale;dummy.scale.set(radius*.62,.16*scale,radius*.62);dummy.updateMatrix();cap.setMatrixAt(slot,dummy.matrix);
  }
 });
 trunk.count=distant.length;trunk.castShadow=true;trunk.receiveShadow=true;scene.add(trunk);
 for(const batch of batches){
  batch.crowns.forEach(mesh=>{mesh.count=counts[batches.indexOf(batch)];mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);});
  batch.snow.forEach(mesh=>{mesh.count=counts[batches.indexOf(batch)];mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);});
 }
}
function addInstancedRocks(placements,detailedCount) {
  const distant=placements.slice(detailedCount);if(!distant.length)return;
  const mesh=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),rockMat,distant.length);
  const dummy=new THREE.Object3D();
  distant.forEach((p,i)=>{const scale=p.s||1;dummy.position.set(p.x,terrain(p.x,p.z)+scale*.28,p.z);dummy.rotation.set(rand()*.3,rand()*Math.PI*2,rand()*.3);dummy.scale.set(1.35*scale,.65*scale,scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
}
addInstancedForest(treePlacements,220);
addInstancedRocks(rockPlacements,32);

 
// Hundreds of low-cost alpine micro-details break up repeated terrain surfaces.
// Twenty-one families x ten geometry variants = 210 distinct procedural prop meshes.
function buildAlpineMicroDetails(){
 const families=[
  {kind:'log',mat:new THREE.MeshStandardMaterial({color:0x51483d,roughness:.98}),count:90},
  {kind:'dead-branch',mat:new THREE.MeshStandardMaterial({color:0x665b4c,roughness:1}),count:170},
  {kind:'stump',mat:new THREE.MeshStandardMaterial({color:0x554b3e,roughness:1}),count:65},
  {kind:'exposed-root',mat:new THREE.MeshStandardMaterial({color:0x4c453b,roughness:1}),count:110},
  {kind:'dirty-snow',mat:new THREE.MeshStandardMaterial({color:0xaaa99e,roughness:.98}),count:180},
  {kind:'packed-snow',mat:new THREE.MeshPhysicalMaterial({color:0xd7e2e7,roughness:.9,clearcoat:.05}),count:180},
  {kind:'blue-ice',mat:new THREE.MeshPhysicalMaterial({color:0x8eafbd,roughness:.24,metalness:.02,transmission:.08,clearcoat:.55}),count:75},
  {kind:'stone-chip',mat:new THREE.MeshStandardMaterial({color:0x626b70,roughness:.95}),count:180},
  {kind:'frozen-grass',mat:new THREE.MeshStandardMaterial({color:0x5c6652,roughness:1}),count:100},
  {kind:'pine-litter',mat:new THREE.MeshStandardMaterial({color:0x716c5a,roughness:1}),count:120},
  {kind:'snow-crust',mat:new THREE.MeshPhysicalMaterial({color:0xe2edf0,roughness:.62,clearcoat:.22}),count:150},
  {kind:'pine-cone',mat:new THREE.MeshStandardMaterial({color:0x594333,roughness:1}),count:95},
  {kind:'lichen-rock',mat:new THREE.MeshStandardMaterial({color:0x777b61,roughness:1}),count:125},
  {kind:'ice-shard',mat:new THREE.MeshPhysicalMaterial({color:0x9fc8d8,roughness:.2,transmission:.12,clearcoat:.7}),count:90},
  {kind:'twig-cluster',mat:new THREE.MeshStandardMaterial({color:0x51483d,roughness:1}),count:130},
  {kind:'snow-ripple',mat:new THREE.MeshPhysicalMaterial({color:0xe7f0f3,roughness:.72,clearcoat:.12}),count:130},
  {kind:'meltwater',mat:new THREE.MeshPhysicalMaterial({color:0x789eaf,roughness:.18,metalness:.04,transmission:.18,clearcoat:.8}),count:70},
  {kind:'frosted-rock',mat:new THREE.MeshStandardMaterial({color:0x899397,roughness:.92}),count:105},
  {kind:'pine-needle-cluster',mat:new THREE.MeshStandardMaterial({color:0x39483d,roughness:1}),count:110},
  {kind:'ice-crust',mat:new THREE.MeshPhysicalMaterial({color:0xc4dce5,roughness:.3,metalness:.02,clearcoat:.7}),count:100},
  {kind:'snow-buried-log',mat:new THREE.MeshStandardMaterial({color:0x5b5144,roughness:1}),count:75}
 ];
 const variantsPerFamily=10;
 const dummy=new THREE.Object3D();
 const tempColor=new THREE.Color();
 let made=0;
 for(const family of families){
  for(let v=0;v<variantsPerFamily;v++){
   const variantCount=Math.ceil(family.count/variantsPerFamily);
   let geometry;
   const variation=.72+v*.065;
   if(family.kind==='log')geometry=new THREE.CylinderGeometry(.075*variation,.11*variation,1.3+v*.13,5+(v%3));
   else if(family.kind==='dead-branch'||family.kind==='exposed-root')geometry=new THREE.CylinderGeometry(.018*variation,.052*variation,.65+v*.09,4+(v%3));
   else if(family.kind==='stump')geometry=new THREE.CylinderGeometry(.16*variation,.23*variation,.35+v*.045,5+(v%4));
   else if(family.kind==='stone-chip')geometry=new THREE.DodecahedronGeometry(.16+v*.035,v%2);
   else if(family.kind==='frozen-grass')geometry=new THREE.ConeGeometry(.045+v*.006,.34+v*.035,4+(v%3));
   else if(family.kind==='pine-litter')geometry=new THREE.ConeGeometry(.035+v*.004,.5+v*.04,5);
   else if(family.kind==='pine-cone')geometry=new THREE.ConeGeometry(.105+v*.008,.28+v*.018,6+(v%3));
   else if(family.kind==='ice-shard')geometry=new THREE.ConeGeometry(.09+v*.009,.42+v*.045,5+(v%3));
   else if(family.kind==='twig-cluster')geometry=new THREE.CylinderGeometry(.012*variation,.032*variation,.8+v*.07,4);
   else if(family.kind==='snow-buried-log')geometry=new THREE.CylinderGeometry(.055*variation,.085*variation,1.05+v*.11,5);
   else if(family.kind==='frosted-rock')geometry=new THREE.DodecahedronGeometry(.34+v*.045,v%2);
   else if(family.kind==='pine-needle-cluster')geometry=new THREE.ConeGeometry(.07+v*.008,.26+v*.025,5+(v%3));
   else geometry=new THREE.SphereGeometry(.55+v*.045,9+(v%3),5);
   geometry.computeVertexNormals();
   const mesh=new THREE.InstancedMesh(geometry,family.mat,variantCount);
   mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;
   let placed=0,attempts=0;
   while(placed<variantCount&&attempts<variantCount*24){
    attempts++;
    const x=(rand()-.5)*520,z=(rand()-.5)*520,y=terrain(x,z);
    const runCorridor=Math.abs(x-(z*.12+5))<12&&z<90;
    if(y<4||y>68||runCorridor)continue;
    const hash=(v*13+placed*7+families.indexOf(family)*3)%variantsPerFamily;
    if(hash!==v)continue;
    const flatPatch=['dirty-snow','packed-snow','blue-ice','snow-crust','lichen-rock','snow-ripple','meltwater','ice-crust'].includes(family.kind);
    const size=flatPatch?.45+rand()*1.1:.55+rand()*1.3;
    dummy.position.set(x,y+(flatPatch?.025:.08),z);
    dummy.rotation.set((rand()-.5)*.24,rand()*Math.PI*2,0);
    if(['log','dead-branch','exposed-root','pine-litter','twig-cluster','snow-buried-log'].includes(family.kind))dummy.rotation.z=Math.PI/2+(rand()-.5)*.24;
    if(['frozen-grass','ice-shard','pine-needle-cluster'].includes(family.kind))dummy.rotation.set((rand()-.5)*.4,rand()*Math.PI*2,(rand()-.5)*.4);
    if(flatPatch)dummy.scale.set(size,.045+rand()*.035,size*(.55+rand()*.4));
    else if(family.kind==='pine-cone')dummy.scale.set(.7+rand()*.6,.7+rand()*.7,.7+rand()*.6);
    else if(family.kind==='stone-chip')dummy.scale.set(size*(.7+rand()*.6),size*(.35+rand()*.35),size*(.65+rand()*.55));
    else dummy.scale.set(size*(.55+rand()*.65),size*(.6+rand()*.65),size*(.55+rand()*.65));
    dummy.updateMatrix();mesh.setMatrixAt(placed,dummy.matrix);
    tempColor.setHSL(.085+rand()*.055,.08+rand()*.22,.28+rand()*.26);
    if(family.kind==='blue-ice')tempColor.setHSL(.54,.22,.64+rand()*.12);
    if(family.kind==='packed-snow')tempColor.setHSL(.55,.12,.78+rand()*.1);
    if(family.kind==='dirty-snow')tempColor.setHSL(.12,.08,.57+rand()*.12);
    if(family.kind==='frozen-grass')tempColor.setHSL(.24,.18,.28+rand()*.12);
    if(family.kind==='snow-crust')tempColor.setHSL(.56,.12,.82+rand()*.1);
    if(family.kind==='pine-cone'||family.kind==='twig-cluster')tempColor.setHSL(.075,.28,.25+rand()*.18);
    if(family.kind==='lichen-rock')tempColor.setHSL(.22,.14,.42+rand()*.16);
    if(family.kind==='ice-shard')tempColor.setHSL(.54,.3,.7+rand()*.15);
    if(family.kind==='snow-ripple')tempColor.setHSL(.56,.12,.84+rand()*.1);
    if(family.kind==='meltwater')tempColor.setHSL(.55,.24,.48+rand()*.14);
    if(family.kind==='frosted-rock')tempColor.setHSL(.55,.08,.48+rand()*.18);
    if(family.kind==='pine-needle-cluster')tempColor.setHSL(.27,.18,.25+rand()*.12);
    if(family.kind==='ice-crust')tempColor.setHSL(.55,.2,.72+rand()*.12);
    if(family.kind==='snow-buried-log')tempColor.setHSL(.09,.16,.3+rand()*.12);
    mesh.setColorAt(placed,tempColor);placed++;
   }
   mesh.count=placed;mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   scene.add(mesh);made++;
  }
 }
 window.__SUMMIT_DETAIL_VARIANTS__=made;
 console.info('SUMMIT procedural micro-detail variants:',made);
}
buildAlpineMicroDetails();

// Load up to 100 unique, locally bundled Poly Haven CC0 glTF micro-assets.
// Each unique source model is placed once in the world; all files are local.
async function loadAlpineDetailLibrary(){
 try{
  const response=await fetch('./assets/environment/details/manifest.json');
  if(!response.ok)throw new Error('CC0 detail manifest unavailable');
  const manifest=await response.json();
  const wanted=new Set([
   'fir_sapling','pine_sapling_small',
   'tree_stump_01','tree_stump_02','dead_tree_trunk','dead_tree_trunk_02',
   'dry_branches_medium_01','pine_roots','root_cluster_01','root_cluster_02','single_root',
   'fern_02','nettle_plant','shrub_01','shrub_02','shrub_03','shrub_04',
   'rock_09','rock_07','rock_moss_set_01','rock_moss_set_02','stone_01','boulder_01',
   'moss_01'
  ]);
  const assets=(manifest.assets||[]).filter(asset=>wanted.has(asset.slug));
  window.__SUMMIT_DETAIL_ASSETS_TOTAL__=assets.length;
  window.__SUMMIT_DETAIL_MODELS_TOTAL__=assets.length;
  const loader=new GLTFLoader();
  let loaded=0,loadedAssets=0;
  const loadOne=asset=>new Promise(resolve=>loader.load(asset.path,gltf=>{
   const source=gltf.scene;source.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(source);
   const size=bounds.getSize(new THREE.Vector3());
   const tree=/fir_sapling|pine_sapling/.test(asset.slug);
   const rock=/rock|stone|boulder/.test(asset.slug);
   const shrub=/shrub|fern|nettle/.test(asset.slug);
   const target=tree?7.2:rock?2.35:shrub?1.45:2.15;
   const dimension=tree?Math.max(.01,size.y):Math.max(.01,size.x,size.y,size.z);
   const scale=target/dimension;
   const copies=tree?18:rock?5:shrub?7:4;
   for(let n=0;n<copies;n++){
    let x=0,z=0,y=0,found=false;
    for(let tries=0;tries<35;tries++){
     x=(rand()-.5)*510;z=(rand()-.5)*510;y=terrain(x,z);
     const forestFloor=y>5&&y<39;
     const mountainRock=y>18&&y<92;
     const clearOfRun=!(Math.abs(x-(z*.12+5))<13&&z<95);
     if(clearOfRun&&(tree||shrub?forestFloor:rock?mountainRock:forestFloor)){found=true;break;}
    }
    if(!found)continue;
    const instance=source.clone(true);
    const instanceScale=scale*(.78+rand()*.46);
    instance.scale.setScalar(instanceScale);
    instance.position.set(
     x-(bounds.min.x+bounds.max.x)*.5*instanceScale,
     y-bounds.min.y*instanceScale,
     z-(bounds.min.z+bounds.max.z)*.5*instanceScale
    );
    instance.rotation.y=rand()*Math.PI*2;
    if(!tree&&!shrub){instance.rotation.x+=(rand()-.5)*.16;instance.rotation.z+=(rand()-.5)*.13;}
    instance.traverse(node=>{if(node.isMesh){node.castShadow=false;node.receiveShadow=true;}});
    scene.add(instance);loaded++;
   }
   loadedAssets++;
   resolve();
  },undefined,error=>{console.warn('SUMMIT CC0 detail asset failed:',asset.slug,error);resolve();}));
  for(let i=0;i<assets.length;i+=4){
   await Promise.all(assets.slice(i,i+4).map(loadOne));
   window.__SUMMIT_DETAIL_MODELS_LOADED__=loaded;
   window.__SUMMIT_DETAIL_ASSETS_LOADED__=loadedAssets;
  }
  console.info('SUMMIT CC0 detail library loaded:',loadedAssets,'assets /',loaded,'placed models');
 }catch(error){console.warn('SUMMIT CC0 detail library unavailable:',error.message);}
}
window.__SUMMIT_DETAIL_ASSETS_TOTAL__=0;
window.__SUMMIT_DETAIL_ASSETS_LOADED__=0;
window.__SUMMIT_DETAIL_MODELS_TOTAL__=0;
window.__SUMMIT_DETAIL_MODELS_LOADED__=0;
loadAlpineDetailLibrary();

// Distant jagged alpine skyline. Faceted rock buttresses and irregular
// snow caps replace the repeated cone silhouettes of the early prototype.
function makeDistantPeak(radius,height){
  const levels=[0,.24,.52,.78,1], radii=[1,.79,.48,.22,0];
  const sides=9,verts=[],cols=[],indices=[];
  const stone=new THREE.Color(0x59666c),snow=new THREE.Color(0xeaf2f5);
  const ringJitter=[];
  for(let k=0;k<levels.length-1;k++){
    ringJitter[k]=Array.from({length:sides},()=>.78+rand()*.42);
  }
  for(let k=0;k<levels.length;k++){
    for(let j=0;j<sides;j++){
      const a=j/sides*Math.PI*2;
      const jitter=k===levels.length-1?0:ringJitter[k][j];
      const rr=radius*radii[k]*jitter;
      const y=height*levels[k]+(k===levels.length-1?0:(rand()-.5)*height*.045);
      verts.push(Math.cos(a)*rr,y,Math.sin(a)*rr);
      const snowline=.57+valueNoise(Math.cos(a)*radius,Math.sin(a)*radius,24)*.13;
      const c=THREE.MathUtils.smoothstep(levels[k],snowline,.94);
      const mixed=stone.clone().lerp(snow,c);
      cols.push(mixed.r,mixed.g,mixed.b);
    }
  }
  for(let k=0;k<levels.length-1;k++)for(let j=0;j<sides;j++){
    const a=k*sides+j,b=k*sides+(j+1)%sides,c=(k+1)*sides+j,d=(k+1)*sides+(j+1)%sides;
    indices.push(a,c,b,b,c,d);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,flatShading:true}));
}
for(let i=0;i<22;i++){
  const a=i/22*Math.PI*2, d=470+rand()*95;
  const x=Math.cos(a)*d,z=Math.sin(a)*d;
  const h=125+rand()*145,r=68+rand()*62;
  const peak=makeDistantPeak(r,h);
  peak.position.set(x,h*.16-10,z);peak.rotation.y=rand()*Math.PI*2;
  peak.castShadow=true;peak.receiveShadow=true;scene.add(peak);
}

// Ski run markers and lift line
const liftPoints=[new THREE.Vector3(-42,terrain(-42,80)+3,80),new THREE.Vector3(-20,terrain(-20,-70)+3,-70),new THREE.Vector3(12,terrain(12,-225)+3,-225)];
const cableMat=new THREE.MeshStandardMaterial({color:0x303940,metalness:.7,roughness:.35});
function cable(a,b){
 const dir=new THREE.Vector3().subVectors(b,a), mid=a.clone().add(b).multiplyScalar(.5);
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,dir.length(),8),cableMat);
 mesh.position.copy(mid);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());scene.add(mesh);
}
cable(liftPoints[0],liftPoints[1]);cable(liftPoints[1],liftPoints[2]);
function addLiftChairs(a,b,count){
 const dir=new THREE.Vector3().subVectors(b,a);
 for(let i=1;i<=count;i++){
  const t=i/(count+1), p=a.clone().addScaledVector(dir,t);
  const hanger=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.1,6),cableMat);
  hanger.position.copy(p).add(new THREE.Vector3(0,-1.05,0));scene.add(hanger);
  const seat=new THREE.Group();seat.position.copy(p).add(new THREE.Vector3(0,-2.2,0));
  const cushion=new THREE.Mesh(new THREE.BoxGeometry(2.2,.18,.55),orangeMat);cushion.position.y=-.05;seat.add(cushion);
  const back=new THREE.Mesh(new THREE.BoxGeometry(2.2,.9,.14),roofMat);back.position.set(0,.38,-.23);seat.add(back);
  const bar=new THREE.Mesh(new THREE.BoxGeometry(2.3,.08,.08),cableMat);bar.position.set(0,-.5,.38);seat.add(bar);
  scene.add(seat);
 }
}
addLiftChairs(liftPoints[0],liftPoints[1],5);
addLiftChairs(liftPoints[1],liftPoints[2],5);
for(const p of liftPoints){
 const tower=new THREE.Group();tower.position.copy(p);
 const legGeo=new THREE.CylinderGeometry(.22,.3,8,8);
 for(const dx of [-2,2]){
  const leg=new THREE.Mesh(legGeo,roofMat);leg.position.set(dx,3,0);leg.rotation.z=dx*.035;leg.castShadow=true;tower.add(leg);
 }
 const cross=new THREE.Mesh(new THREE.BoxGeometry(5,.35,.45),roofMat);cross.position.y=7;tower.add(cross);
 const wheel=new THREE.Mesh(new THREE.TorusGeometry(.65,.12,8,16),cableMat);wheel.position.y=7.3;wheel.rotation.y=Math.PI/2;tower.add(wheel);
 scene.add(tower);
}

// Small base lodge
function lodge(x,z,s=1){
 const g=new THREE.Group();g.position.set(x,terrain(x,z),z);g.scale.setScalar(s);
 const body=new THREE.Mesh(new THREE.BoxGeometry(13,5,9),woodMat);
 body.position.y=2.5;body.castShadow=true;body.receiveShadow=true;g.add(body);
 const foundation=new THREE.Mesh(new THREE.BoxGeometry(13.5,.55,9.5),darkRock);
 foundation.position.y=.28;foundation.castShadow=true;g.add(foundation);
 // Two sloped roof planes form a proper alpine gable rather than a pyramid.
 const roofA=new THREE.Mesh(new THREE.BoxGeometry(7.15,.32,10),roofMat);
 roofA.position.set(-3.18,6.28,0);roofA.rotation.z=.37;roofA.castShadow=true;g.add(roofA);
 const roofB=roofA.clone();roofB.position.x=3.18;roofB.rotation.z=-.37;g.add(roofB);
 const ridge=new THREE.Mesh(new THREE.BoxGeometry(.42,.42,10.25),darkRock);
 ridge.position.set(0,7.55,0);ridge.castShadow=true;g.add(ridge);
 const chimney=new THREE.Mesh(new THREE.BoxGeometry(1.05,3.2,1.1),rockMat);
 chimney.position.set(-4.2,7.1,-2.6);chimney.castShadow=true;g.add(chimney);
 const windowFrame=new THREE.MeshStandardMaterial({color:0x26343a,roughness:.72});
 const windowGlass=new THREE.MeshStandardMaterial({color:0xffd99a,emissive:0xffa94f,emissiveIntensity:.28,roughness:.28});
 for(const xx of [-4.0,0,4.0]){
  const frame=new THREE.Mesh(new THREE.BoxGeometry(2.15,1.8,.2),windowFrame);
  frame.position.set(xx,3.15,4.58);g.add(frame);
  const pane=new THREE.Mesh(new THREE.BoxGeometry(1.82,1.48,.08),windowGlass);
  pane.position.set(xx,3.17,4.7);g.add(pane);
  const mullion=new THREE.Mesh(new THREE.BoxGeometry(.09,1.5,.1),windowFrame);
  mullion.position.set(xx,3.17,4.76);g.add(mullion);
 }
 // Covered entry and timber posts establish a readable resort front.
 const porchRoof=new THREE.Mesh(new THREE.BoxGeometry(5.2,.24,2.5),roofMat);
 porchRoof.position.set(0,5.25,5.45);g.add(porchRoof);
 for(const xx of [-2.2,2.2]){
  const post=new THREE.Mesh(new THREE.BoxGeometry(.22,3.2,.22),woodMat);
  post.position.set(xx,3.55,6.25);post.castShadow=true;g.add(post);
 }
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.35,2.7,.14),darkRock);
 door.position.set(0,1.9,4.66);g.add(door);
 scene.add(g);
}
lodge(-65,95,1.15);lodge(-82,112,.65);lodge(-48,111,.7);

// Rider group, deliberately modular for later replacement with an authored rigged model
const rider=new THREE.Group();
const fallbackRider=new THREE.Group();rider.add(fallbackRider);
const riderModels={snowboard:null,skier:null};
const riderMixers=[];
const riderRigControllers=[];
const fallbackArms=[],fallbackLegs=[],fallbackElbows=[],fallbackKnees=[];
const board=new THREE.Mesh(new THREE.BoxGeometry(1.0,.12,3.2),orangeMat);board.position.y=.12;board.castShadow=true;fallbackRider.add(board);
const skiGroup=new THREE.Group();fallbackRider.add(skiGroup);
for(const side of [-1,1]){
 const ski=new THREE.Mesh(new THREE.BoxGeometry(.18,.10,3.45),orangeMat);
 ski.position.set(side*.34,.13,0);ski.castShadow=true;skiGroup.add(ski);
 const tip=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),orangeMat);
 tip.position.set(side*.34,.16,-1.68);tip.scale.set(1,.7,1.4);skiGroup.add(tip);
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,2.0,6),blackMat);
 pole.position.set(side*.72,1.0,.2);pole.rotation.z=side*.18;skiGroup.add(pole);
}
skiGroup.visible=false;
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.9,5,10),jacketMat);torso.position.y=1.65;torso.castShadow=true;fallbackRider.add(torso);
const hips=new THREE.Mesh(new THREE.BoxGeometry(.72,.42,.5),pantsMat);hips.position.set(0,1.05,0);fallbackRider.add(hips);
const head=new THREE.Mesh(new THREE.SphereGeometry(.36,16,12),helmetMat);head.position.set(0,2.55,-.05);head.castShadow=true;fallbackRider.add(head);
const visor=new THREE.Mesh(new THREE.BoxGeometry(.53,.13,.12),blackMat);visor.position.set(0,2.58,.28);fallbackRider.add(visor);
const goggleLens=new THREE.Mesh(new THREE.BoxGeometry(.48,.15,.075),glassMat);goggleLens.position.set(0,2.58,.345);fallbackRider.add(goggleLens);
const goggleBand=new THREE.Mesh(new THREE.BoxGeometry(.72,.075,.06),blackMat);goggleBand.position.set(0,2.58,-.015);fallbackRider.add(goggleBand);
// Jacket construction details: front zip, chest pockets, shoulder seams and a compact pack.
const zipper=new THREE.Mesh(new THREE.BoxGeometry(.035,.72,.025),blackMat);zipper.position.set(0,1.66,.47);fallbackRider.add(zipper);
for(const side of [-1,1]){
 const pocket=new THREE.Mesh(new THREE.BoxGeometry(.19,.24,.035),orangeMat);
 pocket.position.set(side*.27,1.48,.455);fallbackRider.add(pocket);
 const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.24,12,9),jacketMat);
 shoulder.position.set(side*.43,1.99,0);shoulder.scale.set(1,.82,1);fallbackRider.add(shoulder);
}
const pack=new THREE.Group();pack.position.set(0,1.76,-.43);fallbackRider.add(pack);
const packBody=new THREE.Mesh(new THREE.BoxGeometry(.56,.78,.25),pantsMat);packBody.castShadow=true;pack.add(packBody);
for(const side of [-1,1]){
 const strap=new THREE.Mesh(new THREE.BoxGeometry(.09,.76,.07),orangeMat);
 strap.position.set(side*.22,0,.15);pack.add(strap);
}
for(const side of [-1,1]){
 const legPivot=new THREE.Group();legPivot.position.set(side*.24,1.02,.08);fallbackRider.add(legPivot);
 const upperLeg=new THREE.Mesh(new THREE.CapsuleGeometry(.155,.43,5,9),pantsMat);
 upperLeg.position.y=-.22;upperLeg.castShadow=true;legPivot.add(upperLeg);
 const kneePivot=new THREE.Group();kneePivot.position.set(0,-.44,0);legPivot.add(kneePivot);
 fallbackLegs.push({pivot:legPivot,side});fallbackKnees.push({pivot:kneePivot,side});
 const kneePad=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),blackMat);kneePad.position.set(0,-.01,.13);kneePivot.add(kneePad);
 const lowerLeg=new THREE.Mesh(new THREE.CapsuleGeometry(.125,.39,5,9),pantsMat);lowerLeg.position.y=-.20;lowerLeg.castShadow=true;kneePivot.add(lowerLeg);
 const boot=new THREE.Mesh(new THREE.BoxGeometry(.31,.24,.5),blackMat);
 boot.position.set(0,-.43,.16);boot.castShadow=true;kneePivot.add(boot);
 const bootToe=new THREE.Mesh(new THREE.BoxGeometry(.30,.11,.19),darkRock);bootToe.position.set(0,-.43,.39);kneePivot.add(bootToe);
 const armPivot=new THREE.Group();armPivot.position.set(side*.48,2.03,.02);fallbackRider.add(armPivot);
 const upperArm=new THREE.Mesh(new THREE.CapsuleGeometry(.135,.42,5,9),jacketMat);upperArm.position.y=-.21;upperArm.castShadow=true;armPivot.add(upperArm);
 const elbowPivot=new THREE.Group();elbowPivot.position.set(0,-.42,0);armPivot.add(elbowPivot);
 fallbackArms.push({pivot:armPivot,side});fallbackElbows.push({pivot:elbowPivot,side});
 const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.39,5,9),jacketMat);forearm.position.y=-.20;forearm.castShadow=true;elbowPivot.add(forearm);
 const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.09,10),blackMat);cuff.position.y=-.39;elbowPivot.add(cuff);
 const glove=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),blackMat);glove.position.set(0,-.48,.04);elbowPivot.add(glove);
}
window.__SUMMIT_RIDER_RIG_READY__=fallbackArms.length===2&&fallbackElbows.length===2&&fallbackLegs.length===2&&fallbackKnees.length===2;
rider.position.set(18,terrain(18,-195)+.2,-195);rider.rotation.y=Math.PI;scene.add(rider);

// Soft contact shadow anchors the athlete to the snow. A radial alpha falloff
// avoids the hard-edged oval that a basic transparent disc would create.
const riderShadowCanvas=document.createElement('canvas');
riderShadowCanvas.width=riderShadowCanvas.height=128;
const riderShadowCtx=riderShadowCanvas.getContext('2d');
const riderShadowGradient=riderShadowCtx.createRadialGradient(64,64,3,64,64,62);
riderShadowGradient.addColorStop(0,'rgba(15,28,38,.42)');
riderShadowGradient.addColorStop(.28,'rgba(20,34,44,.27)');
riderShadowGradient.addColorStop(.62,'rgba(25,39,48,.10)');
riderShadowGradient.addColorStop(1,'rgba(25,39,48,0)');
riderShadowCtx.fillStyle=riderShadowGradient;
riderShadowCtx.fillRect(0,0,128,128);
const riderShadowTexture=new THREE.CanvasTexture(riderShadowCanvas);
const riderShadow=new THREE.Mesh(
 new THREE.CircleGeometry(1.9,40),
 new THREE.MeshBasicMaterial({map:riderShadowTexture,transparent:true,opacity:.72,depthWrite:false,toneMapped:false})
);
riderShadow.rotation.x=-Math.PI/2;
riderShadow.scale.set(1.0,1.55,1);
riderShadow.position.set(rider.position.x,terrain(rider.position.x,rider.position.z)+.025,rider.position.z);
riderShadow.renderOrder=1;
scene.add(riderShadow);
window.__SUMMIT_RIDER_CONTACT_SHADOW__=true;

const state={speed:0,heading:Math.PI,mode:'SNOWBOARD',air:0,airVelocity:0,turn:0,wasJump:false};

// Realistic CC0 rider models. The original procedural rider remains as a
// reliable fallback if either remote GLB cannot be fetched.
function loadRiderModel(kind,url){
 const loader=new GLTFLoader();
 loader.load(url,gltf=>{
  const model=gltf.scene;
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  const height=Math.max(.001,bounds.max.y-bounds.min.y);
  const scale=2.12/height;
  model.scale.setScalar(scale);
  model.position.set(
   -(bounds.min.x+bounds.max.x)*.5*scale,
   -bounds.min.y*scale,
   -(bounds.min.z+bounds.max.z)*.5*scale
  );
  model.rotation.y=Math.PI;
  const rigBones=[];
  model.traverse(node=>{
   if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}
   if(node.isBone){
    const name=node.name.toLowerCase();
    const role=/forearm|upperarm|arm|hand/.test(name)?'arm':
      /thigh|calf|leg|foot|ankle/.test(name)?'leg':
      /spine|chest|torso/.test(name)?'spine':'other';
    rigBones.push({bone:node,role,base:node.rotation.clone(),phase:hash2(node.id,kind.length)*Math.PI*2});
   }
  });
  const clipCount=gltf.animations?.length||0;
  window.__SUMMIT_RIDER_MODELS_LOADED__=(window.__SUMMIT_RIDER_MODELS_LOADED__||0)+1;
  window.__SUMMIT_RIDER_BONES_LOADED__=(window.__SUMMIT_RIDER_BONES_LOADED__||0)+rigBones.length;
  window.__SUMMIT_RIDER_CLIPS_LOADED__=(window.__SUMMIT_RIDER_CLIPS_LOADED__||0)+clipCount;
  const isStaticSource=!rigBones.length&&!clipCount;
  if(isStaticSource){
   // Keep the detailed source mesh in the scene even when it has no skeleton.
   // Whole-body carve lean and terrain response still animate the visual model.
   window.__SUMMIT_RIDER_STATIC_MODELS__=(window.__SUMMIT_RIDER_STATIC_MODELS__||0)+1;
  }
  rider.add(model);
  riderModels[kind]=model;
  window.__SUMMIT_RIDER_VISUAL_MODELS__=(window.__SUMMIT_RIDER_VISUAL_MODELS__||0)+1;
  if(clipCount){
   const mixer=new THREE.AnimationMixer(model);
   gltf.animations.forEach(clip=>mixer.clipAction(clip).play());
   riderMixers.push(mixer);
  }
  if(rigBones.length)riderRigControllers.push({kind,bones:rigBones});
  if(rigBones.length||clipCount)window.__SUMMIT_RIDER_RIGGED_MODELS__=(window.__SUMMIT_RIDER_RIGGED_MODELS__||0)+1;
  model.visible=state.mode===(kind==='snowboard'?'SNOWBOARD':'SKI');
  fallbackRider.visible=!riderModels[state.mode==='SNOWBOARD'?'snowboard':'skier'];
  console.info('SUMMIT loaded CC0 rider model:',kind);
 },undefined,error=>{
  console.warn('SUMMIT local rider model failed; procedural rider remains active:',kind,error);
 });
}
loadRiderModel('snowboard','./assets/models/snowboarder-character.glb');
loadRiderModel('skier','./assets/models/skier-character.glb');

const keys=new Set();
// Touch buttons feed the same input state as keyboard controls.
const touchButtons=[...document.querySelectorAll('#touch-controls [data-key]')];
for(const button of touchButtons){
 const code=button.dataset.key;
 const press=e=>{e.preventDefault();keys.add(code);button.classList.add('is-pressed');};
 const release=e=>{e.preventDefault();keys.delete(code);button.classList.remove('is-pressed');};
 button.addEventListener('pointerdown',press);
 for(const eventName of ['pointerup','pointercancel','lostpointercapture','pointerleave'])button.addEventListener(eventName,release);
}
document.querySelector('#touch-switch').addEventListener('click',e=>{e.preventDefault();setMode();});
function setMode(){
 state.mode=state.mode==='SNOWBOARD'?'SKI':'SNOWBOARD';
 board.visible=state.mode==='SNOWBOARD';skiGroup.visible=state.mode==='SKI';
 if(riderModels.snowboard)riderModels.snowboard.visible=state.mode==='SNOWBOARD';
 if(riderModels.skier)riderModels.skier.visible=state.mode==='SKI';
 fallbackRider.visible=!riderModels[state.mode==='SNOWBOARD'?'snowboard':'skier'];
 document.querySelector('#mode').textContent=state.mode;
}
function resetRide(){rider.position.set(18,terrain(18,-195)+.2,-195);state.speed=0;state.heading=Math.PI;state.air=0;state.airVelocity=0;}
const clearRideInputs=()=>{
 keys.clear();
 for(const button of touchButtons)button.classList.remove('is-pressed');
};
addEventListener('keydown',e=>{
 const rideKey=/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code);
 if(rideKey)e.preventDefault();
 keys.add(e.code);
 if(e.code==='KeyC'&&!e.repeat)setMode();
 if(e.code==='KeyR'&&!e.repeat)resetRide();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',clearRideInputs);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearRideInputs();});
const clock=new THREE.Clock();

// Lightweight pooled snow spray. Particles are reused rather than allocated
// during play, keeping the carving trail inexpensive for browser GPUs.
const sprayCount=320;
const sprayPositions=new Float32Array(sprayCount*3);
for(let i=0;i<sprayCount;i++)sprayPositions[i*3+1]=-1000;
const sprayLife=new Float32Array(sprayCount);
const sprayVelocity=Array.from({length:sprayCount},()=>new THREE.Vector3());
const sprayGeometry=new THREE.BufferGeometry();
sprayGeometry.setAttribute('position',new THREE.BufferAttribute(sprayPositions,3));
const sprayMaterial=new THREE.PointsMaterial({
 color:0xf3f8fb,size:0.78,transparent:true,opacity:.78,
 depthWrite:false,sizeAttenuation:true,blending:THREE.AdditiveBlending
});
const snowSpray=new THREE.Points(sprayGeometry,sprayMaterial);
snowSpray.frustumCulled=false;
scene.add(snowSpray);
let sprayCursor=0,sprayClock=0;
function emitSnowSpray(position,side,sideways,backward){
 const i=sprayCursor++%sprayCount;
 sprayPositions[i*3]=position.x;
 sprayPositions[i*3+1]=position.y;
 sprayPositions[i*3+2]=position.z;
 sprayLife[i]=.38+rand()*.28;
 sprayVelocity[i].set(
  side.x*sideways*(1.5+rand()*3)+backward.x*(1+rand()*2),
  1.2+rand()*3.4,
  side.z*sideways*(1.5+rand()*3)+backward.z*(1+rand()*2)+(rand()-.5)*1.5
 );
}

// Continuous twin ski/board-edge ribbons. Each groove is a shallow
// three-point snow depression: raised shoulders, a compressed darker centre,
// and a slow colour fade as fresh snowfall softens the track.
const trackCapacity=520,trackVertsPerSample=6;
const trackGeometry=new THREE.BufferGeometry();
const trackPositions=new Float32Array(trackCapacity*trackVertsPerSample*3);
const trackColors=new Float32Array(trackPositions.length);
const trackIndices=[];
for(let i=0;i<trackCapacity-1;i++){
 for(const lane of [0,1]){
  const base=i*trackVertsPerSample+lane*3,next=base+trackVertsPerSample;
  trackIndices.push(base,next,base+1,base+1,next,next+1,base+1,next+1,base+2,base+2,next+1,next+2);
 }
}
trackGeometry.setAttribute('position',new THREE.BufferAttribute(trackPositions,3).setUsage(THREE.DynamicDrawUsage));
trackGeometry.setAttribute('color',new THREE.BufferAttribute(trackColors,3).setUsage(THREE.DynamicDrawUsage));
trackGeometry.setIndex(trackIndices);
trackGeometry.setDrawRange(0,0);
const trackMaterial=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide,depthWrite:true,polygonOffset:true,polygonOffsetFactor:-1});
const trackMesh=new THREE.Mesh(trackGeometry,trackMaterial);
trackMesh.frustumCulled=false;trackMesh.renderOrder=1;scene.add(trackMesh);
window.__SUMMIT_TRACK_RIBBON_READY__=true;
const trackEntries=[];
const trackEdgeTint=new THREE.Color(0xd7e3e8);
const trackCoreTint=new THREE.Color(0xaebfc8);
const snowTint=new THREE.Color(0xeaf2f5);
let trackClock=0;
function rebuildTrackRibbon(){
 const count=trackEntries.length;
 for(let i=0;i<count;i++){
  const entry=trackEntries[i],fade=THREE.MathUtils.clamp(entry.age/105,0,1);
  const core=trackCoreTint.clone().lerp(snowTint,fade);
  const edge=trackEdgeTint.clone().lerp(snowTint,fade);
  for(let lane=0;lane<2;lane++){
   const base=(i*trackVertsPerSample+lane*3)*3;
   const points=entry.points[lane];
   for(let k=0;k<3;k++){
    const p=points[k],idx=base+k*3;
    trackPositions[idx]=p.x;trackPositions[idx+1]=p.y;trackPositions[idx+2]=p.z;
    const tint=k===1?core:edge;
    trackColors[idx]=tint.r;trackColors[idx+1]=tint.g;trackColors[idx+2]=tint.b;
   }
  }
 }
 trackGeometry.attributes.position.needsUpdate=true;
 trackGeometry.attributes.color.needsUpdate=true;
 trackGeometry.setDrawRange(0,Math.max(0,(count-1)*24));
 trackGeometry.computeBoundingSphere();
}
function addTrackSegment(){
 const heading=state.heading;
 const sideX=Math.cos(heading),sideZ=Math.sin(heading);
 const backX=-Math.sin(heading),backZ=Math.cos(heading);
 const x=rider.position.x+backX*.85,z=rider.position.z+backZ*.85;
 const lanes=[];
 for(const offset of [-.31,.31]){
  const px=x+sideX*offset,pz=z+sideZ*offset;
  const ground=terrain(px,pz)+.012;
  lanes.push([-1,0,1].map(edge=>{
   const width=edge*.115;
   const wx=px+sideX*width,wz=pz+sideZ*width;
   return new THREE.Vector3(wx,terrain(wx,wz)+(edge===0?-.018:.009),wz);
  }));
 }
 if(trackEntries.length>=trackCapacity)trackEntries.shift();
 trackEntries.push({age:0,points:lanes});
 window.__SUMMIT_TRACK_SAMPLES__=trackEntries.length;
 rebuildTrackRibbon();
}
function updateTracks(dt){
 trackClock+=dt;
 if(state.speed>4&&state.air<.05&&trackClock>.075){
  trackClock=0;addTrackSegment();
 }
 if(trackEntries.length){
  for(const entry of trackEntries)entry.age+=dt;
  // Refresh colour at a low cadence; vertex geometry remains continuous.
  if(Math.floor(clock.elapsedTime*8)!==Math.floor((clock.elapsedTime-dt)*8))rebuildTrackRibbon();
 }
}

// Individual wind-driven snowflakes. Each flake has its own position and
// velocity; flakes that meet a tree canopy settle and remain there.
const flakeCount=isTouchDevice?650:1500;
const flakePositions=new Float32Array(flakeCount*3);
const flakeVelocity=new Float32Array(flakeCount*3);
const flakeStuck=new Uint8Array(flakeCount);
const flakeSettleAge=new Float32Array(flakeCount);
const flakeGeometry=new THREE.BufferGeometry();
for(let i=0;i<flakeCount;i++){
  flakePositions[i*3]=(rand()-.5)*100;
  flakePositions[i*3+1]=8+rand()*34;
  flakePositions[i*3+2]=(rand()-.5)*100;
  flakeVelocity[i*3]=(rand()-.5)*.8;
  flakeVelocity[i*3+1]=-(.8+rand()*1.8);
  flakeVelocity[i*3+2]=(rand()-.5)*.8;
}
flakeGeometry.setAttribute('position',new THREE.BufferAttribute(flakePositions,3));
const flakeMaterial=new THREE.PointsMaterial({
  color:0xffffff,size:.16,transparent:true,opacity:.88,
  depthWrite:false,sizeAttenuation:true
});
const snowfall=new THREE.Points(flakeGeometry,flakeMaterial);
snowfall.frustumCulled=false;
scene.add(snowfall);

// Spatial lookup keeps tree/flake contact tests local instead of scanning
// the entire forest for every particle.
const treeCells=new Map();
const treeCellSize=12;
for(const p of treePlacements){
  const key=Math.floor(p.x/treeCellSize)+','+Math.floor(p.z/treeCellSize);
  if(!treeCells.has(key))treeCells.set(key,[]);
  treeCells.get(key).push({...p,type:'tree'});
}
for(const p of rockPlacements){
  const key=Math.floor(p.x/treeCellSize)+','+Math.floor(p.z/treeCellSize);
  if(!treeCells.has(key))treeCells.set(key,[]);
  treeCells.get(key).push({...p,type:'rock'});
}
for(const p of bushPlacements){
  const key=Math.floor(p.x/treeCellSize)+','+Math.floor(p.z/treeCellSize);
  if(!treeCells.has(key))treeCells.set(key,[]);
  treeCells.get(key).push({...p,type:'bush'});
}
function respawnFlake(i,origin){
  flakePositions[i*3]=origin.x+(rand()-.5)*100;
  flakePositions[i*3+1]=origin.y+9+rand()*34;
  flakePositions[i*3+2]=origin.z+(rand()-.5)*100;
  flakeVelocity[i*3]=(rand()-.5)*.8;
  flakeVelocity[i*3+1]=-(.8+rand()*1.8);
  flakeVelocity[i*3+2]=(rand()-.5)*.8;
  flakeStuck[i]=0;
}
function updateSnowfall(dt,windTime){
  const origin=rider.position;
  // Broad, slow-moving gust fronts cross the mountain instead of pushing every
  // flake at a constant angle. A small local phase shift keeps the gust edge
  // from reading as one synchronized particle wave.
  const gustEnvelope=Math.pow(Math.max(0,Math.sin(windTime*.27+origin.x*.008+origin.z*.006)),2);
  const gustDirection=Math.sin(windTime*.09+origin.z*.003);
  const windX=1.05+Math.sin(windTime*.19)*.72+gustEnvelope*(.75+gustDirection*.45);
  const windZ=.32+Math.cos(windTime*.14)*.55+gustEnvelope*(.45+Math.cos(windTime*.18)*.25);
  for(let i=0;i<flakeCount;i++){
    if(flakeStuck[i]){
      flakeSettleAge[i]+=dt;
      if(flakeSettleAge[i]>18)respawnFlake(i,origin);
      continue;
    }
    const j=i*3;
    const flakePhase=i*.071;
    flakeVelocity[j]=THREE.MathUtils.damp(flakeVelocity[j],windX+Math.sin(windTime*1.8+flakePhase)*(.35+gustEnvelope*.24),1.1,dt);
    flakeVelocity[j+1]=THREE.MathUtils.damp(flakeVelocity[j+1],-1.7+Math.sin(windTime*1.35+flakePhase)*.55+gustEnvelope*(.35+Math.sin(flakePhase*.7)*.3),.85,dt);
    flakeVelocity[j+2]=THREE.MathUtils.damp(flakeVelocity[j+2],windZ+Math.cos(windTime*1.4+i*.05)*(.28+gustEnvelope*.18),1.1,dt);
    flakePositions[j]+=flakeVelocity[j]*dt;
    flakePositions[j+1]+=flakeVelocity[j+1]*dt;
    flakePositions[j+2]+=flakeVelocity[j+2]*dt;
    const x=flakePositions[j],y=flakePositions[j+1],z=flakePositions[j+2];
    // Snow settles briefly on pine canopies, exposed boulder crowns and shrub tips.
    const cx=Math.floor(x/treeCellSize),cz=Math.floor(z/treeCellSize);
    let settled=false;
    for(let ox=-1;ox<=1&&!settled;ox++)for(let oz=-1;oz<=1&&!settled;oz++){
      const nearby=treeCells.get((cx+ox)+','+(cz+oz));
      if(!nearby)continue;
      for(const obstacle of nearby){
        const dx=x-obstacle.x,dz=z-obstacle.z;
        const scale=obstacle.scale||obstacle.s||1;
        const baseY=terrain(obstacle.x,obstacle.z);
        const height=y-baseY;
        const radius=obstacle.type==='tree'?1.75*scale:obstacle.type==='rock'?1.15*scale:.8*scale;
        const minHeight=obstacle.type==='tree'?2*scale:obstacle.type==='rock' ? .35*scale : .25*scale;
        const maxHeight=obstacle.type==='tree'?9.2*scale:obstacle.type==='rock'?2.8*scale:1.05*scale;
        if(height>minHeight&&height<maxHeight&&dx*dx+dz*dz<radius*radius){
          flakeStuck[i]=1;flakeSettleAge[i]=0;
          flakePositions[j+1]=baseY+Math.min(maxHeight,Math.max(minHeight,height));
          settled=true;break;
        }
      }
    }
    if(settled)continue;
    if(y<terrain(x,z)+.15||Math.abs(x-origin.x)>62||Math.abs(z-origin.z)>62){
      respawnFlake(i,origin);
    }
  }
  flakeGeometry.attributes.position.needsUpdate=true;
}
let treeHitCooldown=0;
function checkTreeImpact(dt){
  treeHitCooldown=Math.max(0,treeHitCooldown-dt);
  if(treeHitCooldown>0||state.speed<4)return;
  const cx=Math.floor(rider.position.x/treeCellSize),cz=Math.floor(rider.position.z/treeCellSize);
  for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
    const nearby=treeCells.get((cx+ox)+','+(cz+oz));
    if(!nearby)continue;
    for(const tree of nearby){
      const dx=rider.position.x-tree.x,dz=rider.position.z-tree.z;
      const radius=1.25*(tree.scale||1)+.65;
      if(dx*dx+dz*dz<radius*radius&&rider.position.y<terrain(tree.x,tree.z)+9*(tree.scale||1)){
        const side=new THREE.Vector3(Math.cos(state.heading),0,Math.sin(state.heading));
        const rear=new THREE.Vector3(-Math.sin(state.heading),0,Math.cos(state.heading));
        const hit=rider.position.clone();hit.y=terrain(tree.x,tree.z)+2.2;
        for(let k=0;k<34;k++)emitSnowSpray(hit,side,(rand()-.5)*3,rear);
        state.speed*=.48;
        rider.position.x+=dx*.22;rider.position.z+=dz*.22;
        treeHitCooldown=.7;
        return;
      }
    }
  }
}

const menu=document.querySelector('#main-menu');
document.body.classList.add('menu-open');
let gameLoopStarted=false;
document.querySelector('#play-button').addEventListener('click',()=>{
  menu.classList.add('hidden');
  document.body.classList.remove('menu-open');
  document.body.dataset.gameStarted='true';
  canvas.focus();
  // Keep the heavy WebGL scene idle behind the title screen. Start the render
  // loop only when the player enters the mountain, preserving battery and GPU.
  if(!gameLoopStarted){gameLoopStarted=true;frame();}
});
const follow=new THREE.Vector3();
const target=new THREE.Vector3();
function frame(){
 requestAnimationFrame(frame);
 const dt=Math.min(clock.getDelta(),.035);
 const accel=keys.has('KeyW')||keys.has('ArrowUp');
 const brake=keys.has('KeyS')||keys.has('ArrowDown');
 const left=keys.has('KeyA')||keys.has('ArrowLeft');
 const right=keys.has('KeyD')||keys.has('ArrowRight');
 const turnInput=(right?1:0)-(left?1:0);
 // Steering is applied before movement so the board/skis travel along the
 // direction the player is currently asking for, not one frame behind it.
 state.turn=THREE.MathUtils.damp(state.turn,turnInput,10,dt);
 const speedAuthority=.82+THREE.MathUtils.clamp(state.speed/24,0,1)*.58;
 state.heading+=state.turn*dt*(.88+state.speed*.038)*speedAuthority;
 const forwardX=Math.sin(state.heading),forwardZ=-Math.cos(state.heading);
 const aheadHeight=terrain(rider.position.x+forwardX*3,rider.position.z+forwardZ*3);
 const behindHeight=terrain(rider.position.x-forwardX*3,rider.position.z-forwardZ*3);
 const gravity=THREE.MathUtils.clamp((behindHeight-aheadHeight)*.34,-5,8);
 const disciplineBoost=state.mode==='SKI'?1.12:1;
 // Integrate acceleration, slope gravity, braking and drag in seconds (frame-rate independent).
 const acceleration=accel?20:0;
 const braking=brake?42:0;
 state.speed=THREE.MathUtils.clamp(state.speed+(acceleration+gravity*disciplineBoost-braking-state.speed*.46)*dt,0,state.mode==='SKI'?43:39);
 window.__SUMMIT_SPEED__=state.speed;
 window.__SUMMIT_HEADING__=state.heading;
 const dx=forwardX*state.speed*dt;
 const dz=forwardZ*state.speed*dt;
 rider.position.x+=dx;rider.position.z+=dz;
 rider.position.x=THREE.MathUtils.clamp(rider.position.x,-280,280);
 rider.position.z=THREE.MathUtils.clamp(rider.position.z,-280,280);
 const previousAir=state.air;
 const ground=terrain(rider.position.x,rider.position.z);
 const jump=keys.has('Space');
 if(jump&&!state.wasJump&&state.air===0)state.airVelocity=8.2;
 state.wasJump=jump;
 if(state.air>0||state.airVelocity>0){
  state.airVelocity-=19.5*dt;
  state.air=Math.max(0,state.air+state.airVelocity*dt);
  if(state.air===0)state.airVelocity=0;
 }
 rider.position.y=ground+.2+state.air;
 riderShadow.position.set(rider.position.x,ground+.025,rider.position.z);
 riderShadow.material.opacity=.72*THREE.MathUtils.clamp(1-state.air/3.2,.12,1);
 riderShadow.scale.set(1+Math.min(state.speed,35)*.008,1.55+Math.min(state.speed,35)*.012,1);
 if(previousAir>.35&&state.air===0){
  const side=new THREE.Vector3(Math.cos(state.heading),0,Math.sin(state.heading));
  const rear=new THREE.Vector3(-forwardX,0,-forwardZ);
  const landing=rider.position.clone();landing.y=ground+.12;
  for(let k=0;k<26;k++)emitSnowSpray(landing,side,(rand()-.5)*3.8,rear);
 }
 rider.rotation.y=state.heading;
 rider.rotation.z=-state.turn*Math.min(state.speed/35,1)*.35;
 rider.rotation.x=Math.sin(clock.elapsedTime*10)*Math.min(state.speed/36,.2);
 board.rotation.y=0;
 skiGroup.rotation.y=0;
 const slopeZ=(terrain(rider.position.x,rider.position.z+1)-terrain(rider.position.x,rider.position.z-1))*.5;
 rider.rotation.x=THREE.MathUtils.clamp(-slopeZ*.12,-.28,.28)+Math.sin(clock.elapsedTime*10)*Math.min(state.speed/36,.12);
 // Lean into the turn and articulate the board/skis with the carve.
 const carve=state.turn*Math.min(state.speed/28,1);
 fallbackRider.rotation.z=THREE.MathUtils.damp(fallbackRider.rotation.z,-carve*.27,8,dt);
 const movementCycle=clock.elapsedTime*(3.5+state.speed*.13);
 for(const joint of fallbackArms){
  joint.pivot.rotation.z=joint.side*(.46+Math.sin(movementCycle*.5+joint.side)*.045)-carve*.20;
  joint.pivot.rotation.x=.12+Math.sin(movementCycle+joint.side)*.045*Math.min(state.speed/12,1);
 }
 for(const joint of fallbackElbows){
  joint.pivot.rotation.x=.12+Math.sin(movementCycle*.8+joint.side)*.055+state.air*.02;
  joint.pivot.rotation.z=-joint.side*.10+carve*.08;
 }
 for(const joint of fallbackLegs){
  joint.pivot.rotation.z=joint.side*.035+carve*.075;
  joint.pivot.rotation.x=.10+Math.sin(movementCycle+joint.side)*.035*Math.min(state.speed/10,1);
 }
 for(const joint of fallbackKnees){
  joint.pivot.rotation.x=.16+Math.sin(movementCycle+joint.side)*.04+state.air*.04;
 }
 for(const mixer of riderMixers)mixer.update(dt);
 for(const rig of riderRigControllers){
  if(rig.kind!==state.mode.toLowerCase())continue;
  for(const item of rig.bones){
   if(item.role==='arm'){
    item.bone.rotation.x=item.base.x+Math.sin(movementCycle*.72+item.phase)*.10-carve*.12;
    item.bone.rotation.z=item.base.z+carve*.18;
   }else if(item.role==='leg'){
    item.bone.rotation.x=item.base.x+Math.sin(movementCycle+item.phase)*.07+state.air*.025;
    item.bone.rotation.z=item.base.z+carve*.08;
   }else if(item.role==='spine'){
    item.bone.rotation.z=item.base.z-carve*.10;
    item.bone.rotation.x=item.base.x-state.air*.018;
   }
  }
 }
 const activeModel=riderModels[state.mode==='SNOWBOARD'?'snowboard':'skier'];
 if(activeModel){
  const edgeLean=-carve*(state.mode==='SKI'?.27:.34);
  activeModel.rotation.z=THREE.MathUtils.damp(activeModel.rotation.z,edgeLean,8,dt);
  activeModel.rotation.x=THREE.MathUtils.damp(activeModel.rotation.x,Math.sin(movementCycle)*Math.min(state.speed/55,.045)-state.air*.025,6,dt);
  activeModel.position.y=THREE.MathUtils.damp(activeModel.position.y,Math.sin(movementCycle*1.7)*.018*Math.min(state.speed/8,1),7,dt);
 }
 board.rotation.z=THREE.MathUtils.damp(board.rotation.z,-carve*.13,8,dt);
 board.rotation.x=THREE.MathUtils.damp(board.rotation.x,-slopeZ*.035,6,dt);
 skiGroup.rotation.z=THREE.MathUtils.damp(skiGroup.rotation.z,-carve*.055,8,dt);
 skiGroup.rotation.x=THREE.MathUtils.damp(skiGroup.rotation.x,-slopeZ*.035,6,dt);
 // Emit a short, wind-dispersing plume from the downhill edge while carving.
 sprayClock+=dt;
 if(state.speed>7&&state.air===0&&Math.abs(state.turn)>.12&&sprayClock>.018){
  sprayClock=0;
  const side=new THREE.Vector3(Math.cos(state.heading),0,Math.sin(state.heading));
  const rear=new THREE.Vector3(-forwardX,0,-forwardZ);
  const plume=rider.position.clone().addScaledVector(rear,1.05).addScaledVector(side,state.turn*.55);
  plume.y=ground+.22;
  emitSnowSpray(plume,side,state.turn>0?1:-1,rear);
  emitSnowSpray(plume.clone().add(new THREE.Vector3(0,.08,0)),side,state.turn>0?-.7:.7,rear);
 }
 for(let i=0;i<sprayCount;i++){
  if(sprayLife[i]<=0)continue;
  sprayLife[i]-=dt;
  const v=sprayVelocity[i];
  sprayPositions[i*3]+=v.x*dt;
  sprayPositions[i*3+1]+=v.y*dt;
  sprayPositions[i*3+2]+=v.z*dt;
  v.y-=7.5*dt;v.x*=Math.max(0,1-dt*1.3);v.z*=Math.max(0,1-dt*1.3);
  if(sprayLife[i]<=0)sprayPositions[i*3+1]=-1000;
 }
 sprayGeometry.attributes.position.needsUpdate=true;
 updateTracks(dt);
 updateSnowfall(dt,clock.elapsedTime);
 checkTreeImpact(dt);
 // Speed-sensitive chase camera: lead the rider into the fall line and bank through turns.
 const lookAhead=3.5+state.speed*.24;
 const camDistance=14+Math.min(state.speed,42)*.075;
 const camHeight=7.2+state.speed*.065+Math.max(0,slopeZ)*.18;
 const camOffset=new THREE.Vector3(Math.sin(state.heading)*camDistance,camHeight,Math.cos(state.heading)*camDistance);
 // Keep the high-resolution directional shadow frustum centred on the rider
 // instead of wasting most of its texels on distant terrain.
 sun.target.position.set(rider.position.x,rider.position.y-2,rider.position.z-70);
 sun.position.set(rider.position.x-180,rider.position.y+260,rider.position.z+120);
 sun.target.updateMatrixWorld();
 window.__SUMMIT_SHADOW_UPDATES__=(window.__SUMMIT_SHADOW_UPDATES__||0)+1;
 for(const mist of valleyMist){
  const drift=clock.elapsedTime*mist.userData.drift+mist.userData.phase;
  mist.position.x=mist.userData.baseX+Math.sin(drift)*5;
  mist.position.y=mist.userData.baseY+Math.sin(drift*.7)*.8;
  mist.position.z=mist.userData.baseZ+Math.cos(drift*.55)*3;
 }
 // Upper cloud wisps drift independently to avoid a static painted sky.
 for(const cloud of alpineClouds){
  const drift=clock.elapsedTime*.035*cloud.userData.drift+cloud.userData.phase;
  cloud.position.x=cloud.userData.baseX+Math.sin(drift)*10;
  cloud.position.y=cloud.userData.baseY+Math.sin(drift*.8)*1.4;
  cloud.position.z=cloud.userData.baseZ+Math.cos(drift*.65)*7;
 }
 target.copy(rider.position).add(new THREE.Vector3(forwardX*lookAhead,1.15+state.air*.12,forwardZ*lookAhead));
 follow.copy(rider.position).add(camOffset);
 camera.position.lerp(follow,1-Math.pow(.0008,dt));
 camera.lookAt(target);
 const cameraBank=-state.turn*Math.min(state.speed/34,1)*.035;
 camera.rotateZ(THREE.MathUtils.damp(camera.rotation.z,cameraBank,3.8,dt)-camera.rotation.z);
 camera.fov=THREE.MathUtils.damp(camera.fov,62+Math.min(state.speed,42)*.20,2.8,dt);
 camera.updateProjectionMatrix();
 document.querySelector('#speed').textContent=Math.round(state.speed*3.6);
 document.querySelector('#elevation').textContent=Math.round(ground)+' m';
 if(postComposer){summitGrade.uniforms.uTime.value=clock.elapsedTime;postComposer.render();}else renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);if(postComposer)postComposer.setSize(innerWidth,innerHeight);});
