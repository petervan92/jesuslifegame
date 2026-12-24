/* Christ Quest graphics, part 3 of 4: buildings, trees, plants, boats, animals, fire and ambient life.
   Replaces the simple prop builders of engine.js one for one: same arguments, same collisions, same random sequence. */
'use strict';
(function(){
const GX=window.GX,CQ=window.CQ;if(!GX||!GX.look)return;
const T=window.THREE,{R,rr,toon,mesh,boxUV}=CQ,M=CQ.M,sm=GX.sm,U=GX.U,C=h=>new T.Color(h),W=()=>CQ.W,V3=(x,y,z)=>new T.Vector3(x,y,z),n3=GX.n3;
const std=(col,kind,o)=>GX.dress(new T.MeshStandardMaterial(Object.assign({color:col,roughness:.95},o||{})),kind);
const mxT=(x,y,z,rx,ry,rz,sx,sy,sz)=>new T.Matrix4().compose(V3(x||0,y||0,z||0),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),V3(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));

/* smooth tube along points; rad(t,a) gives the radius */
GX.tube=function(pts,rad,ns,nr,cap){const cv=new T.CatmullRomCurve3(pts),P=[],Uv=[],I=[],f=cv.computeFrenetFrames(ns,false);for(let i=0;i<=ns;i++){const t=i/ns,c=cv.getPointAt(t),N=f.normals[i],B=f.binormals[i];for(let j=0;j<=nr;j++){const a=j/nr*Math.PI*2,r=rad(t,a),x=Math.cos(a)*r,y=Math.sin(a)*r;P.push(c.x+N.x*x+B.x*y,c.y+N.y*x+B.y*y,c.z+N.z*x+B.z*y);Uv.push(j/nr,t);if(i<ns&&j<nr){const p=i*(nr+1)+j;I.push(p,p+1,p+nr+1,p+1,p+nr+2,p+nr+1);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setIndex(I);g.computeVertexNormals();
  const n=g.attributes.normal;for(let i=0;i<=ns;i++){const a=i*(nr+1),b=a+nr,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=1/Math.hypot(x,y,z);n.setXYZ(a,x*l,y*l,z*l);n.setXYZ(b,x*l,y*l,z*l);}return g;};
/* curves drawn on a lathe look faceted at 12 sides */
const La=T.LatheGeometry;T.LatheGeometry=class extends La{constructor(p,s,...a){super(p.length<30?new T.SplineCurve(p).getPoints(p.length*3):p,Math.max(s||12,26),...a);}};

/* ---------- houses ---------- */
const planks=std('#7b5636','wood'),plankD=std('#55402c','wood'),roofM=std('#bfa47a','plain'),ropeM=std('#b79d6c','cloth'),reed=std('#a98d58','cloth');
M.wood=std('#80593a','wood');M.woodD=std('#5a4230','wood');M.mud=roofM;
const house0=CQ.house;CQ.house=function(x,z,w,d,h,rot,o){o=o||{};const g=house0(x,z,w,d,h,rot,o);GX.seed(Math.round(Math.abs(x*131+z*977+w*31))+7);const r=GX.rnd,q=(geo,mat,a,b,c,rx,ry,rz)=>{const m=mesh(geo,mat,a,b,c,g);m.rotation.set(rx||0,ry||0,rz||0);return m;},dx=o.doorX||0,B=T.BoxGeometry,Cy=T.CylinderGeometry,F=d/2;
  /* door jambs, threshold, plank lines and hinges on the open leaf */
  for(const s of[-1,1])q(new B(.17,2,.26),planks,dx+s*.6,1,F+.05);q(new B(1.5,.14,.62),M.lime,dx,.04,F+.34);
  for(let i=0;i<3;i++)q(new B(.36,.09,.1),plankD,dx-.52,.35+i*.6,F+.3,0,-.9,0);
  /* windows: sill, lintel and a wooden lattice */
  const wx=dx+(dx>0?-1:1)*w*.3,wy=h-.95;q(new B(.7,.1,.26),planks,wx,wy+.31,F+.04);q(new B(.66,.09,.24),M.lime,wx,wy-.3,F+.05);for(const k of[-.12,0,.12])q(new B(.035,.5,.05),planks,wx+k,wy,F+.1);
  if(r()<.6)for(const s of[-1,1])q(new B(.24,.54,.05),r()<.5?planks:std('#5d8a8c','wood'),wx+s*.36,wy,F+.09,0,s*-.35,0);
  /* rolled roof mud, drain spout, roof ladder, things people keep outside */
  q(new Cy(.06,.075,.7,10),M.clay,w*.38,h+.2,F+.42,Math.PI/2+.12);
  if(r()<.55){const n=6;for(const s of[-.2,.2])q(new Cy(.035,.04,2.5,8),planks,-w*.32+s,h+1.05,-F*.1,.42);for(let i=0;i<n;i++)q(new Cy(.026,.026,.42,8),planks,-w*.32,h+.2+i*.36,-F*.1-.36+i*.16,0,0,Math.PI/2);}
  const side=dx>0?-1:1,k=r();if(k<.34){for(let i=0;i<3;i++)q(jarG(i%2),[M.clay,jarM2,M.clay][i],dx+side*(1.25+i*.42),0,F+.42+(i%2)*.18).scale.setScalar(.62+r()*.4);}
  else if(k<.6){q(new Cy(.34,.27,.42,18),reed,dx+side*1.35,.2,F+.55);q(new T.SphereGeometry(.3,18,10),std(r()<.5?'#c9713a':'#d8b04a','plain'),dx+side*1.35,.36,F+.55).scale.y=.45;}
  else if(k<.8){q(new B(1.3,.09,.4),planks,dx+side*1.6,.46,F+.4);for(const s of[-1,1])q(new B(.1,.45,.34),plankD,dx+side*1.6+s*.5,.22,F+.4);}
  /* a line of herbs or washing under the beams */
  if(r()<.5&&!o.awning)for(let i=0;i<5;i++){const a=-w/2+.7+i*.26+(dx<0?w*.45:0);q(new T.ConeGeometry(.055,.3,8),std(['#6f7f45','#8a7a3c','#7a8c50'][i%3],'plain'),a,h-.62,F+.2,Math.PI);}
  return GX.flatten(g);};
/* jars: thrown clay with handles */
const jarP=(p)=>p.map(a=>new T.Vector2(a[0],a[1]));let jarC={};
function jarG(v){if(jarC[v])return jarC[v];const b=new T.LatheGeometry(jarP(v?[[0,0],[.13,0],[.27,.18],[.32,.42],[.27,.62],[.13,.76],[.12,.84],[.17,.88],[.135,.885],[.1,.8]]:[[0,0],[.16,0],[.3,.22],[.33,.45],[.24,.68],[.13,.78],[.16,.86],[.12,.865],[.095,.78]]),28),it=[{geo:b,m:new T.Matrix4()}];
  for(const s of[-1,1])it.push({geo:GX.tube([V3(s*.12,.76,0),V3(s*.27,.79,0),V3(s*.31,.66,0),V3(s*.265,.58,0)],()=>.024,10,8),m:new T.Matrix4()});return jarC[v]=GX.merge(it);}
const jarM2=std('#a9653f','clay');
const jar0=CQ.jar;CQ.jar=function(p,x,y,z,s){const j=jar0(p,x,y,z,s);const t=j.geometry.type;j.geometry=jarG(0).clone();j.geometry.type=t;return j;};

/* ---------- foliage: painted sprig cards, gathered per chapter and drawn as a few instanced meshes ---------- */
function leafTex(draw){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');GX.seed(17);draw(g,GX.rnd);const d=g.getImageData(0,0,256,256).data;/* spread leaf colour into the empty pixels so edges do not turn dark */
  const o=new Uint8Array(d.length);let r=0,gg=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200){r+=d[i];gg+=d[i+1];b+=d[i+2];n++;}for(let i=0;i<d.length;i+=4){const a=d[i+3]/255;o[i]=d[i]*a+r/n*(1-a);o[i+1]=d[i+1]*a+gg/n*(1-a);o[i+2]=d[i+2]*a+b/n*(1-a);o[i+3]=d[i+3];}
  const t=new T.DataTexture(o,256,256,T.RGBAFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
function sprig(g,x,y,a,len,n,lw,ll,rnd,pal){g.save();g.translate(x,y);g.rotate(a);g.strokeStyle='#6b5b3e';g.lineWidth=2.4;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*.5,-8,len,0);g.stroke();for(let i=0;i<n;i++){const t=(i+1)/n,s=i%2?1:-1;g.save();g.translate(len*t,-8*Math.sin(t*Math.PI)*.6);g.rotate(s*(.5+.5*rnd())*(1.1-t*.6));const L=ll*(.75+.5*rnd()),w=lw*(.8+.4*rnd()),v=pal[rnd()*pal.length|0];g.fillStyle=v;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(L*.45,-w,L,0);g.quadraticCurveTo(L*.45,w,0,0);g.fill();g.strokeStyle='rgba(255,255,235,.28)';g.lineWidth=1;g.beginPath();g.moveTo(1,0);g.lineTo(L*.92,0);g.stroke();g.restore();}g.restore();}
const texOlive=leafTex((g,r)=>{for(let i=0;i<17;i++)sprig(g,128+(r()-.5)*70,128+(r()-.5)*70,r()*6.283,70+r()*34,12,5,27,r,['#d5dac0','#bcc6a0','#e6e8d4','#a9b58c','#c6cfac']);});
const texBush=leafTex((g,r)=>{for(let i=0;i<19;i++)sprig(g,128+(r()-.5)*80,128+(r()-.5)*80,r()*6.283,58+r()*36,9,10,25,r,['#dfe6c4','#c3cfa0','#eef0da','#adbd88','#cdd8b0']);});
function foliageMat(tex,sway){const m=new T.MeshStandardMaterial({map:tex,alphaTest:.42,side:T.DoubleSide,roughness:.72,envMapIntensity:.9});m.userData.env=.9;m.onBeforeCompile=s=>{GX.bindWind(s);s.vertexShader=GX.WIND+'varying vec2 vLf;attribute float aS;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 ip=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vec2 wd=gxWind(ip.xz,${sway.toFixed(2)});float fl=sin(uT*5.+ip.x*7.+ip.z*5.+ip.y*6.)*.018;transformed.xz+=wd*aS*.6+fl;transformed.y+=fl;vLf=vec2(0.,aS);`);GX.leafFrag(s,.3);
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 texelColor=texture2D(map,vUv);texelColor.a*=1.+min(length(vViewPosition)*.018,.9);diffuseColor*=texelColor;');};m.customProgramCacheKey=()=>'gxfol'+sway;
  m._dep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.42,side:T.DoubleSide});return m;}
/* cards scattered over blobs; normals point away from the crown centre for soft, full shading; aS = brightness and sway */
function cards(blobs,n,size,seed,flat){GX.seed(seed);const r=GX.rnd,P=[],N=[],Uv=[],S=[],I=[];let tot=0;blobs.forEach(b=>tot+=b[3]*b[3]);const cy=blobs.reduce((a,b)=>a+b[1],0)/blobs.length;let y0=1e9,y1=-1e9;blobs.forEach(b=>{y0=Math.min(y0,b[1]-b[3]*.8);y1=Math.max(y1,b[1]+b[3]*.8);});
  for(const b of blobs){const k=Math.round(n*b[3]*b[3]/tot);for(let i=0;i<k;i++){const u=r()*2-1,a=r()*6.283,c=Math.sqrt(1-u*u),q=b[3]*(.55+.5*Math.sqrt(r())),d=V3(Math.cos(a)*c,u*.8,Math.sin(a)*c),p=V3(b[0]+d.x*q,b[1]+d.y*q,b[2]+d.z*q),s=size*(.7+.6*r());
    const nn=d.clone().multiplyScalar(.7).add(V3(p.x*.25,(p.y-cy)*.3+.35,p.z*.25)).normalize(),X=V3(r()-.5,r()-.5,r()-.5).cross(d).normalize(),Y=X.clone().cross(d.clone().add(V3((r()-.5)*1.3,(r()-.5)*1.3,(r()-.5)*1.3))).normalize(),o=P.length/3,sh=.35+.65*sm(y0,y1,p.y)*(.45+.55*Math.min(1,q/b[3]));
    for(const v of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(p.x+(X.x*v[0]+Y.x*v[1])*s*.5,p.y+(X.y*v[0]+Y.y*v[1])*s*.5,p.z+(X.z*v[0]+Y.z*v[1])*s*.5);N.push(nn.x,nn.y,nn.z);Uv.push(v[0]*.5+.5,v[1]*.5+.5);S.push(sh);}I.push(o,o+1,o+2,o,o+2,o+3);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setAttribute('aS',new T.Float32BufferAttribute(S,1));g.setIndex(I);return g;}
const barkM=std('#7d6a55','wood'),bark2=std('#927757','palm');
let KIT=null;
function kit(){if(KIT)return KIT;const D=GX.det,K={};
  K.olive=[0,1,2].map(v=>{GX.seed(300+v*17);const r=GX.rnd,k=v*9.1,tr=[{geo:GX.tube([V3(0,-.4,0),V3(.05,.35,.04),V3(-.06+.1*v,.95,.02),V3(.08,1.5,0)],(t,a)=>(.42-.2*t+.2*Math.pow(1-t,5))*(1+.22*(n3(Math.cos(a)*1.7+k,t*3,Math.sin(a)*1.7)-.5)*2+.1*Math.sin(a*5+t*4)),16,18),m:new T.Matrix4()}],bl=[];
    const nb=5;for(let i=0;i<nb;i++){const a=i/nb*6.283+r()*.6,l=.95+r()*.5,e=V3(Math.cos(a)*l,2.25+r()*.75,Math.sin(a)*l);tr.push({geo:GX.tube([V3(.05,1.25,0),V3(e.x*.35,1.7,e.z*.35),V3(e.x*.75,2.05+r()*.2,e.z*.75),e],t=>.15*(1-t)+.03,9,9),m:new T.Matrix4()});bl.push([e.x*1.05,e.y+.15,e.z*1.05,.85+r()*.25]);}bl.push([.05,3.05,0,1.05],[r()-.5,2.6,r()-.5,.9]);
    return{trunk:GX.merge(tr),leaf:cards(bl,Math.round(430*D),.82,50+v),tm:barkM,lm:oliveL};});
  K.bush=[0,1].map(v=>{GX.seed(500+v);const r=GX.rnd,bl=[];for(let i=0;i<5;i++)bl.push([(r()-.5)*1.3,.42+r()*.35,(r()-.5)*1.3,.5+r()*.22]);const tr=[];for(let i=0;i<5;i++){const a=i*1.3;tr.push({geo:GX.tube([V3(0,-.2,0),V3(Math.cos(a)*.2,.25,Math.sin(a)*.2),V3(Math.cos(a)*.6,.62,Math.sin(a)*.6)],t=>.045*(1-t)+.012,5,6),m:new T.Matrix4()});}return{trunk:GX.merge(tr),leaf:cards(bl,Math.round(190*D),.6,80+v),tm:barkM,lm:bushL};});
  K.palm=[0,1].map(v=>{GX.seed(700+v*3);const r=GX.rnd,ln=.05+.05*v,H=7.75,cv=[0,.25,.5,.75,1].map(t=>V3(Math.pow(t,1.7)*H*ln*2.6,t*H-.2,Math.sin(t*3)*.1*v)),top=cv[4];
    const tr=[{geo:GX.tube(cv,(t,a)=>{const k=(t*26)%1;return(.255-.075*t+.17*Math.pow(1-t,9))*(1+.13*(1-k)*(.6+.4*Math.sin(a*6+Math.floor(t*26)*2.4)));},104,14),m:new T.Matrix4()}];
    for(let i=0;i<3;i++)tr.push({geo:new T.SphereGeometry(.24,10,8),m:mxT(top.x+Math.cos(i*2.1)*.25,top.y-.35,top.z+Math.sin(i*2.1)*.25,0,0,0,1,1.7,1)});
    const P=[],N=[],Uv=[],S=[],I=[],nf=Math.round(19*(.6+.4*D));for(let f=0;f<nf;f++){const y=f/nf*6.283*2.618,el=1.15-1.55*(f/nf)+(r()-.5)*.2,L=3.5+r()*.5,ca=Math.cos(y),sa=Math.sin(y),nl=GX.q==='low'?16:26,pt=t=>{const e=el-t*(1.35+.35*(f/nf)),x=L*t*Math.cos((el+e)/2),h=L*t*Math.sin((el+e)/2)+.12;return[x,h,e];};
      const add=(p,n,u,s)=>{P.push(top.x+p.x*ca-p.z*sa,top.y+p.y-.15,top.z+p.x*sa+p.z*ca);N.push(n.x*ca-n.z*sa,n.y,n.x*sa+n.z*ca);Uv.push(u[0],u[1]);S.push(s);return P.length/3-1;};
      let pa=-1,pb=-1;for(let i=0;i<=8;i++){const[x,h]=pt(i/8),w=.05*(1-i/8)+.012,a=add(V3(x,h,-w),V3(0,1,0),[.5,.5],.6),b=add(V3(x,h,w),V3(0,1,0),[.5,.5],.6);if(pa>=0)I.push(pa,pb,a,pb,b,a);pa=a;pb=b;}
      for(let i=0;i<nl;i++){const t=.12+.88*i/nl,[x,h,e]=pt(t),ll=.95*Math.pow(Math.sin(Math.PI*(.12+.82*t)),.7)*(.85+.3*r());for(const s of[-1,1]){const dr=.28+.35*r(),tp=V3(x+Math.cos(e)*ll*.5,h+Math.sin(e)*ll*.5-ll*dr,s*ll*.85),w=.05,q=V3(0,.9,s*.35).normalize(),b=.55+.45*r(),i0=add(V3(x-w,h,0),q,[.5,.5],b*.75),i1=add(V3(x+w,h+.01,0),q,[.5,.5],b*.75),m0=add(V3(x*.45+tp.x*.55-w,h*.45+tp.y*.55+.07,tp.z*.55),q,[.5,.5],b),m1=add(V3(x*.45+tp.x*.55+w,h*.45+tp.y*.55+.07,tp.z*.55),q,[.5,.5],b),i2=add(tp,q,[.5,.5],b);I.push(i0,i1,m0,i1,m1,m0,m0,m1,i2);}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setAttribute('aS',new T.Float32BufferAttribute(S,1));g.setIndex(I);return{trunk:GX.merge(tr),leaf:g,tm:bark2,lm:palmL};});return KIT=K;}
const solid=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);solid.needsUpdate=true;
const oliveL=foliageMat(texOlive,.35),bushL=foliageMat(texBush,.25),palmL=foliageMat(solid,.5);
const plant=(k,x,y,z,s,ry,cols)=>{(W().gxPl=W().gxPl||[]).push({k,x,y,z,s,ry,cols});};
CQ.olive=function(x,z,s){const ry=R()*6;plant('olive',x,W().H(x,z)-.1,z,s||1,ry,['#74845a','#8b9a6c','#66784f','#96a27a']);W().circles.push({x,z,r:.5});};
CQ.palm=function(x,z,s){const ry=R()*6;rr(0,1);for(let i=0;i<11;i++)rr(0,1);plant('palm',x,W().H(x,z)-.1,z,s||1,ry,['#55773a','#668a45','#4c6d38']);W().circles.push({x,z,r:.45});};
CQ.bush=function(x,z,s,col){const a=R();for(let i=0;i<15;i++)R();plant('bush',x,W().H(x,z)-.05,z,s||1,a*6.283,(col||['#6b8a46','#7f9c55','#5c7a3e']));W().circles.push({x,z,r:.9*(s||1)});};
function growPlants(){const L=W().gxPl;if(!L)return;const K=kit(),by={};L.forEach((p,i)=>{const v=i%K[p.k].length,key=p.k+v;(by[key]=by[key]||{d:K[p.k][v],l:[]}).l.push(p);});const c=new T.Color(),h=new T.Color();
  for(const key in by){const{d,l}=by[key];for(const[geo,mat,leaf]of[[d.trunk,d.tm,0],[d.leaf,d.lm,1]]){const m=new T.InstancedMesh(geo,mat,l.length);l.forEach((p,i)=>{const t=.92+.16*GX.n3(p.x,p.z,3);m.setMatrixAt(i,mxT(p.x,p.y,p.z,0,p.ry,0,p.s*t,p.s*(t+.08*(GX.n3(p.z,p.x,8)-.5)),p.s*t));if(leaf){c.set(p.cols[(i*7)%p.cols.length]);m.setColorAt(i,c.lerp(h.set(p.cols[(i*3+1)%p.cols.length]),.4));}});
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.raycast=()=>{};if(leaf)m.customDepthMaterial=mat._dep;W().scene.add(m);}}}

/* tree crowns that a chapter builds from green balls become real leaves */
CQ.hooks.load.push(()=>{const L=[];W().scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&/Icosahedron/.test(o.geometry.type)&&o.geometry.parameters.radius>.5&&o.material.color){const h=o.material.color.getHSL({});if(h.h>.18&&h.h<.45)L.push(o);}});
  L.forEach((o,i)=>{const r=o.geometry.parameters.radius,m=new T.InstancedMesh(cards([[0,0,0,r*.92]],Math.round(150*r*GX.det),.85,900+i%4),bushL,1);m.setMatrixAt(0,new T.Matrix4());m.setColorAt(0,o.material.color.clone().lerp(C('#6d8350'),.55));m.position.copy(o.position);m.rotation.copy(o.rotation);m.scale.copy(o.scale);m.castShadow=m.receiveShadow=true;m.customDepthMaterial=bushL._dep;m.raycast=()=>{};m.frustumCulled=false;o.parent.add(m);o.visible=false;});});

/* ---------- donkeys and horses: one sculpted animal, faces +z; userData.go (0..1) makes it trot ---------- */
/* gnarled trunk and limbs: each part is [points, radius at the foot, radius at the tip] */
GX.trunk=function(par,...l){const it=l.map((q,j)=>({geo:GX.tube(q[0].map(a=>V3(...a)),(t,a)=>(q[1]+(q[2]-q[1])*t+(j?0:.32*Math.pow(1-t,6)))*(1+.3*(n3(Math.cos(a)*1.8+j*5,t*3,Math.sin(a)*1.8)-.5)+.08*Math.sin(a*5+t*3)),j?14:26,j?12:22),m:new T.Matrix4()}));return mesh(GX.merge(it),barkM,0,0,0,par);};
GX.equine=function(o){const hs=!!o.horse,g=new T.Group(),cf=C(o.color||'#8f8578'),lt=cf.clone().lerp(C('#f3ece0'),.62),dk=cf.clone().multiplyScalar(.42),mn=C(o.mane||(hs?'#2b1f18':'#4a4038')),S=T.SphereGeometry,k=hs?1.12:1;
  const coat=GX.dress(new T.MeshStandardMaterial({vertexColors:true,roughness:.86}),'plain'),tint=(geo,f)=>{const p=geo.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const q=f(p.getX(i),p.getY(i),p.getZ(i));c.set([q.r,q.g,q.b],i*3);}geo.setAttribute('color',new T.BufferAttribute(c,3));return geo;},I=new T.Matrix4(),t=new T.Color();
  const body=GX.tube([V3(0,.91,-.8),V3(0,.9,-.55),V3(0,.86,-.15),V3(0,.87,.25),V3(0,.93,.55),V3(0,.96,.74)],(u,a)=>{const b=.37*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.4)*(1+.06*Math.cos((u-.25)*9));return b*(1+.07*Math.cos(2*a));},30,22);
  const neck=GX.tube([V3(0,.86,.3),V3(0,1.08,.62),V3(0,1.3,.81),V3(0,1.47,.9)],u=>(.245-.115*u)*Math.pow(sm(0,.3,u),.5),20,18);
  add([{geo:tint(body,(x,y)=>t.copy(cf).lerp(lt,sm(.78,.58,y))),m:I},{geo:tint(neck,(x,y,z)=>t.copy(cf).lerp(lt,.25*sm(1.0,.8,y))),m:I}],g);
  function add(l,par){const m=new T.Mesh(GX.merge(l),coat);m.castShadow=m.receiveShadow=true;par.add(m);return m;}
  const hd=new T.Group();hd.position.set(0,1.46,.88);g.add(hd);const face=GX.tube([V3(0,.06,-.06),V3(0,.03,.1),V3(0,-.07,.27),V3(0,-.17,.42),V3(0,-.2,.47)],(u,a)=>(.155-.065*sm(.25,.8,u)+.018*sm(.7,.95,u))*Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(.5,u*3.2+.001))),.5)*(u>.97?.7:1),18,16),hl=[{geo:tint(face,(x,y,z)=>t.copy(cf).lerp(lt,sm(.24,.38,z)*.6)),m:I},{geo:tint(new S(.086,14,10),()=>t.copy(cf).lerp(lt,.6)),m:mxT(0,-.19,.44,.4,0,0,.95,.78,.72)}];
  for(const s of[-1,1]){const e=hs?.17:.36;hl.push({geo:tint(GX.tube([V3(0,0,0),V3(s*.015,e*.5,-.01),V3(s*.03,e,.01)],u=>.05*Math.sin(Math.PI*(.18+.8*u))+.003,10,10),(x,y)=>t.copy(cf).lerp(dk,sm(e*.7,e,y)*.8)),m:mxT(s*.085,.15,-.05,-.12,0,-s*.22,1,1,.6)});hl.push({geo:tint(new S(.013,8,6),()=>dk),m:mxT(s*.035,-.17,.515)});}
  add(hl,hd);const ey=[];for(const s of[-1,1])ey.push({geo:new S(.03,12,10),m:mxT(s*.125,.035,.1,0,0,0,.6,1,1)});const em=new T.Mesh(GX.merge(ey),eyeM);hd.add(em);
  const ml=[];for(let i=0;i<13;i++){const u=i/12;ml.push({geo:tint(new S(.055,10,8),()=>mn),m:mxT(0,1.06+.52*u+.03,.36+.46*u-.075,-.7,0,(i%2-.5)*.3,.5,hs?2.1:1.45,.8)});}if(hs)ml.push({geo:tint(new S(.05,10,8),()=>mn),m:mxT(0,1.6,.98,.9,0,0,.8,1.9,.6)});add(ml,g);
  const lg=[];for(const x of[-1,1])for(const z of[-1,1]){const l=new T.Group();l.position.set(x*.19,.74,z*.45+.02);const fr=z>0;const a=GX.tube([V3(0,.08,0),V3(0,-.12,fr?0:-.03),V3(0,-.34,fr?.012:-.05),V3(0,-.62,fr?.0:-.01),V3(0,-.7,.01)],u=>.105-.062*sm(0,.5,u)+.012*g2(u,.5),16,12);add([{geo:tint(a,(x,y)=>t.copy(cf).lerp(hs?dk:lt,sm(-.35,-.55,y)*.7)),m:I},{geo:tint(new T.CylinderGeometry(.048,.062,.075,14),()=>C('#2f2822')),m:mxT(0,-.7,.015)}],l);g.add(l);lg.push(l);}
  function g2(u,c){return Math.exp(-Math.pow((u-c)/.09,2));}
  const tl=new T.Group();tl.position.set(0,1.02,-.74);g.add(tl);add(hs?[{geo:tint(GX.tube([V3(0,0,0),V3(0,-.04,-.14),V3(0,-.32,-.22),V3(0,-.66,-.18)],u=>.035+.055*Math.sin(Math.PI*u*.92),16,10),()=>mn),m:I}]:[{geo:tint(GX.tube([V3(0,0,0),V3(0,-.06,-.08),V3(0,-.3,-.12),V3(0,-.42,-.12)],()=>.02,12,8),()=>cf),m:I},{geo:tint(new S(.05,10,8),()=>mn),m:mxT(0,-.48,-.12,0,0,0,.8,2,.8)}],tl);
  if(o.cloth){const c=std(o.cloth,'cloth',{side:T.DoubleSide}),q=GX.tube([V3(0,.88,-.42),V3(0,.87,0),V3(0,.88,.34)],()=>.385,10,28);const p=q.attributes.position,ix=[...q.index.array].filter((_,i,A)=>{const b=i-i%3;return[0,1,2].every(j=>p.getY(A[b+j])>.76);});q.setIndex(ix);mesh(q,c,0,0,0,g);const f=std('#f2dfb0','cloth');for(const z of[-.41,.33]){const e=GX.tube([V3(0,.88,z-.01),V3(0,.88,z+.01)],()=>.39,1,28),pp=e.attributes.position,A=e.index.array;e.setIndex([...A].filter((_,i)=>{const b=i-i%3;return[0,1,2].every(j=>pp.getY(A[b+j])>.76);}));}}
  if(o.pack){for(const s of[-1,1]){const b=mesh(new T.CylinderGeometry(.21,.17,.42,20),std('#a9824c','cloth'),s*.47,.95,-.02,g);b.rotation.z=s*.08;mesh(new T.TorusGeometry(.21,.022,8,24),ropeM,s*.485,1.16,-.02,g).rotation.x=Math.PI/2;mesh(new T.SphereGeometry(.19,16,10),std(s>0?'#e9dcc0':'#7f9a68','cloth'),s*.485,1.15,-.02,g).scale.y=.6;}
    const r=mesh(GX.tube([V3(-.42,1.36,0),V3(0,1.38,.0),V3(.42,1.36,0)],(u,a)=>.12*(1+.06*Math.sin(u*40)),20,14),std(o.pack,'cloth'),0,0,-.05,g);for(const x of[-.24,.24])mesh(new T.TorusGeometry(.125,.014,6,18),ropeM,x,1.37,-.05,g).rotation.y=Math.PI/2;}
  const ph=GX.n3(3,5,(o.color||'').length+(hs?2:0))*9;g.scale.setScalar(k);let lx=null,go=0,wt=0;
  W().tick.push((dt,tt)=>{const wp=g.getWorldPosition(new T.Vector3());const sp=lx?Math.hypot(wp.x-lx.x,wp.z-lx.z)/Math.max(dt,.001):0;lx=wp;go+=((sp>.25?1:0)-go)*Math.min(1,dt*6);wt+=dt*7*go;lg.forEach((l,i)=>{l.rotation.x=Math.sin(wt+(i===0||i===3?0:Math.PI))*.42*go;});hd.rotation.x=Math.sin(tt*.8+ph)*.06+Math.sin(wt*2)*.05*go;hd.rotation.y=Math.sin(tt*.37+ph)*.16;tl.rotation.z=Math.sin(tt*2.3+ph)*.28;tl.rotation.x=.12+Math.sin(tt*1.1)*.06;});return g;};

/* ---------- small plants, flowers and stones scattered by the chapters ---------- */
const swayM={};function tuftMat(key,o){if(swayM[key])return swayM[key];const m=new T.MeshStandardMaterial(Object.assign({side:T.DoubleSide,roughness:.85},o));m.onBeforeCompile=s=>{GX.bindWind(s);s.vertexShader=GX.WIND+'varying vec2 vLf;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec4 ip=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float hy=max(uv.y,0.);vec2 wd=(gxWind(ip.xz,1.)*${(o.userData&&o.userData.sw)||'.35'}+gxPush(ip.xz)*.5)*hy*hy;transformed+=(inverse(mat3(instanceMatrix))*vec3(wd.x,-length(wd)*.3,wd.y));vLf=vec2(uv.x,uv.y);`);GX.leafFrag(s,.4);};m.customProgramCacheKey=()=>'gxtuft'+key;return swayM[key]=m;}
const colored=(g,f)=>{const p=g.attributes.position,u=g.attributes.uv,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=f(u.getX(i),u.getY(i),p.getY(i));c.set(k,i*3);}g.setAttribute('color',new T.BufferAttribute(c,3));return g;};
let gc={};const once=(k,f)=>gc[k]||(gc[k]=f());
function flowerG(){/* three stems per plant, five cupped petals each */const it=[];GX.seed(61);const r=GX.rnd,P=[],N=[],Uv=[],K=[],I=[];const v=(x,y,z,nx,ny,nz,h,c)=>{P.push(x,y,z);N.push(nx,ny,nz);Uv.push(.5,h);K.push(...c);return P.length/3-1;},gr=[.34,.5,.22];
  for(let b=0;b<3;b++){const a=b*2.2+r(),q=.05+.16*r(),bx=Math.cos(a)*q,bz=Math.sin(a)*q,h=.4+.22*r(),tx=bx+Math.cos(a)*.05,tz=bz+Math.sin(a)*.05;for(const w of[[.009,0],[0,.009]]){const i=v(bx-w[0],-.05,bz-w[1],0,1,0,0,gr),j=v(bx+w[0],-.05,bz+w[1],0,1,0,0,gr),k=v(tx-w[0],h,tz-w[1],0,1,0,.8,gr),l=v(tx+w[0],h,tz+w[1],0,1,0,.8,gr);I.push(i,j,k,j,l,k);}
    const R0=.085+.025*r();for(let p=0;p<5;p++){const e=p/5*6.283+b,ce=Math.cos(e),se=Math.sin(e),c0=[.55,.5,.5],c1=[1,1,1],i=v(tx,h,tz,0,1,0,.85,c0),j=v(tx+(ce-se*.62)*R0*.72,h+.035,tz+(se+ce*.62)*R0*.72,-ce*.4,.9,-se*.4,1,c1),k=v(tx+(ce+se*.62)*R0*.72,h+.035,tz+(se-ce*.62)*R0*.72,-ce*.4,.9,-se*.4,1,c1),l=v(tx+ce*R0*1.12,h+.05,tz+se*R0*1.12,-ce*.4,.9,-se*.4,1,[1.1,1.1,1.1]);I.push(i,j,k,j,l,k);}
    const o=[.16,.13,.05],y=h+.022;const c=v(tx,y+.012,tz,0,1,0,1,[.9,.7,.2]);for(let p=0;p<6;p++){const e=p/6*6.283;v(tx+Math.cos(e)*.02,y,tz+Math.sin(e)*.02,0,1,0,1,o);I.push(c,c+1+p,c+1+(p+1)%6);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);return g;}
function wheatG(){const s=GX.clump(7,1.0,.026,.17,41,3),p=s.attributes.position,u=s.attributes.uv,it=[{geo:s,m:new T.Matrix4()}],e=new T.SphereGeometry(.0165,7,6);for(let b=0;b<7;b++){const i=b*7+6;it.push({geo:e,m:mxT(p.getX(i),p.getY(i),p.getZ(i),.3,b*1.7,0,1,6.4,1)});}const g=GX.merge(it),q=g.attributes.uv,y=g.attributes.position;for(let i=0;i<q.count;i++)q.setXY(i,.5,Math.min(1,y.getY(i)/1.05));return g;}
function reedG(h){const s=GX.clump(6,h,.05,.22,71,4),p=s.attributes.position,it=[{geo:s,m:new T.Matrix4()}],hd=new T.CylinderGeometry(.032,.032,.26,8),n=s.attributes.position.count,K=[];for(let b=0;b<2;b++){const i=b*9+8;it.push({geo:hd,m:mxT(p.getX(i),p.getY(i)*.97,p.getZ(i),.1,0,.1)});}const g=GX.merge(it),c=new Float32Array(g.attributes.position.count*3);for(let i=0;i<c.length/3;i++)c.set(i<n?[1,1,1]:[.62,.36,.2],i*3);g.setAttribute('color',new T.BufferAttribute(c,3));const q=g.attributes.uv,y=g.attributes.position;for(let i=0;i<q.count;i++)q.setXY(i,.5,Math.min(1,y.getY(i)/h));return g;}
const scat0=CQ.scatter;CQ.scatter=function(n,geo,mat,fn,sh){const p=geo.parameters||{},col='#'+(mat.color?mat.color.getHexString():'888888'),ty=geo.type;let g=geo,m=mat,dy=0,k=1,ty0=null;
  if(/^Cone/.test(ty)&&p.radialSegments<=5&&p.radius<=.14){const h=p.height;if(h>=1){g=once('reed'+h,()=>reedG(h*1.25));dy=h>1.5?-1:-.55;m=tuftMat('reed'+col,{color:col,vertexColors:true,userData:{sw:'.5'}});}
    else if(/f1e4b4|bda950/.test(col)){const w=col==='#f1e4b4';g=w?once('wheat',wheatG):once('dry',()=>GX.clump(7,.5,.03,.16,43,3));dy=w?-.27:-.14;m=tuftMat('w'+col,{color:w?'#d9b978':'#bda868'});ty0=w?2:1;}
    else{g=once('tuft',()=>GX.clump(8,.5,.034,.15,47,3));dy=h>.45?-.22:-.13;m=tuftMat('t'+col,{color:'#'+C(col).lerp(C('#b9a85a'),.18).getHexString()});ty0=1;}}
  else if(/^Sphere/.test(ty)&&p.radius<=.13&&p.widthSegments<=20&&n>100){g=once('flower',flowerG);dy=-.2;m=tuftMat('f'+col,{color:col,vertexColors:true,userData:{sw:'.3'}});}
  const f=(dy||ty0)?()=>{const q=fn();if(q)q[1]+=dy;return q;}:fn;const im=scat0(n,g,m,f,sh||/Rock/.test(ty));if(ty0===2){/* fill the field: two more stalks beside each one */const d=new T.InstancedMesh(g,m,im.count*2),a=new T.Matrix4(),b=new T.Matrix4();for(let i=0;i<im.count*2;i++){im.getMatrixAt(i>>1,a);const h=n3(i*1.37,2,5)-.5,k=n3(i*2.11,7,1)-.5;b.makeTranslation(h*1.1,0,k*1.1);d.setMatrixAt(i,b.multiply(a));}d.frustumCulled=false;d.receiveShadow=true;d.raycast=()=>{};W().scene.add(d);}
  if(g!==geo){im.castShadow=false;im.raycast=()=>{};}im.frustumCulled=false;return im;};

/* ---------- sheep ---------- */
const woolM=std('#f3ecdc','plain'),faceM=std('#4a3c33','plain'),eyeM=new T.MeshStandardMaterial({color:'#120c08',roughness:.18});
const woolG=()=>once('wool',()=>{const g=GX.weld(new T.IcosahedronGeometry(1,GX.q==='low'?10:18)),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const a=n3(x*4.2+9,y*4.2,z*4.2),b=n3(x*9+2,y*9,z*9),k=1+.17*(1-Math.abs(a*2-1))+.07*(1-Math.abs(b*2-1))-.1;p.setXYZ(i,x*k*.43,y*k*.38*(y<0?.86:1),z*k*.6);}g.computeVertexNormals();g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2));return g;});
CQ.sheep=function(x,z){const g=new T.Group();g.position.set(x,W().H(x,z),z);g.rotation.y=R()*6;W().scene.add(g);mesh(woolG(),woolM,0,.66,0,g);const hd=new T.Group();hd.position.set(0,.78,.6);g.add(hd);
  const S=T.SphereGeometry,it=[{geo:new S(.15,18,14),m:mxT(0,.02,.02,.35,0,0,.86,1,1.35)},{geo:new S(.1,14,10),m:mxT(0,-.06,.16,.2,0,0,.95,.85,1.1)}];for(const s of[-1,1])it.push({geo:new S(.09,12,8),m:mxT(s*.2,.05,-.04,0,0,s*-.5,1.25,.42,.62)});mesh(GX.merge(it),faceM,0,0,0,hd);
  const wt=mesh(once('topk',()=>{const q=woolG().clone();q.scale(.38,.32,.26);return q;}),woolM,0,.13,-.05,hd);const ey=[];for(const s of[-1,1])ey.push({geo:new S(.026,10,8),m:mxT(s*.108,.05,.11)});mesh(GX.merge(ey),eyeM,0,0,0,hd,false);
  const lg=[];for(const lx of[-.18,.18])for(const lz of[-.3,.3]){lg.push({geo:new T.CylinderGeometry(.052,.042,.4,10),m:mxT(lx,.24,lz)});lg.push({geo:new T.CylinderGeometry(.05,.055,.07,10),m:mxT(lx,.035,lz+.01)});}mesh(GX.merge(lg),faceM,0,0,0,g);
  const s={g,hd,ph:R()*6,x,z};W().sheep.push(s);return s;};

/* ---------- boat: clinker planks, ribs, rigging ---------- */
const hullM=std('#8f6640','wood',{side:T.DoubleSide}),hullD=std('#5f422a','wood');
function hullG(inner){return once('hull'+inner,()=>{const NX=56,NP=7,P=[],I=[],row=[];const L=4.15,wd=x=>{const u=Math.min(1,Math.abs(x)/L);return 1.18*Math.pow(1-Math.pow(u,2.6),.62)+.02;},rise=x=>.55*Math.pow(Math.abs(x)/L,3.2)*(x>0?1.25:1),dep=x=>1.0*(1-.42*Math.pow(Math.abs(x)/L,2.4));
    for(let s=-1;s<=1;s+=2)for(let k=0;k<NP;k++){for(const e of[0,1]){const t=(k+e)/NP;const o=P.length/3;for(let i=0;i<=NX;i++){const x=(i/NX*2-1)*L,a=t*Math.PI/2,ov=inner?-.05:(e?0:.035),w=wd(x),hw=Math.pow(Math.cos(a),.62)*w+ov*(w>.1?1:.3),y=.78+rise(x)-Math.pow(Math.sin(a),1.15)*dep(x)+(inner?.05*t:0);P.push(x,y,s*Math.max(hw,.012));}row.push(o);}
      const a=row[row.length-2],b=row[row.length-1];for(let i=0;i<NX;i++){if(s>0)I.push(a+i,b+i,a+i+1,a+i+1,b+i,b+i+1);else I.push(a+i,a+i+1,b+i,a+i+1,b+i+1,b+i);}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.setAttribute('uv',new T.BufferAttribute(new Float32Array(P.length/3*2),2));g.userData={wd,rise};return g;});}
CQ.boat=function(x,z,rot,o){o=o||{};const g=new T.Group();g.position.set(x,o.y||0,z);g.rotation.y=rot;W().scene.add(g);const h=hullG(0),{wd,rise}=h.userData,add=(geo,mat,a,b,c,rx,ry,rz)=>{const m=mesh(geo,mat,a,b,c,g);m.rotation.set(rx||0,ry||0,rz||0);return m;},B=T.BoxGeometry,Cy=T.CylinderGeometry;
  add(h,hullM);add(hullG(1),hullD);
  for(const s of[-1,1]){const p=[];for(let i=0;i<=20;i++){const a=(i/20*2-1)*4.12;p.push(V3(a,.8+rise(a),s*(wd(a)+.01)));}add(GX.tube(p,()=>.055,40,8),M.woodD);}
  for(const e of[-1,1])add(GX.tube([V3(e*3.95,.1,0),V3(e*4.2,.75,0),V3(e*4.28,1.45+(e>0?.25:0),0)],t=>.09*(1-t*.3),8,8),M.woodD);
  for(let k=-3;k<=3;k++){const a=k*.95,w=wd(a)-.06,p=[];for(let i=0;i<=8;i++){const q=(i/8*2-1);p.push(V3(a,.76+rise(a)-Math.pow(Math.cos(q*Math.PI/2),.9)*.86,q*w));}add(GX.tube(p,()=>.035,14,6),M.woodD);}
  for(const bx of[-2.2,-.6,1.2,2.6])add(new B(.34,.07,2*wd(bx)-.08),M.wood,bx,.55,0);add(new B(5,.04,.62),M.wood,0,.02,0);
  add(new Cy(.06,.1,5.2,12),M.wood,.5,2.9,0);const yh=o.sail?5.1:2.2;add(new Cy(.045,.055,4,10),M.wood,.5,yh,0,Math.PI/2);
  const rope=(a,b,sg)=>{const m=a.clone().lerp(b,.5);m.y-=sg||0;add(GX.tube([a,m,b],()=>.014,10,5),ropeM);};rope(V3(.5,5.4,0),V3(4,1.4,0));rope(V3(.5,5.4,0),V3(-4,1.2,0));for(const s of[-1,1]){rope(V3(.5,5.3,0),V3(.1,.85,s*1.12));rope(V3(.5,yh,s*1.9),V3(-1.6,.85,s*1),.1);}
  if(o.sail){const sg=new T.PlaneGeometry(3.7,3.5,24,20),p=sg.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/1.85,v=p.getY(i)/1.75;p.setZ(i,(1-u*u*.9)*(1-v*v*.7)*.85+.05*Math.sin(u*9+v*2)*(1-Math.abs(v)));p.setX(i,p.getX(i)*(1-.06*(1-v)));}sg.computeVertexNormals();add(sg,M.sail,.5,3.3,0,0,Math.PI/2,0);}
  else{const roll=GX.tube([V3(.5,2.02,-1.75),V3(.5,1.97,-.6),V3(.5,1.96,.6),V3(.5,2.02,1.75)],(t,a)=>.15*(1+.16*Math.sin(t*38+a)+.1*Math.sin(a*3+t*9))*Math.pow(Math.sin(Math.PI*(.06+.88*t)),.3),44,12);add(roll,std('#eadfc4','cloth'));for(let i=0;i<6;i++)add(new T.TorusGeometry(.165,.014,6,16),ropeM,.5,1.98,-1.4+i*.56);}
  for(const s of[-1,1]){add(new Cy(.03,.035,2.6,8),M.wood,-1.1,.78,s*.62,0,0,Math.PI/2-.06);add(new B(.55,.03,.16),M.wood,-2.5,.7,s*.62);}
  add(new T.TorusGeometry(.2,.045,8,20),ropeM,-3,.42,.1,Math.PI/2);add(new T.TorusGeometry(.17,.045,8,20),ropeM,-3,.5,.1,Math.PI/2,0,.4);
  GX.flatten(g);if(o.tilt)g.rotation.z=o.tilt;W().boats.push({g,o,x,z,ph:R()*6});if(!o.far)W().circles.push({x,z,r:2.6});return g;};

/* ---------- rock tomb: hewn doorway standing proud of the rock ---------- */
const tomb0=CQ.rockTomb;CQ.rockTomb=function(x,z,rot){const t=tomb0(x,z,rot),c=t.g.children;c[0].scale.multiplyScalar(.97);for(const i of[3,4])c[i].position.z+=.36;t.stone.position.z+=.42;const fr=std('#cbbb9c','stone'),dz=1.42;
  for(const s of[-1,1])mesh(new T.BoxGeometry(.3,2.2,.5),fr,s*1.12,1.05,dz,t.g);const a=mesh(new T.TorusGeometry(1.14,.17,10,28,Math.PI),fr,0,2.1,dz+.06,t.g);a.scale.z=1.5;mesh(new T.BoxGeometry(2.7,.14,.8),fr,0,.03,dz+.12,t.g);
  GX.seed(77);for(let i=0;i<7;i++){const s=i%2?1:-1,m=mesh(new T.DodecahedronGeometry(.22+.3*GX.rnd(),0),c[1].material,s*(3+GX.rnd()*4),.1,1.4+GX.rnd()*1.6,t.g);m.rotation.y=GX.rnd()*6;}return t;};

/* ---------- fire ---------- */
const flameU={uT:U.uT};const flameM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:Object.assign({tN:U.tN},flameU),
  vertexShader:'varying vec2 vU;varying float vS;void main(){vU=uv;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);vS=fract(c.x*.37+c.z*.71);float sx=length(modelMatrix[0].xyz),sy=length(modelMatrix[1].xyz);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vec3 w=c.xyz+normalize(vec3(r.x,0.,r.z))*position.x*sx+vec3(0.,position.y*sy,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`uniform float uT;uniform sampler2D tN;varying vec2 vU;varying float vS;void main(){vec2 p=vU;float t=uT*.95+vS*9.;float n=texture2D(tN,vec2(p.x*.42+vS,p.y*.34-t*.55)).r+texture2D(tN,vec2(p.x*.9-vS,p.y*.7-t*.95)).g*.5-.72;
   float x=(p.x-.5)*2.+n*p.y*1.5;float w=mix(.62,.05,pow(p.y,.85))*(1.+.2*sin(t*7.));float f=smoothstep(w,w*.12,abs(x))*smoothstep(1.02,.45,p.y+n*.55)*smoothstep(0.,.1,p.y);vec3 c=mix(vec3(1.6,.24,.03),vec3(3.6,1.5,.3),smoothstep(.2,.7,f));c=mix(c,vec3(4.6,3.3,1.5),smoothstep(.72,1.,f)*(1.-p.y));gl_FragColor=vec4(c*f,1.);
   #include <tonemapping_fragment>
   #include <encodings_fragment>
  }`});
GX.flame=function(parent,x,y,z,w,h){const m=new T.Mesh(once('fl',()=>new T.PlaneGeometry(1,1).translate(0,.5,0)),flameM);m.position.set(x,y,z);m.scale.set(w,h,1);m.renderOrder=4;m.raycast=()=>{};m.frustumCulled=false;parent.add(m);return m;};
/* rising sparks and smoke, one draw call */
const emberM=(sm0)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:sm0?T.NormalBlending:T.AdditiveBlending,uniforms:{uT:U.uT,uPx:{value:innerHeight}},defines:sm0?{SMOKE:''}:{},
  vertexShader:`uniform float uT,uPx;attribute vec4 aE;varying float vA;void main(){float l=fract(uT*aE.w+aE.x*7.);vec3 p=position;
  #ifdef SMOKE
  p.y+=.7+l*3.4;p.x+=l*l*1.1+sin(aE.y*40.+uT*.5)*.15*l;p.z+=cos(aE.z*30.+uT*.4)*.2*l;vA=smoothstep(0.,.2,l)*(1.-l)*.13;float s=.35+l*1.1;
  #else
  p.y+=.3+l*2.4;p.x+=sin(uT*2.+aE.y*30.)*.22*l+l*.35;p.z+=cos(uT*1.7+aE.z*30.)*.22*l;vA=(1.-l)*smoothstep(0.,.08,l);float s=.035;
  #endif
  vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=s*uPx*projectionMatrix[1][1]*.5/-v.z;}`,
  fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
  #ifdef SMOKE
  gl_FragColor=vec4(vec3(.32,.3,.29),vA*(1.-d)*(1.-d*.5));
  #else
  gl_FragColor=vec4(vec3(4.5,1.5,.3)*vA*(1.-d*d),1.);
  #endif
  }`});
const emM=emberM(false),smM=emberM(true);
GX.sparks=function(parent,y){for(const[n,m]of[[16,emM],[12,smM]]){const P=[],E=[];GX.seed(n);for(let i=0;i<n;i++){P.push((GX.rnd()-.5)*.35,y,(GX.rnd()-.5)*.35);E.push(GX.rnd(),GX.rnd(),GX.rnd(),m===smM?.16+.08*GX.rnd():.35+.4*GX.rnd());}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aE',new T.Float32BufferAttribute(E,4));const p=new T.Points(g,m);p.frustumCulled=false;p.renderOrder=5;p.raycast=()=>{};parent.add(p);}};
const emberMat=new T.MeshStandardMaterial({color:'#2a1a12',emissive:'#ff5a14',emissiveIntensity:1.8,roughness:1});
CQ.campfire=function(x,z){const y=W().H(x,z),g=new T.Group();g.position.set(x,y,z);W().scene.add(g);const st=std('#6d6761','stone');
  for(let i=0;i<9;i++){const a=i/9*6.283;mesh(new T.DodecahedronGeometry(.21+.05*(i%3),0),st,Math.cos(a)*.72,.07,Math.sin(a)*.72,g);}const ch=std('#33261d','wood');
  for(let i=0;i<5;i++){const a=i/5*6.283,l=mesh(new T.CylinderGeometry(.055,.075,.95,10),i%2?ch:M.woodD,Math.cos(a)*.22,.27,Math.sin(a)*.22,g);l.rotation.set(0,-a,.95,'YXZ');}
  mesh(new T.CylinderGeometry(.42,.5,.07,18),emberMat,0,.04,0,g,false);for(let i=0;i<4;i++)mesh(new T.DodecahedronGeometry(.09,0),emberMat,Math.cos(i*1.7)*.22,.1,Math.sin(i*1.7)*.22,g,false);GX.flatten(g);
  GX.flame(g,0,.02,0,1.05,1.5);GX.flame(g,.12,.02,.08,.7,1.05);GX.flame(g,-.13,.02,-.06,.62,.9);GX.sparks(g,0);
  const L=new T.PointLight('#ff9a3c',1.6,26,1.6);L.position.y=1.2;g.add(L);W().circles.push({x,z,r:.9});W().tick.push((dt,tt)=>{L.intensity=1.6+Math.sin(tt*9)*.18+Math.sin(tt*23)*.12+Math.sin(tt*3.1)*.12;L.position.x=Math.sin(tt*7)*.05;});return g;};

/* ---------- living air: birds, butterflies, drifting dust, pollen and fireflies ---------- */
const PM=T.PointsMaterial;T.PointsMaterial=function(p){const rain=p&&p.size<.2&&p.transparent;const m=new PM(rain?Object.assign({},p,{size:p.size*8,opacity:.4}):p);m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',(rain?'vec2 gq=gl_PointCoord-.5;float gw=abs(gq.x+gq.y*.12);if(gw>.03)discard;diffuseColor.a*=smoothstep(.5,.1,abs(gq.y))*(1.-gw/.03);':'float gd=length(gl_PointCoord-.5)*2.;if(gd>1.)discard;diffuseColor.a*=1.-gd*gd;')+'\n#include <color_fragment>');};m.customProgramCacheKey=()=>'gxpt'+(rain?1:0);return m;};
const birdU={uT:U.uT};function flapG(w,l){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,l, 0,0,-l, -w*.5,0,l*.25, -w,0,-l*.35, w*.5,0,l*.25, w,0,-l*.35],3));g.setIndex([0,2,1,2,3,1,0,1,4,4,1,5]);return g;}
/* butterfly: rounded fore and hind wings */
function butterG(w){const P=[],I=[];for(const s of[-1,1])for(const[cx,cz,rx,rz]of[[.55,.3,.52,.42],[.42,-.34,.38,.36]]){const o=P.length/3;P.push(0,0,0);for(let i=0;i<8;i++){const a=i/8*6.283;P.push(s*(cx+Math.cos(a)*rx)*w,0,(cz+Math.sin(a)*rz)*w);}for(let i=0;i<8;i++)I.push(o,o+1+i,o+1+(i+1)%8);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);return g;}
function flock(n,w,l,col,body,uni){const g=new T.InstancedBufferGeometry(),s=l?flapG(w,l):butterG(w);g.index=s.index;g.setAttribute('position',s.attributes.position);const a=new Float32Array(n*4),k=new Float32Array(n*3);GX.seed(n*3);for(let i=0;i<n;i++){a.set([GX.rnd(),GX.rnd(),GX.rnd(),GX.rnd()],i*4);const c=C(col[i%col.length]);k.set([Math.pow(c.r,2.2),Math.pow(c.g,2.2),Math.pow(c.b,2.2)],i*3);}g.setAttribute('aB',new T.InstancedBufferAttribute(a,4));g.setAttribute('aK',new T.InstancedBufferAttribute(k,3));g.instanceCount=n;
  const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:Object.assign(uni,birdU,{uSunC:U.uSunC}),vertexShader:'uniform float uT;uniform vec3 uC;attribute vec4 aB;attribute vec3 aK;varying vec3 vK;varying float vZ;void main(){vec3 p=position,o;float fl,yw;'+body+'float ax=abs(p.x);p.y+=ax*sin(fl);p.x*=.35+.65*cos(fl*.9);float c=cos(yw),s=sin(yw);p.xz=mat2(c,-s,s,c)*p.xz;p*=smoothstep(1.3,3.,distance(cameraPosition,o));vK=aK*(.6+.5*smoothstep(-.6,.8,sin(fl)));vec4 v=viewMatrix*vec4(o+p,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying vec3 vK;varying float vZ;void main(){gl_FragColor=vec4(vK,vZ);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'}));m.frustumCulled=false;m.raycast=()=>{};return m;}
const dustM=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:U.uT,uCm:{value:V3(0,0,0)},uPx:{value:innerHeight},uFly:{value:0},uK:{value:C('#fff')},uA:{value:1}},
  vertexShader:`uniform float uT,uPx,uFly;uniform vec3 uCm;attribute vec4 aB;varying float vA;void main(){vec3 L=vec3(26.,7.,26.);vec3 q=position*L+vec3(uT*.25,sin(uT*.3+aB.x*20.)*.5,uT*.1)*(1.-uFly*.6)+vec3(sin(uT*.7+aB.y*30.),sin(uT*.9+aB.z*30.)*.5,cos(uT*.6+aB.w*30.))*uFly*.9;vec3 p=mod(q-uCm+L*.5,L)-L*.5+uCm;float d=length(p-uCm);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float s=mix(.02+.02*aB.x,.085,uFly);gl_PointSize=clamp(s*uPx*projectionMatrix[1][1]*.5/-v.z,1.5,26.);
   vA=smoothstep(13.,6.,d)*smoothstep(.8,2.4,-v.z)*mix(.35+.65*aB.y,pow(max(sin(uT*(1.+aB.x)+aB.z*40.),0.),3.),uFly);}`,
  fragmentShader:'uniform vec3 uK;uniform float uA;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(uK*uA*vA*pow(1.-d,1.6),1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'});
let dust=null,fly=null;
GX.setLife(()=>{const w=W();growPlants();dust=fly=null;const c=w.menuCam||{x:0,y:4,z:0};w.gxBird=null;if(w.gxDeck)return;
  const u={uC:{value:V3(c.x,Math.max(c.y,2)+30,c.z)}};w.scene.add(w.gxBird=flock(16,.95,.26,['#f4f1ea','#dcd6cc','#8e867c'],'float a=uT*(.055+.03*aB.x)+aB.y*2.2+floor(aB.z*3.)*2.1;float r=26.+aB.x*34.;o=uC+vec3(cos(a)*r,aB.w*12.+sin(uT*.4+aB.y*9.)*1.5,sin(a)*r*.8);yw=-a;fl=sin(uT*(7.+aB.x*3.)+aB.z*9.)*.75*smoothstep(-.3,.5,sin(uT*.5+aB.w*20.))+.12;',u));
  if(w.gxGrass&&w.gxGrass.length){const y=w.gxT;fly=flock(14,.075,0,['#ffd75a','#ffffff','#f58a5a','#9cc8ff'],'vec2 h=(aB.xy-.5)*34.;h=mod(h-uC.xz+17.,34.)-17.+uC.xz;float t=uT*(.6+aB.z);o=vec3(h.x+sin(t+aB.w*20.)*1.6,uC.y+.55+.5*aB.w+sin(t*2.3)*.25,h.y+cos(t*.8+aB.x*20.)*1.6);yw=t+aB.w*20.;fl=sin(uT*17.+aB.x*30.)*1.1+.2;',{uC:{value:V3(0,0,0)}});w.scene.add(fly);}
  const n=GX.q==='low'?70:180,P=[],B=[];GX.seed(9);for(let i=0;i<n;i++){P.push(GX.rnd(),GX.rnd(),GX.rnd());B.push(GX.rnd(),GX.rnd(),GX.rnd(),GX.rnd());}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aB',new T.Float32BufferAttribute(B,4));dust=new T.Points(g,dustM());dust.frustumCulled=false;dust.renderOrder=6;dust.raycast=()=>{};w.scene.add(dust);},
 ()=>{const w=W(),cm=CQ.camera.position,td=GX.todKey(),nt=td==='night'||td==='glory',gr=!!(w.gxGrass&&w.gxGrass.length);if(w.gxBird)w.gxBird.visible=!nt&&td!=='storm';if(fly){const p=w.player;fly.visible=!nt&&td!=='storm';if(p)fly.material.uniforms.uC.value.set(p.x,CQ.G(p.x,p.z),p.z);}
  if(dust){const q=dust.material.uniforms;q.uCm.value.copy(cm);q.uFly.value=nt&&gr?1:0;q.uK.value.set(nt&&gr?'#e8ff6a':'#fff0c8');q.uA.value=nt?(gr?2.6:0):td==='storm'?0:.42;q.uPx.value=CQ.renderer.domElement.height;dust.visible=q.uA.value>0;}});
})();
