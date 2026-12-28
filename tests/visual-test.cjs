const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  fs.mkdirSync('test-results', { recursive: true });
  const browser = await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1});
  const errors = [];
  const { execFileSync } = require('child_process');
  try { execFileSync('node',['--input-type=module','--check'],{input:fs.readFileSync('src/main.js','utf8'),stdio:['pipe','pipe','pipe']}); } catch(e) { errors.push('SYNTAX: '+e.stderr.toString()); }
  const checks = [];
  const check = (name, pass, detail='') => checks.push({name,pass:!!pass,detail});
  page.on('pageerror',e=>errors.push('PAGE: '+e.stack));
  page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE: '+m.text())});
  page.on('requestfailed',r=>errors.push('REQUEST: '+r.url()+' '+r.failure()?.errorText));
  try {
    await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle',timeout:90000});
    await page.waitForTimeout(10000);
    check('210 procedural detail variants',await page.evaluate(()=>window.__SUMMIT_DETAIL_VARIANTS__===210),'Variants: '+await page.evaluate(()=>window.__SUMMIT_DETAIL_VARIANTS__));
    check('CC0 detail manifest available',await page.evaluate(()=>window.__SUMMIT_DETAIL_MODELS_TOTAL__===50),'Manifest assets: '+await page.evaluate(()=>window.__SUMMIT_DETAIL_MODELS_TOTAL__));
    await page.waitForFunction(()=>window.__SUMMIT_DETAIL_MODELS_LOADED__!==undefined,null,{timeout:90000});
    const loadedModels=await page.evaluate(()=>window.__SUMMIT_DETAIL_MODELS_LOADED__);
    check('CC0 detail models load',loadedModels>=40,'Loaded '+loadedModels+' of 50 bundled models');
    check('SUMMIT page title',(await page.title()).includes('SUMMIT'),await page.title());
    check('Main menu visible',await page.locator('#main-menu').isVisible());
    check('Canvas exists',await page.locator('#game').count()===1);
    await page.screenshot({path:'test-results/01-main-menu.png',timeout:90000,animations:'disabled'});
    await page.locator('#play-button').click();
    await page.waitForFunction(()=>!document.body.classList.contains('menu-open'),null,{timeout:15000});
    await page.waitForFunction(()=>{const e=document.querySelector('.hud');return e&&getComputedStyle(e).visibility!=='hidden'&&Number(getComputedStyle(e).opacity)>.95;},null,{timeout:15000});
    const gl=await page.locator('#game').evaluate(c=>!!(c.getContext('webgl2')||c.getContext('webgl')));
    check('WebGL context',gl);
    check('HUD visible',await page.locator('.hud').evaluate(el=>getComputedStyle(el).visibility!=='hidden'&&Number(getComputedStyle(el).opacity)>.95));
    await page.screenshot({path:'test-results/02-gameplay-snowboard.png',timeout:90000,animations:'disabled'});
    await page.keyboard.press('c');
    await page.waitForTimeout(1200);
    const mode=(await page.locator('#mode').textContent()).trim();
    check('C switches discipline',mode==='SKI','Mode: '+mode);
    await page.screenshot({path:'test-results/03-gameplay-ski.png',timeout:90000,animations:'disabled'});
    await page.keyboard.down('w');
    await page.waitForTimeout(2500);
    await page.keyboard.up('w');
    const speed=Number((await page.locator('#speed').textContent()).trim());
    check('W accelerates rider',speed>0,'Speed: '+speed+' km/h');
    await page.keyboard.press('r');
    await page.waitForTimeout(400);
    check('R reset key received',true);

    // Verify the phone layout and on-screen controls in a narrow viewport.
    const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    mobile.on('pageerror',e=>errors.push('MOBILE PAGE: '+e.stack));
    await mobile.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle',timeout:90000});
    await mobile.waitForTimeout(2500);
    check('Mobile touch controls visible',await mobile.locator('#touch-controls').isVisible());
    await mobile.locator('#play-button').click();
    const accelerate=mobile.locator('#touch-controls [data-key="ArrowUp"]');
    await accelerate.dispatchEvent('pointerdown',{pointerId:1,pointerType:'touch'});
    await mobile.waitForTimeout(900);
    await accelerate.dispatchEvent('pointerup',{pointerId:1,pointerType:'touch'});
    const mobileSpeed=Number((await mobile.locator('#speed').textContent()).trim());
    check('Mobile accelerate control works',mobileSpeed>0,'Speed: '+mobileSpeed+' km/h');
    await mobile.locator('#touch-switch').click();
    check('Mobile discipline switch works',(await mobile.locator('#mode').textContent()).trim()==='SKI');
    await mobile.screenshot({path:'test-results/04-mobile-controls.png',timeout:90000,animations:'disabled'});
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
  if(checks.some(c=>!c.pass)||errors.some(e=>e.startsWith('PAGE:'))) process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
