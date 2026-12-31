// Коготь: полоски на шерсти, повязка на глазу и механическая лапа. Перенесено из characters/kogot.html.
window.makeKogot=T=>{
const {hypot:L,max,min,abs,sin,cos,PI,floor}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const h3=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-floor(s)};
const n3=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z),f=ss(0,1,x-i),g=ss(0,1,y-j),h=ss(0,1,z-k),q=(a,b,c)=>h3(i+a,j+b,k+c);
 return mix(mix(mix(q(0,0,0),q(1,0,0),f),mix(q(0,1,0),q(1,1,0),f),g),mix(mix(q(0,0,1),q(1,0,1),f),mix(q(0,1,1),q(1,1,1),f),g),h)};
const norm=v=>{const l=L(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
const grad=(f,x,y,z,e=.002)=>norm([f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)]);
/* ---------- полоски: 1 — тёмная, 0 — обычный мех, −1 — светлое место. PA — где повязка, PN — наклон ремешка ---------- */
const PA=[-.42,.08,.5],PN=norm([-.36,1,0]),strapD=(x,y,z)=>abs((x-PA[0])*PN[0]+(y-PA[1])*PN[1]);
const tone=(eyeE,mouth,h,tp)=>(part,p,n)=>{const[x,y,z]=p,ax=abs(x);let v=0;
 if(part=='tail'){let b=9,t=0;for(let i=0;i<tp.length;i++){const d=L(x-tp[i][0],y-tp[i][1],z-tp[i][2]);if(d<b){b=d;t=i}}const u=t/(tp.length-1);let f=0,w=0;for(let i=0;i<tp.length;i++){const d=L(x-tp[i][0],y-tp[i][1],z-tp[i][2]),q=Math.exp(-d*d*900+b*b*900);f+=q*i;w+=q}return max(ss(-.05,.5,sin(f/w/(tp.length-1)*31+.6)),ss(.84,.93,u))}
 if(part=='head'){const q=(n3(x*4+7,y*4,z*4)-.5)*.9;
  const top=ss(.32,.5,y)*ss(.85,.6,z*(z>0?1:0)+(y<.4?.2:0)),fr=ss(.25,.6,cos(ax*17+q*.8))*top*ss(.85,.6,ax);
  const ck=ss(.42,.6,ax)*ss(.32,.12,y)*ss(-.75,-.4,y),cs=ss(.1,.6,sin(y*17-ax*5+z*5+q*2))*ck;
  const bk=ss(-.2,-.5,z)*ss(.1,.6,cos(ax*13+q))*ss(-.5,-.2,y);v=max(fr,cs,bk);
  const e=min(eyeE(x,y,z),2),ring=ss(.75,.3,e)*ss(.1,.25,z),mz=max(ss(.72,.9,z)*ss(-.1,-.22,y),ss(.45,.7,z)*ss(-.38,-.5,y));
  v=mix(v,-.75,max(ring*.8,mz));if(y>.7&&ax>.28){const inn=ss(.2,.6,n[2]);v=mix(mix(.25,1,ss(.85,h.ear-.1,y)),-.55,inn*ss(h.ear-.05,h.ear-.35,y))}
  return v*ss(0,.07,mouth(x,y,z))+.6*ss(.07,0,mouth(x,y,z))}
 const q=(n3(x*9,y*9,z*9)-.5)*1.5+(n3(x*26,y*26,z*26)-.5)*.8,leg=ss(.4,.32,y);
 const side=ss(.0,.55,sin(z*36+sin(y*8+z*5)*1.1+q)),bands=ss(.0,.5,sin(y*62+q*.6)),sp=ss(.05,.02,ax)*ss(.3,.7,n[1])*ss(.3,.2,z);
 v=mix(side,bands,leg);v=max(v,sp);const ch=ss(.09,.045,ax+q*.012)*ss(.28,.36,z)*ss(.3,.42,y)*ss(.3,.0,n[1]),be=ss(-.45,-.85,n[1])*(1-leg);v=mix(v,-.6,max(ch,be*.8));
 return y<.085?mix(-.2,v,ss(.05,.085,y)):v}
/* ---------- металл: чтобы он блестел, ему нужно что-то отражать. Рисуем для этого простую комнату с лампами ---------- */
const room=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,512);q.addColorStop(0,'#5c7a80');q.addColorStop(.48,'#2b3a3c');q.addColorStop(.52,'#241c16');q.addColorStop(1,'#120d0a');g.fillStyle=q;g.fillRect(0,0,1024,512);g.filter='blur(7px)';for(const[x,y,w,h,k]of[[120,70,190,130,'#fff'],[420,40,220,70,'#ffe9c8'],[700,110,90,190,'#ffd29a'],[900,130,60,150,'#bfe6e2'],[330,170,40,130,'#fff']]){g.fillStyle=k;g.fillRect(x,y,w,h)}const t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;return t})();
const metal=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,envMap:room,envMapIntensity:1.9});
const MM={main:metal('#b98a3e',1,.34),acc:metal('#e0b058',1,.24),dark:metal('#4a3626',.85,.5),steel:metal('#dfe4e8',1,.14),cop:metal('#c8733f',1,.3),glow:new T.MeshBasicMaterial({color:new T.Color('#ff9a2e').multiplyScalar(1.7)}),rub:new T.MeshStandardMaterial({color:'#17130f',roughness:.9})};
function gear(r,teeth,th,holes=5){const s=new T.Shape(),n=teeth,ri=r*(1-2.1/n),ro=r*(1+1.7/n);for(let i=0;i<n;i++){const a=i/n*2*PI,w=2*PI/n;for(const[f,q]of[[-.27,ri],[-.14,ro],[.14,ro],[.27,ri]])s[i||f>-.2?'lineTo':'moveTo'](cos(a+f*w)*q,sin(a+f*w)*q)}s.closePath();
 if(holes){for(let i=0;i<holes;i++){const a=(i+.5)/holes*2*PI,h=new T.Path();h.absarc(cos(a)*r*.52,sin(a)*r*.52,r*.17,0,2*PI,true);s.holes.push(h)}const h=new T.Path();h.absarc(0,0,r*.14,0,2*PI,true);s.holes.push(h)}
 const b=r*.035,q=new T.ExtrudeGeometry(s,{depth:th,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:12});q.translate(0,0,-th/2);return q}
/* ---------- повязка ---------- */
const leather=(c,fn)=>{const q=document.createElement('canvas');q.width=q.height=512;const g=q.getContext('2d');g.fillStyle=c;g.fillRect(0,0,512,512);for(let i=0;i<5200;i++){g.fillStyle=Math.random()<.5?'rgba(255,220,180,.045)':'rgba(0,0,0,.09)';g.beginPath();g.arc(Math.random()*512,Math.random()*512,1+Math.random()*5,0,7);g.fill()}fn&&fn(g);const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const pShape=a=>{const c=cos(a),s=sin(a),q=v=>Math.sign(v)*Math.pow(abs(v),.82);return[.325*q(c),(s>0?.27:.335)*q(s)]};
const PTEX=leather('#2a1a12',g=>{g.lineCap='round';g.strokeStyle='#d8b27a';g.lineWidth=5;g.setLineDash([15,13]);g.beginPath();for(let i=0;i<=90;i++){const[x,y]=pShape(i/90*2*PI);g.lineTo(256+x/.35*256*.86,256-y/.35*256*.86)}g.stroke();g.setLineDash([]);
  g.fillStyle='#e8d3ab';for(let i=-1;i<2;i++){g.beginPath();g.moveTo(256+i*52+30,150+abs(i)*16);g.quadraticCurveTo(256+i*52+22,260,256+i*52-34,362-abs(i)*18);g.quadraticCurveTo(256+i*52-4,250,256+i*52+30,150+abs(i)*16);g.fill()}}),STEX=leather('#3a2417');
const PM={patch:new T.MeshStandardMaterial({map:PTEX,roughness:.55,side:T.DoubleSide}),strap:new T.MeshStandardMaterial({color:'#4a2f1e',roughness:.6,side:T.DoubleSide})};
function patch(g,{baseF,smin,EC,ER}){const d=[-sin(.42),0,cos(.42)],u=[cos(.42),0,sin(.42)],sf=(x,y,z)=>smin(baseF(x,y,z),L(x+EC[0],y-EC[1],z-EC[2])-ER,.16),hit=(a,b)=>{let t=1.2;const P=t=>[PA[0]+u[0]*a+d[0]*t,PA[1]+b,PA[2]+u[2]*a+d[2]*t];for(let i=0;i<240;i++){const q=sf(...P(t));if(q<.003||t<-1)break;t-=q*.6}return[P(t),t]};
 const nr=14,ns=64,P=[],UV=[],I=[];for(let i=0;i<=nr;i++)for(let j=0;j<ns;j++){const r=i/nr,[x,y]=pShape(j/ns*2*PI),[p]=hit(x*r,y*r),o=.062+.035*(1-r*r);P.push(p[0]+d[0]*o,p[1],p[2]+d[2]*o);UV.push(.5+x*r/.7,.5+y*r/.7);if(i<nr){const a=i*ns+j,b=i*ns+(j+1)%ns;I.push(a,a+ns,b,b,a+ns,b+ns)}}
 const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('uv',new T.Float32BufferAttribute(UV,2));b.setIndex(I);b.computeVertexNormals();g.add(new T.Mesh(b,PM.patch));
 const ed=[];for(let j=0;j<ns;j++)ed.push(new T.Vector3(...P.slice((nr*ns+j)*3,(nr*ns+j)*3+3)));g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ed,true),160,.016,8,true),PM.strap));
 // ремешок: режем голову плоскостью и ведём ленту по срезу
 const c0=[0,PA[1]+.42*.36,-.05],U=norm([1,.36,0]),V=[0,0,1],n=150,Q=[],J=[],cen=[];for(let i=0;i<n;i++){const a=i/n*2*PI,D=[U[0]*cos(a),U[1]*cos(a),sin(a)];let t=1.5;for(let k=0;k<200;k++){const q=sf(c0[0]+D[0]*t,c0[1]+D[1]*t,c0[2]+D[2]*t);if(q<.002)break;t-=q*.6}cen.push([c0[0]+D[0]*t,c0[1]+D[1]*t,c0[2]+D[2]*t])}
 for(let i=0;i<n;i++){const p=cen[i],m=grad(sf,...p,.02);for(const[w,o]of[[-1,.02],[-1,.052],[1,.052],[1,.02]])Q.push(p[0]+m[0]*o+PN[0]*w*.042,p[1]+m[1]*o+PN[1]*w*.042,p[2]+m[2]*o+PN[2]*w*.042);const k=(i+1)%n;for(let e=0;e<3;e++){const a=i*4+e,b=k*4+e;J.push(a,b,a+1,a+1,b,b+1)}}
 let sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(Q,3));sg.setIndex(J);sg=sg.toNonIndexed();sg.computeVertexNormals();g.add(new T.Mesh(sg,PM.strap));
 // заклёпки-шестерёнки на краях повязки
 for(const[a,q]of[[.27,.115],[-.275,-.095]]){const[p]=hit(a,q),m=new T.Mesh(gear(.05,10,.02,0),MM.acc);m.position.set(p[0]+d[0]*.085,p[1],p[2]+d[2]*.085);m.lookAt(m.position.x+d[0],m.position.y,m.position.z+d[2]);g.add(m)}}
/* ---------- механическая лапа ---------- */
const GEARS=[];let needle,steam=[];
// Лапа из трёх частей: up — плечо, low — ниже локтя, foot — стопа. Каждая часть держится за свою косточку
function mech(){const parts={up:new T.Group(),low:new T.Group(),foot:new T.Group()};let G=parts.up;const V3=(...a)=>new T.Vector3(...a),S=V3(.085,.372,.202),E=V3(.085,.26,.19),W=V3(.083,.09,.213),add=(g,m,x=0,y=0,z=0)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);G.add(q);return q};
 const seg=(a,b,r1,r2,m,n=28)=>{const q=add(new T.CylinderGeometry(r2,r1,a.distanceTo(b),n),m);q.position.copy(a).add(b).multiplyScalar(.5);q.quaternion.setFromUnitVectors(V3(0,1,0),b.clone().sub(a).normalize());return q},at=(a,b,t,x=0,z=0)=>{const q=a.clone().lerp(b,t);q.x+=x;q.z+=z;return q};
 const ring=(p,dir,r,t,m)=>{const q=add(new T.TorusGeometry(r,t,12,48),m);q.position.copy(p);q.quaternion.setFromUnitVectors(V3(0,0,1),dir);return q};
 const taper=(pts,r,m)=>{const c=new T.CatmullRomCurve3(pts),n=24,g=new T.TubeGeometry(c,n,r,12),a=g.attributes.position,v=V3();for(let i=0;i<a.count;i++){const e=floor(i/13)/n,o=c.getPointAt(e);v.fromBufferAttribute(a,i).sub(o).multiplyScalar(1-.96*Math.pow(e,1.4)).add(o);a.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return add(g,m)};
 const bar=(a,b,w,x)=>{const p=a.clone(),q=b.clone();p.x+=x;q.x+=x;const l=p.distanceTo(q),m=add(new T.BoxGeometry(.011,l,w),MM.main);m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V3(0,1,0),q.clone().sub(p).normalize());for(const c of[p,q]){const k=add(new T.CylinderGeometry(w*.62,w*.62,.015,28),MM.main,c.x,c.y,c.z);k.rotation.z=PI/2;const h=add(new T.CylinderGeometry(w*.27,w*.27,.022,6),MM.steel,c.x,c.y,c.z);h.rotation.z=PI/2}};
 const dn=E.clone().sub(S).normalize(),fw=W.clone().sub(E).normalize();
 // манжета, где лапа соединяется с железом
 const c1=S.clone().addScaledVector(dn,-.022),c2=S.clone().addScaledVector(dn,.03);seg(c1,c2,.079,.07,PM.strap,40);ring(c1,dn,.078,.0065,MM.acc);ring(c2,dn,.069,.0065,MM.acc);seg(c2,c2.clone().addScaledVector(dn,.008),.066,.05,MM.dark,40);
 {const a=V3(1,0,0),b=dn.clone().cross(a).normalize(),c=S.clone().addScaledVector(dn,.004);for(let i=0;i<10;i++){const t=i/10*2*PI,q=add(new T.SphereGeometry(.0075,14,10),MM.acc);q.position.copy(c).addScaledVector(a,cos(t)*.0745).addScaledVector(b,sin(t)*.0745)}}
 const top=c2;for(const x of[-.034,.034])bar(top,E,.02,x);G=parts.low;for(const x of[-.029,.029])bar(E,W,.017,x);
 G=parts.up;seg(top,at(top,E,.8),.02,.02,MM.dark);G=parts.low;let q=add(new T.CylinderGeometry(.031,.031,.05,36),MM.dark,E.x,E.y,E.z);q.rotation.z=PI/2;q=add(new T.CylinderGeometry(.009,.009,.15,20),MM.steel,E.x+.004,E.y,E.z);q.rotation.z=PI/2;
 // поршень и пружина
 seg(at(E,W,.06),at(E,W,.5),.0165,.0165,MM.acc);seg(at(E,W,.5),at(E,W,.55),.0195,.0195,MM.dark);seg(at(E,W,.5),W,.0085,.0085,MM.steel);
 {const p=[],a=V3(1,0,0),b=fw.clone().cross(a).normalize();for(let i=0;i<=120;i++){const t=i/120*2*PI*6.5;p.push(at(E,W,.56+.36*i/120).addScaledVector(a,cos(t)*.0155).addScaledVector(b,sin(t)*.0155))}add(new T.TubeGeometry(new T.CatmullRomCurve3(p),260,.0032,8),MM.cop)}
 // светящаяся колба сзади
 const g1=at(E,W,.16,0,-.04),g2=at(E,W,.8,0,-.034);seg(g1,g2,.0115,.0115,MM.glow,20);for(const t of[0,.33,.66,1]){const c=g1.clone().lerp(g2,t);seg(c.clone().addScaledVector(fw,-.0045),c.clone().addScaledVector(fw,.0045),.015,.015,MM.dark,20)}
 // трубки
 for(const[x,m,r]of[[-.046,MM.cop,.0052],[.046,MM.rub,.006]])add(new T.TubeGeometry(new T.CatmullRomCurve3([at(top,E,.05,x*.9,-.03),at(top,E,.7,x*1.15,-.06),at(E,W,.4,x*1.1,-.055),at(E,W,.95,x*.55,-.018)]),50,r,10),m);
 // шестерёнки: соседние крутятся в разные стороны, скорость зависит от числа зубцов
 const gx=E.x+.064,gr=(R0,n,x,y,z,sp,m,h=5,ph=0)=>{const g=new T.Group(),k=new T.Mesh(gear(R0,n,.013,h),m);g.add(k);g.position.set(x,y,z);g.rotation.y=PI/2;G.add(g);GEARS.push([k,sp,ph]);const c=add(new T.CylinderGeometry(R0*.24,R0*.24,.024,20),MM.steel,x,y,z);c.rotation.z=PI/2;return g};
 const u=.0033,N=[16,10,8],rr=N.map(n=>n*u),v0=.7,p1=E.clone().addScaledVector(fw,rr[0]+rr[1]),bw=V3(0,-.35,1).normalize(),p2=p1.clone().addScaledVector(fw.clone().multiplyScalar(.75).addScaledVector(V3(0,.1,-1),.62).normalize(),rr[1]+rr[2]);
 const an=(a,b)=>Math.atan2(b.y-a.y,-(b.z-a.z)),mesh2=(na,pa,nb,th)=>PI+th-(-((na*(th-pa)/(2*PI))%1)+.5)*2*PI/nb;
 const t01=an(E,p1),ph1=mesh2(N[0],0,N[1],t01),t12=an(p1,p2),ph2=mesh2(N[1],ph1,N[2],t12);
 gr(rr[0],N[0],gx,E.y,E.z,v0,MM.acc);gr(rr[1],N[1],gx,p1.y,p1.z,-v0*N[0]/N[1],MM.main,4,ph1);gr(rr[2],N[2],gx,p2.y,p2.z,v0*N[0]/N[2],MM.cop,0,ph2);
 gr(.043,14,E.x-.056,E.y,E.z,-v0,MM.main);
 // кронштейн: держит вторую и третью шестерёнки, оси входят в раму лапы
 {const px=gx-.0165,on=p=>V3(px,p.y,p.z),wr=at(E,W,.93),ax=(p,x0,x1,r)=>{const k=add(new T.CylinderGeometry(r,r,x1-x0,20),MM.steel,(x0+x1)/2,p.y,p.z);k.rotation.z=PI/2};
  bar(on(p1),on(p2),.019,0);bar(on(p2),on(wr),.019,0);bar(on(p1),on(wr),.013,0);
  ax(p1,E.x+.02,gx+.004,.0068);ax(wr,W.x+.02,px+.004,.0068);ax(p2,px,gx+.004,.0068);
  for(const p of[p1,wr]){const k=add(new T.CylinderGeometry(.0125,.0125,.012,24),MM.acc,E.x+.039,p.y,p.z);k.rotation.z=PI/2}}
 // запястье и лапа с когтями
 G=parts.foot;add(new T.SphereGeometry(.027,32,24),MM.dark,W.x,W.y,W.z);q=add(new T.TorusGeometry(.028,.005,12,40),MM.acc,W.x,W.y,W.z);q.rotation.x=PI/2-.3;
 const was=G.children.length; // дальше стопа: её двигаем назад, под плечо
 const pl=(sx,sy,sz,y,z,m,t0,t1)=>{const g=new T.SphereGeometry(1,48,24,0,2*PI,t0,t1);const k=add(g,m,.083,y,z);k.scale.set(sx,sy,sz);return k};
 pl(.05,.03,.058,.036,.372,MM.dark,0,PI);for(const[z,sc,m]of[[.352,1.08,MM.main],[.374,1.12,MM.acc],[.395,1.06,MM.main]]){const g=new T.TorusGeometry(.044*sc,.0115,14,40,PI),k=add(g,m,.083,.034,z);k.scale.set(1.08,.82,1.25)}
 pl(.052,.011,.062,.012,.374,MM.rub,0,PI);
 for(let i=0;i<4;i++){const o=(i-1.5),x=.083+o*.0265,z=.42-abs(o)*.0085;q=add(new T.CylinderGeometry(.014,.014,.0225,24),MM.acc,x,.036,z);q.rotation.z=PI/2;seg(V3(x,.036,z),V3(x+o*.002,.027,z+.03),.0128,.0115,MM.main,20);add(new T.SphereGeometry(.0132,20,14),MM.dark,x+o*.002,.027,z+.031);taper([V3(x+o*.002,.03,z+.033),V3(x+o*.003,.041,z+.052),V3(x+o*.004,.034,z+.074),V3(x+o*.005,.009,z+.09)],.0088,MM.steel)}
 // манометр: показывает давление пара
 G.children.slice(was).forEach(m=>m.position.z-=.13);G=parts.up;
 {const d=V3(.62,.12,.78).normalize(),p=S.clone().addScaledVector(d,.083),g=new T.Group();g.position.copy(p);g.quaternion.setFromUnitVectors(V3(0,0,1),d);G.add(g);const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#f3e8cf';x.fillRect(0,0,256,256);x.lineWidth=13;for(const[a,b,k]of[[.75,1.7,'#4d8a45'],[1.7,2.0,'#e0a52c'],[2.0,2.25,'#c4342a']]){x.strokeStyle=k;x.beginPath();x.arc(128,128,88,a*PI,b*PI);x.stroke()}x.strokeStyle='#2a1c12';x.lineWidth=6;for(let i=0;i<=10;i++){const a=(.75+i*.15)*PI;x.beginPath();x.moveTo(128+cos(a)*70,128+sin(a)*70);x.lineTo(128+cos(a)*96,128+sin(a)*96);x.stroke()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const b=new T.Mesh(new T.CylinderGeometry(.029,.029,.016,40),MM.dark);b.rotation.x=PI/2;g.add(b);const f=new T.Mesh(new T.CircleGeometry(.0265,40),new T.MeshStandardMaterial({map:t,roughness:.4}));f.position.z=.0085;g.add(f);const rm=new T.Mesh(new T.TorusGeometry(.028,.0042,12,44),MM.acc);rm.position.z=.0085;g.add(rm);needle=new T.Group();const k=new T.Mesh(new T.BoxGeometry(.0028,.02,.002),new T.MeshStandardMaterial({color:'#b3241c'}));k.position.y=.008;needle.add(k);needle.position.z=.0105;g.add(needle)}
 // труба и пар
 const pi=[V3(.1,.355,.148),V3(.135,.35,.133),V3(.158,.38,.12),V3(.16,.425,.116)];add(new T.TubeGeometry(new T.CatmullRomCurve3(pi),30,.0095,14),MM.cop);ring(pi[3],V3(0,1,0),.0105,.0038,MM.acc);
 {const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);for(let i=0;i<6;i++){const p=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,opacity:0}));G.add(p);steam.push(p)}}
 return parts}
function tick(t){for(const[g,s,p]of GEARS)g.rotation.z=p+t*s;if(needle)needle.rotation.z=.55-sin(t*1.3)*.5-sin(t*9)*.05;steam.forEach((p,i)=>{const a=(t*.32+i/6)%1;p.position.set(.16+sin(i*7+t)*.012*a,.43+a*.2,.114-a*.05);p.scale.setScalar(.02+a*.085);p.material.opacity=.5*(1-a)*min(1,a*6)})}
// Склеиваем неподвижные детали одного цвета в одну фигуру: видеокарте легче нарисовать один предмет, чем сто
function glue(G){for(const m of new Set(G.children.filter(q=>q.isMesh).map(q=>q.material))){const P=[],N=[],set=G.children.filter(q=>q.isMesh&&q.material===m);
  for(const q of set){q.updateMatrix();const e=(q.geometry.index?q.geometry.toNonIndexed():q.geometry.clone()).applyMatrix4(q.matrix);for(const v of e.attributes.position.array)P.push(v);for(const v of e.attributes.normal.array)N.push(v);G.remove(q)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));const o=new T.Mesh(g,m);o.castShadow=m===MM.main||m===MM.dark||m===PM.strap;G.add(o)}return G}
return{PA,strapD,tone,patch,mech,tick,glue,gear,MM}};
