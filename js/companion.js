/* Christ Quest: Ê-li's own story. A lamb the child names and looks after, choices with no wrong answer (CQ.heart), a build-it mini-game
   (CQ.assemble) and Ê-li's journal. Everything here is invented around the Bible account and never changes a Bible line.
   Saved in localStorage 'cq-eli' as {lamb, band, heart:{key:option index}, pages:{chapterId:1}}.
   '{L}' in a spoken line stands for the lamb's name; tools/extract_lines.mjs records one voice file per name in NAMES. */
'use strict';
(()=>{
const NAMES=['Mầm','Sao','Mật','Nắng','Đốm','Cỏ'];
const BANDS=[['#d8432f','đỏ'],['#2f7fd0','xanh dương'],['#f0b428','vàng'],['#8e4fb8','tím']];
const $=id=>document.getElementById(id),T=CQ.T;
let me={};try{me=JSON.parse(localStorage.getItem('cq-eli')||'{}')||{};}catch(e){}
me.heart=me.heart||{};me.pages=me.pages||{};if(!NAMES.includes(me.lamb))me.lamb='';if(!BANDS[me.band])me.band=0;
const store=()=>{try{localStorage.setItem('cq-eli',JSON.stringify(me));}catch(e){}};
const name=()=>me.lamb||NAMES[0];
CQ.tok=t=>String(t).split('{L}').join(name());

/* ---------- the lamb ---------- */
let L=null;/* {s,g,band,mode,...} in the current world */
const heartGeo=(()=>{const s=new T.Shape();s.moveTo(0,-.16);s.bezierCurveTo(-.3,.06,-.16,.26,0,.1);s.bezierCurveTo(.16,.26,.3,.06,0,-.16);return s;})();
/* call at the END of a chapter's build(): CQ.sheep draws from the shared random sequence */
function lamb(x,z,mode){const W=CQ.W,s=CQ.sheep(x,z),g=s.g;g.scale.setScalar(.62);s.hd.scale.setScalar(1.3);
  const bm=CQ.toon(BANDS[me.band][0]),band=new T.Mesh(new T.TorusGeometry(.31,.075,12,28),bm);band.position.set(0,.76,.47);band.rotation.x=-.3;g.add(band);
  const bell=new T.Mesh(new T.SphereGeometry(.1,14,10),CQ.toon('#f2c14e',{emissive:'#7a4a00',emissiveIntensity:.4}));bell.position.set(0,.43,.62);g.add(bell);
  const l=L={s,g,bm,W,mode:mode||'follow',hop:0,hearts:[],ph:0,to:null};
  W.tick.push((dt,tt)=>step(l,dt,tt));return api;}
function turn(g,a,k){let d=a-g.rotation.y;while(d>Math.PI)d-=6.283;while(d<-Math.PI)d+=6.283;g.rotation.y+=d*Math.min(1,k);}
function step(l,dt,tt){const g=l.g,p=g.position,pl=l.W.player;if(!pl)return;let y=null,moving=0;
  if(l.mode==='carry'){const a=pl.g.rotation.y;p.set(pl.x-Math.sin(a)*.36,pl.g.position.y+.64,pl.z-Math.cos(a)*.36);g.rotation.y=a+Math.PI/2;g.rotation.z=0;return hearts(l,dt);}
  let gx=null,gz,stop=.15,sp=3.4;
  if(l.to){gx=l.to.x;gz=l.to.z;}
  else if(l.mode==='follow'){const a=pl.g.rotation.y+2.5;gx=pl.x+Math.sin(a)*1.5;gz=pl.z+Math.cos(a)*1.5;stop=.5;
    const far=Math.hypot(gx-p.x,gz-p.z);if(far>16){p.x=gx;p.z=gz;}sp=Math.min(8,1.5+far*2.2);if(!l.moving&&far<1.3)gx=null;}
  if(gx!=null){const dx=gx-p.x,dz=gz-p.z,d=Math.hypot(dx,dz);if(d>stop){const st=Math.min(d,sp*dt),nx=p.x+dx/d*st,nz=p.z+dz/d*st;if(CQ.G(nx,nz)>-.15){p.x=nx;p.z=nz;moving=1;}turn(g,Math.atan2(dx,dz),dt*9);}else if(l.to){const cb=l.to.cb;l.to=null;if(cb)cb();}}
  l.moving=moving;if(moving)l.ph+=dt*11;else if(l.mode==='follow')turn(g,Math.atan2(pl.x-p.x,pl.z-p.z),dt*2);
  l.hop=Math.max(0,l.hop-dt);
  y=CQ.G(p.x,p.z)+(moving?Math.abs(Math.sin(l.ph))*.16:0)+(l.hop>0?Math.abs(Math.sin(l.hop*7))*.35:0);p.y=y;g.rotation.z=moving?Math.sin(l.ph)*.05:0;
  l.s.hd.rotation.x=l.mode==='sad'?.5+Math.sin(tt*2)*.06:(!moving&&Math.sin(tt*.5+l.s.ph)>.5?.55:0);l.s.hd.rotation.z=moving?0:Math.sin(tt*1.4)*.1;hearts(l,dt);}
function hearts(l,dt){for(const h of l.hearts){h.t+=dt;h.m.position.y+=dt*.8;h.m.position.x+=Math.sin(h.t*5+h.k)*dt*.3;h.m.quaternion.copy(CQ.camera.quaternion);h.m.material.opacity=Math.max(0,1-h.t/1.6);if(h.t>1.6)l.W.scene.remove(h.m);}
  l.hearts=l.hearts.filter(h=>h.t<=1.6);}
function love(n){if(!L)return;L.hop=.9;const p=L.g.position;for(let k=0;k<(n||4);k++){const m=new T.Mesh(new T.ShapeGeometry(heartGeo),new T.MeshBasicMaterial({color:'#ff5a7a',transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}));
  const a=k*2.4;m.scale.setScalar(.6+.2*(k%3));m.position.set(p.x+Math.cos(a)*.55,p.y+.9+.28*(k%3),p.z+Math.sin(a)*.55);L.W.scene.add(m);L.hearts.push({m,t:-.12*k,k});}}
function pet(){love(4);CQ.sfx('pick',.6);}
/* tap the lamb to pet it: kept apart from the quest markers, so it never takes the E key or the "Chọn" button from the quest */
let dn=null;const cv=$('c'),ray=new T.Raycaster(),nd=new T.Vector2();
cv.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY];});
cv.addEventListener('pointerup',e=>{const st=CQ.st();if(!dn||!L||L.W!==CQ.W||st.mode!=='explore'||st.talking||L.mode==='sad'||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>=8)return;
  nd.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(nd,CQ.camera);if(ray.intersectObject(L.g,true).length)pet();});
CQ.hooks.load.push(()=>{if(L&&L.W!==CQ.W)L=null;});
const api={mode:m=>{if(L){L.mode=m;L.to=null;}},put:(x,z,ry)=>{if(!L)return;L.g.position.set(x,CQ.G(x,z),z);if(ry!=null)L.g.rotation.y=ry;},go:(x,z,cb)=>{if(L)L.to={x,z,cb};},love,pet,called:name,
  bandColor:()=>BANDS[me.band][0],named:()=>!!me.lamb,obj:()=>L&&L.g,state:()=>L&&{mode:L.mode,x:L.g.position.x,z:L.g.position.z}};
CQ.lamb=Object.assign((x,z,m)=>lamb(x,z,m),api);

/* pick a name and the colour of its woven band */
CQ.nameLamb=(o,cb)=>{let n=name();const fresh=()=>{CQ.openDlg('Đặt tên cho chiên con','<p>'+o.q+'</p><div class="row" id="opts"></div><p class="small" style="margin:12px 0 6px">Chọn màu vòng cổ:</p><div class="row" id="sws"></div><div class="row"><button class="go" id="nmGo"></button></div>');
    const lab=()=>{$('nmGo').textContent='Chào '+n+'!';};
    NAMES.forEach(k=>{const b=document.createElement('button');b.className='opt'+(k===n?' sel':'');b.textContent=k;b.onclick=()=>{n=k;CQ.sfx('tick');[...$('opts').children].forEach(x=>x.classList.toggle('sel',x===b));lab();if(L)L.hop=.45;};$('opts').appendChild(b);});
    BANDS.forEach(([c,t],i)=>{const b=document.createElement('button');b.className='sw'+(i===me.band?' sel':'');b.style.background=c;b.setAttribute('aria-label','Màu '+t);b.onclick=()=>{me.band=i;CQ.sfx('tick');[...$('sws').children].forEach(x=>x.classList.toggle('sel',x===b));if(L)L.bm.color.set(c);};$('sws').appendChild(b);});
    lab();$('nmGo').onclick=()=>{me.lamb=n;store();CQ.hush();love(6);cb();};};fresh();CQ.readOut(o.q);};

/* ---------- a choice of the heart: every option is right, each has its own reply, and the game remembers it ---------- */
CQ.heart=(o,cb)=>{const tok=CQ.tok;CQ.openDlg(o.name||'Ê-li','<p>'+tok(o.q)+'</p><div class="row col" id="opts"></div>');
  o.options.forEach((p,i)=>{const b=document.createElement('button');b.className='opt heart';b.innerHTML='<span class="em">'+p.e+'</span><span>'+tok(p.t)+'</span>';
    b.onclick=()=>{CQ.sfx('tap');me.heart[o.key]=i;store();CQ.say(p.who||'Người kể chuyện',p.say,p.ref||null,null,()=>cb(i));};$('opts').appendChild(b);});
  CQ.readOut(tok(o.q+' '+o.options.map(p=>p.t).join(' ')));};

/* ---------- build it: the next empty place glows in the scene, pick the piece that fits ----------
   o={name,q,parts:[{t:'label',svg:'inner svg, viewBox 0 0 64 54',obj:Object3D}]} ; objects are already placed where they belong */
CQ.assemble=(o,cb)=>{const W=CQ.W,ghost=new T.MeshBasicMaterial({color:'#ffd94a',transparent:true,opacity:.5,depthWrite:false});let n=0,busy=false,drop=null,done=false;
  const ghostOn=p=>{p.obj.visible=true;p.obj.traverse(m=>{if(m.isMesh){if(!m.userData.mat)m.userData.mat=m.material;m.material=ghost;}});},solid=p=>p.obj.traverse(m=>{if(m.userData.mat)m.material=m.userData.mat;});
  o.parts.forEach(p=>{p.obj.visible=false;p.y0=p.obj.position.y;});
  W.tick.push((dt,tt)=>{if(done)return;ghost.opacity=.42+.22*Math.sin(tt*5);if(drop){drop.t=Math.min(1,drop.t+dt*2.6);const q=1-drop.t;drop.p.obj.position.y=drop.p.y0+q*q*2.2;if(drop.t>=1){drop=null;next();}}});
  CQ.openDlg(o.name,'<p>'+o.q+'</p><div class="row center" id="opts"></div><div class="ref" id="ref">Chọn mảnh vừa với chỗ đang sáng.</div>');CQ.readOut(o.q);
  const next=()=>{busy=false;if(n>=o.parts.length){done=true;CQ.sfx('stamp',.7);$('opts').innerHTML='';$('ref').textContent='Xong rồi! Đẹp quá!';setTimeout(cb,1100);return;}ghostOn(o.parts[n]);show();};
  const show=()=>{const box=$('opts');box.innerHTML='';const left=o.parts.map((_,i)=>i).slice(n+1),pick=[n];while(pick.length<3&&left.length)pick.push(left.splice(Math.random()*left.length|0,1)[0]);
    for(let i=pick.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pick[i],pick[j]]=[pick[j],pick[i]];}
    pick.forEach(k=>{const p=o.parts[k],b=document.createElement('button');b.className='opt piece';b.innerHTML='<svg viewBox="0 0 64 54" aria-hidden="true">'+p.svg+'</svg>'+p.t;
      b.onclick=()=>{if(busy)return;if(k!==n){CQ.sfx('wrong');b.classList.add('no');$('ref').textContent='Mảnh này chưa vừa. Nhìn lại chỗ đang sáng nhé!';setTimeout(()=>b.classList.remove('no'),500);return;}
        busy=true;CQ.sfx('right',.6);solid(p);drop={p,t:0};n++;$('ref').textContent='Vừa khít!';[...box.children].forEach(x=>x.disabled=true);};box.appendChild(b);});};
  next();};

/* ---------- journal ----------
   PAGES[chapter].feel lists one line for each option of the heart question `key`, in the same order */
const PAGES={
  ch2:{t:'Ngày ở sông Giô-đanh',key:'jordan',x:'Hôm nay cha giao cho mình chú chiên con tên {L}. Mình tự tay dựng chòi cho {L} ngủ.',
    feel:['😊 Trên đường về, mình vui đến mức cứ hát mãi.','😮 Mình cứ nhìn lên trời, xem trời có mở ra nữa không.','😟 Lúc nghe tiếng từ trời, mình đã nắm chặt tay cha.'],ask:'Hỏi ba mẹ: Khi con mới sinh ra, ba mẹ đã nói gì với con?'},
  shepherd:{t:'Ngày {L} đi lạc',key:'found',x:'Hôm nay {L} bị lạc. Mình lần theo dấu chân, gỡ hết gai rồi cõng {L} về.',
    feel:['🤗 Mình ôm {L} thật lâu, chẳng muốn buông ra.','😭 Mình đã khóc, nhưng là khóc vì vui.','🙏 Mình cảm ơn Chúa vì {L} được bình an.'],ask:'Hỏi ba mẹ: Có lần nào ba mẹ đi tìm con chưa?'}};
CQ.journal=(id,cb)=>{me.pages[id]=1;store();const p=PAGES[id];CQ.openDlg('','');
  CQ.say('Nhật ký của Ê-li · '+CQ.tok(p.t),p.x,null,'Cất nhật ký',cb);$('dlg').className='page';const f=document.createElement('p'),a=document.createElement('p');f.textContent=CQ.tok(p.feel[me.heart[p.key]||0]);a.innerHTML='<b></b>';a.firstChild.textContent=p.ask;
  $('dBody').querySelector('p').after(f,a);};
function book(){$('jrBody').innerHTML=Object.keys(PAGES).map(id=>{const p=PAGES[id];return me.pages[id]?'<div class="jr"><b>'+CQ.tok(p.t)+'</b><p>'+CQ.tok(p.x)+'</p><p>'+CQ.tok(p.feel[me.heart[p.key]||0])+'</p><p class="ask">'+p.ask+'</p></div>':'';}).join('')||
  '<p class="sub">Nhật ký còn trống. Hãy chơi chương Sông Giô-đanh để viết trang đầu tiên.</p>';$('jrBody').insertAdjacentHTML('beforeend','<p class="sub">Chú chiên con và những trang nhật ký là chuyện tưởng tượng về Ê-li. Lời Kinh Thánh trong game luôn có ghi câu gốc.</p>');$('jrP').style.display='flex';CQ.sfx('open');}
const close=()=>{$('jrP').style.display='none';};
$('jrP').querySelector('.x').onclick=close;$('jrP').addEventListener('click',e=>{if(e.target===$('jrP'))close();});addEventListener('keydown',e=>{if(e.key==='Escape')close();});
$('jrOpen').onclick=$('dnJr').onclick=book;
CQ.hooks.finish.push(ch=>{$('dnJr').style.display=PAGES[ch.id]?'':'none';});
CQ.PAGES=PAGES;
})();
