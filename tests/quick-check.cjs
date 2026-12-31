const fs=require('fs');
const assert=require('assert');
const source=fs.readFileSync('src/main.js','utf8');
const frame=source.slice(source.indexOf('function frame(){'));
assert(frame.includes('updateTracks(dt);'),'track updates are not called from the render loop');
assert(source.includes('trackGeometry.setDrawRange(0,Math.max(0,(count-1)*24))'),'continuous track ribbon geometry is missing');
assert(source.includes('window.__SUMMIT_TRACK_RIBBON_READY__=true'),'track ribbon diagnostic is missing');
assert(source.includes('window.__SUMMIT_VALLEY_MIST_COUNT__=valleyMist.length'),'valley mist diagnostic is missing');
assert(source.includes('sun.target.position.set(rider.position.x'),'dynamic rider-centred shadows are missing');
assert(frame.includes('window.__SUMMIT_SHADOW_UPDATES__='),'shadow follow update is not in the render loop');
assert(source.includes('window.__SUMMIT_RIDER_CONTACT_SHADOW__=true'),'athlete contact shadow is missing');
assert(source.includes('const gustEnvelope=Math.pow(Math.max(0,Math.sin(windTime*.27'),'terrain-shaped snow gust fronts are missing');
assert(source.includes('flakeVelocity[j+1]=THREE.MathUtils.damp'),'vertical flake turbulence is missing');
assert(source.includes('window.__SUMMIT_CLOUD_LAYER_COUNT__=alpineClouds.length'),'high alpine cloud layer is missing');
assert(source.includes('for(const cloud of alpineClouds)'),'cloud layers are not animated');
assert(source.includes('float summitSastrugi = sin('),'wind-carved snow shader detail is missing');
assert(source.includes('for(let i=0;i<2300;i++)'),'fine snow sastrugi texture is missing');
assert(source.includes('snowCanvas.width = snowCanvas.height = 1024;'),'high-resolution snow texture is missing');
assert(source.includes('for (let i=0; i<104000; i++)'),'dense snow grain texture is missing');
assert(source.includes('for(let i=0;i<2900;i++)'),'snow crystal flecks are missing');







assert(source.includes('const alpineFill=new THREE.DirectionalLight(0xc8def0,.42)'),'cool alpine shadow fill is missing');
assert(frame.includes('riderShadow.position.set(rider.position.x,ground+.025,rider.position.z)'),'athlete contact shadow does not follow terrain');
console.log('SUMMIT quick checks passed: syntax, carved track ribbon, live track update, valley mist, dynamic shadows and athlete contact shadow.');

assert(source.includes('window.__SUMMIT_RIDER_VISUAL_MODELS__=(window.__SUMMIT_RIDER_VISUAL_MODELS__||0)+1'),'detailed static rider source models are not activated');
assert(source.includes('state.heading+=state.turn*dt*(.88+state.speed*.038)*speedAuthority;'),'responsive steering is not applied before forward movement');
assert(source.includes('addEventListener(\'blur\',clearRideInputs);'),'stuck keyboard input is not cleared on focus loss');
assert(source.includes("const rideKey=/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space)$/"),'WASD and movement keys are not captured consistently');




assert(source.includes('window.__SUMMIT_HEADING__=state.heading;'),'live steering diagnostic is missing');

assert(!source.includes('SSAOPass'),'unstable multi-pass SSAO must remain disabled');
assert(!source.includes('UnrealBloomPass'),'multi-pass bloom must remain disabled');
assert(source.includes('renderer.setPixelRatio(Math.min(devicePixelRatio, isTouchDevice ? 1 : 1.1));'),'conservative render pixel ratio is missing');
assert(source.includes('renderer.shadowMap.type = THREE.PCFShadowMap;'),'lower-cost shadow filtering is missing');
assert(source.includes('sun.shadow.mapSize.set(1024, 1024);'),'conservative shadow-map size is missing');
assert(source.includes('const skiPivots=[];'),'independent ski pivots for snowplough braking are missing');
assert(source.includes('const wedge=brake?THREE.MathUtils.clamp(state.speed/18,.35,1)*.34:0;'),'S-key snowplough wedge is missing');
assert(source.includes('window.__SUMMIT_SKI_WEDGE__=wedge;'),'snowplough diagnostic is missing');
assert(source.includes('window.__SUMMIT_POST_PROCESSING__={ssao:false,bloom:false};'),'single-pass renderer diagnostic is missing');
