// node shot.js page.html steps.json  ; fake clock, draws only requested frames
const {chromium}=require('playwright-core');const path=require('path'),fs=require('fs');
(async()=>{fs.mkdirSync(__dirname+'/out',{recursive:true});const ROOT=process.env.ROOT||path.join(__dirname,'../..');
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
 const [vw,vh]=(process.env.VP||'1280x720').split('x').map(Number);
 const p=await b.newPage({viewport:{width:vw,height:vh}});const errs=[];
 p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver|AudioContext|ERR_FAILED/.test(m.text()))errs.push(m.text().slice(0,900));});p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join('|')));
 await p.addInitScript(()=>{let t=1000,q=[];window.performance.now=()=>t;window.requestAnimationFrame=f=>{q.push(f);return q.length;};
  window.__adv=(n,ms,draw)=>{const real=CQ.render,rr=CQ.renderer.render;for(let i=0;i<n;i++){const last=draw&&i===n-1;t+=ms;if(!last){CQ.render=()=>{};}else CQ.render=real;const c=q;q=[];c.forEach(f=>f(t));}CQ.render=real;};});
 await p.route('**/*',r=>{const u=r.request().url();
  if(u.startsWith('http://g/')){const f=path.join(ROOT,decodeURIComponent(new URL(u).pathname));if(fs.existsSync(f)&&!/\.mp3$/.test(f))return r.fulfill({path:f});return r.fulfill({status:404,body:''});}
  if(/three\.min\.js/.test(u))return r.fulfill({path:path.join(__dirname,'node_modules/three/build/three.min.js')});
  const m=u.match(/three@0\.128\.0\/(.*)$/);if(m)return r.fulfill({path:path.join(__dirname,'node_modules/three',m[1])});return r.abort();});
 const pg=process.argv[2],steps=JSON.parse(fs.readFileSync(process.argv[3]));
 await p.goto('http://g/'+pg);await p.waitForTimeout(500);
 for(const s of steps){const t0=Date.now();try{
  if(s.js){const v=await p.evaluate(s.js);if(s.log)console.log(s.log,JSON.stringify(v));}
  if(s.wait)await p.waitForTimeout(s.wait);
  if(s.adv)await p.evaluate(([n,d])=>__adv(n,33,d),[s.adv,!!s.out]);
  if(s.out){const d=await p.screenshot({path:path.join(__dirname,'out',s.out),type:'jpeg',quality:88});}
 }catch(e){errs.push('STEP '+(s.out||s.js||'').slice(0,80)+': '+e.message.slice(0,400));}
 if(process.env.V)console.log((s.out||s.js||'').slice(0,50),Date.now()-t0);}
 console.log('errors:',JSON.stringify([...new Set(errs)].slice(0,12),null,1));await b.close();})();
