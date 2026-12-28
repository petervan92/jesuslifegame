/* Chapter: the good shepherd (John 10:1-18, 27-28). The passage gives no time of day, so it is set in daylight.
   Jesus teaches a seated crowd on a green hill; the player then helps a shepherd (as the lost-sheep scene in ch6):
   the sheep follow only their shepherd's voice, the flock is led to pasture, and a cartoon wolf is chased away. */
'use strict';
CQ.chapters.push({id:'shepherd',no:14,title:'Người chăn hiền lành',sub:'Chuồng chiên trên đồi xanh · ban ngày',
 intro:[
  {t:'Trên đồi xanh',x:'Chúa Giê-su ngồi trên một ngọn đồi xanh và dạy dỗ dân chúng. Gần đó có một chuồng chiên xây bằng đá, chỉ có một cái cửa.',ref:'Theo Giăng 10:1-2',cam:[-4,13,24,-16,2,8]},
  {t:'Bầy chiên',x:'Ban đêm, chiên ngủ yên trong chuồng. Sáng ra, người chăn đến cửa chuồng để dẫn chiên đi ăn cỏ.',ref:'Theo Giăng 10:2-3',cam:[8,11,6,-4,1.5,-8]}],
 outro:'Chúa Giê-su là người chăn hiền lành. Ngài biết tên từng người, và Ngài đã phó sự sống mình vì chúng ta.',outroRef:'Theo Giăng 10:11, 10:27',
 build(W){
  const {T,R,rr,sm,C,noise,toon,mesh,M}=CQ;
  W.startYaw=1.57;W.tod='day';W.menuCam={x:4,y:3,z:0,r:44,h:16};
  const sx=z=>36+3*Math.sin(z*.1);
  const H=(x,z)=>{const r=Math.hypot(x-6,z),d=Math.abs(x-sx(z));return 2+.8*noise(x*.5,z*.5)+sm(36,90,r)*12*(.6+.4*noise(x*.3,z*.3))-3.4*Math.exp(-d*d/5);};
  const g1=C('#7fbf45'),g2=C('#9fd055'),lush=C('#58b03a'),mud=C('#9a8a62');
  CQ.terrain({H,color:(x,z,y,c)=>{c.copy(g1).lerp(g2,.5+.5*noise(x*1.7,z*1.7));c.lerp(lush,sm(18,26,x)*sm(44,38,x)*.8);c.lerp(mud,sm(.6,-.3,y));}});
  CQ.sky({fogNear:55,fogFar:200});CQ.water({deep:1.4});
  CQ.scatter(2600,new T.ConeGeometry(.09,.32,4),toon('#5f9e34'),()=>{const x=rr(-90,100),z=rr(-90,90);if(H(x,z)<.4)return 0;return[x,H(x,z)+.1,z,rr(.7,1.3)];});
  CQ.scatter(500,new T.SphereGeometry(.1,6,5),toon('#ffffff'),()=>{const x=rr(-30,45),z=rr(-30,30);return[x,H(x,z)+.18,z,rr(.8,1.3)];});
  CQ.scatter(300,new T.SphereGeometry(.1,6,5),toon('#f4d23c'),()=>{const x=rr(16,34),z=rr(-12,14);return[x,H(x,z)+.18,z,rr(.8,1.3)];});
  [[-30,-10],[-26,18],[12,-20],[44,10],[46,-14],[-8,24]].forEach(p=>CQ.olive(p[0],p[1],rr(1,1.4)));
  [[-12,-14],[4,-15],[33,12]].forEach(p=>CQ.bush(p[0],p[1],1.2));

  /* the stone sheepfold: a ring of low wall with one gate facing south */
  const FX=-4,FZ=-8,FR=5.5;
  for(let a=0;a<6.28;a+=.34){if(Math.abs(a-1.571)<.4)continue;CQ.wallBox(FX+Math.cos(a)*FR,FZ+Math.sin(a)*FR,1.95,1,.6,-(a+1.571),M.basalt);}
  for(const s of[-1,1])mesh(new T.CylinderGeometry(.3,.34,1.6,8),M.basalt,FX+s*1.25,H(FX,FZ+FR)+.6,FZ+FR);
  const herd=[];for(let i=0;i<16;i++){const a=R()*6.28,r=Math.sqrt(R())*3.4,s=CQ.sheep(FX+Math.cos(a)*r,FZ+Math.sin(a)*r);s.hx=s.x-FX;s.hz=s.z-FZ;s.ox=rr(-2.6,2.6);s.oz=rr(-2.2,2.2);herd.push(s);}
  let mode='in',shx=0,shz=0,hc={x:0,z:0};
  W.tick.push(dt=>{const p=W.player;let cx=0,cz=0;herd.forEach(s=>{cx+=s.g.position.x;cz+=s.g.position.z;});cx/=16;cz/=16;const dd=Math.hypot(cx-p.x,cz-p.z)||1;
    herd.forEach(s=>{const g=s.g.position;let tx,tz,sp=2.4;
      if(mode==='in'){tx=FX+s.hx+shx;tz=FZ+s.hz+shz;sp=3;}
      else if(mode==='out'){sp=3.4;if(g.z<FZ+FR-.3&&Math.abs(g.x-FX)<4.6){tx=FX+s.ox*.25;tz=FZ+FR+1;}else{tx=hc.x+s.ox;tz=hc.z+2.6+s.oz;}}
      else if(mode==='follow'){tx=p.x+(cx-p.x)/dd*3.6+s.ox;tz=p.z+(cz-p.z)/dd*3.6+s.oz;sp=Math.min(4.6,1+dd);}
      else{tx=hc.x+s.ox*1.5;tz=hc.z+s.oz*1.5;}
      const dx=tx-g.x,dz=tz-g.z,d=Math.hypot(dx,dz);if(d>.3){const st=Math.min(d,sp*dt);g.x+=dx/d*st;g.z+=dz/d*st;s.g.rotation.y=Math.atan2(dx,dz);}g.y=CQ.G(g.x,g.z);});});

  /* a round, cartoon wolf (not frightening) */
  const wolf=new T.Group();W.scene.add(wolf);wolf.visible=false;const wg=toon('#8e8f98'),wl=toon('#c9cad0'),wd=toon('#2a2a30');
  mesh(new T.SphereGeometry(.5,14,10),wg,0,.75,0,wolf).scale.set(1,.85,1.5);mesh(new T.SphereGeometry(.36,12,10),wl,0,.62,.25,wolf).scale.set(.9,.6,1.2);
  mesh(new T.SphereGeometry(.34,14,10),wg,0,1.1,.78,wolf);mesh(new T.SphereGeometry(.16,10,8),wl,0,1.0,1.1,wolf).scale.set(1,.8,1.2);mesh(new T.SphereGeometry(.06,8,6),wd,0,1.04,1.27,wolf);
  for(const s of[-1,1]){mesh(new T.ConeGeometry(.11,.26,8),wg,s*.19,1.42,.72,wolf);mesh(new T.SphereGeometry(.08,8,6),new T.MeshBasicMaterial({color:'#fff'}),s*.13,1.18,1.06,wolf);mesh(new T.SphereGeometry(.045,8,6),wd,s*.13,1.18,1.12,wolf);
    for(const z of[-.45,.45])mesh(new T.CylinderGeometry(.09,.08,.55,7),wg,s*.22,.28,z,wolf);}
  const tail=mesh(new T.SphereGeometry(.16,10,8),wg,0,.95,-.8,wolf);tail.scale.set(.8,.8,2);tail.rotation.x=-.6;
  let wolfGo=null;W.tick.push((dt,tt)=>{tail.rotation.y=Math.sin(tt*6)*.4;if(wolfGo){const g=wolf.position,dx=wolfGo.x-g.x,dz=wolfGo.z-g.z,d=Math.hypot(dx,dz);if(d>.2){const st=Math.min(d,wolfGo.sp*dt);g.x+=dx/d*st;g.z+=dz/d*st;wolf.rotation.y=Math.atan2(dx,dz);}else if(wolfGo.hide)wolf.visible=false;g.y=CQ.G(g.x,g.z);}});

  /* people */
  const JX=-18,JZ=10;const jesus=CQ.place(CQ.makeChar(CQ.CAST.jesus),JX,JZ,1);
  CQ.crowd(CQ.ring(JX,JZ,16,3,6,-.3,.9),{sit:1});CQ.crowd(CQ.ring(JX,JZ,8,3,5.5,2.6,3.5),{sit:1});
  const shep=CQ.place(CQ.makeChar(Object.assign({},CQ.CAST.shepherd2,{staff:1})),FX+1.6,FZ+FR+1.2,0);
  const st1=CQ.place(CQ.makeChar(CQ.CAST.man2),FX-7,FZ+3.5,1.2),st2=CQ.place(CQ.makeChar(CQ.CAST.man),FX+7.5,FZ+2.5,-1.4);
  const hired=CQ.place(CQ.makeChar({skin:'#c08a5e',tunic:'#b8a070',hem:.45,sash:'#7a5233',hair:'#4a3a2c',beard:0}),31,-4,-1);
  const posts=[[6,4],[15,6],[24,3]].map((p,i)=>{const g=new T.Group();g.position.set(p[0],H(p[0],p[1]),p[1]);W.scene.add(g);mesh(new T.CylinderGeometry(.07,.08,1.4,6),M.wood,0,.7,0,g);mesh(new T.BoxGeometry(.5,.12,.04),toon('#e0503a'),.25,1.25,0,g);
    CQ.addInter({id:'w'+i,obj:g,x:p[0],z:p[1],name:'cột mốc',verb:'Dẫn chiên đến ',h:1.6,r:2.6,g});return g;});
  const flee=(x,z)=>{const d=Math.hypot(x-FX,z-FZ);shx=(FX-x)/d*1.4;shz=(FZ-z)/d*1.4;setTimeout(()=>{shx=shz=0;},3000);};
  const lie=(who,P,a,b)=>d=>{flee(P.x,P.z);CQ.lines([[who,a,null],['Người kể chuyện',b,'Giăng 10:5']],d);};
  const V5='Nhưng chiên chẳng theo người lạ; trái lại, nó chạy trốn, vì chẳng quen tiếng người lạ.';

  CQ.zones({A:{c:[8,0],r:34,tod:'day'}});
  const jI=CQ.addInter({id:'jesus',P:jesus,name:'Chúa Giê-su',h:2.05,r:3.2});
  const sI=CQ.addInter({id:'shep',P:shep,name:'người chăn chiên',h:2.05});
  CQ.addInter({id:'st1',P:st1,name:'người lạ',side:1,h:2.05,run:lie('Người lạ',st1,'Chiên ơi, chiên ơi! Lại đây với ta nào!',V5)});
  CQ.addInter({id:'st2',P:st2,name:'người lạ khác',side:1,h:2.05,run:lie('Người lạ khác',st2,'Ê, mấy con chiên kia! Theo ta đi, ta có cỏ ngon!',V5)});
  CQ.addInter({id:'hired',P:hired,name:'người làm thuê',side:1,h:2.05,run:d=>CQ.say('Người làm thuê','Tôi giữ chiên để lấy tiền công thôi. Bầy chiên đâu phải của tôi.','Theo Giăng 10:12',null,d)});
  W.player=CQ.makeChar(CQ.CAST.eli);CQ.goZone('A',-10,13.5,1.57,null,true);

  /* Ê-li's own story (invented): his lamb strays while everyone watches the wolf. Hoofprints, a thread of its band and its voice lead to a
     thorn bush; he frees it and carries it home on his shoulders, as in Luke 15:4-6. Kept after every R() call above. */
  const LX=-19,LZ=-23,C1=[14,-9],C2=[1,-19];CQ.lamb(-11.5,14.6);
  /* the grass is knee-high, so the hoofprints glow just above it */
  const printM=new T.MeshBasicMaterial({color:'#ff9430',transparent:true,opacity:.9,depthWrite:false});W.tick.push((dt,tt)=>{printM.opacity=.72+.24*Math.sin(tt*3);});
  const trail=(a,b)=>{const g=new T.Group();g.visible=false;W.scene.add(g);const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),ry=Math.atan2(dx,dz),k=Math.floor(d/1.5);
    for(let i=1;i<k;i++){const w=Math.sin(i*.5)*.7,s=i%2?.17:-.17,x=a[0]+dx*i/k+dz/d*(w+s),z=a[1]+dz*i/k-dx/d*(w+s);for(const t of[-1,1]){const px=x+Math.cos(ry)*t*.16,pz=z-Math.sin(ry)*t*.16,m=mesh(new T.SphereGeometry(.2,10,6),printM,px,H(px,pz)+.42,pz,g,false);m.scale.set(.75,.3,1.7);m.rotation.y=ry;}}
    return g;};
  const t1=trail([20,3],C1),t2=trail(C1,C2),t3=trail(C2,[LX+1.6,LZ+1]);
  const thornM=toon('#7a5a3a'),thornG=toon('#5f8f3a');
  const clue=(id,x,z,name,verb,f)=>{const g=new T.Group();g.position.set(x,H(x,z),z);g.visible=false;W.scene.add(g);f(g);return CQ.addInter({id,obj:g,x,z,name,verb,h:1.5,r:2.4,g});};
  const k1=clue('k1',C1[0],C1[1],'dấu chân nhỏ','Xem ',g=>{for(const [x,z] of[[-.3,0],[.05,.25],[.3,-.2],[0,-.35]])for(const t of[-1,1]){const m=mesh(new T.SphereGeometry(.2,10,6),printM,x+t*.16,.45,z,g,false);m.scale.set(.75,.3,1.7);}});
  const threadM=toon('#d8432f');
  const k2=clue('k2',C2[0],C2[1],'sợi len trên bụi cây','Xem ',g=>{mesh(new T.IcosahedronGeometry(.6,2),thornG,0,.5,0,g);const m=mesh(new T.TorusGeometry(.2,.055,8,18,4.4),threadM,.25,.95,.45,g);m.rotation.set(.4,.3,.6);const q=mesh(new T.CylinderGeometry(.045,.045,.5,7),threadM,.42,.66,.55,g);q.rotation.z=.35;});
  const thorns=[0,1,2].map(i=>clue('b'+i,LX+[-.75,.75,0][i],LZ+[.35,.35,1][i],'cành gai','Gỡ ',g=>{for(let j=0;j<3;j++){const a=new T.Group();a.rotation.set((j-1)*.45,j*1.05+i*.7,0);a.position.y=.12;a.scale.setScalar(1.35);g.add(a);mesh(new T.TorusGeometry(.75-j*.1,.045,7,22,Math.PI),thornM,0,0,0,a);
    for(let q=1;q<8;q++){const t=q/8*Math.PI,r=.75-j*.1,c=mesh(new T.ConeGeometry(.035,.17,5),thornM,Math.cos(t)*(r+.07),Math.sin(t)*(r+.07),0,a);c.rotation.z=t-Math.PI/2;for(const s of[-1,1])mesh(new T.SphereGeometry(.15,8,6),thornG,Math.cos(t)*r+s*.05,Math.sin(t)*r+.04,s*.13,a).scale.set(1,.45,.7);}}}));
  /* exploring: the marker of a clue shows only when Ê-li is near it, or after half a minute so nobody gets stuck */
  let since=0;const hideMark=()=>{since=0;};W.tick.push(dt=>{since+=dt;const p=W.player;for(const I of[k1,k2,thorns[0],thorns[1],thorns[2]])if(I.s.visible&&since<30&&Math.hypot(I.x-p.x,I.z-p.z)>9)I.s.visible=false;});

  W.steps=[
   {at:'jesus',text:'Ngồi nghe Thầy dạy trên đồi',run:n=>{/* a child who starts here has not met the lamb yet */if(!CQ.lamb.named()){CQ.nameLamb({q:'Từ hôm nay, chú chiên con là bạn của con. Con đặt tên cho chú là gì?'},()=>W.steps[0].run(n));return;}
     CQ.setCine([-12,4.2,15,JX,H(JX,JZ)+1.3,JZ]);
     CQ.lines([['Chúa Giê-su','Người canh cửa mở cho, chiên nghe tiếng người chăn; người chăn kêu tên chiên mình mà dẫn ra ngoài.','Giăng 10:3'],['Chúa Giê-su','Quả thật, quả thật, ta nói cùng các ngươi, ta là cửa của chiên.','Giăng 10:7'],
       ['Người kể chuyện','Bạn hãy đến chuồng chiên giúp người chăn. Bạn sẽ hiểu điều Thầy dạy!',null]],()=>{CQ.setCine(null);n();});}},
   {at:'shep',text:'Ba người đang gọi chiên. Nghe từng người, rồi đến với người chăn ở cửa chuồng',run:n=>{CQ.setCine([FX+5,4,FZ+12,FX,1.2,FZ+2]);
     const call=()=>CQ.say('Người chăn chiên','Bông ơi! Mây ơi! Sữa ơi! Ra đây nào, cả bầy ơi!',null,null,()=>{mode='out';hc={x:shep.x,z:shep.z};
       setTimeout(()=>CQ.say('Người kể chuyện','Nghe tiếng người chăn, cả bầy chiên kéo nhau ra khỏi chuồng và đứng quanh người.','Theo Giăng 10:3-4',null,()=>{CQ.setCine(null);n();}),3500);});
     CQ.say('Người chăn chiên','Chiên của tôi quen tiếng tôi. Tôi đặt tên cho từng con và gọi tên chúng.',null,null,()=>
     CQ.choice({name:'Người kể chuyện',q:'Bầy chiên sẽ đi theo ai ra khỏi chuồng?',options:['Theo người chăn, vì chiên quen tiếng người','Theo người lạ nào gọi to nhất','Theo người nào cho cỏ trước'],ref:'Theo Giăng 10:4-5',wrong:'Chưa đúng. Nhớ lại: chiên có theo người lạ không?'},call));}},
   {collect:['w0','w1','w2'],text:'Dẫn bầy chiên ra đồng cỏ xanh bên dòng suối',each:I=>{I.hidden=true;if(I.id==='w0'){mode='follow';CQ.walkTo(shep,12,9,3);}},
    run:n=>{mode='graze';hc={x:27,z:3};CQ.walkTo(shep,25,-1.5,3.2,()=>CQ.face(shep,28,-10));CQ.say('Người kể chuyện','Bầy chiên ăn cỏ xanh và uống nước bên dòng suối mát.','Theo Giăng 10:9',null,n);}},
   {at:'shep',text:'Có con sói đến gần bầy chiên! Lại bên người chăn',run:n=>{wolf.visible=true;wolf.position.set(27,0,-20);wolfGo={x:27,z:-8.5,sp:3};CQ.movePlayer(21,4.5);CQ.setCine([17,4.6,2,27,1,-7]);
     CQ.walkTo(hired,10,-24,5.5);
     CQ.say('Người kể chuyện','Người làm thuê thấy sói đến thì bỏ chiên mà chạy trốn, vì chiên chẳng phải của nó. Nhưng người chăn hiền lành thì ở lại với bầy chiên.','Theo Giăng 10:12-13',null,()=>
     CQ.say('Người chăn chiên','Đừng sợ, các con chiên! Ta ở đây với các con.',null,null,()=>{wolfGo=null;const z0=wolf.position.z;
     CQ.tapFill({name:'Đuổi sói đi',text:'Giúp người chăn đuổi sói đi! Chạm thật nhanh để người chăn giơ gậy, đẩy con sói ra xa khỏi đồi.',need:20,onP:p=>{wolf.position.z=z0-p*8;wolf.position.y=CQ.G(27,wolf.position.z);shep.raise=p*.5;}},()=>{shep.raise=0;wolfGo={x:30,z:-34,sp:6,hide:1};
     CQ.say('Người kể chuyện','Con sói cụp đuôi chạy mất. Người chăn không bỏ bầy chiên của mình.',null,null,()=>{n();});});}));}},
   {text:()=>CQ.lamb.called()+' đâu rồi?',run:n=>{CQ.lamb.mode('sad');CQ.lamb.put(LX,LZ,.9);thorns.forEach(I=>I.g.visible=true);threadM.color.set(CQ.lamb.bandColor());CQ.setCine([24.5,3.4,9.6,20.6,1.6,3.6]);CQ.face(W.player,24,9);
     CQ.say('Người kể chuyện','Ê-li quay lại tìm {L}. Nhưng {L} không còn ở đó nữa! Lúc sói đến, chú chiên con đã hoảng sợ chạy mất.',null,null,()=>
     CQ.heart({key:'lost',name:'Ê-li',q:'Cả bầy đã an toàn, chỉ thiếu một mình {L}. Ê-li sẽ làm gì?',options:[
       {e:'🏃',t:'Đi tìm ngay!',who:'Ê-li',say:'{L} ơi, chờ anh nhé! Anh đến với em ngay đây!'},
       {e:'🤝',t:'Nhờ người chăn đi cùng.',who:'Người chăn chiên',say:'Bác đi với cháu. Bầy chiên có bạn bác trông giúp rồi. Thiếu một con thôi, bác cũng không yên lòng.'},
       {e:'🙏',t:'Cầu nguyện rồi đi tìm.',who:'Ê-li',say:'Chúa ơi, {L} còn nhỏ và đang sợ lắm. Xin Chúa giữ gìn {L}, và giúp con tìm được bạn ấy.'}]},i=>{
      if(i===1){let c=0;W.tick.push(dt=>{if(W.escort===false)return;c-=dt;const p=W.player,d=Math.hypot(p.x-shep.x,p.z-shep.z);if(c<0&&d>3.2){c=.4;const q=(d-2.4)/d;CQ.walkTo(shep,shep.x+(p.x-shep.x)*q,shep.z+(p.z-shep.z)*q,Math.min(6,2+d*.6));}});}
      t1.visible=true;k1.g.visible=true;hideMark();CQ.setCine(null);n();}));}},
   {at:'k1',text:()=>'Lần theo dấu chân nhỏ để tìm '+CQ.lamb.called(),run:n=>CQ.say('Ê-li','Dấu chân bé xíu! Đúng là {L} rồi. Bạn ấy chạy về phía kia.',null,null,()=>{t2.visible=true;k2.g.visible=true;hideMark();n();})},
   {at:'k2',text:'Đi tiếp theo dấu chân',run:n=>CQ.say('Ê-li','Sợi len này từ vòng cổ của {L}! Khoan, nghe kìa... có tiếng kêu be be yếu ớt!',null,null,()=>{t3.visible=true;hideMark();n();})},
   {collect:['b0','b1','b2'],text:()=>CQ.lamb.called()+' mắc trong bụi gai! Gỡ từng cành gai',each:I=>{I.hidden=true;I.g.visible=false;},
    run:n=>{CQ.movePlayer(LX+.9,LZ+2,.6);CQ.face(W.player,LX,LZ);CQ.lamb.mode('stay');CQ.lamb.love(7);CQ.setCine([LX+3.4,H(LX,LZ)+2.4,LZ+5.4,LX+.4,H(LX,LZ)+.3,LZ+1]);
     CQ.say('Ê-li','Anh đây, {L}! Hết đau rồi, hết sợ rồi. Anh không bỏ em đâu.',null,null,()=>{CQ.lamb.mode('carry');
     CQ.say('Người kể chuyện','Người chăn có một trăm con chiên, mất một con, thì đi tìm cho kỳ được. Tìm được rồi, người vui mừng vác nó lên vai.','Theo Lu-ca 15:4-5',null,()=>{W.escort=false;CQ.setCine(null);jesus.dest=null;CQ.place(jesus,19,8,-.6);CQ.walkTo(shep,25,-1.5,6);n();});});}},
   {at:'jesus',text:()=>'Cõng '+CQ.lamb.called()+' về đồng cỏ, nơi Thầy đang chờ',run:n=>{CQ.movePlayer(21.6,10.4);CQ.setCine([14.6,3.6,13.4,19.6,H(19,8)+1.2,7.6]);
     CQ.fillWord({name:'Chúa Giê-su',before:'Ta là người chăn hiền lành; người chăn hiền lành vì chiên mình phó sự',after:' mình.',options:['sống','giàu','nhà'],answer:'sống',ref:'Giăng 10:11',wrong:'Chưa đúng. Người chăn hiền lành sẵn lòng cho chiên điều quý nhất của mình.'},()=>
     CQ.order({name:'Chúa Giê-su',q:'Những ai theo Chúa là chiên của Ngài. Ghép lại lời Thầy.',chunks:['Chiên ta','nghe tiếng ta,','ta quen nó,','và nó theo ta.'],ref:'Giăng 10:27'},()=>
     CQ.say('Người kể chuyện','Thầy còn hứa ban cho chiên Ngài sự sống đời đời, và không ai cướp được chiên khỏi tay Ngài.','Theo Giăng 10:28','Tiếp',()=>{CQ.lamb.mode('stay');CQ.lamb.put(20.6,11.2,2.2);CQ.lamb.love(5);CQ.setCine([24.2,H(23,13)+2.2,14,20.8,H(21,10.5)+.4,10.4]);CQ.face(W.player,20.6,11.2);
     CQ.say('Người kể chuyện','Ê-li ôm {L} vào lòng. Bầy chiên đông như thế, vậy mà Ê-li vẫn nhớ một mình {L}. Bây giờ Ê-li hiểu lời Thầy hơn: Thầy biết từng người, và Thầy cũng thương Ê-li như thế.',null,null,()=>
     CQ.heart({key:'found',name:'Ê-li',q:'Lúc tìm thấy {L}, Ê-li thấy thế nào?',options:[
       {e:'🤗',t:'Muốn ôm thật chặt.',who:'Ê-li',say:'Anh sẽ ôm em cả buổi chiều luôn, {L} ạ!'},
       {e:'😭',t:'Mừng đến phát khóc.',who:'Ê-li',say:'Anh khóc vì vui đó, {L}. Anh cứ sợ không gặp lại em nữa.'},
       {e:'🙏',t:'Biết ơn Chúa.',who:'Ê-li',say:'Con cảm ơn Chúa đã giữ gìn {L}. Con vui lắm, Chúa ơi!'}]},()=>
     CQ.journal('shepherd',()=>{CQ.lamb.mode('follow');CQ.setCine(null);n();})));})));}}];
 }});
