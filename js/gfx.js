/* Christ Quest graphics, part 2 of 4: light, sky, ground, grass, water and the final image (HDR, bloom, ambient occlusion,
   light shafts, colour grade). Load right after engine.js and before the chapters. Needs js/gfx_core.js. */
'use strict';
(function(){
const GX=window.GX,CQ=window.CQ;if(!GX||!CQ||!CQ.renderer)return;
const T=window.THREE,R3=CQ.renderer,cam=CQ.camera,gl=R3.getContext(),sm=GX.sm,C=h=>new T.Color(h);
GX.aniso=Math.min(8,R3.capabilities.getMaxAnisotropy());
/* transparent surfaces must leave the depth stored in the alpha channel alone */
const bfs=gl.blendFuncSeparate.bind(gl);gl.blendFunc=(s,d)=>bfs(s,d,gl.ZERO,gl.ONE);gl.blendFuncSeparate=(s,d)=>bfs(s,d,gl.ZERO,gl.ONE);
/* every opaque built-in material gets GXOPQ (see gfx_core.js); follows later changes of material.transparent */
const MP=T.Material.prototype;
Object.defineProperty(MP,'transparent',{configurable:true,get(){return !!this._tr;},set(v){v=!!v;if(this._tr!==v){this._tr=v;if(this.version!=null)this.version++;}}});
Object.defineProperty(MP,'defines',{configurable:true,get(){if(this._tr||this.isShaderMaterial)return this._df;if(!this._dO||this._dF!==this._df){this._dO=Object.assign({GXOPQ:''},this._df);this._dF=this._df;}return this._dO;},set(v){this._df=v;}});
/* warm lamp and fire colours are authored for the screen as well */
const SC=T.ShaderChunk;
SC.lights_pars_begin=SC.lights_pars_begin.replace(/directLight\.color = pointLight\.color;/,'float gxm=max(pointLight.color.r,max(pointLight.color.g,max(pointLight.color.b,1e-4)));directLight.color=gxLin(pointLight.color/gxm)*gxm*GX_LAMP;');
SC.common+='\n#ifndef GX_LAMP\n#define GX_LAMP 1.25\n#endif\n';

const U=GX.U={uT:{value:0},uSun:{value:new T.Vector3(0,1,0)},uSunC:{value:C('#fff')},uTop:{value:C('#000')},uHor:{value:C('#000')},uCloudC:{value:C('#fff')},uFog:{value:C('#fff')},uStar:{value:0},uCov:{value:.5},uNight:{value:0},uStorm:{value:0},
  uWind:{value:new T.Vector2(1,.35)},uPl:{value:new T.Vector4(0,-99,0,.8)},uFogR:{value:new T.Vector2(60,220)}};
/* per time of day: sun and sky strength, exposure, bloom, colour grade */
const LK={ /* sun  env  hemi exp  bloom shaft cov  warm            sat  con */
 day:    {s:1.5,e:.66,h:.08,x:.95,b:.055,g:.5,c:.46,w:[1.02,1,.985],sa:1.1,co:1.05},
 morning:{s:1.5,e:.62,h:.08,x:1.02,b:.07,g:.8,c:.5,w:[1.035,1,.965],sa:1.1,co:1.05},
 desert: {s:1.45,e:.6,h:.08,x:1,b:.06,g:.5,c:.3,w:[1.03,1,.96],sa:1.06,co:1.06},
 dawn:   {s:1.9,e:.8,h:.12,x:1.12,b:.1,g:1.1,c:.52,w:[1.04,1,.97],sa:1.1,co:1.05},
 dusk:   {s:1.7,e:.85,h:.1,x:1.14,b:.09,g:.9,c:.52,w:[1.02,1,.995],sa:1.04,co:1.05},
 storm:  {s:.55,e:1.5,h:.5,x:1.35,b:.06,g:.1,c:.95,w:[.96,1,1.04],sa:.9,co:1.08},
 night:  {s:.95,e:1.55,h:.45,x:1.42,b:.16,g:.25,c:.4,w:[.97,1,1.05],sa:1.08,co:1.04},
 glory:  {s:1.25,e:.95,h:.35,x:1.15,b:.18,g:.5,c:.42,w:[1.03,1,.98],sa:1.08,co:1.03}};
const lk=GX.look=JSON.parse(JSON.stringify(LK.day));
GX.todKey=()=>(fixed&&fixed.get(CQ.W.tgt))||'day';const tgtLook=()=>LK[GX.todKey()];
function lerpLook(k){const t=tgtLook();for(const n in t)if(Array.isArray(t[n]))t[n].forEach((v,i)=>lk[n][i]+=(v-lk[n][i])*k);else lk[n]+=(t[n]-lk[n])*k;const td=GX.todKey();U.uNight.value+=((td==='night'||td==='glory'?1:0)-U.uNight.value)*k;U.uStorm.value+=((td==='storm'?1:0)-U.uStorm.value)*k;}

/* ---------- textures ---------- */
const G=GX.ground();
const LIME=GX.masonry([218,199,160],[196,177,140],[24,24,30],6,11),BAS=GX.masonry([96,92,88],[122,113,100],[22,20,22],7,23),PLA=GX.plaster(5);
const wN=GX.waterNormal();
const noiseT=(()=>{GX.seed(31);const a=GX.fbmGrid(4,6),b=GX.fbmGrid(9,5);return GX.bake(256,(u,v)=>{const x=a(u,v),y=b(u,v);return[x*255,y*255,GX.rnd()*255,x];},1).map;})();
noiseT.anisotropy=1;U.tN={value:noiseT};U.tW={value:wN};
GX.tex={G,LIME,BAS,PLA,wN,noiseT};
/* map alpha holds height: cavities get darker and rougher */
function wallMat(t,k,sc){const m=new T.MeshStandardMaterial({color:'#ffffff',roughness:.94,metalness:0});m.isMeshToonMaterial=true;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tN:U.tN,tX:{value:t.map},tXn:{value:t.normal}});s.vertexShader='varying vec3 vGW,vGP,vGN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {vec3 gs=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vGP=position*gs+fract(modelMatrix[3].xzx*.137)*vec3(5.,0.,5.);vGN=normal;}`).replace('#include <fog_vertex>','#include <fog_vertex>\nvGW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=`varying vec3 vGW,vGP,vGN;uniform sampler2D tN,tX,tXn;
vec3 gxPN(vec3 vp,vec3 N,vec3 mp,vec2 uv){vec3 q0=dFdx(vp),q1=dFdy(vp);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 Tn=a*s0.x+b*s1.x,Bn=a*s0.y+b*s1.y;float d=max(dot(Tn,Tn),dot(Bn,Bn));float sc=d==0.?0.:inversesqrt(d);return normalize(Tn*mp.x*sc+Bn*mp.y*sc+N*mp.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`vec3 an=abs(vGN);vec2 gu=(an.x>an.y&&an.x>an.z)?vGP.zy:(an.y>an.z?vGP.xz:vGP.xy);gu*=${(1/sc).toFixed(4)};vec4 tx=texture2D(tX,gu);float gh=tx.a;diffuseColor.rgb=diffuse*tx.rgb*(.78+.34*smoothstep(.05,.6,gh));
    vec4 g1=texture2D(tN,vec2(vGW.x+vGW.z,vGW.y)*.045),g2=texture2D(tN,vec2(vGW.x-vGW.z,vGW.y*.35)*.13);diffuseColor.rgb*=(.82+.36*g1.r)*(1.-.2*smoothstep(.5,.75,g2.g));
    #include <color_fragment>`).replace('#include <normal_fragment_maps>',`normal=gxPN(-vViewPosition,normal,(texture2D(tXn,gu).xyz*2.-1.)*vec3(${k.toFixed(2)},${k.toFixed(2)},1.),gu);`);};
  m.customProgramCacheKey=()=>'gxwall'+k+sc;return m;}
const M=CQ.M;M.lime=wallMat(LIME,.9,2.6);M.basalt=wallMat(BAS,1,2.6);M.plaster=wallMat(PLA,.8,3.4);
[['sail',.9],['cloth',.9]].forEach(([k])=>{const o=M[k],m=new T.MeshStandardMaterial({map:o.map,side:T.DoubleSide,roughness:.95});GX.dress(m,'cloth');M[k]=m;});
M.sail.map.anisotropy=M.cloth.map.anisotropy=GX.aniso;

/* ---------- sky ---------- */
const SKYFN=GX.SKYFN=`uniform vec3 uSun,uSunC,uTop,uHor,uCloudC,uFog;uniform float uT,uStar,uCov,uNight,uStorm;uniform sampler2D tN;
vec3 gL(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
vec3 skyBase(vec3 n){float h=max(n.y,0.);float lo=smoothstep(.55,.12,uSun.y)*(1.-uNight);float sd=dot(normalize(n.xz+1e-4),normalize(uSun.xz+1e-4))*.5+.5;vec3 hz=mix(gL(uHor),mix(gL(uTop),gL(uHor),.42),lo*(1.-sd*sd)*.75);vec3 c=mix(hz,gL(uTop),pow(h,.48));float d=max(dot(n,uSun),0.);vec3 sc=gL(uSunC);
 c+=sc*(pow(d,350.)*.9+pow(d,24.)*.22+pow(d,5.)*.1)*(1.-uNight*.8)*(1.-uStorm*.9);c+=sc*pow(1.-h,7.)*.16*(.35+.65*pow(max(dot(normalize(n.xz+1e-4),normalize(uSun.xz+1e-4))*.5+.5,0.),3.))*(1.-uStorm);return c;}
float cDen(vec2 p){return texture2D(tN,p*.055).r*.62+texture2D(tN,p*.17+.31).g*.26+texture2D(tN,p*.51+vec2(.7,.1)).g*.12;}
vec4 clouds(vec3 n){float h=max(n.y,.004);vec2 p=n.xz/(h+.13)*1.25+vec2(uT*.006,uT*.002)+3.7;float cv=mix(.6,.3,uCov);float a=cDen(p),d=smoothstep(cv,cv+.17,a);if(d<.004)return vec4(0.);
 vec2 sd=uSun.xz/(max(uSun.y,.1)+.4)*.42;float s=cDen(p+sd),li=clamp(1.-(s-cv)*2.6,0.,1.);float th=smoothstep(cv,cv+.34,a);
 vec3 lit=gL(uCloudC)*(1.02+.35*pow(max(dot(n,uSun),0.),6.)*(1.-uNight)),sh=mix(gL(uCloudC)*.55,mix(gL(uTop),gL(uHor),.5),.45);vec3 c=mix(sh,lit,li*(1.-.3*th));c+=gL(uSunC)*(1.-th)*pow(max(dot(n,uSun),0.),10.)*.7*(1.-uNight);
 return vec4(c,d*smoothstep(.0,.16,n.y));}`;
const skyMat=(env)=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:SKYFN+`varying vec3 vP;
float h2(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){vec3 n=normalize(vP);vec3 c=skyBase(n);
#ifdef ENV
 vec4 k=clouds(n);c=mix(c,k.rgb,k.a);c=min(c,vec3(2.4));vec3 gr=mix(gL(uHor),vec3(.42,.35,.24),.6)*mix(.42,.16,uNight);c=mix(c,gr,smoothstep(.03,-.12,n.y));
 gl_FragColor=vec4(c,1.);
#else
 float d=dot(n,uSun);
 if(uStar>.01){vec3 q=n*170.,i=floor(q),f=fract(q)-.5;float r=h2(i);vec3 o=vec3(h2(i+7.),h2(i+13.),h2(i+29.))-.5;float b=smoothstep(.13,.0,length(f-o*.6))*step(.925,r);float tw=.65+.35*sin(uT*(1.+r*3.)+r*90.);
  float mw=texture2D(tN,n.xz*.6+n.y*.3).r*smoothstep(.45,0.,abs(dot(n,normalize(vec3(.6,.35,-.72)))));c+=uStar*smoothstep(.02,.3,n.y)*(b*tw*(1.6+9.*pow(fract(r*57.),3.))*mix(vec3(.75,.85,1.),vec3(1.,.9,.75),fract(r*91.))+mw*vec3(.16,.19,.3));
  float md=smoothstep(.99885,.9991,d);vec3 mc=vec3(1.,.97,.88)*(1.15-.5*texture2D(tN,n.xy*3.).r);c=mix(c,mc*3.2,md*uNight*uStar);c+=uNight*uStar*vec3(.5,.62,.95)*(pow(max(d,0.),700.)*.7+pow(max(d,0.),60.)*.12);}
 float dy=(1.-uNight)*(1.-uStorm);c+=gL(uSunC)*smoothstep(.9990,.9994,d)*22.*dy;
 vec4 k=clouds(n);c=mix(c,k.rgb,k.a);c=mix(c,gL(uFog),smoothstep(.05,-.02,n.y));
 gl_FragColor=vec4(c,1.);
#endif
 #include <tonemapping_fragment>
 #include <encodings_fragment>
#ifndef ENV
 gl_FragColor.a=1./gl_FragCoord.w;
#endif
}`,defines:env?{ENV:''}:{}});
const envScene=new T.Scene();envScene.add(new T.Mesh(new GX.raw.Sp(50,32,20),skyMat(true)));
let pm=null,envRT=null,envKey='',envWait=0;
function envUpdate(force){const k=[U.uTop.value,U.uHor.value].map(c=>c.getHex()>>2&0x3f3f3f).join()+'|'+U.uSun.value.toArray().map(v=>v.toFixed(1)).join();if(!force&&(k===envKey||envWait-->0))return;envKey=k;envWait=14;
  if(!pm){pm=new T.PMREMGenerator(R3);}const tm=R3.toneMapping;R3.toneMapping=T.NoToneMapping;const o=envRT;envRT=pm.fromScene(envScene,.035,.1,100);R3.toneMapping=tm;if(CQ.W)CQ.W.scene.environment=envRT.texture;if(o)o.dispose();}
/* the engine's sky colours were chosen for flat cartoon shading; soften the ones that read as neon once they light the scene */
const FIX={dusk:{hor:'#f2b48f',sunCol:'#ffc096',hemiS:'#e8d4cc',fog:'#d3b2a6',ridge:'#8b80a8',ridge2:'#b9a3b0',cloud:'#ffd0b4',top:'#44569c'},dawn:{hor:'#f7d3b0',sunCol:'#ffc78e',hemiS:'#f4e2d2',fog:'#e3cfc0',ridge:'#a89bb8',ridge2:'#cbb7bc',cloud:'#ffe9d8'},
 morning:{hor:'#f3e6d0',sunCol:'#ffe6ba',fog:'#dcdfd8',top:'#3b80cc'},night:{top:'#081030',hor:'#2a4474',fog:'#1b2a4e',hemiS:'#7f93c4',sunCol:'#b4c4ee',wS:'#2a4a6a',wD:'#0f2342'},glory:{top:'#14265e',hor:'#a98a62',fog:'#4d567c',hemiS:'#e8dcc0',ridge:'#33406e',ridge2:'#4a557f',cloud:'#c9b48c'},desert:{hor:'#efe4cc',fog:'#e6dcc6'}};
let fixed=null;function fixTod(){if(fixed)return;fixed=new Map();const W=CQ.W,o=W.tgt;for(const k in LK){CQ.setTod(k);if(W.tgt){fixed.set(W.tgt,k);Object.assign(W.tgt,FIX[k]||{});}}W.tgt=o;}
const sky0=CQ.sky;CQ.sky=function(o){fixTod();sky0(o);const W=CQ.W;W.skyU=Object.assign(W.skyU,{});W.sky.material=skyMat(false);W.sky.renderOrder=-5;W.stars.visible=false;W.clouds.forEach(c=>c.visible=false);
  W.scene.children.forEach(m=>{if(m.material===W.ridgeMat||m.material===W.ridgeMat2)m.visible=false;});W.scene.add(ridges((o&&o.ridgeAmp)||26));W.gxFog=[W.scene.fog.near,W.scene.fog.far];
  const s=W.sun.shadow;s.mapSize.set(GX.q==='low'?1024:GX.q==='mid'?1536:2560,GX.q==='low'?1024:GX.q==='mid'?1536:2560);s.bias=-.0004;s.normalBias=.035;s.radius=GX.q==='high'?1.6:1.2;};
/* far hills with real relief, sunlit and sinking into haze */
function ridges(amp){const N=220,K=16,pos=[],idx=[],n3=GX.n3,f=(a,r,s)=>{let v=0,k=.55,q=s;for(let i=0;i<5;i++){v+=k*(1-Math.abs(n3(Math.cos(a)*r*q+7,Math.sin(a)*r*q+3,i*3.1)*2-1));q*=2.05;k*=.5;}return v;};
  for(let j=0;j<=K;j++){const t=j/K,r=192+t*230;for(let i=0;i<N;i++){const a=i/N*Math.PI*2,h=f(a,r,.013),l=.55+.45*n3(Math.cos(a)*1.6+4,Math.sin(a)*1.6,2);const y=-4+(4+amp*(.35+1.35*t)*Math.pow(h,1.7)*1.25*l)*sm(0,.16,t)*(t>.93?.6:1);pos.push(Math.cos(a)*r,y,Math.sin(a)*r);if(j<K){const p=j*N+i,q=j*N+(i+1)%N;idx.push(p,p+N,q,q,p+N,q+N);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const W=CQ.W;
  const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,fog:false,uniforms:Object.assign({r1:{value:W.ridgeMat.color},r2:{value:W.ridgeMat2.color}},U),
    vertexShader:'varying vec3 vN,vW;void main(){vN=normal;vW=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:SKYFN+`uniform vec3 r1,r2;varying vec3 vN,vW;void main(){vec3 n=normalize(vN);if(n.y<0.)n=-n;float r=length(vW.xz),t=clamp((r-192.)/230.,0.,1.);
     float a=texture2D(tN,vW.xz*.021).r,b=texture2D(tN,vW.xz*.11+vW.y*.05).g;n=normalize(n+vec3(a-.5,0.,b-.5)*.45);
     vec3 al=mix(vec3(.2,.23,.11),vec3(.46,.38,.26),smoothstep(.35,.7,a+(1.-n.y)*.8))*(.85+.3*b);vec3 c=al*(gL(uSunC)*max(dot(n,uSun),0.)*1.7*(1.-uNight*.75)*(1.-uStorm*.8)+mix(gL(uTop),gL(uHor),.5)*.6);
     vec3 hz=gL(mix(r1,r2,t));c=mix(c,hz,.56+.32*t);c=mix(c,gL(uFog),smoothstep(16.,-3.,vW.y)*.55);gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <encodings_fragment>
     gl_FragColor.a=1./gl_FragCoord.w;}`}));m.renderOrder=-4;m.raycast=()=>{};return m;}

/* ---------- ground ---------- */
const PAVE={bethesda:'pave',blind:'pave',nicodemus:'st',footwash:'',athens:'pave',antioch:'stoneC',gate:'paved',lystra:'pave',pentecost:'pave',philippi:'cob',rome:'pave st',sharing:'floor',stephen:'pave',troas:'floor',ananias:'st st2',dorcas:'stone'};
GX.paveCols=[];/* filled per chapter from the chapter source: the colours its ground uses for paving */
function paveOf(){const ch=CQ.chapters[CQ.st().chIdx];if(!ch)return[];if(ch._pv)return ch._pv;const src=ch.build.toString(),r=[];for(const k in PAVE)if(ch.id===k||ch.id.endsWith(k)||new RegExp(k).test(ch.id))for(const n of PAVE[k].split(' ')){if(!n)continue;const m=src.match(new RegExp('\\b'+n+"=C\\('(#[0-9a-f]{6})'\\)"));if(m)r.push(C(m[1]));}
  return ch._pv=r;}
const GRMAT=()=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0});m.isMeshToonMaterial=true;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tD:{value:G.dirt.map},tDn:{value:G.dirt.normal},tG:{value:G.grass.map},tGn:{value:G.grass.normal},tR:{value:G.rock.map},tRn:{value:G.rock.normal},tP:{value:LIME.map},tPn:{value:LIME.normal},tN:U.tN,uT:U.uT,uNight:U.uNight,uStorm:U.uStorm,uWat:m.userData.wat});
  s.vertexShader='attribute vec2 aM;varying vec2 vM;varying vec3 vGW,vGN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=aM;vGW=position;vGN=normal;');
  s.fragmentShader='varying vec2 vM;varying vec3 vGW,vGN;uniform sampler2D tD,tDn,tG,tGn,tR,tRn,tP,tPn,tN;uniform float uT,uNight,uStorm,uWat;vec3 gxT;float gxRg;\n'+s.fragmentShader.replace('#include <color_fragment>',`
  vec2 p=vGW.xz;float d=length(vViewPosition),far=smoothstep(14.,70.,d);mat2 rt=mat2(.8,.6,-.6,.8);vec2 q=rt*p;vec4 n0=texture2D(tN,p*.021),n1=texture2D(tN,q*.11);vec3 base=vColor;
  float gm=smoothstep(.955,1.05,base.g/max(base.r,.01)+(n1.g-.5)*.16)*smoothstep(1.02,1.25,base.g/max(base.b,.01));
  vec4 dA=texture2D(tD,p*.52),dB=texture2D(tD,q*.093);vec4 gA=texture2D(tG,p*.55),gB=texture2D(tG,q*.13);vec2 rp=vGN.y>.8?p:(abs(vGN.x)>abs(vGN.z)?vec2(p.y,vGW.y):vec2(p.x,vGW.y));vec4 rA=texture2D(tR,rp*.21),rB=texture2D(tR,rp.yx*.06+.3);
  vec3 dc=mix(dA.rgb*dB.rgb*2.,dB.rgb,far*.7)*2.;vec3 gc=mix(gA.rgb*mix(vec3(.5),gB.rgb,.6)*2.05,gB.rgb,far*.7)*2.05;vec3 rc=mix(rA.rgb,rB.rgb,.35+far*.4)*2.;
  float hd=dA.a,hg=gA.a+.12;float w=clamp((gm-.5)*2.4+.5+(hg-hd)*.9*(1.-abs(gm*2.-1.)),0.,1.);
  float st=smoothstep(.9,.74,vGN.y+(n1.r-.5)*.16)*(1.-vM.x);
  vec3 dirtC=mix(base,base*vec3(1.05,.9,.7),gm*.6);vec3 col=mix(dirtC*dc*.88,base*gc*vec3(.9,.93,.78),w);vec3 rkc=mix(base,vec3(.68,.62,.52),.55)*rc;col=mix(col,rkc,st);
  vec3 nd=texture2D(tDn,p*.52).xyz*2.-1.,ng=texture2D(tGn,p*.55).xyz*2.-1.,nr=texture2D(tRn,rp*.21).xyz*2.-1.;gxT=mix(mix(nd,ng*.8,w),nr*1.4,st);
  if(vM.x>.01){float pw=smoothstep(.35,.62,vM.x+(n1.g-.5)*.35);vec4 pc=texture2D(tP,p*.27);float gh=pc.a;vec3 pcol=base*(pc.rgb/vec3(.86,.78,.6))*(.58+.36*smoothstep(.1,.6,gh))*(.88+.24*n1.r);pw*=mix(1.,smoothstep(.0,.25,gh+pw-.75),1.-pw);col=mix(col,pcol,pw);gxT=mix(gxT,texture2D(tPn,p*.27).xyz*2.-1.,pw);}
  col*=.8+.42*n0.r;gxRg=.97;
  float wet=uWat*smoothstep(.42,.04,vGW.y+(n1.g-.5)*.18);col*=mix(vec3(1.),vec3(.56,.54,.52),wet);gxRg=mix(gxRg,.42,wet*(1.-w));
  float cl=smoothstep(.42,.62,texture2D(tN,p*.0042+uT*.0016).r);col*=1.-.24*cl*(1.-uNight)*(1.-uStorm);
  float gl0=dot(col,vec3(.3,.59,.11));col=mix(vec3(gl0),col,mix(.74,.86,w));diffuseColor.rgb=col;gxT.xy*=1.-far*.75;
  #ifdef GXDUMMY
  #include <color_fragment>
  #endif
  diffuseColor.rgb=gxLin(diffuseColor.rgb);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=gxRg;')
   .replace('#include <normal_fragment_maps>','{vec3 wn=normalize(vGN);wn=normalize(wn+vec3(gxT.x,0.,gxT.y)*1.05);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}');};
  m.customProgramCacheKey=()=>'gxground';return m;};
let oldT=null;const ter0=CQ.terrain;CQ.terrain=function(o){const m=ter0(o),W=CQ.W,g=m.geometry,p=g.attributes.position,c=g.attributes.color,S=o.size||380,N=o.seg||190,pv=paveOf(),aM=new Float32Array(p.count*2);
  if(pv.length)for(let i=0;i<p.count;i++){let b=9;for(const q of pv)b=Math.min(b,Math.hypot(c.getX(i)-q.r,c.getY(i)-q.g,c.getZ(i)-q.b));aM[i*2]=1-sm(.035,.15,b);}
  g.setAttribute('aM',new T.BufferAttribute(aM,2));
  if(S<=120){/* the ship deck */m.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});GX.dress(m.material,'deck');W.gxDeck=true;return m;}
  m.material=GRMAT();m.material.userData.wat={value:0};W.gxGround=m;
  /* the same heights and colours as textures, for the grass */
  const n=N+1,hf=new Float32Array(n*n*4),cb=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){hf[i*4]=p.getY(i);const r=c.getX(i),gg=c.getY(i),b=c.getZ(i);cb[i*4]=r*255;cb[i*4+1]=gg*255;cb[i*4+2]=b*255;cb[i*4+3]=255*sm(.97,1.05,gg/Math.max(r,.01))*sm(1.02,1.25,gg/Math.max(b,.01))*(1-aM[i*2]);}
  const tH=new T.DataTexture(hf,n,n,T.RGBAFormat,T.FloatType);tH.minFilter=tH.magFilter=T.NearestFilter;tH.needsUpdate=true;const tC=new T.DataTexture(cb,n,n,T.RGBAFormat);tC.minFilter=tC.magFilter=T.LinearFilter;tC.needsUpdate=true;if(oldT)for(const k of['tH','tC','tM'])if(oldT[k])oldT[k].dispose();oldT=W.gxT={tH,tC,S,n};return m;};

/* ---------- grass: thousands of blades around the camera, only where the ground is green ---------- */
GX.WIND=`uniform float uT;uniform vec2 uWind;uniform vec4 uPl;uniform sampler2D tN;
vec2 gxWind(vec2 p,float h){float g=texture2D(tN,p*.012-uWind*uT*.022).r-.32;float f=sin(uT*2.1+p.x*.9+p.y*.7)*.35+sin(uT*3.7+p.x*2.3)*.18;return uWind*(max(g,0.)*1.5+f*.22)*h;}
vec2 gxPush(vec2 p){vec2 d=p-uPl.xz;float l=length(d);return d/max(l,.05)*smoothstep(uPl.w,0.,l);}`;
const bindWind=s=>Object.assign(s.uniforms,{uT:U.uT,uWind:U.uWind,uPl:U.uPl,tN:U.tN,uSun:U.uSun,uSunC:U.uSunC,uNight:U.uNight});GX.bindWind=bindWind;
/* one clump: curved tapering blades; uv.y = height along the blade, uv.x = side */
GX.clump=function(n,h,w,spread,sd,seg){GX.seed(sd||5);const r=GX.rnd,P=[],Nn=[],Uv=[],I=[];seg=seg||3;for(let b=0;b<n;b++){const a=r()*6.283,q=Math.sqrt(r())*spread,x=Math.cos(a)*q,z=Math.sin(a)*q,f=r()*6.283,hh=h*(.6+.6*r()),ln=hh*(.15+.55*r()),ww=w*(.7+.6*r()),dx=Math.cos(f),dz=Math.sin(f),sx=-dz,sz=dx,o=P.length/3;
    for(let i=0;i<=seg;i++){const t=i/seg,k=ww*(1-t*t*.92)*.5,y=hh*(t-.12*t*t),l=ln*t*t;const ny=.55,nl=1/Math.hypot(ny,.8);for(const s of[-1,1]){if(i===seg&&s>0)continue;P.push(x+dx*l+sx*k*s,y,z+dz*l+sz*k*s);Nn.push((-dx*.35+sx*s*.5)*nl,ny*nl+.35,(-dz*.35+sz*s*.5)*nl);Uv.push(s*.5+.5,t);}}
    for(let i=0;i<seg;i++){const p=o+i*2;if(i===seg-1)I.push(p,p+1,p+2);else I.push(p,p+1,p+2,p+1,p+3,p+2);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setIndex(I);return g;};
/* shared leaf/blade shading: dark roots, light tips, sun shining through */
GX.leafFrag=(s,root)=>{s.fragmentShader='uniform vec3 uSun,uSunC;uniform float uNight;varying vec2 vLf;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\ndiffuseColor.rgb*=mix(${root||.34},1.06,vLf.y);`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n{vec3 V=normalize(vViewPosition);vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz);float t=pow(max(dot(-V,L),0.),3.)*.9+.12;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.95,.92,.42)*gxLin(uSunC)*t*vLf.y*(1.-uNight*.8);}`).replace('gl_FrontFacing ? 1.0 : - 1.0','1.0').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');};
const gCount=()=>({high:[17000,17000],mid:[7000,8000],low:[3500,4000]})[GX.q];
function grassLayer(L,n,geo,sc,inner,peb){const g=new T.InstancedBufferGeometry();g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);const o=new Float32Array(n*4);GX.seed(777+L);for(let i=0;i<n;i++){o[i*4]=GX.rnd()*L;o[i*4+1]=GX.rnd()*L;o[i*4+2]=GX.rnd()*6.283;o[i*4+3]=GX.rnd();}
  g.setAttribute('aO',new T.InstancedBufferAttribute(o,4));g.instanceCount=n;const t=CQ.W.gxT;const m=new T.MeshStandardMaterial({roughness:.82,side:T.DoubleSide,envMapIntensity:.8});
  m.onBeforeCompile=s=>{bindWind(s);Object.assign(s.uniforms,{tH:{value:t.tH},tC:{value:t.tC},tM:{value:t.tM},uS:{value:new T.Vector4(t.S,t.n,L,sc)},uCm:U.uCm});
   s.vertexShader=GX.WIND+`attribute vec4 aO;uniform sampler2D tH,tC,tM;uniform vec4 uS;uniform vec3 uCm;varying vec2 vLf;varying vec3 vCl;
float tht(vec2 u){return texture2D(tH,(floor(u)+.5)/uS.y).r;}float hAt(vec2 p){vec2 u=(p/uS.x+.5)*(uS.y-1.);vec2 f=fract(u);return mix(mix(tht(u),tht(u+vec2(1,0)),f.x),mix(tht(u+vec2(0,1)),tht(u+vec2(1,1)),f.x),f.y);}
`+s.vertexShader.replace('#include <begin_vertex>',`vec2 b=mod(aO.xy-uCm.xz+uS.z*.5,uS.z)-uS.z*.5;vec2 w=uCm.xz+b;float r=length(b)/(uS.z*.5);
 vec2 cu=((w/uS.x+.5)*(uS.y-1.)+.5)/uS.y;vec4 tc=texture2D(tC,cu);float mk=texture2D(tM,w/uS.x+.5).r;float n=texture2D(tN,w*.05).g;
 float k=smoothstep(.25,.75,tc.a+(n-.5)*.5)*smoothstep(.5,.75,mk)*(1.-smoothstep(${inner?'.72,1.':'.75,1.'},r))${inner?'':'*smoothstep(.12,.3,r)'};if(abs(w.x)>uS.x*.49||abs(w.y)>uS.x*.49)k=0.;${peb?'k=smoothstep(.55,.2,tc.a)*smoothstep(.2,.45,mk)*(1.-smoothstep(.72,1.,r))*step(.5,n+aO.w*.35);':'k*=step(aO.w*.55,tc.a);'}
 float hh=k*uS.w*(.55+.75*aO.w)*(.65+.8*n);float ca=cos(aO.z),sa=sin(aO.z);vec3 q=position;q.xz=mat2(ca,sa,-sa,ca)*q.xz*(.6+.4*k);q*=vec3(uS.w,hh,uS.w)*vec3(1.,1.,1.);
 ${peb?'q=position;q.xz=mat2(ca,sa,-sa,ca)*q.xz;float ps=(.35+1.5*aO.w*aO.w*aO.w)*k;q*=ps;hh=0.;':''}vec2 wd=gxWind(w,1.)*uv.y*uv.y*.34*hh*1.6;vec2 pu=gxPush(w)*uv.y*.55;q.xz+=wd+pu;q.y-=(dot(wd,wd)*.6+length(pu)*.35)*hh;
 vec3 transformed=vec3(w.x,hAt(w)-${peb?'.004':'.03'},w.y)+q;if(k<.02)transformed=vec3(0.,-500.,0.);vLf=vec2(uv.x,uv.y);vCl=mix(vec3(dot(tc.rgb,vec3(.3,.59,.11))),tc.rgb,.76)*${peb?'(.62+.5*fract(aO.w*37.))*vec3(.98,.97,.98)':'mix(vec3(.8,.88,.78),vec3(1.14,1.02,.74),smoothstep(.5,1.,n*.6+aO.w*.5)*uv.y)*(.82+.3*fract(aO.w*17.))'};`)
   .replace('#include <beginnormal_vertex>',`float ca0=cos(aO.z),sa0=sin(aO.z);vec3 objectNormal=${peb?'vec3(mat2(ca0,sa0,-sa0,ca0)*normal.xz,normal.y).xzy':'normalize(vec3(mat2(ca0,sa0,-sa0,ca0)*normal.xz*.55,1.).xzy)'};`);
   s.fragmentShader='varying vec3 vCl;\n'+s.fragmentShader;if(!peb)GX.leafFrag(s,.42);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vCl;\n#include <color_fragment>');};
  m.customProgramCacheKey=()=>'gxgrass'+L+(peb?'p':'');const me=new T.Mesh(g,m);me.frustumCulled=false;me.receiveShadow=true;me.raycast=()=>{};return me;}
U.uCm={value:new T.Vector3()};
let pbg=null;const pebG=()=>{if(pbg)return pbg;const g=GX.weld(new T.IcosahedronGeometry(1,1)),p=g.attributes.position,n=GX.n3;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.05*(.75+.5*n(x*2+5,y*2,z*2));p.setXYZ(i,x*k*1.25,y*k*.62+.012,z*k);}g.computeVertexNormals();g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2));return pbg=g;};
/* where grass may not grow: paths, buildings, platforms, anything solid */
function growMask(){const W=CQ.W,t=W.gxT,n=GX.q==='high'?760:512,d=new Uint8Array(n*n*4).fill(255),S=t.S,px=n/S,P=(x,z)=>[(x/S+.5)*n,(z/S+.5)*n];
  const cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,n,n);g.strokeStyle=g.fillStyle='#000';g.lineCap=g.lineJoin='round';
  for(const p of W.paths||[]){g.lineWidth=2.6*px;g.beginPath();p.forEach((q,i)=>{const a=P(q[0],q[1]);i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]);});g.stroke();}
  for(const o of W.obstacles){const a=P(o.x,o.z);g.save();g.translate(a[0],a[1]);g.rotate(-o.rot);g.fillRect((o.ox-o.w/2-.1)*px,(-o.d/2-.1)*px,(o.w+.2)*px,(o.d+.2)*px);g.restore();}
  for(const o of W.platforms){const a=P(o.x0,o.z0);g.fillRect(a[0],a[1],(o.x1-o.x0)*px,(o.z1-o.z0)*px);}
  for(const o of W.circles){if(o.r<.42&&!o.keep)continue;const a=P(o.x,o.z);g.beginPath();g.arc(a[0],a[1],Math.max(.2,o.r*.8)*px,0,7);g.fill();}
  const im=g.getImageData(0,0,n,n).data;for(let i=0;i<n*n;i++)d[i*4]=im[i*4];const tx=new T.DataTexture(d,n,n,T.RGBAFormat);tx.minFilter=tx.magFilter=T.LinearFilter;tx.needsUpdate=true;t.tM=tx;}
CQ.hooks.load.push(()=>{const W=CQ.W;W.gxGrass=[];if(W.gxT){let green=0;const c=W.gxT.tC.image.data;for(let i=3;i<c.length;i+=4)green+=c[i];green/=c.length/4*255;growMask();const q=gCount();if(GX.q!=='low'){const p=grassLayer(26,q[0]/9|0,pebG(),1,true,true);p.castShadow=false;W.gxPeb=p;W.scene.add(p);}if(green>.02){const A=grassLayer(30,q[0],GX.clump(5,.46,.034,.13,5,3),1,true),B=grassLayer(96,q[1],GX.clump(5,.5,.06,.24,9,2),1.45,false);W.gxGrass=[A,B];W.scene.add(A,B);}}
  if(W.gxGround)W.gxGround.material.userData.wat.value=W.waterU?1:0;
  /* cartoon outlines around the quest markers: keep, in the new colour space */
  W.scene.traverse(o=>{const m=o.material;if(m&&m.isShaderMaterial&&/gl_FragColor=vec4\(\.16,\.1,\.08,1\.\)/.test(m.fragmentShader)){m.fragmentShader='void main(){gl_FragColor=vec4(.03,.012,.008,1./gl_FragCoord.w);}';m.needsUpdate=true;}});
  W.gxSoft=2;syncSky(1);envUpdate(true);W.scene.environment=envRT.texture;life();warm=24;});

/* ---------- water ---------- */
const W_VS='uniform float uT,uStorm;attribute float dep;varying float vD;varying vec3 vW;void main(){vD=dep;vec4 w=modelMatrix*vec4(position,1.);if(uStorm>.01){float k=uStorm*smoothstep(.4,2.5,dep);w.y+=k*(sin(w.x*.31+w.z*.12+uT*1.25)*.3+sin(w.z*.37-w.x*.16-uT*1.05)*.24+sin((w.x+w.z)*.71+uT*1.9)*.1);}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const W_FS=SKYFN+`uniform sampler2D tW;uniform float uDeep,uFlow;uniform vec3 uS,uD,uCam;uniform vec2 uFogR;varying float vD;varying vec3 vW;
void main(){float nz=texture2D(tN,vW.xz*.09).g;if(vD<-.3)discard;vec3 V=uCam-vW;float d=length(V);V/=d;vec2 p=vW.xz;float fz=1./(1.+d*.028);
 vec2 fl=vec2(uFlow,uFlow*.25);vec3 a=texture2D(tW,p*.085+uT*(vec2(.012,.018)+fl)).xyz-.5,b=texture2D(tW,p*.21+uT*(vec2(-.021,.013)+fl*1.4)).xyz-.5,c=texture2D(tW,p.yx*.53+uT*(vec2(.03,-.024)+fl)).xyz-.5;
 vec2 s=(a.xy*1.1+b.xy*.7*fz+c.xy*.5*fz*fz)*(1.+uStorm*1.6);vec3 n=normalize(vec3(s.x*.42*(.35+.65*fz),1.,s.y*.42*(.35+.65*fz)));
 float fr=.025+.975*pow(1.-max(dot(n,V),0.),5.);fr=min(fr,.86);vec3 r=reflect(-V,n);r.y=abs(r.y)+.015;vec3 sk=skyBase(r);vec4 k=clouds(r);sk=mix(sk,k.rgb,k.a*.8);
 float dp=max(vD,0.);vec3 sh=gL(uS),de=gL(uD);float amb=mix(1.,.6,uNight);vec3 body=mix(sh*.75,de*.62,smoothstep(0.,uDeep,dp))*amb;
 float sss=pow(max(dot(V,-normalize(vec3(uSun.x,0.,uSun.z))),0.),3.)*.18;body+=sh*sss;
 float cs=texture2D(tW,p*.33+uT*.02).z*texture2D(tW,p*.29-uT*.017).z;float ca=smoothstep(.93,.80,cs);body+=gL(uSunC)*sh*ca*.55*smoothstep(1.6,.1,dp)*(1.-uNight);
 vec3 col=mix(body,sk,fr);float gli=pow(max(dot(r,uSun),0.),mix(900.,260.,1.-fz));col+=gL(uSunC)*gli*mix(9.,2.2,uNight)*(1.-uStorm);
 float edge=smoothstep(.17,.0,dp+(nz-.5)*.26+sin(uT*.9+p.x*.32+p.y*.21+nz*5.)*.07);float bub=texture2D(tN,p*.62+uT*.012).g*.6+texture2D(tN,p*1.7-uT*.02).g*.5;float foam=edge*smoothstep(.5,.78,bub+edge*.12);
 foam=max(foam,uStorm*smoothstep(.2,.42,a.x+b.x*.8)*.55*bub);col=mix(col,(gL(uSunC)*.75*(1.-uNight*.8)+gL(uHor)*.35),foam*.85);
 float f=clamp((d-uFogR.x*.8)/(uFogR.y*2.2-uFogR.x*.8),0.,1.);col=mix(col,gL(uFog),1.-pow(1.-f,1.35));
 float al=mix(.42,.96,smoothstep(0.,1.15,dp));al=max(al,max(foam,fr));al*=smoothstep(-.3,-.02,vD+(nz-.5)*.12);gl_FragColor=vec4(col,al);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`;
const wat0=CQ.water;CQ.water=function(o){wat0(o);const W=CQ.W,ch=CQ.chapters[CQ.st().chIdx];W.scene.children.forEach(m=>{if(m.material&&m.material.uniforms===W.waterU){Object.assign(W.waterU,U,{uFogR:U.uFogR,uFlow:{value:o&&o.lake?0:.012}});m.material.vertexShader=W_VS;m.material.fragmentShader=W_FS;m.material.needsUpdate=true;m.renderOrder=2;}});};

/* ---------- frame state ---------- */
function syncSky(k){const W=CQ.W,s=W.skyU;U.uTop.value.copy(s.top.value);U.uHor.value.copy(s.hor.value);U.uSun.value.copy(W.curSun);U.uSunC.value.copy(W.sun.color);U.uCloudC.value.copy(W.cloudMat.color);U.uFog.value.copy(W.scene.fog.color);U.uStar.value=W.stars.material.opacity;U.uFogR.value.set(W.scene.fog.near,W.scene.fog.far);lerpLook(k);U.uCov.value=lk.c;}
let shK=0,warm=0;const shR=new T.Vector3(),shU=new T.Vector3(),shT=new T.Vector3();
function sunShadow(){const W=CQ.W,s=W.sun,v=CQ.view(),d=cam.position.distanceTo(W.look||cam.position),want=d>38?74:d>20?46:d>12?32:25;if(want!==shK){shK=want;const c=s.shadow.camera;c.left=c.bottom=-want;c.right=c.top=want;c.near=1;c.far=300;c.updateProjectionMatrix();}
  /* aim the shadow map ahead of the camera and snap to its texels so edges do not crawl */
  const f=shT.copy(W.look||cam.position).sub(cam.position).setY(0);if(f.lengthSq()>1e-3)f.normalize();const c=W.look||cam.position,x=c.x+f.x*want*.45,z=c.z+f.z*want*.45,y=v.mode==='menu'?0:Math.max(-2,Math.min(30,c.y-1.5));
  shR.crossVectors(W.curSun,shU.set(0,1,0)).normalize();shU.crossVectors(shR,W.curSun).normalize();const tx=want*2/s.shadow.mapSize.x,p=new T.Vector3(x,y,z),a=Math.round(p.dot(shR)/tx)*tx-p.dot(shR),b=Math.round(p.dot(shU)/tx)*tx-p.dot(shU);p.addScaledVector(shR,a).addScaledVector(shU,b);
  s.target.position.copy(p);s.position.copy(p).addScaledVector(W.curSun,140);}
let life=()=>{},lifeTick=()=>{};GX.setLife=(a,b)=>{life=a;lifeTick=b;};
CQ.hooks.frame.push((dt,tt)=>{const W=CQ.W;U.uT.value=tt;syncSky(Math.min(1,dt*1.6));envUpdate(false);if(envRT)W.scene.environment=envRT.texture;U.uCm.value.copy(cam.position);
  /* centre the grass a little in front of the camera */
  const l=W.look||cam.position,dx=l.x-cam.position.x,dz=l.z-cam.position.z,n=Math.hypot(dx,dz)||1;U.uCm.value.x+=dx/n*11;U.uCm.value.z+=dz/n*11;
  const pl=W.player;if(pl)U.uPl.value.set(pl.x,0,pl.z,.75);sunShadow();lifeTick(dt,tt);if(W.gxSoft&&--W.gxSoft===0)softBeams(W.scene);});
function softBeams(sc){sc.traverse(o=>{const m=o.material;if(!m||!m.isMeshBasicMaterial||!m.transparent||m._soft)return;const sp=/Sphere/.test(o.geometry.type)&&m.color.getHSL({}).l>.7;if(!sp&&(m.blending!==T.AdditiveBlending||!/Cylinder|Cone/.test(o.geometry.type)))return;m._soft=1;if(sp)m.side=T.FrontSide;else m.side=T.DoubleSide;m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vBn,vBv;varying float vBy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBn=normalize(normalMatrix*normal);vBv=(modelViewMatrix*vec4(position,1.)).xyz;vBy=uv.y;');s.fragmentShader='varying vec3 vBn,vBv;varying float vBy;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(sp?'float bf=abs(dot(normalize(vBn),normalize(vBv)));diffuseColor.a*=bf*bf*bf*1.25;':'float bf=abs(dot(normalize(vBn.xz),normalize(vBv.xz)));diffuseColor.a*=bf*bf*bf*smoothstep(0.,.12,vBy)*smoothstep(1.,.35,vBy)*smoothstep(1.2,4.5,length(vBv))*.8;'));};m.customProgramCacheKey=()=>'gxbeam'+(sp?1:0);m.needsUpdate=true;});}

/* ---------- final image ---------- */
const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),qm=new T.Mesh(new T.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
const pass=(fs,u,d)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 vU;\n'+fs,uniforms:u,depthTest:false,depthWrite:false,blending:T.NoBlending,defines:d||{}});
const run=(m,rt)=>{qm.material=m;R3.setRenderTarget(rt);R3.render(qs,qc);};
const half=T.HalfFloatType,rtO={type:half,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false};
const mDown=pass(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0.);
 #define S(x,y) min(texture2D(t,vU+px*vec2(x,y)).rgb,vec3(24.))
 vec3 a=S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.);s=a*.125;s+=S(0.,0.)*.125;s+=(S(-2.,0.)+S(2.,0.)+S(0.,-2.)+S(0.,2.))*.0625;s+=(S(-2.,-2.)+S(2.,-2.)+S(-2.,2.)+S(2.,2.))*.03125;
 if(th>0.){float l=max(s.r,max(s.g,s.b));s*=smoothstep(th*.55,th*1.9,l);}gl_FragColor=vec4(s,1.);}`,{t:{value:null},px:{value:new T.Vector2()},th:{value:0}});
const mUp=pass(`uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){float w=(2.-abs(float(i)))*(2.-abs(float(j)))/16.;s+=texture2D(t,vU+px*vec2(i,j)).rgb*w;}gl_FragColor=vec4(texture2D(b,vU).rgb+s*k,1.);}`,{t:{value:null},b:{value:null},px:{value:new T.Vector2()},k:{value:1}});
const mAO=pass(`uniform sampler2D t;uniform vec2 px;uniform vec4 pj;float Z(vec2 u){return texture2D(t,u).a;}vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)*pj.xy*z,-z);}
 void main(){float z=Z(vU);if(z>75.){gl_FragColor=vec4(1.);return;}vec3 p=P(vU);vec3 r=P(vU+vec2(px.x,0.)),l=P(vU-vec2(px.x,0.)),u=P(vU+vec2(0.,px.y)),d=P(vU-vec2(0.,px.y));
 vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(p.z-d.z)?u-p:p-d;vec3 n=normalize(cross(dx,dy));
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,o=0.;float R=.55+z*.012,sr=min(R/(z*pj.y)*.5,.12);
 for(int i=0;i<N;i++){float f=(float(i)+.5)/float(N),q=a+float(i)*2.39996;vec2 of=vec2(cos(q)*px.x/px.y,sin(q))*sr*sqrt(f);vec3 v=P(vU+of)-p;float dd=length(v);o+=max(dot(n,v/max(dd,1e-3))-.12,0.)*smoothstep(R*2.4,R*.3,dd);}
 o=clamp(1.-o/float(N)*2.1,0.,1.);o=mix(o,1.,smoothstep(35.,75.,z));gl_FragColor=vec4(vec3(o),1.);}`,{t:{value:null},px:{value:new T.Vector2()},pj:{value:new T.Vector4()}},{N:GX.q==='high'?14:8});
const mAB=pass(`uniform sampler2D t,h;uniform vec2 px;void main(){float z=texture2D(h,vU).a,s=0.,w=0.;for(int i=-2;i<=2;i++)for(int j=-1;j<=1;j++){vec2 u=vU+px*vec2(i,j)*1.3;float k=1./(1.+abs(texture2D(h,u).a-z)*6./max(z*.06,.12));s+=texture2D(t,u).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`,{t:{value:null},h:{value:null},px:{value:new T.Vector2()}});
const mSh=pass(`uniform sampler2D t;uniform vec2 sp;uniform float asp;void main(){vec2 d=(sp-vU)/24.;vec2 u=vU+d*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float s=0.,k=1.;for(int i=0;i<24;i++){vec4 c=texture2D(t,u);float l=length((u-sp)*vec2(asp,1.));s+=step(300.,c.a)*k*smoothstep(.55,0.,l)*min(dot(c.rgb,vec3(.33)),3.);k*=.955;u+=d;}gl_FragColor=vec4(vec3(s/24.),1.);}`,{t:{value:null},sp:{value:new T.Vector2()},asp:{value:1}});
const mFin=pass(GX.TONE+`uniform sampler2D t,b,ao,sh,bl;uniform float uE,uB,uAo,uSh,uSat,uCon,uDof,uFoc,uTm,uVig;uniform vec3 uW,uSc;
 void main(){vec4 s=texture2D(t,vU);vec3 c=s.rgb;float z=s.a;
 #ifdef DOF
 if(uDof>.001){float k=clamp((abs(z-uFoc)/max(z,.5)-.35)*1.5,0.,1.)*uDof;if(z>300.)k*=.55;c=mix(c,texture2D(bl,vU).rgb,k);}
 #endif
 c*=mix(1.,texture2D(ao,vU).r,uAo);c+=texture2D(b,vU).rgb*uB;c+=uSc*texture2D(sh,vU).r*uSh;
 c*=uE*uW;float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,uSat),0.);c=gxTone(c);vec2 q=vU-.5;c*=1.-uVig*smoothstep(.32,.85,length(q*vec2(1.05,.95)));
 c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),uCon-1.);float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+uTm*5.7,vec2(.06711056,.00583715))));gl_FragColor=vec4(c+(g-.5)/170.,1.);}`,
 {t:{value:null},b:{value:null},ao:{value:null},sh:{value:null},bl:{value:null},uE:{value:1},uB:{value:.06},uAo:{value:0},uSh:{value:0},uSat:{value:1},uCon:{value:1.05},uDof:{value:0},uFoc:{value:10},uTm:{value:0},uVig:{value:.26},uW:{value:new T.Vector3(1,1,1)},uSc:{value:C('#fff')}},GX.q==='high'?{DOF:''}:{});
const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);white.needsUpdate=true;const black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1,T.RGBAFormat);black.needsUpdate=true;
let B=null,rs=1,hdr=GX.q!=='low';
gl.getExtension('EXT_color_buffer_float');gl.getExtension('EXT_color_buffer_half_float');
function buffers(){const v=R3.getDrawingBufferSize(new T.Vector2()),w=Math.max(2,Math.round(v.x*rs)),h=Math.max(2,Math.round(v.y*rs));if(B&&B.w===w&&B.h===h)return B;if(B)B.all.forEach(r=>r.dispose());B={w,h,all:[]};const mk=(a,b)=>{const r=new T.WebGLRenderTarget(Math.max(2,a|0),Math.max(2,b|0),rtO);B.all.push(r);return r;};
  B.sc=new T.WebGLMultisampleRenderTarget(w,h,Object.assign({},rtO,{depthBuffer:true}));B.sc.samples=GX.q==='high'?4:2;B.all.push(B.sc);B.d=[];B.u=[];for(let i=1;i<=5;i++){B.d.push(mk(w>>i,h>>i));if(i<5)B.u.push(mk(w>>i,h>>i));}B.a1=mk(w>>1,h>>1);B.a2=mk(w>>1,h>>1);B.s1=mk(w>>2,h>>2);B.bl=mk(w>>1,h>>1);
  if(!B.ok){R3.setRenderTarget(B.sc);R3.clear();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){hdr=false;}R3.setRenderTarget(null);B.ok=1;}return B;}
const pv=new T.Vector3();let dof=0;
CQ.render=function(sc,cm){const W=CQ.W,sun=W.sun,hem=W.hemi,si=sun.intensity,hi=hem.intensity,sc0=sun.color.clone(),hc0=hem.color.clone(),hg=hem.groundColor.clone();const lin=c=>{c.r=Math.pow(c.r,2.2);c.g=Math.pow(c.g,2.2);c.b=Math.pow(c.b,2.2);};
  sun.intensity=lk.s;hem.intensity=lk.h;lin(sun.color);lin(hem.color);lin(hem.groundColor);GX.envI=lk.e;if(!(Math.abs(W.gxEnv-lk.e)<.012)){W.gxEnv=lk.e;sc.traverse(o=>{const m=o.material;if(m&&m.isMeshStandardMaterial)m.envMapIntensity=lk.e*(m.userData.env||1);});}
  const v=CQ.view();
  if(!hdr){R3.toneMapping=T.CustomToneMapping;R3.toneMappingExposure=lk.x;R3.outputEncoding=T.sRGBEncoding;R3.setRenderTarget(null);R3.render(sc,cm);}
  else{const b=buffers();R3.toneMapping=T.NoToneMapping;R3.outputEncoding=T.LinearEncoding;R3.setRenderTarget(b.sc);R3.render(sc,cm);const t=b.sc.texture,ac=R3.autoClear;R3.autoClear=false;const hi=GX.q==='high';
    const dn=(src,w,h,dst,th)=>{mDown.uniforms.t.value=src;mDown.uniforms.px.value.set(1/w,1/h);mDown.uniforms.th.value=th;run(mDown,dst);};
    const cz=v.cine&&v.mode==='story'?1:0;dof+=(cz*.85-dof)*.05;
    if(hi&&dof>.01)dn(t,b.w,b.h,b.bl,0);dn(t,b.w,b.h,b.d[0],1.15);for(let i=1;i<5;i++)dn(b.d[i-1].texture,b.d[i-1].width,b.d[i-1].height,b.d[i],0);
    let p=b.d[4];for(let i=3;i>=0;i--){mUp.uniforms.t.value=p.texture;mUp.uniforms.px.value.set(1/p.width,1/p.height);mUp.uniforms.b.value=b.d[i].texture;mUp.uniforms.k.value=1;run(mUp,b.u[i]);p=b.u[i];}
    const F=mFin.uniforms;F.b.value=b.u[0].texture;
    if(GX.ao!==false){mAO.uniforms.t.value=t;mAO.uniforms.px.value.set(2/b.w,2/b.h);const ty=Math.tan(cm.fov*Math.PI/360);mAO.uniforms.pj.value.set(ty*cm.aspect,ty,0,0);run(mAO,b.a1);mAB.uniforms.t.value=b.a1.texture;mAB.uniforms.h.value=t;mAB.uniforms.px.value.set(2/b.w,2/b.h);run(mAB,b.a2);F.ao.value=b.a2.texture;F.uAo.value=.85;}else{F.ao.value=white;F.uAo.value=0;}
    pv.copy(W.curSun).multiplyScalar(500).add(cm.position).project(cm);const fw=pv.z<1&&Math.abs(pv.x)<1.5&&Math.abs(pv.y)<1.6;if(fw&&lk.g>.15){mSh.uniforms.t.value=t;mSh.uniforms.sp.value.set(pv.x*.5+.5,pv.y*.5+.5);mSh.uniforms.asp.value=cm.aspect;run(mSh,b.s1);F.sh.value=b.s1.texture;F.uSh.value=lk.g*.5*sm(1.6,.9,Math.max(Math.abs(pv.x),Math.abs(pv.y)));F.uSc.value.copy(sun.color);}else{F.sh.value=black;F.uSh.value=0;}
    F.t.value=t;F.bl.value=b.bl.texture;F.uE.value=lk.x*(GX.expo||1);F.uB.value=lk.b;F.uSat.value=lk.sa;F.uCon.value=lk.co;F.uW.value.set(lk.w[0],lk.w[1],lk.w[2]);F.uDof.value=hi?dof:0;F.uFoc.value=v.cine?cm.position.distanceTo(W.look):8;F.uTm.value=(U.uT.value*60)%64|0;run(mFin,null);R3.autoClear=ac;}
  sun.intensity=si;hem.intensity=hi;sun.color.copy(sc0);hem.color.copy(hc0);hem.groundColor.copy(hg);if(warm>0)warm--;pace();};

/* ---------- automatic quality: measure real frame time, step down until it runs smoothly ---------- */
let t0=0,acc=0,cnt=0,step=0;const base=R3.getPixelRatio();
const STEPS=[()=>{rs=.85;},()=>{GX.ao=false;},()=>{rs=.7;},()=>grassCut(.55),()=>{rs=.58;},()=>grassCut(.3),()=>{R3.shadowMap.autoUpdate=true;hdr=false;R3.setPixelRatio(Math.min(base,1));}];
function grassCut(k){GX.gCut=k;(CQ.W.gxGrass||[]).forEach(g=>{g.geometry.instanceCount=Math.round(g.geometry.attributes.aO.count*k);});}
function pace(){const n=performance.now(),d=n-t0;t0=n;if(warm>0||d>400||d<=0||document.hidden)return;acc+=d;if(++cnt<75)return;const m=acc/cnt;acc=0;cnt=0;if(GX.pref!=='auto'&&GX.pref!=='high'||step>=STEPS.length||GX.lock)return;if(GX.pref==='high'&&step>=1)return;if(m>(GX.pref==='high'?60:27))STEPS[step++]();}
/* Settings panel: graphics level */
(function(){const st=document.getElementById('set');if(!st)return;const ref=st.querySelectorAll('.seg')[0],d=document.createElement('div');d.innerHTML='<div class="sub" style="margin:14px 0 6px">Đồ họa</div><div class="seg" id="gfxSeg" role="group" aria-label="Mức đồ họa">'+[['auto','Tự động'],['high','Cao'],['mid','Vừa'],['low','Nhẹ']].map(b=>'<button data-g="'+b[0]+'" aria-pressed="'+(GX.pref===b[0])+'">'+b[1]+'</button>').join('')+'</div><p class="sub" style="margin:6px 0 0">Nếu máy chạy chậm hoặc nóng, chọn Vừa hay Nhẹ. Khi đổi mức, trang tải lại và chương đang chơi bắt đầu lại từ đầu.</p>';
  ref.after(d);d.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.g===GX.pref)return;try{localStorage.setItem('cq-gfx',b.dataset.g);}catch(e){}location.reload();});})();
GX.info=()=>({q:GX.q,step,rs,hdr,calls:R3.info.render.calls,tris:R3.info.render.triangles});
CQ.hooks.load.push(()=>{if(GX.gCut)grassCut(GX.gCut);CQ.W.gxEnv=NaN;});
R3.shadowMap.type=GX.q==='high'?T.PCFSoftShadowMap:T.PCFShadowMap;R3.info.autoReset=true;
})();
