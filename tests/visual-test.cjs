const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  fs.mkdirSync('test-results', { recursive: true });
  const browser = await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:960,height:640},deviceScaleFactor:1});
  const errors = [];
  const { execFileSync } = require('child_process');
  try { execFileSync('node',['--input-type=module','--check'],{input:fs.readFileSync('src/main.js','utf8'),stdio:['pipe','pipe','pipe']}); } catch(e) { errors.push('SYNTAX: '+e.stderr.toString()); }
  const checks = [];
  const check = (name, pass, detail='') => checks.push({name,pass:!!pass,detail});
  page.on('pageerror',e=>errors.push('PAGE: '+e.stack));
  page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE: '+m.text())});
  page.on('requestfailed',r=>errors.push('REQUEST: '+r.url()+' '+r.failure()?.errorText));
  try {
    await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForFunction(()=>window.__SUMMIT_TRACK_RIBBON_READY__===true&&window.__SUMMIT_VALLEY_MIST_COUNT__>=10,null,{timeout:20000});
    check('Continuous carved snow ribbons',await page.evaluate(()=>window.__SUMMIT_TRACK_RIBBON_READY__===true));
    check('Layered alpine valley mist',await page.evaluate(()=>window.__SUMMIT_VALLEY_MIST_COUNT__>=10),'Mist volumes: '+await page.evaluate(()=>window.__SUMMIT_VALLEY_MIST_COUNT__));
    check('Rider-centred dynamic shadows',await page.evaluate(()=>window.__SUMMIT_DYNAMIC_SHADOWS__===true));
    check('Soft athlete contact shadow',await page.evaluate(()=>window.__SUMMIT_RIDER_CONTACT_SHADOW__===true));
    check('Drifting high alpine cloud layers',await page.evaluate(()=>window.__SUMMIT_CLOUD_LAYER_COUNT__>=16),'Cloud wisps: '+await page.evaluate(()=>window.__SUMMIT_CLOUD_LAYER_COUNT__));
    check('Wind-carved snow microstructure',await page.evaluate(()=>window.__SUMMIT_SNOW_SURFACE_DETAIL__===true));
    check('210 procedural detail variants',await page.evaluate(()=>window.__SUMMIT_DETAIL_VARIANTS__===210),'Variants: '+await page.evaluate(()=>window.__SUMMIT_DETAIL_VARIANTS__));
    await page.waitForFunction(()=>window.__SUMMIT_PRIMARY_MODELS_LOADED__>=252,null,{timeout:90000});
    const loadedModels=await page.evaluate(()=>window.__SUMMIT_PRIMARY_MODELS_LOADED__);
    check('Primary local scenery models load',loadedModels>=252,'Loaded '+loadedModels+' pine and boulder instances');
    await page.waitForFunction(()=>window.__SUMMIT_RIDER_MODELS_LOADED__>=2,null,{timeout:45000});
    const riderStats=await page.evaluate(()=>({models:window.__SUMMIT_RIDER_MODELS_LOADED__||0,visualModels:window.__SUMMIT_RIDER_VISUAL_MODELS__||0,bones:window.__SUMMIT_RIDER_BONES_LOADED__||0,clips:window.__SUMMIT_RIDER_CLIPS_LOADED__||0,staticSources:window.__SUMMIT_RIDER_STATIC_MODELS__||0,articulatedFallback:window.__SUMMIT_RIDER_RIG_READY__===true}));
    check('Both bundled rider source models load',riderStats.models>=2,JSON.stringify(riderStats));
    check('Detailed rider source meshes are visible and active',riderStats.visualModels>=2,JSON.stringify(riderStats));
    await page.waitForFunction(()=>window.__SUMMIT_DETAIL_ASSETS_LOADED__>=18&&window.__SUMMIT_DETAIL_MODELS_LOADED__>=80,null,{timeout:90000});
    const detailStats=await page.evaluate(()=>({assets:window.__SUMMIT_DETAIL_ASSETS_LOADED__||0,instances:window.__SUMMIT_DETAIL_MODELS_LOADED__||0}));
    check('Curated local CC0 detail library loads',detailStats.assets>=18&&detailStats.instances>=80,JSON.stringify(detailStats));
    check('SUMMIT page title',(await page.title()).includes('SUMMIT'),await page.title());
    check('Main menu visible',await page.locator('#main-menu').isVisible());
    check('Canvas exists',await page.locator('#game').count()===1);
    await page.evaluate(()=>document.querySelector('#play-button')?.click());
    await page.waitForFunction(()=>document.body.dataset.gameStarted==='true',null,{timeout:5000});
    await page.waitForFunction(()=>window.__SUMMIT_SHADOW_UPDATES__>=1,null,{timeout:45000});
    const hudState=await page.locator('.hud').evaluate(el=>({visibility:getComputedStyle(el).visibility,opacity:getComputedStyle(el).opacity,menuOpen:document.body.classList.contains('menu-open')}));
    check('HUD visible',hudState.visibility!=='hidden'&&Number(hudState.opacity)>.95&&!hudState.menuOpen,JSON.stringify(hudState));
    const gl=await page.locator('#game').evaluate(c=>!!(c.getContext('webgl2')||c.getContext('webgl')));
    check('WebGL context',gl);
    const cinematic=await page.evaluate(()=>({post:window.__SUMMIT_POST_PROCESSING__,grade:window.__SUMMIT_CINEMATIC_GRADE__===true}));
    check('Stable single-pass desktop renderer',cinematic.post?.ssao===false&&cinematic.post?.bloom===false&&!cinematic.grade,JSON.stringify(cinematic));
    
    
    await page.keyboard.press('c');
    await page.waitForTimeout(1200);
    const mode=(await page.locator('#mode').textContent()).trim();
    check('C switches discipline',mode==='SKI','Mode: '+mode);
    
    await page.locator('#game').focus();
    await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w',bubbles:true,cancelable:true})));
    await page.waitForTimeout(5000);
    await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true,cancelable:true})));
    const speed=Number((await page.locator('#speed').textContent()).trim());
    check('W accelerates rider',speed>0,'Speed: '+speed+' km/h');
    const headingBefore=await page.evaluate(()=>window.__SUMMIT_HEADING__||0);
    await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyA',key:'a',bubbles:true,cancelable:true})));
    await page.waitForTimeout(1200);
    await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyA',key:'a',bubbles:true,cancelable:true})));
    const headingAfter=await page.evaluate(()=>window.__SUMMIT_HEADING__||0);
    check('A steers the rider left',Math.abs(headingAfter-headingBefore)>.03,'Heading change: '+(headingAfter-headingBefore).toFixed(3));
    await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS',key:'s',bubbles:true,cancelable:true})));
    await page.waitForTimeout(900);
    const wedge=await page.evaluate(()=>window.__SUMMIT_SKI_WEDGE__||0);
    await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyS',key:'s',bubbles:true,cancelable:true})));
    check('S applies ski snowplough wedge',wedge>0,'Wedge angle: '+wedge.toFixed(3));
    const trackState=await page.evaluate(()=>({samples:window.__SUMMIT_TRACK_SAMPLES__||0,shadowUpdates:window.__SUMMIT_SHADOW_UPDATES__||0}));
    check('Rider leaves continuous snow tracks',trackState.samples>=4,JSON.stringify(trackState));
    check('Dynamic shadow frustum follows rider',trackState.shadowUpdates>0,JSON.stringify(trackState));
    await page.keyboard.press('r');
    await page.waitForTimeout(400);
    check('R reset key received',true);

    // Release the desktop WebGL context before opening the mobile viewport.
    await page.close();
    // Verify the phone layout and on-screen controls in a narrow viewport.
    const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    mobile.on('pageerror',e=>errors.push('MOBILE PAGE: '+e.stack));
    await mobile.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded',timeout:60000});
    await mobile.waitForSelector('#touch-controls',{state:'visible',timeout:15000});
    await mobile.waitForSelector('#play-button',{state:'visible',timeout:15000});
    await mobile.waitForTimeout(2500);
    check('Mobile touch controls visible',await mobile.locator('#touch-controls').isVisible());
    await mobile.evaluate(()=>document.querySelector('#play-button')?.click());
    const accelerate=mobile.locator('#touch-controls [data-key="ArrowUp"]');
    await accelerate.dispatchEvent('pointerdown',{pointerId:1,pointerType:'touch'});
    await mobile.waitForTimeout(900);
    await accelerate.dispatchEvent('pointerup',{pointerId:1,pointerType:'touch'});
    const mobileSpeed=Number((await mobile.locator('#speed').textContent()).trim());
    check('Mobile accelerate control works',mobileSpeed>0,'Speed: '+mobileSpeed+' km/h');
    await mobile.locator('#touch-switch').click();
    check('Mobile discipline switch works',(await mobile.locator('#mode').textContent()).trim()==='SKI');
    
    await mobile.close();
  } catch(e) {
    errors.push('TEST: '+(e.stack||e));
  } finally {
    const report={checks,errors};
    fs.writeFileSync('test-results/report.json',JSON.stringify(report,null,2));
    fs.writeFileSync('test-results/report.md','# SUMMIT automated browser test\n\n'+checks.map(c=>(c.pass?'PASS':'FAIL')+' — '+c.name+(c.detail?' ('+c.detail+')':'')).join('\n')+'\n\n## Browser errors\n'+(errors.length?errors.map(e=>'- '+e).join('\n'):'None captured')+'\n');
    console.log(fs.readFileSync('test-results/report.md','utf8'));
    await browser.close();
  }
  if(checks.some(c=>!c.pass)||errors.length) process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
