/* Christ Quest graphics, part 1 of 4: physically based materials.
   Load right after three.min.js and BEFORE engine.js. It swaps a few THREE constructors, so every chapter keeps its
   code (toon(...), new T.BoxGeometry(...)) but gets lit PBR surfaces, bevelled edges and organic rocks.
   All colours in the game are authored in display (sRGB) space; the shaders below convert them to linear light.
   ?gfx=0 turns the whole layer off (original cartoon look). Needs WebGL2; older devices keep the original look. */
'use strict';
(function(){
const T=window.THREE;if(!T)return;
const qs=new URLSearchParams(location.search);
let gl2=false;try{gl2=!!document.createElement('canvas').getContext('webgl2');}catch(e){}
if(qs.get('gfx')==='0'||!gl2)return;
const GX=window.GX={T,on:true};
/* ---------- quality: auto by default; saved in localStorage 'cq-gfx' (auto|high|mid|low) ---------- */
const coarse=matchMedia('(pointer:coarse)').matches;
let pref='auto';try{pref=localStorage.getItem('cq-gfx')||'auto';}catch(e){}
if(qs.get('gfxq'))pref=qs.get('gfxq');
GX.coarse=coarse;GX.pref=pref;GX.q=['high','mid','low'].includes(pref)?pref:(coarse?'mid':'high');
GX.det=GX.q==='high'?1:GX.q==='mid'?.72:.55;

/* ---------- shader library ---------- */
const SC=T.ShaderChunk;
SC.common+=`
float gxH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gxH3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float gxN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gxH(i),gxH(i+vec2(1,0)),f.x),mix(gxH(i+vec2(0,1)),gxH(i+vec2(1,1)),f.x),f.y);}
float gxN3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(gxH3(i),gxH3(i+vec3(1,0,0)),f.x),mix(gxH3(i+vec3(0,1,0)),gxH3(i+vec3(1,1,0)),f.x),f.y),mix(mix(gxH3(i+vec3(0,0,1)),gxH3(i+vec3(1,0,1)),f.x),mix(gxH3(i+vec3(0,1,1)),gxH3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gxF(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gxN(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 gxLin(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
`;
/* authored colour x texture x vertex colour, all in display space -> linear */
SC.color_fragment+=`
diffuseColor.rgb=gxLin(diffuseColor.rgb);
#ifdef GXGLOW
diffuseColor.rgb*=2.6;
#endif
`;
SC.emissivemap_fragment+='\ntotalEmissiveRadiance=gxLin(totalEmissiveRadiance);\n';
/* softer, exponential-feeling aerial haze; before tone mapping it must be linear */
SC.fog_fragment=`
#ifdef USE_FOG
 float gxf=clamp((fogDepth-fogNear*.8)/(fogFar*1.4-fogNear*.8),0.,1.);gxf=1.-pow(1.-gxf,1.35);
 #ifdef TONE_MAPPING
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,gxf);
 #else
 gl_FragColor.rgb=mix(gl_FragColor.rgb,gxLin(fogColor),gxf);
 #endif
#endif
`;
/* opaque surfaces store view depth in the HDR buffer's alpha (used for ambient occlusion, depth of field, light shafts) */
SC.dithering_fragment+='\n#ifdef GXOPQ\ngl_FragColor.a=1./gl_FragCoord.w;\n#endif\n';
/* hue-preserving tone curve (keeps the bright children's palette); used directly on low quality and in the final pass otherwise */
GX.TONE=`vec3 gxTone(vec3 c){const float s=.76;const float d=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float k=1.-s;float n=1.-k*k/(p+k-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,n*vec3(1.),g);}`;
SC.tonemapping_pars_fragment=SC.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,GX.TONE+'\nvec3 CustomToneMapping(vec3 color){return gxTone(toneMappingExposure*color);}');

/* ---------- procedural texture tools (tileable) ---------- */
let sd=1234567;const rnd=GX.rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646;};GX.seed=v=>{sd=v;};
function noiseGrid(n){const a=new Float32Array(n*n);for(let i=0;i<n*n;i++)a[i]=rnd();return(x,y)=>{x=((x%1)+1)%1*n;y=((y%1)+1)%1*n;const i=x|0,j=y|0,f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),i1=(i+1)%n,j1=(j+1)%n;
  return(a[j*n+i]*(1-u)+a[j*n+i1]*u)*(1-v)+(a[j1*n+i]*(1-u)+a[j1*n+i1]*u)*v;};}
function fbmGrid(base,oct){const g=[];for(let o=0;o<oct;o++)g.push(noiseGrid(base<<o));return(x,y)=>{let s=0,a=.5,t=0;for(const f of g){s+=a*f(x,y);t+=a;a*=.5;}return s/t;};}
/* evaluate once on a coarse grid, then sample with cheap bilinear filtering */
function cached(f,n){const a=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)a[j*n+i]=f(i/n,j/n);return(x,y)=>{x=(x-Math.floor(x))*n;y=(y-Math.floor(y))*n;const i=x|0,j=y|0,u=x-i,v=y-j,i0=i%n,i1=(i+1)%n,j0=(j%n)*n,j1=((j+1)%n)*n;return(a[j0+i0]*(1-u)+a[j0+i1]*u)*(1-v)+(a[j1+i0]*(1-u)+a[j1+i1]*u)*v;};}
const maxAn=()=>GX.aniso||4;
function tex(data,n,o){const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=maxAn();t.needsUpdate=true;return Object.assign(t,o||{});}
/* fn(u,v) -> [r,g,b,height 0..1]; returns {map (rgb + height in a), normal} */
function bake(n,fn,k){const c=new Uint8Array(n*n*4),h=new Float32Array(n*n),nm=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const r=fn((i+.5)/n,(j+.5)/n),q=(j*n+i)*4;h[j*n+i]=r[3];c[q]=Math.max(0,Math.min(255,r[0]));c[q+1]=Math.max(0,Math.min(255,r[1]));c[q+2]=Math.max(0,Math.min(255,r[2]));c[q+3]=Math.max(0,Math.min(255,r[3]*255));}
  const s=k*n/256;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(h[j*n+(i+1)%n]-h[j*n+(i+n-1)%n])*s,y=(h[((j+1)%n)*n+i]-h[((j+n-1)%n)*n+i])*s,l=1/Math.hypot(x,y,1),q=(j*n+i)*4;nm[q]=(-x*l*.5+.5)*255;nm[q+1]=(-y*l*.5+.5)*255;nm[q+2]=(l*.5+.5)*255;nm[q+3]=255;}
  return{map:tex(c,n),normal:tex(nm,n)};}
GX.bake=bake;GX.fbmGrid=fbmGrid;GX.noiseGrid=noiseGrid;
const sm=GX.sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const TS=GX.q==='high'?512:256;
/* hand-laid stone: irregular courses, rounded worn faces, gritty mortar */
let mN=null;GX.masonry=function(base,mortar,vary,courses,seed){const n=TS*(GX.q==='high'?2:1);if(!mN){GX.seed(8);mN=[cached(fbmGrid(6,5),256),cached(fbmGrid(5,3),64),cached(fbmGrid(40,2),256)];}const[f,w,pit]=mN;GX.seed(seed);
  const rows=[];let y=0;for(let r=0;r<courses;r++)rows.push(.75+rnd()*.5);const tot=rows.reduce((a,b)=>a+b);let acc=0;
  const R=rows.map(h=>{const o={y0:acc/tot,y1:(acc+h)/tot,b:[]};acc+=h;let x=rnd()*.1,x0=x;while(x<x0+1-.05){let bw=.09+rnd()*.13;if(x+bw>x0+1-.07)bw=x0+1-x;o.b.push({x0:x,x1:x+bw,t:rnd(),h:rnd(),c:rnd()});x+=bw;}return o;});
  return bake(n,(u,v)=>{const wx=(w(u,v)-.5)*.022,wy=(w(u+.37,v+.61)-.5)*.02;let vv=v+wy;vv-=Math.floor(vv);const r=R.find(q=>vv<q.y1)||R[0];let uu=u+wx;const s0=r.b[0].x0;while(uu<s0)uu++;while(uu>=s0+1)uu--;const b=r.b.find(q=>uu<q.x1)||r.b[0];
    const dx=Math.min(uu-b.x0,b.x1-uu),dy=Math.min(vv-r.y0,r.y1-vv),rad=.013,qx=Math.max(0,rad-dx),qy=Math.max(0,rad-dy),d=rad-Math.hypot(qx,qy),e=sm(.001,.011,d),g=f(u,v),p=pit(u,v);
    const face=e*(.62+.2*b.h+.28*(g-.5))-e*sm(.66,.8,p)*.16,k=(.8+.34*b.t)*(.82+.36*g)*(1-.18*sm(.62,.8,p)),sh=.84+.16*sm(0,.02,d),mo=.72+.4*p;
    return[0,1,2].map(i=>(mortar[i]*mo)*(1-e)+Math.min(255,(base[i]+(b.c-.5)*vary[i])*k*sh)*e).concat(Math.max(0,face));},3.2);};
GX.plaster=function(seed){GX.seed(seed);const f=cached(fbmGrid(4,6),256),g=fbmGrid(24,3),c=cached(fbmGrid(7,3),128);return bake(TS,(u,v)=>{const a=f(u,v),b=g(u,v),cr=1-sm(0,.012,Math.abs(c(u,v)-.5)),st=sm(.58,.72,f(u+.5,v+.2));const k=.86+.24*a+.08*(b-.5)-cr*.16;return[232*k-st*14,212*k-st*20,172*k-st*28,.5+.3*(a-.5)+.2*(b-.5)-cr*.22];},2.2);};
/* ground sets: rgb is a multiplier around mid grey (128 = neutral), a = height */
GX.ground=function(){GX.seed(4242);const n=TS,f=fbmGrid(5,6),g=fbmGrid(30,3),h=fbmGrid(12,4),st=[];for(let i=0;i<620;i++)st.push([rnd(),rnd(),.0022+Math.pow(rnd(),4)*.013,rnd()]);
  /* pebbles are splatted one by one into small height and shade buffers */
  const dh=new Float32Array(n*n),dk=new Float32Array(n*n).fill(-1),ds=new Float32Array(n*n).fill(1);for(const s of st){const r=Math.ceil(s[2]*1.5*n)+1,cx=s[0]*n,cy=s[1]*n;for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const an=Math.atan2(y,x),d=Math.hypot(x,y*(1+.5*s[3]))/n*(1+.16*Math.sin(an*3+s[3]*20)+.1*Math.sin(an*5+s[3]*50)),q=(((cy+y|0)+n)%n)*n+((cx+x|0)+n)%n;if(d<s[2]){const t=Math.sqrt(1-(d/s[2])**2);dh[q]=Math.max(dh[q],.42+t*.4*Math.min(1,s[2]*90));dk[q]=96+38*s[3]+9*t;}else if(d<s[2]*1.35)ds[q]=.88;}}
  const F=cached(f,n>>1),H2=cached(h,n>>1);
  const dirt=bake(n,(u,v)=>{const q=(v*n|0)*n+(u*n|0),a=F(u,v),b=g(u,v);let hh=.35+.4*(a-.5)+.22*(b-.5),k=(108+40*(a-.5)*2+34*(b-.5))*ds[q],kr=1,kb=1;if(dk[q]>0){hh=Math.max(hh,dh[q]);k=dk[q];kr=.97;kb=1.08;}return[k*kr*1.02,k,k*kb*.97,hh];},2.4);
  const bl=[];for(let i=0;i<1500;i++){const a=rnd()*6.283,l=.02+rnd()*.045;bl.push([rnd(),rnd(),Math.cos(a)*l,Math.sin(a)*l,rnd()]);}
  const H=new Float32Array(n*n),K=new Float32Array(n*n);for(let i=0;i<n*n;i++){const u=(i%n)/n,v=(i/n|0)/n;const hv=H2(u,v)-.5;H[i]=.12+.2*hv;K[i]=78+30*hv;}
  bl.forEach((b,q)=>{const s=Math.ceil(Math.hypot(b[2],b[3])*n*1.4);for(let i=0;i<=s;i++){const t=i/s,w=(1-t)*1.5*n/512;for(let o=-2;o<=2;o++){if(Math.abs(o)>w)continue;const l=Math.hypot(b[2],b[3]),x=((b[0]+b[2]*t)*n-b[3]/l*o+4*n|0)%n,y=((b[1]+b[3]*t)*n+b[2]/l*o+4*n|0)%n,k=y*n+x,z=.25+.55*Math.sin(t*2.4)*(.6+.4*b[4])+q/1500*.15;if(z>H[k]){H[k]=z;K[k]=88+78*t+34*(b[4]-.5)-Math.abs(o)*12;}}}});
  const grass=bake(n,(u,v)=>{const k=(v*n|0)*n+(u*n|0),a=K[k];return[a*1.0,a*1.03,a*.86,H[k]];},1.7);
  const rock=bake(n,(u,v)=>{const a=F(u,v),r=1-Math.abs(F(u+.3,v+.7)*2-1),b=g(u,v),cr=1-sm(0,.02,Math.abs(H2(u,v)-.5));const hh=.3+.55*r*a+.15*(b-.5)-cr*.25;const k=84+76*hh+20*(b-.5)-cr*26;return[k*1.03,k,k*.95,hh];},3.4);
  return{dirt,grass,rock};};
GX.waterNormal=function(){GX.seed(99);const n=256,w=[];for(let i=0;i<46;i++){const kx=Math.round((rnd()*2-1)*13),ky=Math.round((rnd()*2-1)*13);const k=Math.hypot(kx,ky);if(k<1.5)continue;w.push([kx,ky,rnd()*6.283,1/Math.pow(k,1.25)]);}
  let mx=0;const h=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0;for(const q of w)s+=q[3]*(1-Math.abs(Math.sin((q[0]*i+q[1]*j)/n*Math.PI+q[2]))*1.6);h[j*n+i]=s;mx=Math.max(mx,Math.abs(s));}
  return bake(n,(u,v)=>{const a=h[(v*n|0)*n+(u*n|0)]/mx*.5+.5;return[a*255,a*255,a*255,a];},7).normal;};

/* ---------- surface shader for props: grain by kind, computed from object space so it needs no UVs ---------- */
GX.BUMP=`vec3 gxBump(vec3 N,vec3 vp,float h,float k){vec3 sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-k*g);}`;
const KIND={
 wood:'float gA=gxN3(gp*vec3(9.,1.1,9.)+3.);float gB=gxN3(gp*vec3(46.,3.,46.));float gh=gA*.55+gB*.45;diffuseColor.rgb*=.62+.62*gh;gH=gh*.012;gR=.78;',
 deck:'float px=gp.x*2.4;float sm1=abs(fract(px)-.5);float pid=floor(px);float gA=gxN3(vec3(gp.x*24.,pid*3.,gp.z*1.1));float gB=gxN3(vec3(gp.x*90.,pid,gp.z*4.));float st=smoothstep(.47,.5,sm1);float jn=step(.985,fract(gp.z*.21+gxH(vec2(pid,3.))));diffuseColor.rgb*=(.6+.45*gA+.25*gB)*(.8+.35*gxH(vec2(pid,7.)))*(1.-.75*max(st,jn));gH=(gA*.008-st*.02)*gF;gR=.62;',
 palm:'float gA=gxN3(gp*vec3(24.,3.,24.));float gb=fract(gp.y*3.3+gxN3(gp*2.6)*.5);float gs=smoothstep(0.,.12,gb)*(1.-.5*gb);diffuseColor.rgb*=(.5+.62*gs)*(.72+.5*gA);gH=(gs*.022+gA*.008)*gF;gR=.9;',
 cloth:'float gA=gxN3(gp*2.7)*.6+gxN3(gp*7.9+4.)*.4;vec3 gw=gp*150.;float gB=sin(gw.x)*sin(gw.y)*.5+.5;gB=mix(gB,sin(gw.z)*sin(gw.y)*.5+.5,.5);float gF2=1.-smoothstep(2.,6.5,length(vViewPosition));diffuseColor.rgb*=.91+.12*gA+.1*(gB-.5)*gF2;gH=gB*.0016*gF2+gA*.012*gF;gR=.93;',
 clay:'float gA=gxN3(gp*7.);float gF2=1.-smoothstep(3.,9.,length(vViewPosition));float gB=gxN3(gp*vec3(5.,70.,5.));diffuseColor.rgb*=.8+.3*gA+.08*(gB-.5)*gF2;gH=gA*.006*gF+gB*.002*gF2;gR=.72;',
 stone:'float gA=gxN3(gp*3.1);float gB=gxN3(gp*17.);float gC=gxN3(gp*60.);diffuseColor.rgb*=.66+.4*gA+.2*gB+.1*gC;gH=(gA*.03+gB*.012+gC*.003)*gF;gR=.92;',
 plain:'float gA=gxN3(gp*5.);float gB=gxN3(gp*38.);diffuseColor.rgb*=.88+.16*gA+.08*gB;gH=(gA*.006+gB*.0015)*gF;gR=.82;'};
function kindOf(hex,p){if(p.kind)return p.kind;if(p.emissive)return'plain';const h={h:0,s:0,l:0};new T.Color(hex||'#fff').getHSL(h);const d=h.h*360;
  if(p.side===T.DoubleSide&&h.l>.35)return'cloth';if(d>14&&d<36&&h.s>.24&&h.s<.62&&h.l<.44)return'wood';if(d>8&&d<24&&h.s>=.4&&h.l>=.44&&h.l<.62)return'clay';if(h.s<.24&&h.l>.2&&h.l<.8)return'stone';if(h.l>.84)return'cloth';return'plain';}
GX.dress=function(m,kind){m.userData.kind=kind;m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vGP;attribute float aGr;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {vec3 gs=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vec3 gq=position*gs;if(aGr>1.5)gq=gq.xzy;else if(aGr>.5)gq=gq.yxz;
 #ifdef USE_INSTANCING
 gq+=instanceMatrix[3].xyz*.37;
 #endif
 vGP=gq;}`);
  s.fragmentShader='varying vec3 vGP;\n'+GX.BUMP+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 gp=vGP;float gF=1.-smoothstep(9.,34.,length(vViewPosition));float gH=0.,gR=roughness;{${KIND[kind]}}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=min(roughnessFactor,gR);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(gF>.01)normal=gxBump(normal,-vViewPosition,gH,1.);');};
  m.customProgramCacheKey=()=>'gx_'+kind;return m;};
const Std=T.MeshStandardMaterial;
T.MeshToonMaterial=function(p){p=Object.assign({},p||{});delete p.gradientMap;const kind=p.kind;delete p.kind;const m=new Std(Object.assign({roughness:.95,metalness:0},p));m.isMeshToonMaterial=true;
  if(!p.map)GX.dress(m,kindOf(p.color,Object.assign({kind},p)));return m;};

/* ---------- geometry: rounder curves, bevelled boxes, natural rocks ---------- */
const segs=(n,r)=>n<6?n:Math.max(n,r<.05?8:r<.2?12:r<.6?20:28);
const Sp=T.SphereGeometry,Cy=T.CylinderGeometry,Co=T.ConeGeometry,Bx=T.BoxGeometry;
GX.raw={Sp,Cy,Co,Bx};
T.SphereGeometry=class extends Sp{constructor(r,w,h,...a){const s=w==null?w:segs(w,r);super(r,s,h==null?h:Math.max(h,w<6?h:Math.round(s*.6)),...a);}};
T.CylinderGeometry=class extends Cy{constructor(a,b,h,n,...r){super(a,b,h,n==null?16:segs(n,Math.max(a,b)),...r);}};
T.ConeGeometry=class extends Co{constructor(r,h,n,...a){super(r,h,n==null?16:segs(n,r),...a);}};
/* inset the 24 face corners and stitch edge and corner strips: the shared normals shade the strips as a soft bevel */
T.BoxGeometry=class extends Bx{constructor(w,h,d,a,b,c){super(w,h,d,a,b,c);w=w||1;h=h||1;d=d||1;const lg=w>h*1.15&&w>=d?1:d>h*1.15?2:0;if(lg)this.setAttribute('aGr',new T.BufferAttribute(new Float32Array(this.attributes.position.count).fill(lg),1));if((a||1)>1||(b||1)>1||(c||1)>1)return;
  const m=Math.min(w,h,d),e=Math.min(.045,m*.16);if(m<.03)return;const p=this.attributes.position,n=this.attributes.normal,H=[w/2,h/2,d/2],id=[...this.index.array],key={};
  for(let i=0;i<24;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)],nn=[n.getX(i),n.getY(i),n.getZ(i)],ax=nn.findIndex(v=>Math.abs(v)>.5),sg=q.map(v=>v>0?1:-1);for(let k=0;k<3;k++)if(k!==ax)q[k]=sg[k]*(H[k]-e);p.setXYZ(i,q[0],q[1],q[2]);key[sg.join()+'|'+ax]=i;}
  const P=i=>new T.Vector3(p.getX(i),p.getY(i),p.getZ(i)),tri=(i,j,k)=>{const A=P(i),N=P(j).sub(A).cross(P(k).sub(A));if(N.dot(P(i).add(P(j)).add(P(k)))<0)id.push(i,k,j);else id.push(i,j,k);};
  for(let ax=0;ax<3;ax++){const u=(ax+1)%3,v=(ax+2)%3;for(const su of[-1,1])for(const sv of[-1,1]){const s=[0,0,0];s[u]=su;s[v]=sv;const g=(t,f)=>{s[ax]=t;return key[s.join()+'|'+f];};const a0=g(-1,u),a1=g(1,u),b0=g(-1,v),b1=g(1,v);tri(a0,a1,b0);tri(a1,b1,b0);}}
  for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1]){const s=[x,y,z].join();tri(key[s+'|0'],key[s+'|1'],key[s+'|2']);}
  this.setIndex(id);}};
function weld(g){const p=g.attributes.position,mp=new Map(),out=[],ix=[];for(let i=0;i<p.count;i++){const k=(p.getX(i)*1e4|0)+','+(p.getY(i)*1e4|0)+','+(p.getZ(i)*1e4|0);let v=mp.get(k);if(v==null){v=out.length/3;mp.set(k,v);out.push(p.getX(i),p.getY(i),p.getZ(i));}ix.push(v);}
  const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(out,3));r.setIndex(ix);return r;}
GX.weld=weld;
const hash3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
const n3=GX.n3=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let f=x-i,g=y-j,h=z-k;f=f*f*(3-2*f);g=g*g*(3-2*g);h=h*h*(3-2*h);const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(hash3(i,j,k),hash3(i+1,j,k),f),L(hash3(i,j+1,k),hash3(i+1,j+1,k),f),g),L(L(hash3(i,j,k+1),hash3(i+1,j,k+1),f),L(hash3(i,j+1,k+1),hash3(i+1,j+1,k+1),f),g),h);};
let rockN=0;
T.DodecahedronGeometry=function(r,det){r=r||1;const k=++rockN*3.7,D=r>2?14:r>.4?5:3,g=weld(new T.IcosahedronGeometry(1,D)),p=g.attributes.position;
  const cut=[];for(let i=0;i<9;i++){const a=hash3(k,i,1)*6.283,b=hash3(k,i,2)*2-1,c=Math.sqrt(1-b*b);cut.push([Math.cos(a)*c,b,Math.sin(a)*c,.72+.2*hash3(k,i,3)]);}
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=1+.22*(n3(x*1.6+k,y*1.6,z*1.6)-.5);for(const c of cut){const d=(x*c[0]+y*c[1]+z*c[2])*l;if(d>c[3])l*=c[3]/d*.86+.14;}l+=.07*(n3(x*5+k,y*5,z*5)-.5)+(r>2?.05*(n3(x*13+k,y*13,z*13)-.5):0);p.setXYZ(i,x*l*r,y*l*r,z*l*r);}
  g.computeVertexNormals();g.type='RockGeometry';g.parameters={radius:r,detail:det||0};const uv=new Float32Array(p.count*2);g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;};

/* ---------- merging helpers ---------- */
GX.merge=function(items){const ID=new T.Matrix4();items.forEach(i=>{i.m=i.m||ID;});/* items: [{geo,m:Matrix4,color?}] -> one indexed geometry with position, normal, uv, (color) */
  let nv=0,ni=0;for(const it of items){const g=it.geo;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni),hasC=items.some(i=>i.color||i.geo.attributes.color),K=hasC?new Float32Array(nv*3).fill(1):null;let v=0,q=0;const a=new T.Vector3(),nm=new T.Matrix3(),Gr=new Float32Array(nv);
  for(const it of items){const g=it.geo,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;nm.getNormalMatrix(it.m);const flip=it.m.determinant()<0;const ga=g.attributes.aGr?g.attributes.aGr.getX(0):0;a.set(ga===1?1:0,ga===0?1:0,ga===2?1:0).transformDirection(it.m);const ax=Math.abs(a.x),ay=Math.abs(a.y),az=Math.abs(a.z);Gr.fill(ax>ay&&ax>az?1:az>ay?2:0,v,v+p.count);
    for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).applyMatrix4(it.m);P.set([a.x,a.y,a.z],(v+i)*3);if(n){a.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.set([a.x,a.y,a.z],(v+i)*3);}if(u){U[(v+i)*2]=u.getX(i);U[(v+i)*2+1]=u.getY(i);}
      if(K){const r=it.color;if(c)K.set([c.getX(i),c.getY(i),c.getZ(i)],(v+i)*3);else if(r)K.set([r.r,r.g,r.b],(v+i)*3);}}
    const cnt=g.index?g.index.count:p.count;for(let i=0;i<cnt;i+=3){const x=g.index?g.index.getX(i):i,y=g.index?g.index.getX(i+1):i+1,z=g.index?g.index.getX(i+2):i+2;I[q]=v+x;I[q+1]=v+(flip?z:y);I[q+2]=v+(flip?y:z);q+=3;}v+=p.count;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('aGr',new T.BufferAttribute(Gr,1));if(K)g.setAttribute('color',new T.BufferAttribute(K,3));g.setIndex(new T.BufferAttribute(I,1));return g;};
/* flatten the static meshes of a group into one mesh per material (far fewer draw calls) */
GX.flatten=function(root){root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),bk=new Map(),del=[];
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.visible||Array.isArray(o.material)||o===root)return;if(!o.material.visible){del.push(o);return;}if(o.material.transparent)return;const k=o.material.uuid+(o.castShadow?1:0)+(o.receiveShadow?1:0);if(!bk.has(k))bk.set(k,{m:o.material,c:o.castShadow,r:o.receiveShadow,l:[]});bk.get(k).l.push({geo:o.geometry,m:new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)});del.push(o);});
  del.forEach(o=>o.parent&&o.parent.remove(o));for(const b of bk.values()){const m=new T.Mesh(GX.merge(b.l),b.m);m.castShadow=b.c;m.receiveShadow=b.r;root.add(m);}return root;};
})();
