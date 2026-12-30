// Dhismayaasha 3D. Hal shaqo goob kasta; cabbirku waa mitir ku dhowaad.
// Walxaha (dhagax, leben, marmar...) waxay ku shaqeeyaan texture-yo iyo normal map ku jira galka t/.
var DHIS=(()=>{
const T=THREE,PI=Math.PI;let g,rnd,FR='#e9e0cd';
const seed=n=>()=>((n=Math.imul(n^n>>>15,n|1))^(n+=Math.imul(n^n>>>7,n|61))^n>>>14)>>>0;
const lin=c=>new T.Color(c),mgr=new T.LoadingManager(),ld_=new T.TextureLoader(mgr),TX={};let busy=0;mgr.onStart=()=>busy=1;mgr.onLoad=()=>busy=0;
const img=(f,srgb)=>TX[f]=TX[f]||(()=>{const t=ld_.load('t/'+f);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t})();
const U={uM:{value:1},uDust:{value:lin('#c9b08a')},uT:{value:0},uSun:{value:new T.Vector3(0,1,0)},tZ:{value:null},uG:{value:99},uH:{value:40},uE:{value:lin('#b6ff3c')},uE2:{value:lin('#38b6ff')}};
// soo bixidda dhismaha: hoos ilaa kor, iftiin lime iyo buluug ah
const RV={d:'uniform float uG,uH;uniform vec3 uE,uE2;float rf;',a:'rf=9.;if(uG<50.){rf=uG*uH*2.35-(max(WP.y,0.)+length(WP.xz)*.32)+(texture2D(tZ,WP.xz*.03+WP.y*.05).r-.5)*uH*.22;if(rf<0.)discard;}',e:'if(uG<50.){float w=uH*.16,q=smoothstep(w,0.,rf),ln=step(.86,fract(WP.y*1.6))+step(.9,fract((WP.x+WP.z)*.8));totalEmissiveRadiance+=mix(uE2,uE,smoothstep(w*.55,0.,rf))*q*(.75+1.3*ln+1.9*smoothstep(w*.12,0.,rf));}'};
const rise=m=>{if(m.userData.a||m.userData.rv)return;m.userData.rv=1;const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o&&o.call(m,s,r);Object.assign(s.uniforms,U);s.vertexShader='varying vec3 WP;uniform float uM;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nWP=(modelMatrix*q).xyz*uM;}');s.fragmentShader='varying vec3 WP;uniform sampler2D tZ;'+RV.d+'\n'+s.fragmentShader.replace('#include <map_fragment>',RV.a+'\n#include <map_fragment>').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+RV.e)};m.customProgramCacheKey=()=>'rv'+(m.name||'')};
// walax: [tiro/mitir, xoogga normal, qallafsanaan]
const KIND={dhagax:[1/4,1,.88],leben:[1/2.6,1,.9],shacaab:[1/3,1.2,.92],malaas:[1/4,.9,.86],marmar:[1/4,.6,.34],dhoobo:[1/4.5,1.1,.96],ciid:[1/7,.8,.97],sagxad:[1/5,1,.78],saqaf:[1/3.2,1,.8],rasaas:[1/6,1,.5],alwaax:[1/2.4,1,.72],cows:[1/6,1.2,.97],buur:[1/34,1.6,.97],biyo:[1/16,.35,.06],dahab:[1/5,.35,.27]};
const cache={};
function mk(kind,c,o={}){
 const k=kind+c+JSON.stringify(o);if(cache[k])return cache[k];
 const{curved,stripe,sw=1,rep=1,wet,...p}=o,K=KIND[kind],w=kind=='biyo',au=kind=='dahab',m=new T.MeshStandardMaterial(Object.assign({color:lin(c),roughness:K[2],metalness:au?1:0},p));m.userData={a:[kind,c,o]};
 const tA=w||au?null:img(kind+'.jpg',true),tN=img((w?'biyo':au?'rasaas':kind)+'_n.jpg'),roof=kind=='saqaf',def=[curved&&'CURVED',roof&&'ROOF',tA&&'ALB',stripe&&'STRIPE',w&&'WATER',(kind=='ciid'||kind=='cows'||kind=='buur'||w||au)&&'CLEAN'].filter(Boolean);U.tZ.value=U.tZ.value||img('buuq.jpg');
 m.customProgramCacheKey=()=>def.join();
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{tA:{value:tA},tN:{value:tN},uK:{value:new T.Vector2(K[0]*rep,K[1])},uS:{value:lin(stripe||'#fff')},uW:{value:sw}});const D=def.map(d=>'#define R_'+d+'\n').join('');
  s.vertexShader=D+'varying vec3 vWP,vWN;varying vec2 vMU;uniform float uM;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   {vec4 q=vec4(transformed,1.);vec3 n=objectNormal;
   #ifdef USE_INSTANCING
    q=instanceMatrix*q;mat3 im=mat3(instanceMatrix);n/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));n=im*n;
   #endif
   vWP=(modelMatrix*q).xyz*uM;mat3 mm=mat3(modelMatrix);n/=vec3(dot(mm[0],mm[0]),dot(mm[1],mm[1]),dot(mm[2],mm[2]));vWN=normalize(mm*n);vMU=uv;}`);
  s.fragmentShader=D+'varying vec3 vWP,vWN;varying vec2 vMU;uniform sampler2D tA,tN,tZ;uniform vec2 uK;uniform vec3 uDust,uS;uniform float uW,uT;vec3 rT,rB,rN;vec2 rU;float rL;\n#define WP vWP\n'+RV.d+'\n'+s.fragmentShader.replace('#include <map_fragment>',RV.a+`
   rN=normalize(vWN)*(gl_FrontFacing?1.:-1.);
   #ifdef R_CURVED
    rT=cross(vec3(0,1,0),rN);rT=length(rT)<.02?vec3(1,0,0):normalize(rT);rB=normalize(cross(rN,rT));rU=vMU;
   #else
    if(abs(rN.y)>.93){rT=vec3(1,0,0);rB=vec3(0,0,-1);rU=vec2(vWP.x,-vWP.z);}
    else{rT=normalize(cross(vec3(0,1,0),rN));rB=normalize(cross(rN,rT));rU=vec2(dot(vWP,rT),abs(rN.y)<.2?vWP.y:dot(vWP,rB));}
   #endif
   vec3 z1=texture2D(tZ,rU*.021+.37).rgb,z2=texture2D(tZ,rU*.13).rgb;float up=max(rN.y,0.),ve=1.-abs(rN.y);rL=.8;
   #ifdef R_WATER
    rU+=vec2(uT*.35,uT*.22);
   #endif
   vec3 rc=vec3(1.);
   #ifdef R_ALB
    rc=texture2D(tA,rU*uK.x).rgb;
    #ifdef R_CLEAN
     rc=mix(rc,texture2D(tA,rU.yx*uK.x*.27+.4).rgb,.5);
    #endif
    rL=dot(rc,vec3(.33));
   #endif
   #ifdef R_STRIPE
    diffuseColor.rgb=mix(diffuseColor.rgb,uS,step(.5,fract(vWP.y/uW)));
   #endif
   diffuseColor.rgb*=rc*(.62+.76*z1.r);
   #ifndef R_CLEAN
    float st=texture2D(tZ,vec2(rU.x*.09,rU.y*.011)).g;diffuseColor.rgb*=1.-ve*.2*smoothstep(.52,.74,st)*(.4+z2.b);
    float gr=smoothstep(.4+3.2*z2.r,0.,vWP.y)*ve;diffuseColor.rgb=mix(diffuseColor.rgb,uDust*(.35+.4*z1.g),gr*.3+up*up*.1*z2.g);
   #endif`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+RV.e).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.18-.3*rL+.35*(z2.g-.5)),.04,1.);').replace('#include <normal_fragment_maps>',`
   {vec3 nt=texture2D(tN,rU*uK.x).xyz*2.-1.;
   #ifdef R_WATER
    nt+=texture2D(tN,rU.yx*uK.x*2.7-uT*.03).xyz*2.-1.;
   #endif
   nt.xy*=uK.y;normal=normalize((viewMatrix*vec4(normalize(rT*nt.x+rB*nt.y+rN*max(nt.z,.05)),0.)).xyz);}`)};
 return cache[k]=m}
const vary=(m,e)=>m.userData.a?mk(m.userData.a[0],m.userData.a[1],{...m.userData.a[2],...e}):Object.assign(m.clone(),e);
const mat=(c,o={})=>{const{k='malaas',...r}=o;return mk(k,c,r)};
const gold=()=>mk('dahab','#e0a540',{});
// daaqadaha: shabag qoran; habeenkii nal ayaa ka soo baxa
const lat_=(()=>{const mkc=f=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');f(x);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.5,1.5);t.anisotropy=8;return t};
 const dr=(x,a,b)=>{x.fillStyle=a;x.fillRect(0,0,256,256);x.strokeStyle=b;x.lineWidth=17;for(let i=-1;i<4;i++)for(const s of[1,-1]){x.beginPath();x.moveTo(i*128-(s<0?-128:0),0);x.lineTo(i*128+(s<0?0:0)+s*0+(s>0?256:-128),256);x.stroke()}x.lineWidth=13;for(let i=0;i<3;i++){x.beginPath();x.moveTo(i*128,0);x.lineTo(i*128,256);x.moveTo(0,i*128);x.lineTo(256,i*128);x.stroke()}x.fillStyle=b;for(const[p,q]of[[0,0],[128,0],[0,128],[128,128],[256,0],[0,256],[256,256],[128,256],[256,128]]){x.beginPath();x.arc(p,q,22,0,7);x.fill()}};
 const a=mkc(x=>dr(x,'#0b1216','#8f8069'));a.colorSpace=T.SRGBColorSpace;return[a,mkc(x=>dr(x,'#fff','#000'))]})();
const lit=new T.MeshStandardMaterial({map:lat_[0],emissiveMap:lat_[1],emissive:lin('#ffa040'),emissiveIntensity:0,roughness:.5,side:2});
// --- naqshado la sawiray (dhoobo dhalaalaysa, kiswo, mosaayig)
const tx={};
function tex(kind,cols,rx=1,ry=1,o={}){
 if(kind=='brick')return mk(o.k||'dhagax',cols[0],o.side?{side:o.side}:{});if(kind=='slab')return mk(o.k||(o.roughness?'marmar':'sagxad'),cols[0],{});if(kind=='mud')return mk('dhoobo',cols[0],{});if(kind=='garden'&&!o.mos)return mk('cows',cols[0],{});if(kind=='stripe')return mk(o.k||'dhagax',cols[0],{stripe:cols[1],sw:o.sw||1.1});
 const k=[kind,cols,rx,ry].join('|')+JSON.stringify(o);if(cache[k])return cache[k];const{mos,...p}=o,ck=kind+cols;let cv=tx[ck];
 if(!cv){const c=document.createElement('canvas'),S=c.width=c.height=1024,x=c.getContext('2d'),r=seed(11),[a,b,c1,d]=cols,F=()=>(r()%1000)/1000;x.scale(4,4);
  const star=(cx,cy,q,f,n=8)=>{x.fillStyle=f;x.beginPath();for(let i=0;i<n*2;i++){const t=i*PI/n+PI/(2*n)*0,R=i%2?q*.72:q*1.2;x[i?'lineTo':'moveTo'](cx+Math.cos(t)*R,cy+Math.sin(t)*R)}x.closePath();x.fill()};const lines=(w,cc,s=64)=>{x.strokeStyle=cc;x.lineWidth=w;for(let i=-4;i<5;i++){x.beginPath();x.moveTo(i*s,0);x.lineTo(i*s+256,256);x.moveTo(i*s+256,0);x.lineTo(i*s,256);x.stroke()}};
  x.fillStyle=a;x.fillRect(0,0,256,256);
  if(kind=='star'){for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const p=i*64,q=j*64;if((i+j)%2){star(p,q,22,b);star(p,q,14,c1);star(p,q,8,b)}else{star(p,q,15,c1);star(p,q,7,a)}}lines(1.6,c1);x.strokeStyle=c1;x.lineWidth=1.2;for(let i=0;i<=4;i++){x.strokeRect(i*64-32,-8,64,280);x.strokeRect(-8,i*64-32,280,64)}}
  if(kind=='iznik'){x.fillStyle=b;x.fillRect(6,20,244,216);lines(3.4,c1);lines(1.1,a);for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const p=i*64,q=j*64;if(q<24||q>232)continue;star(p,q,17,a);star(p,q,12,c1);star(p,q,6.5,(i+j)%2?d:b);star(p+32,q+32,8,a);star(p+32,q+32,4.5,(i+j)%2?b:d)}for(const y of[0,238]){x.fillStyle=a;x.fillRect(0,y,256,18);for(let i=0;i<16;i++){star(i*16+8,y+9,5,i%2?b:c1);}}}
  if(kind=='girih'){lines(8,b);lines(2.2,d);for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){star(i*64,j*64,15,b);star(i*64,j*64,10,(i+j)%2?c1:d);star(i*64,j*64,5,b);star(i*64+32,j*64+32,11,c1);star(i*64+32,j*64+32,5,d)}x.globalAlpha=.25;x.strokeStyle='#5b4228';x.lineWidth=.6;for(let j=0;j<32;j++){x.beginPath();x.moveTo(0,j*8);x.lineTo(256,j*8);x.stroke()}x.globalAlpha=1}
  if(kind=='garden'){for(let i=0;i<9000;i++){const t=F()*256,u=F()*256,n=Math.sin(t*.09)+Math.sin(u*.07+t*.03)+Math.sin((t+u)*.05);x.fillStyle=n>.7?b:n>0?c1:n>-.9?a:d;x.fillRect(t,u,2.6,2.6)}for(let i=0;i<7;i++){const p=18+i*37;x.fillStyle='#2b4a2a';x.fillRect(p-1.5,120,3,96);for(let k=0;k<70;k++){x.fillStyle=k%3?b:c1;x.fillRect(p-17+F()*34,60+F()*76,4,4)}}}
  if(kind=='kiswa'){x.strokeStyle='#1c1c20';x.lineWidth=1.4;for(let i=0;i<64;i++){x.beginPath();x.moveTo(0,i*4);x.lineTo(256,i*4);x.stroke()}lines(1.6,'#24242a',32);x.fillStyle='#17130c';x.fillRect(0,62,256,42);x.fillStyle=b;for(const y of[60,64.5,101,105])x.fillRect(0,y,256,1.7);for(let i=0;i<8;i++){const p=16+i*32;x.strokeStyle=b;x.lineWidth=1.6;x.beginPath();x.ellipse(p,83,13,13,0,0,7);x.stroke();star(p,83,8,b);star(p,83,4.5,'#17130c');for(let k=0;k<5;k++){x.beginPath();x.arc(p+16,72+k*5.5,3.2,k%2?0:PI,k%2?PI:2*PI);x.stroke()}}for(let i=0;i<4;i++){star(32+i*64,121,8,b);star(32+i*64,121,4.5,'#111114')}}
  // dhalaal iyo da' : dhibco yaryar oo midabku isku beddelo
  x.setTransform(1,0,0,1,0,0);for(let i=0;i<5200;i++){x.globalAlpha=.05+F()*.07;x.fillStyle=F()>.5?'#000':'#fff';const w=3+F()*26;x.fillRect(F()*S,F()*S,w,3+F()*18)}x.globalAlpha=1;cv=tx[ck]=c}
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;
 return cache[k]=new T.MeshStandardMaterial(Object.assign({map:t,bumpMap:t,bumpScale:.6,roughness:kind=='kiswa'?.96:.3,envMapIntensity:kind=='kiswa'?.5:1},p));
}
// --- qaybaha aasaasiga ah
// foomamka wareegsan waxay helaan UV mitir ah; kuwa geeso leh waxay helaan normal fidsan
function prep(G,m){const ty=G.type,q=G.parameters||{},r=!!m.userData.a;if(ty=='CylinderGeometry'||ty=='ConeGeometry'){const n=q.radialSegments;if(n<=12&&!G.userData.fl){const F=G.index?G.toNonIndexed():G;F.computeVertexNormals();F.userData.fl=1;F.type='flat';G.userData.f=F}if(G.userData.f)return[G.userData.f,m];if(r&&!G.userData.uv){const R=Math.max(q.radiusTop??0,q.radiusBottom??q.radius??1),a=G.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*2*PI*R,a.getY(i)*q.height);G.userData.uv=1}return[G,r?vary(m,{curved:1}):m]}
 if(ty=='LatheGeometry'){if(r&&!G.userData.uv){const P=q.points,L=[0];let R=0;P.forEach((p,i)=>{R=Math.max(R,p.x);if(i)L[i]=L[i-1]+p.distanceTo(P[i-1])});const a=G.attributes.uv,n=P.length;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*2*PI*R,L[Math.round(a.getY(i)*(n-1))]);G.userData.uv=1}return[G,r?vary(m,{curved:1}):m]}
 if(ty=='SphereGeometry'&&r)return[G,vary(m,{curved:1,rep:3})];return[G,m]}
const put=(geo,m,x=0,y=0,z=0,ry=0)=>{[geo,m]=prep(geo,m);const e=new T.Mesh(geo,m);e.position.set(x,y,z);e.rotation.y=ry;e.castShadow=e.receiveShadow=true;g.add(e);return e};
const ub=new T.BoxGeometry(1,1,1).translate(0,.5,0);
const box=(w,h,d,x,y,z,m,ry)=>{const e=put(ub,m,x,y,z,ry);e.scale.set(w,h,d);return e};
const cyl=(rt,rb,h,x,y,z,m,s=24,ry=0)=>put(new T.CylinderGeometry(rt,rb,h,s==4||s==8?s:Math.max(s,s<13?s:40)).translate(0,h/2,0),m,x,y,z,ry);
const grp=(x,z,ry,f)=>{const o=g;g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;o.add(g);f();const r=g;g=o;return r};
const dm=new T.Object3D();
const inst=(geo,m,l,sh=true,cols)=>{if(!l.length)return;[geo,m]=prep(geo,m);const e=new T.InstancedMesh(geo,m,l.length);l.forEach((a,i)=>{dm.position.set(a[0],a[1],a[2]);dm.rotation.set(a[7]||0,a[3]||0,a[8]||0,'YXZ');dm.scale.set(a[4]??1,a[5]??a[4]??1,a[6]??a[4]??1);dm.updateMatrix();e.setMatrixAt(i,dm.matrix);if(cols)e.setColorAt(i,cols[i%cols.length])});e.castShadow=e.receiveShadow=sh;e.frustumCulled=false;g.add(e);return e};
const PROF={hemi:t=>[Math.cos(t*PI/2),Math.sin(t*PI/2)],pt:t=>[Math.pow(1-t*t,.72),t]};
const ONION=new T.SplineCurve([[.84,0],[1,.17],[1.05,.36],[.93,.6],[.65,.83],[.32,1],[.1,1.13],[0,1.24]].map(p=>new T.Vector2(...p)));
function domeG(r,h,kind='hemi',seg=32,ribs=0){const p=[],n=30;for(let i=0;i<=n;i++){const t=i/n;if(kind=='onion'){const v=ONION.getPoint(t);p.push(new T.Vector2(Math.max(0,v.x*r),v.y*h))}else{const v=PROF[kind](t);p.push(new T.Vector2(v[0]*r,v[1]*h))}}
 const G=new T.LatheGeometry(p,ribs?ribs*8:Math.max(seg,r>3?56:28));if(ribs){const a=G.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),k=1+.07*Math.abs(Math.sin(Math.atan2(z,x)*ribs/2));a.setX(i,x*k);a.setZ(i,z*k)}G.computeVertexNormals()}return G}
const dome=(r,h,x,y,z,m,kind,seg,ribs)=>put(domeG(r,h,kind,seg,ribs),vary(m,{side:2}),x,y,z);
const fin=(x,y,z,h,m=gold())=>{put(new T.CylinderGeometry(h*.012,h*.045,h,14).translate(0,h/2,0),m,x,y-h*.05,z);for(const[a,b]of[[.12,.11],[.36,.075],[.54,.05]])put(new T.SphereGeometry(h*b,16,12),m,x,y+h*a,z);const c=put(new T.TorusGeometry(h*.12,h*.022,8,24,PI*1.55),m,x,y+h*1.05,z);c.rotation.z=PI*.72};
// derbi qaansooyin leh: a=[x,ballac,dherer,nooc,y0]
function arch(s,x,w,h,k){const r=w/2,L=x-r,R=x+r;
 if(k=='round'){const c=h-r;s.lineTo(L,c);s.absarc(x,c,r,PI,0,true);s.lineTo(R,0)}
 else if(k=='horse'){const q=r*1.12,c=h-q,a=.42;s.lineTo(L,c-q*Math.sin(a));s.absarc(x,c,q,PI+a,-a,true);s.lineTo(R,0)}
 else{const c=h-w*.62;s.lineTo(L,c);s.bezierCurveTo(L,c+w*.34,x-r*.45,h-w*.1,x,h);s.bezierCurveTo(x+r*.45,h-w*.1,R,c+w*.34,R,c);s.lineTo(R,0)}}
// qaab-dhismeedka hareeraha qaansada (archivolt)
function trimG(w,h,k,t,d){const i=new T.Shape();i.moveTo(-w/2,0);arch(i,0,w,h,k);const q=i.getPoints(12),S=new T.Shape();S.moveTo(-w/2-t,0);arch(S,0,w+2*t,h+t*1.15,k);S.lineTo(w/2,0);for(const p of q.slice(0,-1).reverse())S.lineTo(p.x,p.y);S.closePath();return new T.ExtrudeGeometry(S,{depth:d,bevelEnabled:false,curveSegments:12}).translate(0,0,-d/2)}
function wallG(W,H,D,arches,top){const s=new T.Shape();s.moveTo(-W/2,0);for(const[x,w,h,k]of arches){s.lineTo(x-w/2,0);arch(s,x,w,h,k)}s.lineTo(W/2,0);if(top)top(s);else{s.lineTo(W/2,H);s.lineTo(-W/2,H)}s.closePath();return new T.ExtrudeGeometry(s,{depth:D,bevelEnabled:false,curveSegments:14}).translate(0,0,-D/2)}
const wall=(W,H,D,a,x,y,z,m,ry=0,top)=>{const e=put(wallG(W,H,D,a,top),m,x,y,z,ry);if(a.length&&!top){const tm=m.userData.a?m:mat('#e6dcc6',{k:'dhagax'}),A=a[0],same=a.every(b=>b[1]==A[1]&&b[2]==A[2]);const t=Math.min(.34,A[1]*.09),c=Math.cos(ry),q=Math.sin(ry);if(same)inst(trimG(A[1],A[2],A[3],t,D+t*.7),tm,a.map(b=>[x+c*b[0],y,z-q*b[0],ry]));inst(ub,tm,[[x,y+H,z,ry,W+t,t*.9,D+t*1.6],[x,y+H-t*2.6,z,ry,W+t*.4,t*.5,D+t*.8]])}return e};
const row=(n,bay,w,h,k)=>Array.from({length:n},(_,i)=>[(i-(n-1)/2)*bay,w,h,k]);
const winG=(w,h,k='pt')=>{const s=new T.Shape();s.moveTo(-w/2,0);arch(s,0,w,h,k);return new T.ShapeGeometry(s,12)};
const wins=(w,h,l,k='pt',m=lit,fr=FR)=>{inst(winG(w,h,k),m,l,false);if(fr){const t=Math.max(.09,w*.09),q=mat(fr,{k:'dhagax'});inst(trimG(w,h,k,t,t*2.4),q,l);inst(ub,q,l.map(a=>[a[0],a[1]-t*1.2,a[2],a[3],w+t*4,t*1.2,t*3.6]))}};
const gable=(W,H,D,x,y,z,m,ry=0)=>{const s=new T.Shape([[-D/2,0],[D/2,0],[0,H]].map(p=>new T.Vector2(...p)));return put(new T.ExtrudeGeometry(s,{depth:W,bevelEnabled:false}).translate(0,0,-W/2),m,x,y,z,ry+PI/2)};
const hip=(W,H,D,x,y,z,m)=>{const G=new T.ConeGeometry(.7071,1,4).rotateY(PI/4).translate(0,.5,0),e=put(G,m,x,y,z);e.scale.set(W,H,D);return e};
// munaarad dabaqyo ah: [r hoose, r sare, dherer, geeso, midab]; balakoonnada waxaa la saaraa tiirar iyo moxog
const tower=(x,z,y,l)=>{let pr=99;for(const[a,b,h,s,m]of l){const S=s>8&&s<41?32:s,ry=s==4?PI/4:s==8?PI/8:0;cyl(b,a,h,x,y,z,m,S,ry);const R=Math.max(a,b);if(h<=1.6&&R>pr+.25){const q=m.userData.a?m:mat('#e6dcc6',{k:'dhagax'});if(s!=4){const n=Math.max(12,Math.round(2*PI*R/.62));inst(new T.BoxGeometry(.2,.62,.62),q,ring(n,(pr+R)/2,t=>[x+Math.sin(t)*(pr+R)/2,y-.3,z+Math.cos(t)*(pr+R)/2,t]));inst(new T.BoxGeometry(.09,.8,.09),q,ring(n,R-.12,t=>[x+Math.sin(t)*(R-.12),y+h+.4,z+Math.cos(t)*(R-.12),t]));put(new T.TorusGeometry(R-.12,.075,6,40).rotateX(PI/2),q,x,y+h+.82,z)}else{const e=R*.7071-.12;for(const[u,v,w,d]of[[0,e,2*e,.1],[0,-e,2*e,.1],[e,0,.1,2*e],[-e,0,.1,2*e]]){box(w,.12,d,x+u,y+h+.78,z+v,q)}inst(new T.BoxGeometry(.1,.8,.1),q,[...line(-e,-e,e,-e,0,.6,[1]),...line(-e,e,e,e,0,.6,[1]),...line(-e,-e,-e,e,0,.6,[1]),...line(e,-e,e,e,0,.6,[1])].map(v=>[x+v[0],y+h+.4,z+v[2]]))}}pr=b;y+=h}return y};
const line=(x1,z1,x2,z2,y,step,s)=>{const L=Math.hypot(x2-x1,z2-z1),n=Math.max(1,Math.round(L/step)),r=-Math.atan2(z2-z1,x2-x1);return Array.from({length:n},(_,i)=>{const t=(i+.5)/n;return[x1+(x2-x1)*t,y,z1+(z2-z1)*t,r,...s]})};
const ring=(n,r,f)=>Array.from({length:n},(_,i)=>f(i*2*PI/n,r,i));
const F=()=>(rnd()%10000)/10000;
// --- geedaha: caleemo sawir dhab ah laga soo qaaday
const leaf=(f,c)=>cache['L'+f+c]=cache['L'+f+c]||new T.MeshStandardMaterial({map:img(f,true),alphaTest:.42,side:2,color:lin(c),roughness:.85,envMapIntensity:1.7});
const card=()=>new T.PlaneGeometry(1,1).translate(0,.28,0),tint=(a,b,n=9)=>Array.from({length:n},(_,i)=>lin(a).lerp(lin(b),i/(n-1)));
function blob(o,cards,n,x,y,z,a,b,c,s,up=.35){for(let i=0;i<n;i++){const u=2*F()-1,t=F()*6.283,q=Math.sqrt(1-u*u),dx=q*Math.cos(t),dz=q*Math.sin(t),k=.78+.26*F();cards.push([x+dx*a*k,y+u*b*k,z+dz*c*k,Math.atan2(dx,dz)+(F()-.5)*.9,s*(.75+.6*F()),s*(.75+.6*F()),1,-up-u*.7+(F()-.5)*.5,(F()-.5)*1.2])}o.push([x,y,z,0,a*.8,b*.8,c*.8])}
const cyp=(l,h=11)=>{const c=[],o=[];l.forEach(p=>{const H=h*(.85+.3*F()),r=h*.1;for(let j=0;j<7;j++){const t=(j+.5)/7,w=r*(1.05-Math.abs(t-.32)*1.15)*(t>.9?.7:1);blob(o,c,20,p[0],1+H*t,p[1],w,H*.09,w,h*.13,-.35)}});inst(new T.CylinderGeometry(.18,.28,2,14),mat('#6b5138',{k:'alwaax'}),l.map(p=>[p[0],1,p[1]]));inst(new T.IcosahedronGeometry(1,2),mk('cows','#8fa070'),o);inst(card(),leaf('geed2.png','#ffffff'),c,true,tint('#c9d6b4','#ffffff'))};
const bush=(l,r=2.4,col='#4d8a4a',th=3)=>{const c=[],o=[];l.forEach(p=>{for(let j=0;j<5;j++){const t=j*1.257+F(),q=j?r*.55:0;blob(o,c,26,p[0]+Math.cos(t)*q,th+r*(.75+.35*F()),p[1]+Math.sin(t)*q,r*.68,r*.6,r*.68,r*.62)}});inst(new T.CylinderGeometry(r*.07,r*.12,1,14),mat('#7a6248',{k:'alwaax'}),l.map(p=>[p[0],(th+r*.5)/2,p[1],0,1,th+r*.5,1]));inst(new T.IcosahedronGeometry(1,2),mk('cows','#9aa86c'),o);inst(card(),leaf('geed.png','#ffffff'),c,true,tint('#c6cfa4','#ffffff'))};
const frond=(()=>{let M;return()=>{if(M)return M;const c=document.createElement('canvas');c.width=128;c.height=512;const x=c.getContext('2d'),r=seed(3);x.strokeStyle='#7d8a4a';x.lineWidth=5;x.beginPath();x.moveTo(64,512);x.lineTo(64,8);x.stroke();for(let i=0;i<150;i++){const y=500-i*3.25,L=Math.sin(Math.min(1,(i+12)/60)*1.57)*58*(1-Math.pow(i/160,3));for(const s of[-1,1]){x.strokeStyle=['#5d7a35','#6f8c40','#4e6a2c','#86994f'][r()%4];x.lineWidth=2.6;x.beginPath();x.moveTo(64,y);x.quadraticCurveTo(64+s*L*.5,y-14,64+s*L,y-30-r()%8);x.stroke()}}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return M=new T.MeshStandardMaterial({map:t,alphaTest:.35,side:2,roughness:.7})}})();
const palm=(l,h=9)=>{const s=h/9,G=new T.PlaneGeometry(1.15*s,4.3*s,2,9).translate(0,2.15*s,0),a=G.attributes.position;for(let i=0;i<a.count;i++){const t=a.getY(i)/(4.3*s);a.setZ(i,Math.sin(t*1.35)*2.9*s);a.setY(i,(Math.sin(t*2.7)*1.05-t*t*1.7)*s-Math.abs(a.getX(i))*.35)}G.computeVertexNormals();
 inst(new T.CylinderGeometry(.17*s,.27*s,1,16),mk('dhoobo','#8d755a',{rep:3}),l.map(p=>[p[0],h/2,p[1],0,1,h,1]));const f=[];l.forEach(p=>{for(let k=0;k<30;k++){const q=k<10?-.65:k<20?-.15:.35;f.push([p[0],h,p[1],k*.628+(k/10|0)*.3+F()*.2,1,1,1,q*-1+F()*.15])}});inst(G,frond(),f,true,tint('#c8c8a0','#ffffff'))};
const water=(w,d,x,y,z)=>{const e=box(w,.1,d,x,y,z,mk('biyo','#1d3f46'));e.castShadow=false;return e};
// --- dadka
const robe=new T.LatheGeometry([[.27,0],[.25,.35],[.2,.95],[.235,1.3],[.2,1.45],[.08,1.52],[.06,1.56]].map(p=>new T.Vector2(...p)),12).scale(1,1,.72),hd=new T.SphereGeometry(.115,12,10).scale(.9,1.12,1).translate(0,1.66,0),arm=new T.CapsuleGeometry(.055,.5,3,8);
const cloth=c=>cache['c'+c]=cache['c'+c]||new T.MeshStandardMaterial({color:lin(c),roughness:.95});
const crowd=(l,w=.7)=>{const A=l.filter((_,i)=>(i*37%100)/100<w),B=l.filter((_,i)=>(i*37%100)/100>=w),t=a=>a.map((v,i)=>[v[0],v[1],v[2],v[3]??F()*6.28,.94+.1*F()]);for(const[q,c,h]of[[t(A),'#e9e6df',['#5a3d2b','#7a5540','#3a2a20','#e8e6e0']],[t(B),'#1c1c20',['#1c1c20']]]){inst(robe,cloth(c),q);inst(hd,cloth('#fff'),q,true,h.map(lin));for(const s of[-1,1])inst(arm,cloth(c),q.map(v=>[v[0]+Math.cos(v[3])*s*.24,1.12+v[1],v[2]-Math.sin(v[3])*s*.24,v[3],1,1,1,0,s*.12]))}};

const S={
kacbada(){FR='#e9e4d8';const mb=mk('marmar','#f3f1ec'),st=mk('dhagax','#dcd7cc');const fl=put(new T.CircleGeometry(50,64).rotateX(-PI/2),mk('marmar','#f4f2ee',{roughness:.2}),0,.05,0);fl.castShadow=false;
 grp(0,0,-.55,()=>{const k=tex('kiswa',['#111114','#c79a45'],1,1);box(12.2,.7,12.9,0,0,0,mb);for(const z of[-5.75,5.75])box(11,13.1,.3,0,.6,z,k);for(const x of[-5.35,5.35])box(.3,13.1,11.8,x,.6,0,k);box(10.6,.3,11.4,0,12.6,0,mk('marmar','#b9b3a8'));
  box(2,3.2,.2,-2.6,2.7,5.95,gold());box(2.5,3.7,.12,-2.6,2.5,5.93,mk('dahab','#b57f22'));put(new T.SphereGeometry(.42,12,10),mk('malaas','#c9ced2',{metalness:.7,roughness:.3}),-5.5,1.9,5.9);box(1.6,.25,.4,6,12.9,0,gold());
  inst(new T.BoxGeometry(1.5,1.3,1),mb,Array.from({length:21},(_,i)=>{const a=-PI/2+(i/20)*PI;return[8.2+6.4*Math.cos(a),.65,6.4*Math.sin(a),-a+PI/2]}));
  cyl(.8,.9,2.2,-1,0,17,mk('malaas','#e9d9a0',{metalness:.3,roughness:.3}),8);dome(.95,1,-1,2.2,17,gold())});
 const R=52,n=40,c=2*R*Math.tan(PI/n),G=wallG(c+.05,8,1,row(2,c/2,c/2-1,6.6,'pt')),a=ring(n,R,t=>[Math.sin(t)*R,0,Math.cos(t)*R,t]);
 inst(G,st,a);inst(G,mb,a.map(v=>[v[0],8,v[2],v[3]]));const rf=put(new T.RingGeometry(R-.6,R+13,80).rotateX(-PI/2),mb,0,16,0);put(new T.CylinderGeometry(R+13,R+13,17,80,1,true).translate(0,8.5,0),mk('dhagax','#cfc8b8',{side:2}));put(new T.CylinderGeometry(R+5,R+5,16,80,1,true).translate(0,8,0),mk('dhagax','#a89f8d',{side:2}));
 inst(domeG(2.2,2.4),mk('marmar','#b9c3c4',{side:2}),ring(30,R+4,t=>[Math.sin(t)*(R+4),16,Math.cos(t)*(R+4)]));
 for(const t of[.75,1.15,2.5,2.9,3.4,3.8,5.1,5.5]){const x=Math.sin(t)*(R+10),z=Math.cos(t)*(R+10);let y=tower(x,z,16,[[2.4,2.4,16,4,mb],[2.9,2.9,1,8,st],[1.8,1.8,14,8,mb],[2.4,2.4,1,8,st],[1.3,1.2,9,12,mb]]);dome(1.4,2.4,x,y,z,gold(),'onion',14);fin(x,y+3,z,2.4)}
 const up=[];for(let k=0;k<7;k++){const r=16.5+k*3.6,w=new T.Group(),o=g;g=w;crowd(ring(30+k*13,r,(t,_,i)=>[Math.sin(t+(i*7%5)*.03)*(r+(i*5%7)*.4),0,Math.cos(t+(i*7%5)*.03)*(r+(i*5%7)*.4)]));g=o;g.add(w);up.push([w,.11-.009*k])}
 g.userData.up=dt=>up.forEach(u=>u[0].rotation.y+=u[1]*dt)},

nabawi(){const w=mk('dhagax','#f2ece0'),p=mk('dhagax','#e5c9ae'),gr=mk('dhagax','#c9c3b6');const fl=box(190,.1,160,0,0,0,mk('marmar','#f1eee8',{roughness:.24}));fl.castShadow=false;
 box(84,11,40,0,0,-22,w);const F=wallG(84,12.5,1.4,row(13,6.3,4.4,9,'pt'));put(F,tex('stripe',['#efe6d8','#d9b394'],1,1,{sw:1.6}),0,0,-1.4);box(83,9.6,.4,0,0,-2.4,mk('malaas','#5a5048'));
 inst(new T.BoxGeometry(1.1,1.6,.6),w,line(-42,-1.4,42,-1.4,13.2,2,[1]).concat(line(-42,-42,-42,-2,11.7,2,[1]),line(42,-42,42,-2,11.7,2,[1])));
 const d=[];for(let i=0;i<9;i++)for(let j=0;j<4;j++)if(!(i>5&&j>1))d.push([-36+i*8.2,11,-37+j*8.6]);inst(new T.CylinderGeometry(2.7,2.7,1.4,16).translate(0,.7,0),p,d);inst(domeG(2.7,2.8),mk('rasaas','#b7bfbd',{side:2}),d.map(v=>[v[0],12.4,v[2]]));
 cyl(6,6,5,25,11,-14,w,8,PI/8);cyl(5.3,5.3,3.5,25,16,-14,mk('rasaas','#1c7049',{roughness:.4}),32);wins(1.1,2.3,ring(16,5.35,t=>[25+Math.sin(t)*5.36,16.5,-14+Math.cos(t)*5.36,t]));dome(5.7,7.6,25,19.4,-14,mk('rasaas','#1c7049',{roughness:.4}),'pt');fin(25,27,-14,3.4);
 for(const[x,z,h]of[[39,-6,1],[-39,-6,1.15],[-39,-39,1.15],[39,-39,1.15]]){let y=tower(x,z,0,[[4,4,20*h,4,w],[4.7,4.7,1.2,4,p],[2.6,2.6,13*h,8,p],[3.4,3.4,1,8,w],[1.9,1.8,9*h,16,w],[2.5,2.5,.8,16,p]]);dome(1.7,3.4,x,y,z,mk('dhagax','#e8e2d4'),'onion',16);fin(x,y+4,z,3)}
 const u=[];for(let i=0;i<6;i++)for(let j=0;j<3;j++)u.push([-35+i*14,0,12+j*14]);inst(new T.CylinderGeometry(.32,.45,9,10).translate(0,4.5,0),gold(),u);inst(new T.ConeGeometry(8.6,3,4,1,true).rotateX(PI).rotateY(PI/4).translate(0,10.4,0),mk('malaas','#fffdf6',{side:2}),u);inst(new T.TorusGeometry(8.5,.16,4,4).rotateX(PI/2).rotateY(PI/4).translate(0,11.9,0),mk('malaas','#2b5fa8'),u);
 crowd(Array.from({length:150},()=>[(rnd()%860-430)/10,0,3+rnd()%470/10]));palm([[-60,10],[-60,26],[-60,42],[60,10],[60,26],[60,42]],11)},

saylac(){const s=mk('shacaab','#e3d3b4'),s2=mk('shacaab','#cdb68f');
 const ruin=(W,hs,D,x,z,ry,a=[])=>wall(W,9,D,a,x,0,z,s,ry,sh=>{const n=hs.length-1;for(let i=n;i>=0;i--){sh.lineTo(-W/2+W*i/n,hs[i]);if(i)sh.lineTo(-W/2+W*(i-.45)/n,hs[i]*.93+.12)}});
 ruin(15,[2.8,3.4,4.2,4.4,4.1,4.4,4.6,3.2,2.2],.7,0,-6,0,[[-3,1.7,3,'pt'],[3,1.7,3,'pt']]);
 for(const x of[-3,3]){const e=put(new T.CylinderGeometry(1.15,1.25,3.5,14,1,true,PI/2,PI).translate(0,1.75,0),mk('shacaab','#e6d4b1',{side:2}),x,0,-6.3);const d=put(new T.SphereGeometry(1.15,14,8,PI,PI,0,PI/2),mk('shacaab','#e6d4b1',{side:2}),x,3.5,-6.3)}
 ruin(12,[2.6,1.8,2.4,1.2,.7,1.4,.5],.7,-7.4,0,PI/2);ruin(12,[.6,1.5,1.1,2.2,2.9,2.3,3],.7,7.4,0,PI/2);ruin(5.6,[1.5,1,.6,.9],.7,-4.7,6,0);ruin(5,[.7,1.3,1.9,1.4],.7,5,6,0);
 for(const[x,z,h]of[[-3.6,-2.4,2.3],[0,-2.4,1.1],[3.6,-2.4,2.9],[-3.6,1.6,.8],[0,1.6,1.9],[3.6,1.6,.5]])box(.95,h,.95,x,0,z,s2,.05*h);
 inst(new T.DodecahedronGeometry(.32),s2,Array.from({length:120},(_,i)=>{const a=rnd()%628/100,r=2+rnd()%130/10;return[Math.cos(a)*r,.1,Math.sin(a)*r,a,.5+rnd()%100/70]}));
 box(3.2,1,1.6,11,0,3,mk('shacaab','#efe6d3'),.3);bush([[-13,-9],[-15,4],[13.5,-8]],1.6,'#8a9a5a',2.4);palm([[-11,-13],[12,-14]],6)},

sakhra(){const m=tex('slab',['#efe9da','#cfc6b1'],20,20);box(110,4,96,0,0,-2,m);for(let i=0;i<8;i++)box(26,.5,9-i*1.1,0,i*.5,46.6+(9-i*1.1)/2-.6,mk('dhagax','#e6dfcd'));
 const ti=tex('iznik',['#f2f6f4','#1c55a5','#38a3b5','#e7b53a'],32,1);cyl(26,26.3,5.6,0,4,0,mk('marmar','#ece6da'),8,PI/8);cyl(26,26,6.6,0,9.6,0,ti,8,PI/8);cyl(26.6,26.6,.6,0,16.2,0,mk('dhagax','#e8e3d6'),8,PI/8);cyl(11,25,2.4,0,16.5,0,mk('rasaas','#8d989b'),8,PI/8);
 const ap=26*Math.cos(PI/8),W=[],D=[];for(let f=0;f<8;f++){const t=f*PI/4;for(let i=-3;i<=3;i++){const o=i*2.65;W.push([Math.sin(t)*(ap+.1)+Math.cos(t)*o,10.4,Math.cos(t)*(ap+.1)-Math.sin(t)*o,t])}if(f%2==0)D.push([Math.sin(t)*(ap+.2),4,Math.cos(t)*(ap+.2),t])}
 wins(1.5,4,W);for(const v of D){const e=grp(v[0],v[2],v[3],()=>{wall(8,8,3,[[0,4,6,'round']],0,4,1.4,mk('marmar','#efe9da'));box(3.9,5.8,.2,0,4,.1,mk('alwaax','#4f7d68'))})}
 cyl(10.8,10.8,8,0,18.6,0,tex('iznik',['#f2f6f4','#1c55a5','#38a3b5','#e7b53a'],16,2),48);wins(1.2,3.4,ring(16,10.9,t=>[Math.sin(t)*10.9,21,Math.cos(t)*10.9,t]));cyl(11.3,11.3,.7,0,26.6,0,gold(),48);dome(11,13.5,0,27.2,0,mk('dahab','#e8a93a',{roughness:.24}),'pt',64);fin(0,40.5,0,4);
 wall(26,10,1.6,row(4,6,4.6,7.6,'round'),0,4,43,mk('dhagax','#eadfc8'));box(27,.7,2.4,0,14,43,mk('dhagax','#d8ccb2'));
 cyl(2.6,2.6,.5,30,4,18,mk('dhagax','#e8e3d6'),8);inst(new T.CylinderGeometry(.2,.24,4,8).translate(0,2,0),mk('dhagax','#cfc4ab'),ring(8,2.2,t=>[30+Math.sin(t)*2.2,4.5,18+Math.cos(t)*2.2]));dome(2.7,2.4,30,8.5,18,mk('rasaas','#8d989b'));
 cyp([[-62,30],[-66,18],[-62,4],[-66,-12],[62,34],[66,20],[63,2],[67,-16],[-30,62],[32,64],[-44,60],[46,60]],15);bush([[-50,66],[52,70],[-70,48],[72,46],[-20,68],[20,72]],4,'#7b9563',3)},

dimishiq(){const s=tex('brick',['#e2cfa9','#cdb68b'],.12,.12),sb=mk('dhagax','#dcc79e'),ld=mk('rasaas','#7f8c92'),mo=tex('garden',['#d8ab3d','#2f7a4f','#69a35b','#f0dc9a'],.09,.09,{mos:1,metalness:.25});
 const f=box(118,.2,48,0,0,10,tex('slab',['#f5f1e8','#d8d0c0'],16,7,{roughness:.2}));f.castShadow=false;
 box(150,14,1.6,0,0,-54,sb);box(1.6,14,90,-75,0,-9,sb);box(1.6,14,90,75,0,-9,sb);for(const s of[-1,1])box(62,10,1.6,s*44,0,36,sb);
 box(136,12,.5,0,0,-52.5,mk('alwaax','#6d5f4a'));for(const z of[-20.5,-32.5,-44.5]){for(const s of[-1,1])gable(57,5,12,s*39.5,15.5,z,ld)}for(const s of[-1,1])box(57,1,36,s*39.5,14.6,-32.5,sb);
 for(const s of[-1,1]){wall(57,10,1.6,row(9,6.2,4.6,7.6,'round'),s*39.5,0,-14.5,s2());wins(1.5,2.8,Array.from({length:18},(_,i)=>[s*39.5+(i-8.5)*3.1,10.6,-13.6,0]),'round');box(57,4.8,1.6,s*39.5,10,-14.5,mo2())}
 function s2(){return mk('dhagax','#e8dcc0')}function mo2(){return tex('garden',['#d8ab3d','#2f7a4f','#69a35b','#f0dc9a'],14,1,{mos:1,metalness:.25})}
 wall(22,21,2.4,[[-6,4.6,9,'round'],[0,5.6,10,'round'],[6,4.6,9,'round']],0,0,-13.4,mo,0,sh=>{sh.lineTo(11,21);sh.lineTo(0,28);sh.lineTo(-11,21)});wins(3.4,6,[[-5,12.5,-12.1],[0,13.5,-12.1],[5,12.5,-12.1]],'round');box(20,20,39,0,0,-34,sb);gable(40,7,22,0,20.6,-34,ld,PI/2);
 cyl(9.5,10.5,7,0,24,-33,sb,8,PI/8);wins(1.6,3.4,ring(16,9.7,t=>[Math.sin(t)*9.6,25.6,-33+Math.cos(t)*9.6,t]),'round');dome(9.6,10,0,31,-33,ld,'pt');fin(0,41,-33,4);
 for(const s of[-1,1]){wall(48,11,1.6,row(8,5.9,4.4,8,'round'),s*61,0,10,s2(),PI/2);box(12,.8,50,s*67.5,11,10,ld);wins(1.3,2,[],'round')}wall(118,8,1.4,row(18,6.4,4.6,6.4,'round'),0,0,34,s2());box(120,.7,3,0,8,34.6,ld);
 cyl(4.6,4.6,5.4,-38,6,14,mo2(),8,PI/8);inst(new T.CylinderGeometry(.45,.5,6,10).translate(0,3,0),mk('dhagax','#b9ad95'),ring(8,4,t=>[-38+Math.sin(t+PI/8)*4,0,14+Math.cos(t+PI/8)*4]));dome(4.9,3.4,-38,11.4,14,ld);fin(-38,14.8,14,2);
 box(7,5,7,0,0,14,mk('marmar','#efe8d8'));dome(3.5,3,0,5,14,ld);cyl(2.4,2.4,.5,36,5,14,mk('marmar','#efe8d8'),8);inst(new T.CylinderGeometry(.25,.3,5,8).translate(0,2.5,0),mk('dhagax','#b9ad95'),ring(8,2,t=>[36+Math.sin(t)*2,0,14+Math.cos(t)*2]));dome(2.5,2.4,36,5.5,14,ld);
 let y=tower(-70,-50,0,[[7,7,20,4,sb],[5,5,14,8,s2()],[6,6,1.2,8,sb],[4,4,12,8,s2()],[5,5,1,8,sb],[2.6,2.4,7,12,s2()]]);dome(2.6,4.6,-70,y,-50,sb,'onion',16);fin(-70,y+5.4,-50,3);
 y=tower(70,-50,0,[[7,7,20,4,sb],[5.4,5.4,20,4,s2()],[6.6,6.6,1.2,4,sb],[3,3,10,8,s2()],[4,4,.8,8,sb]]);cyl(0,3,13,70,y,-50,ld,12);fin(70,y+13,-50,3);
 y=tower(0,39,0,[[6.2,6.2,26,4,sb],[7,7,1.2,4,s2()],[4.6,4.6,8,4,s2()],[5.4,5.4,1,4,sb],[2.8,2.8,5,8,s2()]]);dome(3,4,0,y,39,ld,'onion',16);fin(0,y+5,39,3);
 crowd(Array.from({length:70},()=>[(rnd()%1000-500)/10,.2,-8+rnd()%360/10]))},

qurtuba(){const fl=box(44,.3,34,0,-.02,-1,tex('slab',['#efe3d0','#d8c6ab'],11,9,{roughness:.35}));fl.castShadow=false;
 const X=[-12.5,-7.5,-2.5,2.5,7.5,12.5],nz=8,bz=3.7,z0=-14,C=[],A=[[],[]],B=[[],[]],P=[];
 const vg=(r,w,d,n,a0,a1)=>{const s=new T.Shape(),st=(a1-a0)/n;s.absarc(0,0,r+w,0,st,false);s.absarc(0,0,r,st,0,true);return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:3}).translate(0,0,-d/2)};
 const N=13,lo=-.35,hi=PI+.35,G1=vg(1.32,.55,.62,N,lo,hi),M=11,G2=vg(1.42,.6,.8,M,0,PI);
 for(const x of X)for(let j=0;j<nz;j++){const z=z0+j*bz;C.push([x,.3,z]);if(j<nz-1){for(let i=0;i<N;i++)A[i%2].push([x,5,z+bz/2,PI/2,1,1,1,0,lo+i*(hi-lo)/N]);for(let i=0;i<M;i++)B[i%2].push([x,7.1,z+bz/2,PI/2,1,1,1,0,i*PI/M])}}
 const red=mk('leben','#b5422c'),cr=mk('dhagax','#f1e4c8');[red,cr].forEach((m,k)=>{inst(G1,m,A[k]);inst(G2,m,B[k])});
 inst(new T.CylinderGeometry(.27,.31,3.1,12).translate(0,1.55,0),mk('marmar','#9a7f86',{roughness:.35}),C.filter((_,i)=>i%3));inst(new T.CylinderGeometry(.27,.31,3.1,12).translate(0,1.55,0),mk('marmar','#5d7480',{roughness:.35}),C.filter((_,i)=>i%3==0));
 inst(new T.CylinderGeometry(.62,.32,.75,8).translate(0,.37,0),cr,C.map(v=>[v[0],3.4,v[2]]));inst(new T.BoxGeometry(.78,3.6,.72).translate(0,1.8,0),cr,C.map(v=>[v[0],4.1,v[2]]));inst(new T.BoxGeometry(.8,.45,.8),mk('dhagax','#d6c39c'),C.map(v=>[v[0],.35,v[2]]));
 for(const x of X)box(.8,.7,bz*7+1,x,9.05,z0+bz*3.5,mk('dhagax','#e9dcc0'));inst(new T.BoxGeometry(27,.35,.4),mk('alwaax','#7b4f30'),Array.from({length:9},(_,i)=>[0,9.95,z0+i*1.5]));
 const au=tex('star',['#b8862f','#1f4a80','#e6c878'],.3,.3,{metalness:.45,roughness:.32});wall(44,11,1,[[0,2.6,5,'horse']],0,.2,-17.4,mk('dhagax','#ecdcbc'));wall(9,8.6,.5,[[0,2.6,5,'horse']],0,.2,-16.8,au);const v=vg(1.46,.9,.3,15,-.35,PI+.35);[mk('malaas','#1d4f8f'),gold()].forEach((m,k)=>inst(v,m,Array.from({length:15},(_,i)=>i).filter(i=>i%2==k).map(i=>[0,3.75,-16.5,0,1,1,1,0,-.35+i*(PI+.7)/15])));
 put(new T.CylinderGeometry(1.7,1.7,5,16,1,true,PI/2,PI).translate(0,2.5,0),mk('malaas','#e7c777',{side:2}),0,.2,-17.8);const lm=[];for(const x of[-10,-5,5,10])for(const z of[-10,-3,4])lm.push([x,5.6,z]);inst(new T.SphereGeometry(.34,10,8),new T.MeshStandardMaterial({color:lin('#d9b36a'),metalness:.6,roughness:.35,emissive:lin('#ffa640'),emissiveIntensity:.35}),lm,false);inst(new T.CylinderGeometry(.03,.03,4,4).translate(0,2,0),mk('malaas','#5c4a35'),lm,false);
 const o=[];for(let i=0;i<6;i++)for(let j=0;j<2;j++)o.push([-14+i*5.6,20+j*5]);bush(o,1.5,'#3f7f45',1.8);inst(new T.SphereGeometry(.17,6,5),mk('malaas','#f08a24'),o.flatMap((p,i)=>ring(9,1.4,(t,r,k)=>[p[0]+Math.sin(t)*1.45,2.2+(k*3%5)*.3,p[1]+Math.cos(t)*1.45])))},

samarra(){FR='#c99f65';const b=mk('leben','#dcb27c',{side:2}),bb=mk('leben','#dcb27c');
 box(33,3,33,0,0,0,bb);box(24,3,5,0,0,19,bb);const n=5,H=41,ra=t=>15-10.4*Math.pow(t,.93),st=72*n,P=[],U=[],I=[];const q=(a,b2,c,d,u)=>{const k=P.length/3;for(const v of[a,b2,c,d])P.push(...v);U.push(...u);I.push(k,k+1,k+2,k,k+2,k+3)};
 const hh=t=>3+H*t;for(let i=0;i<st;i++){const t0=i/st,t1=(i+1)/st,a0=-t0*n*2*PI+1.2,a1=-t1*n*2*PI+1.2,r0=ra(t0),r1=ra(t1),lo0=t0<1/n?3:hh(t0-1/n),lo1=t1<1/n?3:hh(t1-1/n),pt=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r],w=2.3;
  const u0=-a0*r0,u1=u0+(a0-a1)*r0;q(pt(a0,r0,lo0),pt(a1,r1,lo1),pt(a1,r1,hh(t1)),pt(a0,r0,hh(t0)),[u0,lo0,u1,lo1,u1,hh(t1),u0,hh(t0)]);q(pt(a0,r0,hh(t0)),pt(a1,r1,hh(t1)),pt(a1,r1-w-.5,hh(t1)),pt(a0,r0-w-.5,hh(t0)),[u0,0,u1,0,u1,3,u0,3])}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();put(G,b);
 cyl(3,3.4,8,0,43.5,0,bb,24);wins(1,3.6,ring(8,3.3,t=>[Math.sin(t)*3.32,45.4,Math.cos(t)*3.32,t]),'pt',mk('leben','#8a673c',{side:2}));cyl(1.8,4.4,13,0,30,0,bb,24);
 const w=(x1,z1,x2,z2)=>{const L=Math.hypot(x2-x1,z2-z1),r=-Math.atan2(z2-z1,x2-x1);box(L,10.5,2.6,(x1+x2)/2,0,(z1+z2)/2,mk('leben','#d6ab74'),r);inst(new T.CylinderGeometry(1.9,2,10.5,12).translate(0,5.25,0),mk('leben','#c99f65'),line(x1,z1,x2,z2,0,15,[1]))};
 w(-78,-34,-10,-34);w(10,-34,78,-34);w(-78,-34,-78,-120);w(78,-34,78,-120);w(-78,-120,78,-120);box(12,.3,60,0,0,-46,mk('ciid','#d9bd8d'));palm([[-46,20],[-52,8],[48,16],[56,2],[-58,28],[60,26]],10)},

azhar(){const s=mk('dhagax','#e9dcc2'),s2=mk('dhagax','#d9c7a4'),st=tex('stripe',['#e8dcc4','#c39677'],1,1,{sw:1.5});const f=box(52,.2,40,0,0,2,tex('slab',['#fbf9f4','#dcd8ce'],13,10,{roughness:.25}));f.castShadow=false;
 const ar=(W,n,x,z,ry)=>grp(x,z,ry,()=>{const b=W/n;put(wallG(W,10,1,row(n,b,b*.72,7,'pt')),s);inst(new T.CylinderGeometry(.3,.34,3.6,10).translate(0,1.8,0),mk('dhagax','#b9a98c',{roughness:.4}),Array.from({length:n+1},(_,i)=>[(i-n/2)*b,0,.75]));wins(b*.3,1.7,Array.from({length:n+1},(_,i)=>[(i-n/2)*b*.985,6.9,.56]),'pt',mk('dhagax','#c9b48c',{side:2}));inst(new T.CircleGeometry(.62,16),mk('dhagax','#c9b48c'),Array.from({length:n},(_,i)=>[(i-(n-1)/2)*b,8.5,.56]),false);
  inst(new T.BoxGeometry(.8,1.1,.5),s,line(-W/2,0,W/2,0,10.5,1.5,[1]));inst(new T.BoxGeometry(.36,.8,.5),s,line(-W/2,0,W/2,0,11.4,1.5,[1]));box(W,.5,8,0,9.4,-4.5,s2);box(W,9.4,.6,0,0,-8.4,mk('malaas','#8d7b5f'))});
 ar(52,13,0,-18,0);ar(40,10,-26,2,PI/2);ar(40,10,26,2,-PI/2);wall(52,3.2,1,row(13,4,2.7,2.4,'pt'),0,0,22.5,s2);
 box(16,12,9,-2,0,-31,st);wall(10,14,1.2,[[0,5,10,'pt']],-2,0,-17.2,s);cyl(3.6,3.8,3,12,10,-24,s2,16);dome(3.8,5.4,12,13,-24,s2,'pt',32,16);fin(12,18.4,-24,2);
 const mam=(x,z,k,two)=>{let y=tower(x,z,0,[[3.2*k,3.2*k,17*k,4,st],[3.8*k,3.8*k,1,4,s],[2.1*k,2.1*k,10*k,8,s],[3*k,2.9*k,1,8,s2],[1.6*k,1.6*k,8*k,16,tex('girih',['#e9dcc2','#cdb68b','#d9c7a4','#fff6e0'],3,3)],[2.4*k,2.4*k,.9,16,s2]]);
  if(two)for(const d of[-1.1,1.1]){box(1.3,4.6,1.3,x+d,y,z,s);box(1.7,.5,1.7,x+d,y+4.6,z,s2);dome(.8,1.9,x+d,y+5.1,z,s,'onion',14);fin(x+d,y+7.2,z,1.6)}else{cyl(1*k,1.1*k,3.6*k,x,y,z,s,8);dome(1.25*k,2.8*k,x,y+3.6*k,z,s,'onion',16);fin(x,y+6.9*k,z,2)}};
 mam(-9.5,-31,1);mam(7,-33,1.12,1);mam(20,-31,.86);box(60,8,5,0,0,-29.5,s2);crowd(Array.from({length:46},()=>[(rnd()%460-230)/10,.2,-13+rnd()%320/10]))},

fakhruddin(){FR='#efe7d6';const w=tex('brick',['#f6f1e4','#e3dac5'],.45,.45),wb=mk('malaas','#f3ecdc'),wd=mk('alwaax','#6b4429');const fl=box(17,.2,8.4,0,0,6.4,tex('slab',['#ece4d2','#d2c6ab'],6,3));fl.castShadow=false;
 box(17,5.4,9,0,0,-6.3,wb);box(17.6,.4,9.6,0,5.4,-6.3,w);wall(17,4.8,.6,row(5,3.35,2.3,3.7,'pt'),0,0,2.1,w);box(17,.35,4.6,0,4.7,.2,wb);box(16.4,4.6,.2,0,0,-1.6,mk('malaas','#cbbd9f'));box(1.6,2.9,.2,0,0,-1.4,wd);for(const x of[-6.7,-3.35,3.35,6.7])box(1.2,2.4,.2,x,0,-1.4,wd);
 inst(new T.CylinderGeometry(.3,.36,3,10).translate(0,1.5,0),mk('marmar','#e7dcc4'),[-5,-1.7,1.7,5].map(x=>[x,0,2.55]));
 cyl(2.2,2.4,1.5,0,5,.2,wb,8,PI/8);const c=cyl(.12,2.25,4.6,0,6.5,.2,mk('malaas','#ece2cb'),8,PI/8);inst(new T.BoxGeometry(.16,4.9,.16).translate(0,2.45,0),mk('malaas','#d9ccae'),ring(8,2.2,t=>[Math.sin(t)*2.2,6.4,.2+Math.cos(t)*2.2,t,1,1,1,-.43]));fin(0,11,.2,1.1);
 cyl(2.5,2.6,1.2,0,5.8,-6.6,wb,24);dome(2.55,3.7,0,7,-6.6,mk('malaas','#f0e7d3'),'pt',32);fin(0,10.6,-6.6,1.2);
 for(const s of[-1,1]){box(.5,2.4,9,s*8.6,0,6.6,wb);box(6.6,2.4,.5,s*5.4,0,11,wb)}wall(4.4,3.9,.8,[[0,2.1,3,'pt']],0,0,11,w);
 let y=tower(-6.9,-9.2,5.4,[[1.35,1.25,4,16,wb],[1.6,1.6,.35,16,w],[1.05,1,1.8,16,wb]]);dome(1.05,1.2,-6.9,y,-9.2,wb,'pt');fin(-6.9,y+1.2,-9.2,.8);
 inst(new T.BoxGeometry(.5,.5,.4),wb,line(-8.8,-1.6,8.8,-1.6,6,1,[1]));
 for(const[x,z,a,h,d]of[[-17,-8,8,6,9],[-18,5,7,4.6,8],[17,-7,8,7,10],[18.5,6,7,5,8],[-6,-20,11,6,7],[8,-20,10,7.5,7]]){box(a,h,d,x,0,z,mk('malaas','#eae0ca'));box(a+.3,.4,d+.3,x,h,z,mk('malaas','#d8cbad'));wins(.8,1.5,[[-1,1],[1,1],[-1,3.4],[1,3.4]].filter(v=>v[1]+2<h).map(v=>[x+v[0]*a*.24,v[1]+.2,z+d/2+.03]),'round')}
 palm([[-11.4,13],[12,12.4],[-12.4,-15],[12.4,-14]],8)},

timbuktu(){const m=tex('mud',['#c99f6b','#b08551','#dab583'],3,1.4),me=tex('mud',['#c99f6b','#b08551','#dab583'],.14,.14),wd=mk('alwaax','#5d3f28'),mc=mk('dhoobo','#c0945f');
 box(40,5.6,28,0,0,-5,m);box(41,.8,29,0,5.4,-5,mc);const pl=[...line(-20,9.2,20,9.2,0,4,[1]),...line(-20.2,-19,-20.2,9,0,4,[1]),...line(20.2,-19,20.2,9,0,4,[1])];inst(new T.CylinderGeometry(.35,1,7.4,8).translate(0,3.7,0),mc,pl);
 box(4.2,8.6,2.4,4,0,9.6,m);box(1.8,3,.3,4,0,10.9,wd);for(const x of[-14,-6,12])box(1.4,2.5,.3,x,0,9.15,wd);
 cyl(2.1,4.6,13.5,-9,5,-2,1?tex('mud',['#c99f6b','#b08551','#dab583'],4,2):me,4,PI/4);cyl(1.4,2,2,-9,18.5,-2,mc,4,PI/4);cyl(.1,1.1,2,-9,20.5,-2,mc,8);
 const t=[];for(let j=0;j<5;j++){const y=7+j*2.4,r=(4.6-(y-5)*.185)*.7071;for(let f=0;f<4;f++)for(const o of[-.55,0,.55])t.push([-9+Math.sin(f*PI/2)*(r+.45)+Math.cos(f*PI/2)*o*r,y,-2+Math.cos(f*PI/2)*(r+.45)-Math.sin(f*PI/2)*o*r,f*PI/2])}inst(new T.CylinderGeometry(.1,.1,1.5,5).rotateX(PI/2),wd,t);
 cyl(.3,2.9,10,9,5,-16,mc,12);const t2=[];for(let j=0;j<4;j++)for(let k=0;k<8;k++){const a=k*PI/4,y=6.6+j*2,r=2.9-(y-5)*.26;t2.push([9+Math.sin(a)*(r+.2),y,-16+Math.cos(a)*(r+.2),a])}inst(new T.CylinderGeometry(.09,.09,1.3,5).rotateX(PI/2),wd,t2);
 box(52,2.4,.9,0,0,20,m);for(const s of[-1,1])box(.9,2.4,40,s*26,0,0,m);inst(new T.ConeGeometry(.6,1.3,7).translate(0,.65,0),mc,[...line(-26,20,26,20,2.4,4,[1]),...line(-26,-20,-26,20,2.4,4,[1]),...line(26,-20,26,20,2.4,4,[1])]);box(4,3.4,1.2,4,0,20.1,mc);box(2,2.6,1.3,4,0,20.15,wd);
 for(const[x,z,a,h]of[[-40,-14,12,5],[-42,8,10,4],[40,-10,12,4.4],[42,12,9,5.4],[-14,-36,14,5],[12,-38,12,4.2]])box(a,h,a*.9,x,0,z,mc);bush([[-33,24],[33,26],[31,-26]],2.6,'#6f8a4c',3.4)},

xamraa(){const pl=tex('star',['#e6d3b0','#d2b684','#f5e8cd'],.55,.55,{roughness:.75}),mb=mk('marmar','#f6f1e7',{roughness:.4}),rf=mk('saqaf','#eedccd'),red=mk('dhoobo','#c98663');
 const f=box(37,.2,25,0,0,0,tex('slab',['#f4eee2','#d8cdb8'],9,6,{roughness:.3}));f.castShadow=false;for(const a of[-1,1])for(const b of[-1,1]){box(11,.12,5,a*6.9,.2,b*3.9,tex('garden',['#d6deb6','#3f7f45','#79b061','#d9584a'],3,1.5))}
 const C=[],col=(x,z)=>C.push([x,.2,z]);const side=(W,n,x,z,ry)=>{grp(x,z,ry,()=>put(wallG(W,4.6,.5,row(n,W/n,W/n*.74,3.1,'round')),pl,0,2.6-1,0));for(let i=0;i<=n;i++){const o=(i-n/2)*W/n,c=Math.cos(ry),s=Math.sin(ry);col(x+c*o,z-s*o);if(i%3==1)col(x+c*(o+.28),z-s*(o+.28))}};
 side(28.6,17,0,-7.9,0);side(28.6,17,0,7.9,0);side(15.8,9,-14.3,0,PI/2);side(15.8,9,14.3,0,PI/2);
 for(const s of[-1,1]){grp(s*11.8,0,0,()=>{for(const z of[-2.4,2.4])put(wallG(4.8,4.6,.5,row(3,1.6,1.2,3.1,'round')),pl,0,1.6,z);put(wallG(4.8,4.6,.5,row(3,1.6,1.2,3.1,'round')),pl,-s*2.4,1.6,0,PI/2);hip(6,2.6,6,0,6.4,0,rf)});for(const z of[-2.4,2.4])for(const o of[-2.4,-.8,.8,2.4])col(s*11.8+o,z);for(const o of[-.8,.8])col(s*9.4,o)}
 inst(new T.CylinderGeometry(.11,.12,2.5,10).translate(0,1.25,0),mb,C);inst(new T.CylinderGeometry(.24,.13,.45,8).translate(0,.22,0),mb,C.map(v=>[v[0],2.6,v[2]]));
 const ga=(W,D,x,z)=>{box(W,.3,D,x,6.2,z,mk('saqaf','#eedccd'))};ga(37,3.8,0,-9.9);ga(37,3.8,0,9.9);ga(3.8,16,-16.4,0);ga(3.8,16,16.4,0);gable(37,1.5,4.4,0,6.4,-9.9,rf);gable(37,1.5,4.4,0,6.4,9.9,rf);gable(17,1.5,4.4,-16.4,6.4,0,rf,PI/2);gable(17,1.5,4.4,16.4,6.4,0,rf,PI/2);
 box(37,6.4,.4,0,0,-12,pl2());box(37,6.4,.4,0,0,12,pl2());box(.4,6.4,24,-18.5,0,0,pl2());box(.4,6.4,24,18.5,0,0,pl2());function pl2(){return mk('dhagax','#e4c99b')}
 box(13,9,10,0,0,-18,pl2());cyl(4.4,4.6,3,0,9,-18,pl2(),8,PI/8);cyl(.2,5.4,3,0,12,-18,rf,8,PI/8);wins(.7,1.3,ring(16,4.3,t=>[Math.sin(t)*4.45,10,-18+Math.cos(t)*4.45,t]),'round');box(11,8,9,0,0,17,pl2());hip(12,3,10,0,8,17,rf);
 box(11,19,11,-27,0,-20,red);inst(new T.BoxGeometry(1.1,1.4,1.1),mk('leben','#c0714a'),[...line(-32.5,-14.5,-21.5,-14.5,19.6,2,[1]),...line(-32.5,-25.5,-21.5,-25.5,19.6,2,[1]),...line(-32,-25,-32,-15,19.6,2,[1]),...line(-22,-25,-22,-15,19.6,2,[1])]);wins(1.1,2.4,[-3,0,3].map(o=>[-27+o,7,-14.45]),'round');box(9,12,9,27,0,-18,red);hip(10,3,10,27,12,-18,rf);
 water(26,.45,0,.18,0);water(.45,14,0,.18,0);cyl(2.6,2.7,.25,0,.2,0,mb,12);cyl(1.75,.9,.75,0,1.35,0,mb,12);const wt=cyl(1.55,1.55,.06,0,2.06,0,mk('biyo','#23484e'),24);cyl(.1,.14,.8,0,2.1,0,mb,8);
 const L=ring(12,1.55,(t,r)=>[Math.sin(t)*r,.45,Math.cos(t)*r,t]);inst(new T.BoxGeometry(.38,.42,.95).translate(0,.52,0),mb,L);inst(new T.IcosahedronGeometry(.29,1).translate(0,.85,.5),mb,L);inst(new T.BoxGeometry(.2,.18,.2).translate(0,.8,.78),mb,L);for(const[a,b]of[[-.13,.38],[.13,.38],[-.13,-.36],[.13,-.36]])inst(new T.CylinderGeometry(.07,.08,.4,6).translate(a,.18,b),mb,L);
 cyp([[-24,14],[-26,8],[-24,1],[25,14],[27,6],[25,-3],[-12,-28],[12,-28],[4,-30],[-5,-30]],10)},

registan(){FR='#cfae7c';const sand='#dcb983',gir=['#dcb983','#1f6fa8','#25a9b0','#f3efe0'],wl=tex('girih',gir,.09,.09),tq=mk('leben','#1f93a6',{roughness:.24}),pb=mk('leben','#d3ae76'),dk=mk('leben','#1b4a70',{roughness:.26});const f=box(120,.3,110,0,0,8,mk('sagxad','#dccbaa'));f.castShadow=false;
 const mad=(x,z,ry,W,o)=>grp(x,z,ry,()=>{const pw=o.pw,ph=o.ph,ww=(W-pw)/2;wall(pw,ph,5,[[0,pw*.58,ph*.76,'pt']],0,0,2,wl);wall(pw*.7,ph*.86,.5,[[0,pw*.58,ph*.76,'pt']],0,0,4.7,mk('leben','#1d5f96',{roughness:.26}));box(pw*.64,ph*.8,.6,0,0,-1.6,tex('star',['#1f6fa8','#25a9b0','#f3d77f'],3,4));box(pw*.2,ph*.24,.3,0,0,-1.1,mk('alwaax','#5a3b22'));box(pw+.8,.9,5.8,0,ph,2,tq);
  for(const s of[-1,1]){const cx=s*(pw/2+ww/2);box(ww,o.h,40,cx,0,-19,pb);const n=Math.round(ww/5),b=ww/n,w=[];wall(ww,o.h+.5,1.2,row(n,b,b*.62,o.h*.44,'pt'),cx,0,1.4,wl);for(let i=0;i<n;i++)w.push([cx+(i-(n-1)/2)*b,o.h*.53,2.05]);wins(b*.6,o.h*.38,w,'pt',dk);inst(new T.BoxGeometry(b*.7,o.h*.45,.3).translate(0,o.h*.22,0),dk,w.map(v=>[v[0],0,.7]));box(ww,.7,2,cx,o.h+.5,1.4,tq);
   if(o.min){const mx=s*(W/2+2.6);const y=tower(mx,1,0,[[3,3,3,8,pb],[2.6,2,o.min,24,tex('girih',gir,5,8)],[2,3,1.4,24,tq],[3,3,1,24,pb]]);cyl(2.2,2.4,.8,mx,y,1,tq,24)}
   if(o.dm){cyl(5,5,6,cx,o.h,-9,tex('girih',gir,8,2),32);dome(5.4,8.4,cx,o.h+6,-9,tq,'onion',32,26);fin(cx,o.h+16.6,-9,2.6)}}
  box(pw,o.h,36,0,0,-20,pb);if(o.big){cyl(7.6,7.6,7,-W/4-4,o.h,-12,tex('girih',gir,10,2),32);dome(8.2,11.5,-W/4-4,o.h+7,-12,tq,'onion',32,30);fin(-W/4-4,o.h+21.4,-12,3)}});
 mad(-60,8,PI/2,52,{pw:26,ph:35,h:15,min:33});mad(60,8,-PI/2,50,{pw:26,ph:35,h:15,min:32,dm:1});mad(0,-50,0,74,{pw:24,ph:31,h:15,big:1});
 for(const s of[-1,1]){const y=tower(s*39.5,-49,0,[[4,3.8,17,8,tex('girih',gir,6,3)],[4.4,4.4,.8,8,tq]]);dome(3.4,3.6,s*39.5,y,-49,tq,'pt')}
 crowd(Array.from({length:60},()=>[(rnd()%760-380)/10,.3,-34+rnd()%820/10]));bush([[-48,64],[-36,66],[48,64],[36,66],[-60,60],[60,60]],4,'#4d8a4a',4)},

suleymaniya(){FR='#dcd3c0';const s=tex('brick',['#e4dccb','#cdc3ae'],8,3),sm=mk('dhagax','#e0d7c5'),sx=tex('brick',['#e4dccb','#cdc3ae'],.12,.12),ld=mk('rasaas','#74868f',{roughness:.5});
 box(100,2.5,130,0,0,6,mk('dhagax','#cfc6b3'));box(58,18,58,0,2,-14,s);box(59,1,59,0,20,-14,ld);box(50,6,50,0,21,-14,s);box(51,.8,51,0,27,-14,ld);
 for(const x of[-1,1]){const e=wall(32,17,2,[],x*17.5,21,-14,sx,PI/2,sh=>{sh.lineTo(16,4);sh.absarc(0,3,16,.06,PI-.06,false)});const w=[];for(const[y,n]of[[23,7],[27.6,7],[32,5]])for(let i=0;i<n;i++)w.push([x*18.6,y,-14+(i-(n-1)/2)*3.6,x*PI/2]);wins(1.7,3.2,w,'round')}
 box(34,14,34,0,24,-14,sm);cyl(14.6,14.8,5,0,38,-14,sm,40);wins(1.4,3.3,ring(28,14.8,t=>[Math.sin(t)*14.8,39.2,-14+Math.cos(t)*14.8,t]),'round');dome(14.6,11.6,0,43,-14,ld,'hemi',56);fin(0,54.6,-14,5);
 for(const d of[-1,1]){const e=dome(13.4,12,0,25.5,-14+d*16.5,ld,'hemi',40);cyl(13.6,13.6,3.6,0,22.4,-14+d*16.5,sm,40);wins(1.2,2.4,Array.from({length:11},(_,i)=>{const t=(d>0?0:PI)+(i-5)*.25;return[Math.sin(t)*13.7,23,-14+d*16.5+Math.cos(t)*13.7,t]}),'round');for(const x of[-1,1]){cyl(6,6,3,x*13.5,21,-14+d*21,sm,24);dome(6,5.4,x*13.5,24,-14+d*21,ld)}}
 for(const x of[-1,1]){for(const d of[-1,1]){cyl(3,3.2,15,x*17.5,24,-14+d*17.5,sm,8);dome(3.2,3.4,x*17.5,39,-14+d*17.5,ld,'pt',8);fin(x*17.5,42.3,-14+d*17.5,2)}for(const[z,r]of[[-34,3.6],[-24,4.6],[-14,3.6],[-4,4.6],[6,3.6]]){cyl(r,r,1.6,x*25,20.5,z,sm,20);dome(r,r*.85,x*25,22.1,z,ld)}wins(1.8,4,[0,1].flatMap(j=>Array.from({length:9},(_,i)=>[x*29.1,4.5+j*7.4,-14+(i-4)*5.8,x*PI/2])),'pt')}
 for(const x of[-1,1]){box(1.4,12,44,x*28,2,37,sm);wall(42,10,1,row(7,6,4.4,8,'pt'),x*21,2.2,37,sx,PI/2)}wall(56,12,1.4,[[0,5,9,'pt']],0,2,59,sx);box(9,17,2.4,0,2,59.4,sm);box(4.4,8,2.6,0,2,59.6,mk('alwaax','#4c5c60'));wall(42,10,1,row(7,6,4.4,8,'pt'),0,2.2,52,sx);wall(42,12,1,row(7,6,4.4,8,'pt'),0,2.2,22,sx);
 const sd=[];for(let i=0;i<9;i++){sd.push([-24.6+i*6.15,13.6,55.6],[-24.6+i*6.15,15,18.6])}for(let j=0;j<5;j++)sd.push([-24.6,13.6,49.4-j*6.15],[24.6,13.6,49.4-j*6.15]);inst(domeG(2.8,2.4),mk('rasaas','#74868f',{side:2,roughness:.5}),sd);for(const[a,b,x,z]of[[56,7,0,55.4],[56,7,0,18.6],[7,44,-24.6,37],[7,44,24.6,37]])box(a,1.2,b,x,z==18.6?13.8:12.4,z,sm);
 const cf=box(41,.3,29,0,2.5,37,tex('slab',['#f3efe5','#d6cfbf'],9,7));box(6,4.4,4.6,0,2.6,37,mk('marmar','#efe9dc'));box(6.6,.5,5.2,0,7,37,ld);
 for(const[x,z,h,n]of[[-29,17,1,3],[29,17,1,3],[-29,59,.8,2],[29,59,.8,2]]){box(5.6,18*h,5.6,x,2,z,sm);let y=2+18*h;const sg=(48*h)/(n+1);const l=[];for(let i=0;i<=n;i++){l.push([1.75-.12*i,1.75-.12*i,sg,16,sm]);if(i<n)l.push([1.7,2.9,1,16,mk('dhagax','#cfc6b3')],[2.9,2.9,1.1,16,sm])}y=tower(x,z,y,l);cyl(.05,1.7,12*h,x,y,z,ld,16);fin(x,y+12*h,z,3)}
 cyp([[-42,-30],[-44,-18],[-42,-4],[43,-32],[44,-16],[42,0],[-42,30],[43,32],[-43,48],[44,50]],14);for(const[x,z]of[[-66,-20],[-68,10],[-64,38],[66,-24],[68,6],[64,36],[-30,-66],[0,-68],[30,-66]]){box(16,8,22,x,0,z,mk('malaas','#d8cdb8'));hip(17.5,4,23.5,x,8,z,mk('saqaf','#e8d6c8'))}},

taj(){FR='#f4efe5';const w=mk('marmar','#fbf8f2',{roughness:.45}),w2=mk('marmar','#ece6da'),in_=tex('star',['#f5f0e6','#d9ccb4','#c0a678'],.12,.12,{roughness:.35}),rd=mk('dhagax','#c48e74'),dk=mk('malaas','#c9c0b0',{side:2});
 box(150,1.6,124,0,0,-8,mk('sagxad','#cf8d6e'));box(96,6,96,0,1.4,0,w);inst(winG(3,3.6),dk,line(-46,48.1,46,48.1,2.2,4.8,[1]),false);
 const c=8,q=28.5,s=new T.Shape([[-q+c,-q],[q-c,-q],[q,-q+c],[q,q-c],[q-c,q],[-q+c,q],[-q,q-c],[-q,-q+c]].map(p=>new T.Vector2(...p)));put(new T.ExtrudeGeometry(s,{depth:21,bevelEnabled:false}).rotateX(-PI/2),w,0,7.4,0);box(58,.9,42,0,28.2,0,w2);box(42,.9,58,0,28.2,0,w2);
 for(let f=0;f<4;f++)grp(0,0,f*PI/2,()=>{wall(20,28,3,[[0,12.4,20.5,'pt']],0,7.4,28.6,w);wall(18,26.4,.3,[[0,13.6,21.6,'pt']],0,7.4,30.2,in_);box(13,21,.4,0,7.4,27.6,dk);wins(5,10,[[0,7.6,27.9]],'pt',mk('malaas','#8b8479',{side:2}));box(21,.8,3.6,0,35.4,28.6,w2);for(const x of[-1,1]){cyl(.7,.7,32,x*10,7.4,30,w,8);dome(.9,1.8,x*10,39.4,30,w,'onion',10);for(const y of[8.6,19])wins(5.4,8,[[x*15.2,y,28.62]],'pt',dk);}
  const a=PI/4,d=(q-c/2)*Math.SQRT2;for(const y of[8.6,19])wins(5.6,8,[[Math.sin(a)*(d+.1),y,Math.cos(a)*(d+.1),a]],'pt',dk)});
 cyl(13.2,13.6,11,0,29,0,w,48);cyl(13.9,13.9,1,0,39.6,0,in_,48);dome(13.4,21.5,0,40.4,0,mk('marmar','#fdfbf6',{roughness:.4}),'onion',56);fin(0,66.6,0,7.5);
 for(const x of[-1,1])for(const z of[-1,1]){cyl(4.4,4.4,1,x*17.5,29,z*17.5,w2,8);inst(new T.CylinderGeometry(.42,.46,5.4,8).translate(0,2.7,0),w,ring(8,3.7,t=>[x*17.5+Math.sin(t)*3.7,30,z*17.5+Math.cos(t)*3.7]));cyl(4.8,4.8,.7,x*17.5,35.4,z*17.5,w2,8);dome(4,5.4,x*17.5,36.1,z*17.5,w,'onion',28);fin(x*17.5,42.6,z*17.5,2.4);
  const mx=x*44,mz=z*44;let y=tower(mx,mz,7.4,[[3.4,3.4,1.4,8,w2],[2.8,2.5,10.5,20,w],[3.7,3.7,1,20,w2],[2.4,2.1,10.5,20,w],[3.3,3.3,1,20,w2],[2,1.8,9.6,20,w],[3,3,.9,20,w2]]);inst(new T.CylinderGeometry(.24,.24,3.2,6).translate(0,1.6,0),w,ring(8,1.7,t=>[mx+Math.sin(t)*1.7,y,mz+Math.cos(t)*1.7]));cyl(2.3,2.3,.4,mx,y+3.2,mz,w2,8);dome(1.9,2.7,mx,y+3.6,mz,w,'onion',18);fin(mx,y+6.8,mz,1.6)}
 for(const x of[-1,1])grp(x*98,-4,-x*PI/2,()=>{box(52,15,22,0,1.6,-6,rd);wall(17,21,3,[[0,10,15.5,'pt']],0,1.6,6,rd);box(10.6,16,.3,0,1.6,4.6,w2);for(const s of[-1,1]){wall(17.5,15.5,1,[[0,8,10.5,'pt']],s*17,1.6,5.6,rd);box(8.4,11,.3,s*17,1.6,5,w2)}for(const[d,r]of[[-16,5],[0,6.4],[16,5]]){cyl(r,r,3,d,16.6,-6,rd,28);dome(r,r*1.5,d,19.6,-6,w,'onion',30);fin(d,19.6+r*1.85,-6,2)}});
 water(260,40,0,.05,-108);const gn=mk('cows','#d3dcb0');for(const x of[-1,1]){for(const z of[78,122])box(52,.4,38,x*36,.1,z,gn)}box(18,.5,96,0,0,100,mk('sagxad','#d9a98a'));water(8,92,0,.5,100);const l=[];for(let i=0;i<11;i++)for(const x of[-11.6,11.6])l.push([x,57+i*8.6]);cyp(l,8);bush([[-50,74],[-50,90],[50,74],[50,90],[-46,118],[46,118],[-30,82],[30,82]],4.4,'#3f7f45',4)}
};
// goob kasta: R=ballaca, dhul=midab, cam=[jiho,kor,fogaan,bartilmaameed y], h=qaybaha [x,y,z,jiho,kor,fogaan]
const I={
kacbada:{R:50,dhul:'#d9cbb2',cam:[.12,.5,1.12,8],h:[[0,9,0,-.15,.5,.34],[-3,4,5,-.6,.5,.27],[7,1,4,.5,.62,.34]]},
nabawi:{R:52,dhul:'#d8c9ae',cam:[.42,.36,1.1,12],h:[[25,20,-14,.5,.25,.5],[0,9,24,.2,.28,.62],[39,26,-6,.7,.2,.72]]},
saylac:{R:11.5,dhul:'#e0c798',cam:[.4,.36,1.12,1.6],h:[[0,2,-6,.12,.16,.6],[-6,1,2,-.7,.3,.7],[0,1,-18,-.35,.3,1.3]]},
sakhra:{R:44,dhul:'#cfc09c',cam:[.4,.26,1.12,15],h:[[0,30,0,.2,.2,.62],[0,10,20,.393,.5,.95],[10,13,24,.1,.06,.4]]},
dimishiq:{R:72,dhul:'#d2c0a0',cam:[.45,.5,1.08,8],h:[[-38,8,14,.3,.5,.28],[0,16,-14,.6,.3,.5],[0,28,39,.8,.2,.62]]},
qurtuba:{R:19,dhul:'#cfb98f',cam:[.52,.36,1.12,4],h:[[0,5.4,-10,0,.02,.2],[2.5,2.7,9,.6,.05,.17],[0,3.7,-16.5,0,.02,.15]]},
samarra:{R:36,dhul:'#dcbd88',cam:[.5,.22,1.2,20],h:[[0,30,0,.9,.3,.75],[40,6,-34,-.35,.22,.9],[0,6,14,.3,.12,.62]]},
azhar:{R:33,dhul:'#cdb891',cam:[.3,.34,1.12,11],h:[[0,3,4,.15,.42,.75],[7,38,-33,.35,.06,.5],[-9.5,30,-31,-.3,.1,.55]]},
fakhruddin:{R:14,dhul:'#dcc69c',cam:[.42,.36,1.12,3.6],h:[[0,8,.2,.35,.16,.55],[0,8.4,-6.6,.75,.36,.62],[3.5,3.2,2.4,.35,.32,.4]]},
timbuktu:{R:26,dhul:'#dfbf8c',cam:[-.42,.3,1.12,6],h:[[-9,14,-2,-.35,.12,.68],[-9,12,0,-.55,.04,.4],[6,4,9,.25,.12,.55]]},
xamraa:{R:20.5,dhul:'#c9ab7c',cam:[.42,.62,1.08,2],h:[[0,1.2,0,.35,.8,.17],[-6,2.4,-7.5,.25,.6,.22],[2,.4,0,.2,.95,.5]]},
registan:{R:66,dhul:'#d8c199',cam:[.05,.3,1.22,12],h:[[-58,16,8,.95,.16,.78],[-6,18,-50,.1,.16,.72],[58,18,8,-.95,.16,.78]]},
suleymaniya:{R:58,dhul:'#a9b98a',cam:[.62,.34,1.16,20],h:[[0,40,-14,.12,.32,.62],[29,48,17,.9,.08,.6],[0,6,37,.1,.75,.68]]},
taj:{R:62,dhul:'#9dbb79',cam:[.34,.17,1.32,22],h:[[0,46,0,.3,.12,.72],[44,26,44,.6,.08,.66],[0,4,84,0,.16,.78]]}
};
// hareeraha: dhul=[nooc,midab], buur=[dherer m, bilow xR, nooc, midab, jiho?], mag=magaalo, bad=z xeebta, geed=tiro
const E={
kacbada:{dhul:['ciid','#bfae95'],buur:[170,3.3,'buur','#a08c78'],mag:{s:[88,88],r:280,c:25,h:[14,36],k:'malaas',t:['#d8cbb6','#c9b9a0','#e3dacb','#b9a78e']}},
nabawi:{dhul:['sagxad','#d9d2c4'],buur:[110,4,'buur','#9c8672'],mag:{s:[112,96],r:290,c:31,h:[18,44],k:'malaas',t:['#dccfb9','#cbbba1','#e5dccd','#c0ae94']}},
saylac:{dhul:['ciid','#dcc6a0'],buur:[3,3,'ciid','#d8c29a'],bad:-19,mag:{s:[30,16],z0:8,r:95,c:15,h:[3,4.5],k:'malaas',t:['#efe7d6','#ddd0b8','#f4eee2'],d:.3}},
sakhra:{dhul:['sagxad','#cdbf9f'],buur:[62,3,'cows','#b9ab78'],mag:{s:[72,74],r:250,c:14,h:[5,12],k:'dhagax',t:['#e6dac0','#d8caac','#efe6d2'],roof:.25}},
dimishiq:{dhul:['sagxad','#c8b796'],buur:[230,3.3,'buur','#b39a7c',-1],mag:{s:[88,72],r:270,c:14,h:[6,13],k:'malaas',t:['#d9cbb0','#c7b594','#e6dcc6','#bfae93'],geed:9}},
qurtuba:{dhul:['sagxad','#d2c0a0'],buur:[60,5,'cows','#b7ad78'],mag:{s:[28,36],r:150,c:13,h:[5,10],k:'malaas',t:['#f4efe4','#eee5d2','#e8dcc2'],roof:1}},
samarra:{dhul:['ciid','#d6bb90'],buur:[5,3,'ciid','#d2b88e'],mag:{s:[100,140],r:330,c:24,h:[4,8],k:'leben',t:['#d6bd97','#c9ad84'],d:.3}},
azhar:{dhul:['sagxad','#bfae90'],buur:[12,4,'ciid','#cbb592'],mag:{s:[40,44],r:210,c:14,h:[8,22],k:'malaas',t:['#cdb997','#b9a27f','#dccbad','#a99474'],geed:4}},
fakhruddin:{dhul:['ciid','#d9c6a2'],buur:[4,4,'ciid','#d6c29c'],bad:-86,mag:{s:[25,28],r:150,c:11,h:[3.5,9],k:'malaas',t:['#f3eee3','#e6dcc8','#efe6d4','#dccfb6'],geed:5}},
timbuktu:{dhul:['ciid','#dcbf90'],buur:[4,3,'ciid','#dbbf92'],mag:{s:[50,46],r:190,c:14,h:[3,5.6],k:'dhoobo',t:['#cfa97b','#c09866','#dab98b'],geed:6}},
xamraa:{dhul:['cows','#a7a377'],buur:[230,4.2,'buur','#9da08c'],mag:{s:[70,60],r:170,c:15,h:[5,9],k:'malaas',t:['#f4efe4','#eadfc9'],roof:1,d:.35},geed:[26,44,72]},
registan:{dhul:['sagxad','#cdbb98'],buur:[70,4.5,'buur','#b5a27f'],mag:{s:[116,110],r:310,c:20,h:[4,9],k:'leben',t:['#dcc7a0','#cbb387','#e6d6b6'],geed:7}},
suleymaniya:{dhul:['cows','#a8a582'],buur:[45,4,'cows','#9fa884'],bad:-175,mag:{s:[78,84],r:270,c:15,h:[7,15],k:'malaas',t:['#e2d2b8','#d5bfa0','#ece2d0','#cdb193'],roof:.85,geed:12}},
taj:{dhul:['cows','#a9b174'],buur:[8,4,'cows','#98a56a'],geed:[46,92,270]}
};
const vn=(()=>{const r=seed(77),P=Array.from({length:4096},()=>(r()%1000)/1000),q=(a,b)=>P[((a*73+b*179)%4096+4096)%4096];return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j,u=f*f*(3-2*f),v=h*h*(3-2*h);return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v}})();
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function around(id,R){const e=E[id],[A,r0,bk,bc,dir]=e.buur;
 const H=(x,z)=>{const r=Math.hypot(x,z);if(e.bad!=null&&z<e.bad)return Math.max(-7,(z-e.bad)*.13);let q=0,a=1,f=1/(A>40?210:120);for(let i=0;i<5;i++){q+=a*(1-Math.abs(2*vn(x*f+9,z*f+5)-1));a*=.48;f*=2.07}q=Math.max(0,q-.85);let k=smooth(r0*R,r0*R+R*5,r);if(dir)k*=smooth(.1,.75,-z/r);return q*A*k+(r>R*1.6?(vn(x*.05,z*.05)-.5)*1.1*smooth(R*1.6,R*2.6,r):0)};
 const n=150,m=96,P=[],X=[],rad=i=>R*17*Math.pow(i/n,1.9);for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const t=j/m*2*PI,r=rad(i),x=Math.cos(t)*r,z=-Math.sin(t)*r;P.push(x,i?H(x,z)-.03:-.03,z)}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;X.push(a,b,a+1,b,b+1,a+1)}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));G.setIndex(X);G.computeVertexNormals();const near=mk(...e.dhul),far=mk(bk,bc);const cut=X.length/6,half=Math.floor(n*Math.pow((r0*.9)/17,1/1.9))*m*6;G.addGroup(0,half,0);G.addGroup(half,X.length-half,1);const gr=new T.Mesh(G,[near,far]);gr.receiveShadow=true;g.add(gr);
 if(e.bad!=null){const s=new T.Mesh(new T.PlaneGeometry(R*34,R*17).rotateX(-PI/2),mk('biyo','#1b4350'));s.position.set(0,-.35,e.bad-R*8.5-1);s.receiveShadow=true;g.add(s)}
 const M=e.mag,tr=[];if(M){const W=[],C=[],RF=[],w=[],ts=M.t.map(lin),pr=[];for(let x=-M.r;x<=M.r;x+=M.c)for(let z=-M.r;z<=M.r;z+=M.c){const px=x+(F()-.5)*M.c*.4,pz=z+(F()-.5)*M.c*.4,r=Math.hypot(px,pz);if(r>M.r||(Math.abs(px)<M.s[0]&&Math.abs(pz-(M.z0||0))<M.s[1])||(e.bad!=null&&pz<e.bad+M.c)||F()>(M.d||.86))continue;{const q=Math.atan2(Math.sin(Math.atan2(px,pz)-I[id].cam[0]),Math.cos(Math.atan2(px,pz)-I[id].cam[0]));if(r<R*4.2&&Math.abs(q)<.5)continue}if(M.geed&&F()<M.geed/60){tr.push([px,pz]);continue}
   const a=M.c*(.62+.3*F()),d=M.c*(.6+.3*F()),h=M.h[0]+(M.h[1]-M.h[0])*F()*F(),y=H(px,pz)-1.2,ry=(F()-.5)*.22,c=Math.cos(ry),s=Math.sin(ry);W.push([px,y,pz,ry,a,h+1.2,d]);C.push(ts[Math.floor(F()*ts.length)]);const top=y+h+1.2;if(F()<(M.roof||0))RF.push([px,top,pz,ry,a+.9,Math.min(a,d)*.26,d+.9]);else{for(const[u,v,p,q]of[[0,d/2-.12,a,.24],[0,-d/2+.12,a,.24],[a/2-.12,0,.24,d],[-a/2+.12,0,.24,d]])pr.push([px+c*u+s*v,top,pz-s*u+c*v,ry,p,.8,q]);if(F()<.5)pr.push([px+a*.15,top,pz,ry,a*.35,2.3,d*.35])}
   if(r<M.r*.75){const fl=Math.max(1,Math.floor(h/3.3));for(let f=0;f<fl;f++)for(let i=0;i<4;i++){const t=ry+i*PI/2,L=i%2?d:a,D=i%2?a:d,k=Math.max(1,Math.floor(L/4));for(let j=0;j<k;j++){if(F()<.22)continue;const o=(j-(k-1)/2)*L/k;w.push([px+Math.sin(t)*(D/2+.04)+Math.cos(t)*o,y+2.1+f*3.2,pz+Math.cos(t)*(D/2+.04)-Math.sin(t)*o,t])}}}}
  inst(ub,mk(M.k,'#ffffff'),W,true,C);inst(ub,mk(M.k,'#d9ccb4'),pr);if(RF.length)inst(new T.ConeGeometry(.7071,1,4).rotateY(PI/4).translate(0,.5,0),mk('saqaf','#eedccd'),RF);if(w.length)inst(new T.PlaneGeometry(1,1.45),new T.MeshStandardMaterial({color:lin('#2a2f31'),roughness:.35,emissive:lin('#ffab4a'),emissiveIntensity:0,name:'q'}),w,false)}
 if(e.geed)for(let i=0;i<e.geed[0];i++){const t=F()*6.283,r=e.geed[1]+(e.geed[2]-e.geed[1])*F();tr.push([Math.cos(t)*r,Math.sin(t)*r])}
 if(tr.length){const q=tr.filter(p=>!(id=='taj'&&(Math.abs(p[1]+108)<30||(Math.abs(p[0])<70&&p[1]>-60))));['saylac','fakhruddin','samarra','azhar'].includes(id)?palm(q,9):bush(q,3.4,'#4d8a4a',4)}
}
const built={};
return{I,rise,lit,lin,U,mk,busy:()=>busy,cur(id){U.uM.value=I[id].R/20;U.uH.value=I[id].R*1.15;U.uDust.value.copy(lin(E[id].dhul[1]))},get(id){if(built[id])return built[id];rnd=seed(id.length*977+id.charCodeAt(0));const o=new T.Group(),c=I[id];FR='#e9e0cd';g=o;S[id]();g=o;around(id,c.R);o.scale.setScalar(20/c.R);o.traverse(m=>{if(m.isMesh)(Array.isArray(m.material)?m.material:[m.material]).forEach(rise);m.matrixAutoUpdate=!m.isMesh||m.isInstancedMesh?m.matrixAutoUpdate:false;if(m.isMesh)m.updateMatrix()});return built[id]=o},drop(id){const o=built[id];if(!o)return;delete built[id];o.traverse(m=>{if(m.isInstancedMesh)m.dispose()})}};
})();
