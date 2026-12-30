{
const $=i=>document.getElementById(i),root=document.documentElement,G=[...GOOBAHA].sort((a,b)=>a.y-b.y);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const seen=new Set(ls.get('raad-booqday')||[]),rad=Math.PI/180,el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const km=(a,b)=>{const f=Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lon-a.lon)*rad/2)**2;return 12742*Math.asin(Math.sqrt(f))};
const kmT=v=>v<30?L.here:(Math.round(v/10)*10).toLocaleString('en-US')+' km';
const MAKKAH=G.find(g=>g.id=='kacbada'),XAMAR=G.find(g=>g.id=='fakhruddin');
let lang=ls.get('raad-luuqad');if(!UI[lang]){const n=(navigator.language||'so').slice(0,2);lang='so'}
let L=UI[lang],night=matchMedia('(prefers-color-scheme:dark)').matches,cur=null,part=-1,year=1660,cat=null,spin=!calm,play=0,busy=false,W3=null,group='cat';
if(root.dataset.theme)night=root.dataset.theme=='dark';
const on=g=>g.y<=year&&(!cat||g.cat==cat);

// ---------- codka: faylka cod/<luuqad>/<goob>.mp3, haddii uusan jirin codka qalabka
const A=new Audio();A.preload='none';let saying=false,uT=0,want1=false;
const sp=window.speechSynthesis,voice=()=>{if(!sp)return null;const v=sp.getVoices().filter(v=>v.lang.toLowerCase().startsWith(lang));return v.find(v=>/natural|premium|enhanced|google/i.test(v.name))||v[0]||null};
const text=g=>{const x=g[lang];return`${x.n}. ${x.m}, ${x.c}. ${x.q}`};
const pic=p=>$('pI').firstElementChild.setAttribute('d',p?'M7 4v14M15 4v14':'M7 4l11 7-11 7z');
function auUI(){const f=cur&&COD[lang].includes(cur.id),v=voice(),ok=f||v;$('ply').hidden=!ok;$('aL').textContent=saying?L.stop:L.listen;$('aL').hidden=!ok;$('aN').hidden=!!ok;$('aN').textContent=ok?'':L.noVoice;document.querySelector('#au .br').hidden=!ok;$('ply').setAttribute('aria-label',saying?L.stop:L.listen);pic(saying)}
function hush(){want1=false;A.pause();if(sp)sp.cancel();clearInterval(uT);saying=false;$('ply').classList.remove('w');$('aB').style.width=0;auUI()}
function say(){hush();if(!cur)return;const g=cur;if(COD[lang].includes(g.id)){A.src=`cod/${lang}/${g.id}.mp3`;saying=true;auUI();const p=A.play();p&&p.catch(()=>{if(cur==g){saying=false;$('ply').classList.add('w');auUI()}})}
 else{const v=voice();if(!v)return auUI();const u=new SpeechSynthesisUtterance(text(g));u.voice=v;u.lang=v.lang;u.rate=.95;const t=Date.now(),d=text(g).length*(lang=='ar'?85:66);u.onstart=()=>{saying=true;$('ply').classList.remove('w');auUI();uT=setInterval(()=>$('aB').style.width=Math.min(98,(Date.now()-t)/d*100)+'%',200)};u.onend=u.onerror=()=>{if(cur==g&&saying)hush()};sp.speak(u);setTimeout(()=>{if(cur==g&&!saying)$('ply').classList.add('w')},1500)}}
A.ontimeupdate=()=>{if(A.duration)$('aB').style.width=A.currentTime/A.duration*100+'%'};A.onended=hush;A.onerror=()=>{if(saying)hush()};
$('ply').onclick=()=>saying?hush():say();$('aA').checked=ls.get('raad-cod')!==false;$('aA').onchange=e=>{ls.set('raad-cod',e.target.checked);if(!e.target.checked)hush()};if(sp)sp.onvoiceschanged=()=>{if(cur&&!saying)auUI()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});

// ---------- sawirka dhabta ah (Wikipedia / Wikimedia Commons)
const RP={};async function real(g){$('rl').hidden=true;try{if(RP[g.id]===undefined){RP[g.id]=null;const q=(h,p)=>fetch(`https://${h}/w/api.php?`+new URLSearchParams({action:'query',format:'json',origin:'*',...p})).then(r=>r.json());
  const a=await q('en.wikipedia.org',{titles:g.w,redirects:1,prop:'pageimages',piprop:'name'}),nm=Object.values(a.query.pages)[0].pageimage;if(!nm)return;const b=await q('commons.wikimedia.org',{titles:'File:'+nm,prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:900}),i=Object.values(b.query.pages)[0].imageinfo;if(!i)return;const m=i[0].extmetadata||{};const strip=h=>new DOMParser().parseFromString(h||'','text/html').body.textContent.trim().slice(0,90);RP[g.id]={u:i[0].thumburl,p:i[0].descriptionurl,by:strip(m.Artist&&m.Artist.value),li:strip(m.LicenseShortName&&m.LicenseShortName.value)}}
 const r=RP[g.id];if(!r||cur!=g)return;$('rI').src=r.u;$('rI').alt=g[lang].n;$('rC').replaceChildren(L.credit+': '+[r.by,r.li].filter(Boolean).join(', ')+' · ');const k=el('a',0,'Wikimedia Commons');k.href=r.p;$('rC').append(k);$('rl').hidden=false}catch(e){}}

// ---------- luuqadda, liiska, qaybaha
const thumbs={};
function cards(){const R=$('gr');R.replaceChildren();const ks=group=='cat'?QAYBO.map(q=>[q[lang],G.filter(g=>g.cat==q.id)]):[...new Set(G.map(g=>g[lang].c))].map(c=>[c,G.filter(g=>g[lang].c==c)]);$('gC').setAttribute('aria-pressed',group=='cat');$('gW').setAttribute('aria-pressed',group!='cat');
 for(const[t,l]of ks){if(!l.length)continue;const s=el('section');s.append(el('h3',0,t));const d=el('div','g');for(const g of l){const x=g[lang],b=el('button'),im=el('span','im');const p=el('img');p.alt='';p.loading='lazy';p.src=`t/g/${g.id}.jpg`;im.append(p);if(seen.has(g.id))im.append(el('em',0,L.seen));b.append(im,el('b',0,x.n),el('small','c',x.c),el('small',0,x.m+' · '+x.t));b.onclick=()=>{$('dl').close();location.hash=g.id};d.append(b)}s.append(d);R.append(s)}}
function setLang(l){lang=l;L=UI[l];ls.set('raad-luuqad',l);root.lang=l;root.dir=l=='ar'?'rtl':'ltr';document.querySelectorAll('[data-t]').forEach(e=>e.textContent=L[e.dataset.t]);document.querySelectorAll('[data-a]').forEach(e=>{e.setAttribute('aria-label',L[e.dataset.a]);e.title=L[e.dataset.a]});document.querySelectorAll('#lg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l==l));
 $('cats').replaceChildren(...[{id:null,so:L.all,en:L.all,ar:L.all},...QAYBO].map(q=>{const b=el('button',0,q[l]);b.setAttribute('aria-pressed',cat==q.id);b.onclick=()=>{cat=q.id;[...$('cats').children].forEach(c=>c.setAttribute('aria-pressed',c==b));setYear(year)};return b}));
 const a=$('ab');a.replaceChildren();for(const[h,t]of L.ab){if(h)a.append(el('h3',0,h));a.append(el('p',0,t))}a.append(el('h3',0,L.src));const u=el('ul');u.dir='ltr';for(const[n,k]of ILAHA){const i=el('li'),c=el('a',0,n);c.href=k;i.append(c);u.append(i)}a.append(u,el('h3',0,L.th),el('p',0,L.thx));
 setYear(year);W3&&W3.names();if(cur){const p=part,s=saying;hush();fill(cur);if(p>=0)pick(p,true);if(s)say()}if($('dl').open)cards()}
document.querySelectorAll('#lg button').forEach(b=>b.onclick=()=>setLang(b.dataset.l));
document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target==d)d.close()}));
$('gC').onclick=()=>{group='cat';cards()};$('gW').onclick=()=>{group='c';cards()};$('bList').onclick=()=>{cards();$('dl').showModal()};$('bInfo').onclick=()=>$('di').showModal();

function fill(g){const x=g[lang];$('tg').replaceChildren(el('b',0,QAYBO.find(q=>q.id==g.cat)[lang]));$('nm').textContent=x.n;$('ar').textContent=lang=='ar'?'':g.ar.n;$('ar').hidden=lang=='ar';$('pl').lastElementChild.textContent=x.m+(lang=='ar'?'، ':', ')+x.c;$('tx').textContent=x.q;$('pt').textContent='';$('pb').replaceChildren();$('sc').scrollTop=0;
 x.p.forEach((p,i)=>{const b=el('button',0,p[0]);b.setAttribute('aria-pressed',false);b.onclick=()=>pick(part==i?-1:i);$('pb').append(b)});
 $('fx').replaceChildren(...[[x.t,L.built],[g.num,x.f],[x.d,L.by],[kmT(km(g,MAKKAH)),L.mk],[kmT(km(g,XAMAR)),L.mq]].filter(f=>!(g==MAKKAH&&f[1]==L.mk)).map(f=>{const d=el('div'),v=el('dd',f[0].length>11?'t':'',f[0]);d.append(el('dt',0,f[1]),v);return d}));
 const i=G.indexOf(g);$('ct').textContent=`${i+1} / ${G.length}`;$('pv').disabled=!i;$('pv').style.opacity=i?1:.35;$('nxb').firstElementChild.textContent=i<G.length-1?L.next:L.first;auUI();real(g)}
function pick(i,still){part=i;[...$('pb').children].forEach((b,k)=>b.setAttribute('aria-pressed',k==i));$('pt').textContent=i<0?'':cur[lang].p[i][1];if(still)return;if(i>=0&&innerWidth<700)$('sc').scrollTo({top:$('parts').offsetTop-10,behavior:calm?'auto':'smooth'});W3&&W3.look(i)}
const nav=d=>{const i=G.indexOf(cur)+d;location.hash=G[(i+G.length)%G.length].id};
$('nxb').onclick=()=>nav(1);$('pv').onclick=()=>nav(-1);$('back').onclick=()=>location.hash='meeraha';$('go').onclick=()=>{stop();location.hash=G[0].id};
addEventListener('keydown',e=>{if(!cur||document.querySelector('dialog[open]')||/INPUT/.test(e.target.tagName))return;if(e.key=='ArrowRight')nav(1);else if(e.key=='ArrowLeft'&&G.indexOf(cur))nav(-1);else if(e.key=='Escape')location.hash='meeraha'});

// ---------- xilliga
const Y0=600,Y1=1660,EY=[600,661,750,969,1260,1400],tick=G.map(g=>{const i=el('i');i.style.left=`calc(13px + (100% - 26px)*${(g.y-Y0)/(Y1-Y0)})`;$('tl').append(i);return i});
function setYear(y){year=y;$('yr').textContent=Math.round(y);$('sl').value=y;$('tl').style.setProperty('--v',(y-Y0)/(Y1-Y0)*100+'%');let n=0;G.forEach((g,i)=>{const o=on(g);n+=o;tick[i].classList.toggle('on',o)});$('era').replaceChildren(el('b',0,L.eras[EY.filter(e=>e<=y).length-1]),L.shown(n))}
const stop=()=>{play=0};$('sl').oninput=e=>{stop();setYear(+e.target.value)};$('bPlay').onclick=()=>{if(!W3)return;if(play)stop();else{setYear(600);play=1}};
const setNight=v=>{night=v;root.classList.toggle('habeen',v);$('bNight').setAttribute('aria-pressed',v);W3&&W3.light()};setNight(night);$('bNight').onclick=()=>setNight(!night);
const setSpin=v=>{spin=v;$('bSpin').setAttribute('aria-pressed',v);$('bSpin').style.opacity=v?1:.6};setSpin(spin);$('bSpin').onclick=()=>setSpin(!spin);

// ---------- 3D
const NZ='uniform sampler2D tZ;vec3 nz(vec2 p){return texture2D(tZ,p).rgb;}';
const SKY={v:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
f:NZ+`varying vec3 vD;uniform vec3 uSun,uHor,uGr;uniform float uN,uT,uEnv;float h1(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),sd=max(dot(d,uSun),0.);vec3 c;
 if(uN<.5){c=mix(uHor,vec3(.27,.46,.72),1.-exp(-y*4.6));c=mix(c,vec3(.07,.19,.46),smoothstep(.12,.95,y));c+=vec3(1.,.8,.52)*(pow(sd,9.)*.16+pow(sd,70.)*.3);if(uEnv<.5)c+=vec3(1.,.92,.75)*pow(sd,2600.)*22.;}
 else{c=mix(uHor,vec3(.012,.022,.05),1.-exp(-y*5.));vec3 q=floor(d*190.);float s=h1(q);vec3 f=fract(d*190.)-.5;c+=vec3(.9,.95,1.)*step(.9955,s)*smoothstep(.32,.05,length(f))*(.35+1.3*h1(q+3.))*smoothstep(.04,.3,d.y);c+=vec3(.7,.8,1.)*(pow(sd,60.)*.05);if(uEnv<.5)c+=vec3(1.,.97,.9)*smoothstep(.99955,.9997,sd)*1.6;}
 if(d.y>.005){vec2 p=d.xz/(d.y+.10)*.052+uT*.0006;float a=nz(p*.55).r,b=nz(p*1.7+.3).g,e=nz(p*4.6+.6).b,k=nz(p*11.).r;float f=a*.52+b*.27+e*.14+k*.07;vec2 o=uSun.xz*.012;float f2=nz((p+o)*.55).r*.52+nz((p+o)*1.7+.3).g*.27+nz((p+o)*4.6+.6).b*.14+nz(p*11.).r*.07;float cv=smoothstep(.515,.66,f),l=clamp(.62+(f-f2)*7.-cv*.18,0.,1.);
  vec3 cc=uN<.5?mix(vec3(.52,.57,.65),vec3(1.12,1.08,1.02),l):mix(vec3(.02,.03,.05),vec3(.07,.09,.13),l);c=mix(c,cc,cv*smoothstep(.015,.2,d.y)*.86);}
 if(d.y<0.)c=mix(uHor,uGr,smoothstep(0.,-.12,d.y)*uEnv);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`};
function world(){
 const T=THREE,st=$('stage'),qs=+(new URLSearchParams(location.search).get('q')||-1),small=Math.min(screen.width,screen.height)<700,r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;st.prepend(r.domElement);
 let pr=Math.min(devicePixelRatio||1,small?1.75:2),qual=2;r.setPixelRatio(pr);
 const cam=new T.PerspectiveCamera(36,1,.15,900),ct=new T.OrbitControls(cam,r.domElement);ct.enablePan=false;ct.enableDamping=true;ct.dampingFactor=.08;
 const lin=DHIS.lin,tl=new T.TextureLoader(),im=(f,c)=>{const t=tl.load('t/'+f);t.anisotropy=8;if(c)t.colorSpace=T.SRGBColorSpace;return t};
 // dhulka
 const GS=new T.Scene();GS.background=new T.Color(0x010204);const R=10,ll=(la,lo,k=R)=>new T.Vector3(Math.cos(la*rad)*Math.cos(lo*rad),Math.sin(la*rad),-Math.cos(la*rad)*Math.sin(lo*rad)).multiplyScalar(k);
 const eN={value:0},em=new T.MeshStandardMaterial({map:im('dunida.jpg',1),bumpMap:im('dunida_b.jpg'),bumpScale:2.2,roughness:1,roughnessMap:null,emissiveMap:im('dunida_h.jpg',1),emissive:lin('#ffc98a'),emissiveIntensity:0}),wm=im('dunida_w.jpg');
 em.onBeforeCompile=s=>{s.uniforms.tW={value:wm};s.fragmentShader='uniform sampler2D tW;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float wt=texture2D(tW,vMapUv).r;float roughnessFactor=mix(.95,.42,wt);').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=pow(diffuseColor.rgb,vec3(.86))*1.28;')};
 const ball=new T.Mesh(new T.SphereGeometry(R,128,96),em);GS.add(ball);
 const cl=new T.Mesh(new T.SphereGeometry(R*1.006,96,64),new T.MeshStandardMaterial({color:0xffffff,alphaMap:im('daruur.jpg'),transparent:true,opacity:.42,depthWrite:false,roughness:1}));GS.add(cl);
 const at=new T.Mesh(new T.SphereGeometry(R*1.035,96,64),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v;uniform float k;void main(){float f=pow(clamp(dot(n,v)*2.6,0.,1.),2.2);gl_FragColor=vec4(vec3(.25,.55,1.)*f*k,1.);}'}));GS.add(at);
 const rim=new T.Mesh(new T.SphereGeometry(R*1.008,96,64),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:at.material.uniforms,vertexShader:at.material.vertexShader,fragmentShader:'varying vec3 n,v;uniform float k;void main(){float f=pow(1.-clamp(-dot(n,v),0.,1.),3.2);gl_FragColor=vec4(vec3(.22,.48,.95)*f*k*.75,1.);}'}));GS.add(rim);
 const gamb=new T.AmbientLight(0xbfd4ff,.5),gl=new T.DirectionalLight(0xfff4e2,3);GS.add(gamb,gl);
 {const p=[],c=[];for(let i=0;i<1800;i++){const v=new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(420);p.push(v.x,v.y,v.z);const b=.25+Math.random()**3;c.push(b,b,b*1.05)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('color',new T.Float32BufferAttribute(c,3));GS.add(new T.Points(q,new T.PointsMaterial({size:1.700,sizeAttenuation:false,vertexColors:true})))}
 const red=new T.MeshBasicMaterial({color:lin('#ff6a45'),toneMapped:false}),wh=new T.MeshBasicMaterial({color:0xffffff,side:2,toneMapped:false}),dotG=new T.CylinderGeometry(.1,.1,.08,20).rotateX(Math.PI/2),mk=ll(MAKKAH.lat,MAKKAH.lon);
 const P=G.map(g=>{const v=ll(g.lat,g.lon),d=new T.Mesh(dotG,red);d.position.copy(v).multiplyScalar(1.008);d.lookAt(v.clone().multiplyScalar(2));GS.add(d);const wr=new T.Mesh(new T.RingGeometry(.14,.185,32),wh);wr.position.copy(v).multiplyScalar(1.012);wr.lookAt(v.clone().multiplyScalar(2));GS.add(wr);
  let a=null;if(g!=MAKKAH){const an=mk.angleTo(v),q=new T.Quaternion().setFromUnitVectors(mk.clone().normalize(),v.clone().normalize()),id=new T.Quaternion(),pts=Array.from({length:41},(_,i)=>{const t=i/40;return mk.clone().applyQuaternion(id.clone().slerp(q,t)).multiplyScalar(1.01+Math.sin(t*Math.PI)*Math.min(.16,an*.2))});a=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,.018,6),red);GS.add(a)}
  const b=el('button');b.onclick=()=>location.hash=g.id;$('pins').append(b);return{g,v,d,wr,a,b,k:0,w:0,h:0}});
 const meas=()=>P.forEach(p=>{p.w=p.b.offsetWidth;p.h=p.b.offsetHeight}),names=()=>{P.forEach(p=>p.b.replaceChildren(p.g[lang].s,el('small',0,p.g[lang].c)));meas()};
 // goobta
 const SS=new T.Scene(),sun=new T.DirectionalLight(0xffffff,3),l1=new T.PointLight(lin('#ffb066'),0,0,1.7),l2=l1.clone();SS.add(sun,sun.target,l1,l2);sun.castShadow=true;const ms=small?2048:4096;sun.shadow.mapSize.set(ms,ms);Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:170});sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;sun.shadow.radius=2.2;SS.fog=new T.FogExp2(0,.0031);
 const su={uSun:DHIS.U.uSun,uHor:{value:new T.Color()},uGr:{value:new T.Color()},uN:{value:0},uT:DHIS.U.uT,uEnv:{value:0},tZ:DHIS.U.tZ},skyM=new T.ShaderMaterial({vertexShader:SKY.v,fragmentShader:SKY.f,uniforms:su,side:T.BackSide,depthWrite:false,fog:false}),sky=new T.Mesh(new T.SphereGeometry(50,32,24),skyM);sky.frustumCulled=false;sky.renderOrder=-9;SS.add(sky);
 const pm=new T.PMREMGenerator(r),ES=new T.Scene(),sky2=new T.Mesh(sky.geometry,new T.ShaderMaterial({vertexShader:SKY.v,fragmentShader:SKY.f,uniforms:{...su,uEnv:{value:1}},side:T.BackSide,depthWrite:false}));sky2.frustumCulled=false;ES.add(sky2);let env=null;
 function light(){const n=night;su.uN.value=n?1:0;su.uHor.value.setRGB(...(n?[.045,.055,.08]:[.60,.69,.79]));SS.fog.color.copy(su.uHor.value);const s=DHIS.U.uSun.value.set(...(n?[.42,.55,.72]:[-.62,.62,.56])).normalize();sun.position.copy(s).multiplyScalar(80);sun.color.copy(lin(n?'#a9c4f0':'#ffe9c8'));sun.intensity=n?.32:4.6;
  if(cur){su.uGr.value.copy(DHIS.U.uDust.value).multiplyScalar(n?.03:.55)}if(env)env.dispose();env=pm.fromScene(ES,0,.1,100);SS.environment=env.texture;SS.environmentIntensity=n?1:.62;
  l1.position.set(-19,5,24);l2.position.set(21,6,20);l1.intensity=l2.intensity=n?95:0;DHIS.lit.emissiveIntensity=n?2.4:0;if(site)site.traverse(o=>{if(o.material&&o.material.name=='q')o.material.emissiveIntensity=n?1.5:0});r.toneMappingExposure=n?1.35:.98;em.emissiveIntensity=n?1.6:0;gl.intensity=n?.35:3;gamb.intensity=n?.22:.5;at.material.uniforms.k.value=n?.5:1;r.shadowMap.needsUpdate=true}
 // AO iyo nadiifin
 let comp=null,ao=null;const mkComp=()=>{comp=new T.EffectComposer(r);ao=new T.N8AOPass(SS,cam,vw,vh);Object.assign(ao.configuration,{aoRadius:1.5,distanceFalloff:1,intensity:3.4,halfRes:small,depthAwareUpsampling:true,gammaCorrection:false,screenSpaceRadius:false});ao.configuration.color=new T.Color(0x0a0806);ao.setQualityMode(small?'Low':'Medium');comp.addPass(ao);comp.addPass(new T.SMAAPass());comp.addPass(new T.OutputPass());comp.setPixelRatio(pr);comp.setSize(vw,vh)};
 let asp=1,vw=1,vh=1,site=null,tw=null,last=0;
 const shift=()=>{if(cur)cam.setViewOffset(vw,vh,0,vw<700?-18:0,vw,vh);else if(asp<1.45)cam.setViewOffset(vw,vh,0,-Math.min(120,vh*.17),vw,vh);else cam.setViewOffset(vw,vh,-vw*.09,0,vw,vh);cam.updateProjectionMatrix()};
 const size=()=>{vw=st.clientWidth||1;vh=st.clientHeight||1;r.setPixelRatio(pr);r.setSize(vw,vh,false);if(comp){comp.setPixelRatio(pr);comp.setSize(vw,vh)}asp=vw/vh;cam.aspect=asp;shift();if(cur&&!tw&&part<0)place(view(-1))};
 const gDist=()=>Math.min(56,Math.max(26,asp<1.45?Math.max(35,26.5/asp):29));
 const home=()=>({p:ll(22,34,gDist()),t:new T.Vector3()});
 const sph=(az,e,d,t)=>new T.Vector3(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e)).multiplyScalar(d).add(t);
 const view=i=>{const c=DHIS.I[cur.id],k=20/c.R,base=20/Math.tan(18*rad)*Math.max(1,1.18/asp)*.98;if(i<0){const t=new T.Vector3(0,c.cam[3]*k,0);return{t,p:sph(c.cam[0],c.cam[1],base*c.cam[2],t)}}const h=c.h[i],t=new T.Vector3(h[0],h[1],h[2]).multiplyScalar(k);return{t,p:sph(h[3],h[4],base*h[5],t)}};
 const place=v=>{cam.position.copy(v.p);ct.target.copy(v.t);cam.lookAt(v.t)},ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
 const go=(v,ms)=>new Promise(ok=>{if(calm||document.hidden){place(v);return ok()}const s0=new T.Spherical().setFromVector3(cam.position.clone().sub(ct.target)),s1=new T.Spherical().setFromVector3(v.p.clone().sub(v.t));let d=s1.theta-s0.theta;d=Math.atan2(Math.sin(d),Math.cos(d));if(tw)tw.ok();tw={s0,s1,d,t0:ct.target.clone(),t1:v.t,a:performance.now(),ms,ok}});
 const wait=ms=>new Promise(k=>setTimeout(k,ms));
 let dn=null,hold=0;const cut=()=>{if(tw){const k=tw;tw=null;k.ok()}};r.domElement.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY];stop();cut();hold=performance.now()});
 addEventListener('pointerup',e=>{if(dn&&!cur&&!busy&&e.target==r.domElement&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<8){const o=st.getBoundingClientRect(),n=P.filter(p=>p.f).map(p=>[Math.hypot(p.x-e.clientX+o.left,p.y-e.clientY+o.top),p]).sort((a,b)=>a[0]-b[0])[0];if(n&&n[0]<30)location.hash=n[1].g.id}dn=null;hold=performance.now()});r.domElement.addEventListener('wheel',()=>hold=performance.now(),{passive:true});
 function pins(){const c=cam.position.length(),lim=R/c,used=[],V=new T.Vector3(),u=cam.position.clone().normalize();
  const dots=P.map(p=>{const o=on(p.g),f=o&&p.v.dot(u)/R>lim+.03;p.d.visible=p.wr.visible=o;if(p.a)p.a.visible=o;V.copy(p.v).project(cam);p.x=(V.x*.5+.5)*vw;p.y=(-V.y*.5+.5)*vh;p.f=f&&p.x>-10&&p.x<vw+10&&p.y>0&&p.y<vh;return p.f?[p.x-6,p.y-6,p.x+6,p.y+6]:null}).filter(Boolean);
  const o=st.getBoundingClientRect();for(const e of[$('hd').children[0],$('hd').children[1],$('cats')]){const q=e.getBoundingClientRect();used.push([q.left-o.left,q.top-o.top,(e==$('cats')?q.right:q.left+Math.min(q.width,470))-o.left,q.bottom-o.top])}used.push([0,0,vw,62]);
  const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  for(const p of P){if(!p.f){p.b.classList.add('off');continue}const O=[[13,-p.h/2],[-p.w-13,-p.h/2],[-p.w/2,-p.h-12],[-p.w/2,12],[9,-p.h-7],[-p.w-9,-p.h-7],[9,8],[-p.w-9,8]];let ok=-1;for(let i=0;i<O.length;i++){const j=(p.k+i)%O.length,q=[p.x+O[j][0],p.y+O[j][1],p.x+O[j][0]+p.w,p.y+O[j][1]+p.h];if(q[0]<4||q[2]>vw-4||q[1]<4||q[3]>vh-4||used.some(z=>hit(z,q))||dots.some(z=>hit(z,q)))continue;ok=j;used.push([q[0]-3,q[1]-3,q[2]+3,q[3]+3]);p.b.style.transform=`translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;break}
   if(ok>=0)p.k=ok;p.b.classList.toggle('off',ok<0)}}
 // tayada: haddii qalabku gaabis yahay waa la fududeeyaa
 let fc=0,ft=0;const watch=dt=>{if(qs>=0||!cur||tw||DHIS.busy())return;fc++;ft+=dt;if(fc<28)return;const m=ft/fc;fc=ft=0;if(m>.042&&qual>0){qual--;if(qual==0)pr=Math.min(pr,1);else pr=Math.min(pr,1.25);size()}};if(qs>=0)qual=qs;
 const draw=()=>{sky.position.copy(cam.position);sky.updateMatrixWorld();if(qual>0){if(!comp)mkComp();ao.configuration.halfRes=small||qual<2;comp.render()}else r.render(SS,cam)};
 function frame(now){const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;requestAnimationFrame(frame);if(document.hidden)return;
  if(tw){const t=Math.min(1,(now-tw.a)/tw.ms),e=ease(t),s=new T.Spherical(tw.s0.radius+(tw.s1.radius-tw.s0.radius)*e,tw.s0.phi+(tw.s1.phi-tw.s0.phi)*e,tw.s0.theta+tw.d*e);ct.target.lerpVectors(tw.t0,tw.t1,e);cam.position.setFromSpherical(s).add(ct.target);cam.lookAt(ct.target);if(t>=1){const k=tw;tw=null;k.ok()}}
  else{ct.autoRotate=!!cur&&spin&&part<0&&!dn&&now-hold>2500;ct.autoRotateSpeed=.5;ct.update()}
  if(cur&&site){if(!calm){DHIS.U.uT.value+=dt;site.userData.up&&site.userData.up(dt)}if(cam.position.y<.5)cam.position.y=.5;draw();if(raw<1)watch(raw)}else{if(play){const y=Math.min(Y1,year+dt*110);setYear(y);if(y>=Y1)stop()}if(!calm)cl.rotation.y+=dt*.003;gl.position.copy(cam.position).applyAxisAngle(new T.Vector3(0,1,0),-.75).add(new T.Vector3(0,9,0));r.render(GS,cam);pins()}}
 const lims=()=>{if(cur){ct.minDistance=5;ct.maxDistance=120;ct.maxPolarAngle=1.53;ct.minPolarAngle=.1}else{ct.minDistance=14;ct.maxDistance=64;ct.maxPolarAngle=2.4;ct.minPolarAngle=.5}};
 const kept=[];const swap=async g=>{if(site)SS.remove(site);site=null;if(!g)return;DHIS.cur(g.id);site=DHIS.get(g.id);const i=kept.indexOf(g.id);if(i>=0)kept.splice(i,1);kept.push(g.id);while(kept.length>(small?2:4))DHIS.drop(kept.shift());SS.add(site);light();const t=performance.now();while(DHIS.busy()&&performance.now()-t<9000)await wait(60);light()};
 lims();new ResizeObserver(size).observe(st);size();place(home());names();document.fonts&&document.fonts.ready.then(meas);light();requestAnimationFrame(frame);
 return{light,names,look:i=>go(view(i),1200),cam,ct,T,
  async enter(g,ui){if(!cur){ct.minDistance=5;await go({p:ll(g.lat,g.lon,14.5),t:new T.Vector3()},1100)}$('fade').classList.add('on');await wait(calm?0:290);ui();size();lims();await swap(g);r.shadowMap.needsUpdate=true;const v=view(-1),s=v.p.clone().sub(v.t);cut();place({t:v.t,p:v.t.clone().add(s.multiplyScalar(1.35).applyAxisAngle(new T.Vector3(0,1,0),-.6).add(new T.Vector3(0,9,0)))});draw();$('fade').classList.remove('on');go(v,2100)},
  async leave(g,ui){$('fade').classList.add('on');await wait(calm?0:290);ui();size();lims();swap(null);light();place(g?{p:ll(g.lat,g.lon,14.5),t:new T.Vector3()}:home());$('fade').classList.remove('on');meas();go(home(),1300)}}}

function ui(g){hush();cur=g;part=-1;const s=!!g;root.classList.toggle('goob',s);for(const[i,v]of[['hd',s],['pins',s],['time',s],['back',!s],['bSpin',!s],['site',!s]])$(i).hidden=v;if(g){fill(g);seen.add(g.id);ls.set('raad-booqday',[...seen]);if($('aA').checked)say()}}
async function route(){if(busy)return;busy=true;try{for(;;){const g=G.find(g=>g.id==location.hash.slice(1))||null;if(g===cur)break;const o=cur;stop();if(!W3)ui(g);else if(g)await W3.enter(g,()=>ui(g));else await W3.leave(o,()=>ui(null))}}finally{busy=false}}
addEventListener('hashchange',route);setLang(lang);
try{if(!window.THREE||!window.DHIS&&typeof DHIS=='undefined')throw 0;W3=world();$('load').remove();window.RAAD=W3}catch(e){console.error(e);$('load').removeAttribute('data-t');$('load').textContent=L.no3d}
route();
}
