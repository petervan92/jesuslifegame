// checks that the Tiep button stays locked until the voice ends. node lock.js [ok|miss]
const {chromium}=require('playwright-core');const path=require('path'),fs=require('fs');(async()=>{fs.mkdirSync(__dirname+'/out',{recursive:true});const ROOT=path.join(__dirname,'../..');const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:520}});p.on('pageerror',e=>console.log('PAGEERR',e.message));let miss=process.argv[2]==='miss';
await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://g/')){const f=path.join(ROOT,new URL(u).pathname);if(fs.existsSync(f)&&!(miss&&/voice/.test(f)))return r.fulfill({path:f});return r.fulfill({status:404,body:''});}if(/three\.min/.test(u))return r.fulfill({path:__dirname+'/node_modules/three/build/three.min.js'});return r.abort();});
await p.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),200);});
await p.goto('http://g/index.html?gfxq=low');await p.evaluate(()=>{CQ.render=()=>{};CQ.dbg.start(3);});
const st=()=>p.evaluate(()=>{const b=document.getElementById('sGo');return [document.getElementById('sN').textContent,b.disabled,b.textContent,b.style.getPropertyValue('--p')].join(' | ');});
await p.waitForTimeout(3000);console.log('3s   ',await st());
await p.evaluate(()=>{for(let i=0;i<20;i++)document.getElementById('sGo').click();});await p.keyboard.press('Enter');console.log('spam ',await st());
if(process.argv[2]!=='miss')await p.screenshot({path:__dirname+'/out/lock.jpg',type:'jpeg'});
const t=Date.now();while(await p.evaluate(()=>document.getElementById('sGo').disabled)&&Date.now()-t<40000)await p.waitForTimeout(200);console.log('open after',((Date.now()-t)/1000+3).toFixed(1),await st());
await p.click('#sHear');await p.waitForTimeout(500);console.log('relisten',await st());await p.click('#sGo');await p.waitForTimeout(500);console.log('next ',await st());
await p.evaluate(()=>{document.getElementById('set').style.display='block';});await p.screenshot({path:__dirname+'/out/lockset.jpg',type:'jpeg'});await p.evaluate(()=>document.getElementById('rLock').click());console.log('off  ',await st(),await p.evaluate(()=>document.getElementById('bRead').textContent));await b.close();})();
