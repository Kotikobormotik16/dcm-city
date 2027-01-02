// Общая заготовка для зверей: из описания (spec) собирает тело, шерсть, скелет и движения.
// Описание котов лежит в cats.js, собаки — в dogbody.js. Так один код работает для всех.
// tape — «запись» долгих вычислений. Помощник (worker.js) лепит зверя отдельно от игры и отдаёт запись,
// а игра по готовой записи собирает его почти сразу: tape.rec — записываем, tape.play — берём готовое.
window.makeBeast=(T,SUN,makeSpec,tape)=>{
const RIMC='#d8ecff',NBONES=24;
/* ---------- математика ---------- */
let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const {hypot:L,max,min,abs,sin,cos,PI,sqrt,floor}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const h3=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-floor(s)};
const n3=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z),f=ss(0,1,x-i),g=ss(0,1,y-j),h=ss(0,1,z-k),q=(a,b,c)=>h3(i+a,j+b,k+c);
 return mix(mix(mix(q(0,0,0),q(1,0,0),f),mix(q(0,1,0),q(1,1,0),f),g),mix(mix(q(0,0,1),q(1,0,1),f),mix(q(0,1,1),q(1,1,1),f),g),h)};
const norm=v=>{const l=L(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function cap(x,y,z,a,b,r1,r2){const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return L(px-bx*h,py-by*h,pz-bz*h)-mix(r1,r2,h)}
function ell(x,y,z,cx,cy,cz,rx,ry,rz){const a=(x-cx)/rx,b=(y-cy)/ry,d=(z-cz)/rz,k0=L(a,b,d),k1=L(a/rx,b/ry,d/rz);return k1<1e-6?-min(rx,ry,rz):k0*(k0-1)/k1}
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const grad=(f,x,y,z,e=.002)=>norm([f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)]);
const chain=(x,y,z,p,r,k)=>{let d=9;for(let i=0;i<p.length-1;i++)d=smin(d,cap(x,y,z,p[i],p[i+1],r[i],r[i+1]),k);return d};
const curve=(p,n)=>new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a))).getPoints(n).map(v=>[v.x,v.y,v.z]);
/* ---------- форма -> сетка ---------- */
const play=tape&&tape.play,taped=f=>(...a)=>{if(play){const[r,s]=play.shift();seed=s;return r}const r=f(...a);if(tape)tape.rec.push([r,seed]);return r};
const mesh=taped(mesh0),strands=taped(strands0);
function mesh0(f,mn,mx,cell){const N=[0,1,2].map(i=>Math.ceil((mx[i]-mn[i])/cell)),X=N[0]+1,Y=N[1]+1,Z=N[2]+1,v=new Float32Array(X*Y*Z),id=(i,j,k)=>i+X*(j+Y*k);
 for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)v[id(i,j,k)]=f(mn[0]+i*cell,mn[1]+j*cell,mn[2]+k*cell);
 const vi=new Int32Array(X*Y*Z).fill(-1),P=[],Nn=[],I=[];
 for(let k=0;k<N[2];k++)for(let j=0;j<N[1];j++)for(let i=0;i<N[0];i++){let c=0,s=[0,0,0];const c0=v[id(i,j,k)];if(abs(c0)>cell*2.5)continue;
  for(let a=0;a<8;a++)for(let b=0;b<3;b++){if(a&(1<<b))continue;const q=a|(1<<b),A=[a&1,a>>1&1,a>>2&1],B=[q&1,q>>1&1,q>>2&1],u=v[id(i+A[0],j+A[1],k+A[2])],w=v[id(i+B[0],j+B[1],k+B[2])];
   if((u<0)!==(w<0)){const t=u/(u-w);for(let m=0;m<3;m++)s[m]+=mix(A[m],B[m],t);c++}}
  if(c){vi[id(i,j,k)]=P.length/3;const p=[mn[0]+(i+s[0]/c)*cell,mn[1]+(j+s[1]/c)*cell,mn[2]+(k+s[2]/c)*cell],g=grad(f,...p,cell*.25);P.push(...p);Nn.push(...g)}}
 const tri=(a,b,c)=>{const u=[0,1,2].map(i=>P[b*3+i]-P[a*3+i]),w=[0,1,2].map(i=>P[c*3+i]-P[a*3+i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],g=[0,1,2].map(i=>Nn[a*3+i]+Nn[b*3+i]+Nn[c*3+i]);dot(n,g)<0?I.push(a,c,b):I.push(a,b,c)};
 const q=(a,b,c,d)=>{if(a<0||b<0||c<0||d<0)return;tri(a,b,c);tri(a,c,d)};
 for(let k=1;k<N[2];k++)for(let j=1;j<N[1];j++)for(let i=1;i<N[0];i++){const u=v[id(i,j,k)]<0;
  if(u!==(v[id(i+1,j,k)]<0))q(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)]);
  if(u!==(v[id(i,j+1,k)]<0))q(vi[id(i-1,j,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i-1,j,k)]);
  if(u!==(v[id(i,j,k+1)]<0))q(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)])}
 return{P,N:Nn,I}}
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
/* ---------- глаза: все настройки — это числа ---------- */
const RK=1.42,PW=2.5;let S,E,EC,ER;
const edge=(x,y)=>{if(x<0)y+=.13*x*x;const f=1-Math.pow(abs(x),PW);return max(y-E.up*f,-E.lo*f-y)};
function eyeE(x0,y,z,raw){const X=abs(x0)-EC[0],Y=y-EC[1],Z=z-EC[2],c=cos(S.toe),s=sin(S.toe),lx=X*c-Z*s,lz=X*s+Z*c;if(lz<=0)return 9;const l=L(lx,Y,lz),k=ER/E.er/l,a=lx*k,b=Y*k,cs=cos(E.sl),sn=sin(E.sl);return edge(a*cs+b*sn,-a*sn+b*cs)+(raw?0:max(0,l-ER-.1)*7)}
function setE(e){E=e;ER=e.er*RK;let z=1.4;for(let i=0;i<200;i++){const d=S.baseF(e.ex,e.ey,z);if(d<.001)break;z-=d*.6}EC=[e.ex-ER*sin(S.toe),e.ey,z+.012-ER*cos(S.toe)]}
// ямка под глаз и веки вокруг неё
function socket(d,x0,y,z){if(z<=0)return d;const r=L(abs(x0)-EC[0],y-EC[1],z-EC[2]);if(abs(r-ER)<.3){d=smin(d,r-ER*.985,.09);const e=eyeE(x0,y,z,1);if(e<.6)d=smax(d,-max((e-.1)*E.er,ER*.94-r),.03)}return d}
const KEY=norm([0,1,.12]); // тени под животом считаем заранее, как будто свет сверху
/* ---------- шерсть ---------- */
function strands0(m,part,count,sc,skip,tailPts){const{P,N,I,S:light}=m,nT=I.length/3,cum=new Float64Array(nT);let A=0;
 for(let t=0;t<nT;t++){const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3,u=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],w=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]];A+=L(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);cum[t]=A}
 // кожа гнётся только за 4 самыми важными костями: пусть шерсть слушается тех же, иначе она уйдёт под кожу
 if(m.W&&!m.cut4){m.cut4=true;for(let i=0;i<m.W.length;i+=NB){const[x,y]=top4(j=>m.W[i+j]);for(let j=0;j<NB;j++)m.W[i+j]=0;x.forEach((b,j)=>{m.W[i+b]+=y[j]})}}
 const o={root:[],nor:[],dir:[],par:[],sh:[],si:[],sw:[]},cs=part=='head'||part=='jaw'?.1:.017,push=(p,n,d,len,wd,wh,rnd,ao,sd,cv)=>{o.root.push(...p);o.nor.push(...n);o.dir.push(...d);o.par.push(len,wd,wh,rnd);o.sh.push(ao,sd,cv)};
 for(let i=0;i<count;i++){let r=R()*A,lo=0,hi=nT-1;while(lo<hi){const q=(lo+hi)>>1;cum[q]<r?lo=q+1:hi=q}
  let u=R(),v=R();if(u+v>1){u=1-u;v=1-v}const w=1-u-v,a=I[lo*3],b=I[lo*3+1],c=I[lo*3+2],g=(q,j,s)=>q[a*s+j]*w+q[b*s+j]*u+q[c*s+j]*v;
  const p=[g(P,0,3),g(P,1,3),g(P,2,3)],n=norm([g(N,0,3),g(N,1,3),g(N,2,3)]);if(skip(p))continue;
  const f=S.fur(part,p,n);if(!f.c){let best=9,bi=0;tailPts.forEach((q,j)=>{const d=L(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d<best){best=d;bi=j}});const x=tailPts[min(bi+1,tailPts.length-1)],y=tailPts[max(bi-1,0)];f.c=norm([x[0]-y[0],x[1]-y[1],x[2]-y[2]]);if(!f.even)f.l*=mix(.55,1.1,sin(clamp(bi/(tailPts.length-1)*1.15)*PI*.8))}
  // прядки: соседние шерстинки тянутся к общему центру
  let bd=9,cc=null;const q0=p.map(q=>floor(q/cs));for(let X=-1;X<2;X++)for(let Y=-1;Y<2;Y++)for(let Z=-1;Z<2;Z++){const e=[q0[0]+X,q0[1]+Y,q0[2]+Z],q=[(e[0]+h3(...e))*cs,(e[1]+h3(e[1],e[2],e[0]))*cs,(e[2]+h3(e[2],e[0],e[1]))*cs],d=L(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(d<bd){bd=d;cc=q}}
  const cr=h3(cc[0]*31,cc[1]*37,cc[2]*41),cr2=h3(cc[1]*53,cc[2]*31,cc[0]*47),len=f.l*(.68+.32*R())*(.95+.1*cr);
  let t=f.c.map((q,j)=>q+(n3(p[0]*5/sc,p[1]*5/sc,p[2]*5/sc+j*9)-.5)*.16+(j==0?cr-.5:j==1?0:cr2-.5)*.14+(R()-.5)*.3);const dn=dot(t,n);t=norm(t.map((q,j)=>q-n[j]*dn));
  const pull=clamp(len/cs,0,1)*(S.clump??.4);const cl=cc.map((q,j)=>(q-p[j])/max(len,.001)*pull),cd=dot(cl,n);
  const d=t.map((q,j)=>q+clamp(cl[j]-n[j]*cd,-.5,.5));
  const wh=S.tone(part,p,n);push(p,n,d,len,(R()*.5+.75)*f.w,S.soft?clamp(wh+(R()-.5)*.45*(1-abs(wh*2-1)*.7)):R()<wh?1:0,R(),g(light,0,2),g(light,1,2),f.lift*(.8+.4*R()));
  if(m.W){const[x,y]=top4(q=>m.W[a*NB+q]*w+m.W[b*NB+q]*u+m.W[c*NB+q]*v);o.si.push(...x);o.sw.push(...y)}}
 return o}
const furV=`
#ifdef SKIN
attribute vec4 si,sw;uniform mat4 uB[${NBONES}];
#endif
attribute vec3 root,nor,dir;attribute vec4 par;attribute vec3 sh;uniform float uW,uT;uniform vec3 uWet;varying float vT,vWh,vR,vWet;varying vec3 vN,vTn,vP;varying vec2 vS;
void main(){float t=position.y,l=par.x;vec3 d=dir;d.x+=sin(uT*1.7+root.y*9./uW*.0024+par.w*2.)*.05;

#ifdef SKIN
 mat4 M=uB[int(si.x)]*sw.x+uB[int(si.y)]*sw.y+uB[int(si.z)]*sw.z+uB[int(si.w)]*sw.w;
#else
 mat4 M=modelMatrix;
#endif
 float wt=max(uWet.x,uWet.y*smoothstep(uWet.z+.05,uWet.z-.05,(M*vec4(root,1.)).y)); // насколько мокрая эта шерстинка
 float lg=smoothstep(.018,.085,l); // короткая шерсть почти не слипается
 vec3 p=root+nor*l*(sh.z*t-.28*sh.z*t*t)*(1.-.5*wt*lg)+d*l*(.25*t+.62*t*t);vec3 cl=root+.016*sin(root.zxy*41.);p+=((floor(cl*26.)+.5)/26.-cl)*t*t*.75*wt*lg;vec3 tg=nor*(sh.z-.56*sh.z*t)+d*(.25+1.24*t);

 vec4 w=M*vec4(p,1.);vec3 T=normalize(mat3(M)*tg),V=normalize(cameraPosition-w.xyz),s=normalize(cross(T,V));float sc=length(M[0].xyz);
 w.xyz+=s*position.x*uW*par.y*sc*(1.-t*t*.92);vT=t;vWet=wt;vWh=par.z;vR=par.w;vN=normalize(mat3(M)*nor);vTn=T;vP=w.xyz;vS=sh.xy;gl_Position=projectionMatrix*viewMatrix*w;}`;
const furF=`uniform vec3 uSunC,uSkyC,uLampP,uLampC;uniform float uRoot,uGhost;uniform vec3 uRim,uKey,uDark[2],uLight[2],uFlash;
#ifdef MID
uniform vec3 uMid[2];
#endif
uniform float uShade;varying float vT,vWh,vR,vWet;varying vec3 vN,vTn,vP;varying vec2 vS;
float sp(vec3 T,vec3 H,float e){float a=dot(T,H);return pow(max(0.,1.-a*a),e);}
void main(){
#ifdef GHOST
 if(vR<uGhost*.93)discard; // невидимка: почти все шерстинки пропадают, и каждая в свой миг
#endif
 vec2 vs0=vec2(vS.x,vS.y*uShade);vec2 vs=mix(vs0,mix(max(vS,vec2(.6,.34)),vec2(1.),smoothstep(0.,.8,vT)*.72),vWh);vec3 T=normalize(vTn),N=normalize(vN),V=normalize(cameraPosition-vP);
 vec3 blk=mix(uDark[0],uDark[1],vR*vR),wht=mix(uLight[0],uLight[1],vR);vec3 base=mix(blk,wht,vWh);
#ifdef MID
 vec3 md=mix(uMid[0],uMid[1],vR);base=vWh<.5?mix(blk,md,vWh*2.):mix(md,wht,vWh*2.-1.);
#endif

 base*=mix(vec3(1.),mix(vec3(.5),vec3(.27,.27,.29),vWh),vWet); // мокрая шерсть темнее
 float root=mix(mix(mix(.12,.38,vWh),1.,uRoot),1.,smoothstep(0.,.85,vT)),ao=vs.x;vec3 c=base*mix(vec3(.24,.24,.28),vec3(.55,.62,.75),N.y*.5+.5)*ao*uSkyC;
 float nl=dot(N,uKey),wr=clamp((nl+.35)/1.35,0.,1.),tl=dot(T,uKey);c+=base*mix(vec3(1.9,1.75,1.55),vec3(1.75,1.62,1.45),vWh)*wr*sqrt(max(0.,1.-tl*tl*.8))*vs.y*uSunC;
 vec3 H=normalize(uKey+V);float k1=sp(T+N*.12,H,70.),k2=sp(T-N*.1,H,14.);vec3 sc=mix(vec3(.17,.18,.21),vec3(.22),vWh);c+=sc*(k1*.26+k2*.03)*(1.+vWet*mix(3.2,.8,vWh))*clamp(nl*1.6+.3,0.,1.)*vs.y*(.5+vR)*uSunC;
 vec3 Lp=normalize(uLampP-vP);float ln=clamp((dot(N,Lp)+.4)/1.4,0.,1.),lt=dot(T,Lp);c+=(base*1.5*sqrt(max(0.,1.-lt*lt*.8))+sc*sp(T,normalize(Lp+V),30.)*.3)*uLampC*ln*mix(.5,1.,ao); // свет ближайшей лампы или костра
 for(int i=0;i<2;i++){vec3 Lr=normalize(i==0?vec3(.85,.55,-.75):vec3(-.9,.35,-.6));float e=pow(1.-abs(dot(N,V)),3.),b=clamp(dot(N,Lr)*.8+.45,0.,1.);vec3 Hr=normalize(Lr+V);
  c+=uSkyC*uRim*(i==0?.30:.22)*(1.+vWh*.5)*ao*b*(e*mix(.30,.7,vWh)*vT+sp(T,Hr,40.)*.035);}
 gl_FragColor=vec4(c*root+uFlash*(.35+.65*vT),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/* ---------- глаз ---------- */
const eyeV=`varying vec3 vD,vN,vP,vL;void main(){vD=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;gl_Position=projectionMatrix*viewMatrix*w;}`;
const EDGE=`uniform float uUp,uLo,uSl,uSd,uB,uGhost;uniform vec3 uKey;varying vec3 vD,vN,vP,vL;const float K=${RK.toFixed(3)};
vec2 loc(vec2 q){float c=cos(uSl),s=sin(uSl);q.x*=uSd;q*=K;q=vec2(q.x*c+q.y*s,-q.x*s+q.y*c);if(q.x<0.)q.y+=.13*q.x*q.x;return q;}
float lidf(vec2 q){return 1.-pow(abs(q.x),${PW.toFixed(2)});}
float upE(vec2 q){float f=lidf(q);return q.y-mix(uUp,-uLo*.86,uB)*f;}float loE(vec2 q){return -uLo*lidf(q)-q.y;}
`;
const eyeF=EDGE+`uniform vec3 uAllC;uniform float uPup,uHl,uRound;uniform vec2 uLook;uniform vec3 uA,uC;
float h(float n){return fract(sin(n)*43758.5);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
void main(){
#ifdef GHOST
 vec3 gd=normalize(vD);vec2 gq=loc(gd.xy);
 if(vL.z<0.||gd.z<.5||(uGhost>0.&&max(upE(gq),loE(gq))>mix(1.6,0.,smoothstep(0.,.6,uGhost))))discard; // сзади глаза не просвечивают, а у невидимки видно только то, что между веками
#endif
 vec3 d=normalize(vD),N=normalize(vN),V=normalize(cameraPosition-vP),vl=normalize(vL);
 vec2 q=(d.xy-vl.xy/max(vl.z,.35)*.07)*K-uLook-vec2(-uSd*.17,-.02);float r=length(q)/.98,a=atan(q.y,q.x)+3.1416;
 float fb=n1(a*14.+n1(r*6.)*1.5)*.5+n1(a*38.+r*3.)*.3+n1(a*90.)*.2;
 vec3 c=mix(uA,uC,smoothstep(.28,.88,r+(fb-.5)*.28));c*=.62+fb*.72;c*=mix(1.55,.7,smoothstep(-.75,.6,q.y));
 c=mix(c,uC*.12,smoothstep(.8,.99,r));c=mix(c,vec3(.012,.009,.008),smoothstep(.97,1.05,r));
 float ph=mix(mix(.74,.82,uPup),uPup,uRound),p=length(q/vec2(uPup,ph));float s=.07/max(uPup,.12)*.6;c=mix(vec3(.0015),c,smoothstep(1.-s*.5,1.+s,p));
 vec2 g=loc(d.xy);float u=upE(g),l=loE(g);c*=mix(.16,1.,smoothstep(.0,-.36,u))*mix(.5,1.,smoothstep(.0,-.12,l));
 vec3 Rf=reflect(-V,N);vec2 hp=(d.xy*K-vec2(-.24,.3));float k=smoothstep(.15,.09,length(hp*vec2(1.,.85))/uHl),k2=smoothstep(.09,.03,length(d.xy*K-vec2(.24,-.3))/uHl);
 c+=vec3(1.)*k*1.5+uA*k2*.6;c+=vec3(.32,.4,.5)*smoothstep(.15,.95,Rf.y)*.09+vec3(.3,.36,.42)*pow(1.-max(0.,dot(N,V)),4.)*.35;
 gl_FragColor=vec4(c*mix(vec3(1.),uAllC,.55),1.); // в темноте глаза гаснут не до конца: у кошек они и правда светятся
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const lidF=EDGE+`uniform vec3 uAllC;uniform float uPale;void main(){
#ifdef GHOST
 vec3 gd=normalize(vD);vec2 gq=loc(gd.xy);
 if(vL.z<0.||gd.z<.5||(uGhost>0.&&max(upE(gq),loE(gq))>mix(1.6,.045,smoothstep(0.,.6,uGhost))))discard; // у невидимки от чёрных век остаётся тонкая обводка
#endif
 vec3 d=normalize(vD);vec2 q=loc(d.xy);float e=max(upE(q),loE(q)),o=max(q.y-uUp*lidf(q),loE(q));if(d.z<0.||e<0.||o>.34)discard;
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP),H=normalize(uKey+V);vec3 c=mix(vec3(.006,.006,.008),vec3(.62,.58,.60)*(.45+.75*clamp(dot(N,uKey),0.,1.)),uPale*max(smoothstep(.05,.15,o),smoothstep(.06,.2,e)))+vec3(.022)*pow(max(0.,dot(N,H)),10.)+vec3(.05,.045,.045)*smoothstep(.045,.0,e)*smoothstep(-.1,.4,q.y*-1.);
 gl_FragColor=vec4(c*uAllC,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/* ---------- описание зверя ---------- */
S=makeSpec({T,L,max,min,abs,sin,cos,PI,floor,clamp,mix,ss,n3,norm,dot,cap,ell,smin,smax,chain,curve,lerp3,eyeE,socket,headAt:(...p)=>hw(...p),eye:()=>({E,EC,ER})});
const fat=S.lite?1.75:1; // lite — облегчённое тело для прохожих: сетка крупнее, и треугольников в несколько раз меньше
const rg=S.head,hs=rg.hs,u=S.size;
const bf=S.body,tp=S.tail,tr=S.tailR,tf=(x,y,z)=>{let d=9;for(let i=0;i<tp.length-1;i++){const a=i/(tp.length-1),b=(i+1)/(tp.length-1);d=min(d,cap(x,y,z,tp[i],tp[i+1],mix(tr[0],tr[1],a),mix(tr[0],tr[1],b)))}return d};
const rot=new T.Euler(...rg.rot),M=new T.Matrix4().compose(new T.Vector3(...rg.hp),new T.Quaternion().setFromEuler(rot),new T.Vector3(hs,hs,hs)),e=M.clone().invert().elements,m2=M.elements;
const hw=(x,y,z)=>{const far=L(x-rg.hp[0],y-rg.hp[1],z-rg.hp[2])-hs*1.9;return far>.12?far:S.headF(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14])*hs},bx=S.box,bfar=(x,y,z)=>{const q=L(max(0,bx[0][0]-x,x-bx[1][0]),max(0,bx[0][1]-y,y-bx[1][1]),max(0,bx[0][2]-z,z-bx[1][2]));return q>.06?q:bf(x,y,z)},tc=tp[7],trd=max(...tp.map(q=>L(q[0]-tc[0],q[1]-tc[1],q[2]-tc[2])))+.06,tfar=(x,y,z)=>{const q=L(x-tc[0],y-tc[1],z-tc[2])-trd;return q>.05?q:tf(x,y,z)},all=(x,y,z)=>min(hw(x,y,z),bfar(x,y,z),tfar(x,y,z));
function bake(q,n){if(play)return q;q.S=[];for(let i=0;i<q.P.length;i+=3){let p=[q.P[i],q.P[i+1],q.P[i+2]],g=[q.N[i],q.N[i+1],q.N[i+2]];
   if(n=='head'){const[x,y,z]=p;p=[m2[0]*x+m2[4]*y+m2[8]*z+m2[12],m2[1]*x+m2[5]*y+m2[9]*z+m2[13],m2[2]*x+m2[6]*y+m2[10]*z+m2[14]];const a=g;g=norm([m2[0]*a[0]+m2[4]*a[1]+m2[8]*a[2],m2[1]*a[0]+m2[5]*a[1]+m2[9]*a[2],m2[2]*a[0]+m2[6]*a[1]+m2[10]*a[2]])}
   let ao=0;for(const s of[.03,.07,.14])ao+=max(0,s-all(p[0]+g[0]*s,p[1]+g[1]*s,p[2]+g[2]*s))/s;ao=clamp(1-ao*.33)*mix(.55,1,ss(0,.2,p[1]));
   let sh=1,t=.045;for(let j=0;j<9&&t<.6;j++){const d=all(p[0]+KEY[0]*t+g[0]*.02,p[1]+KEY[1]*t+g[1]*.02,p[2]+KEY[2]*t+g[2]*.02);sh=min(sh,clamp(d*7/t+.35));t+=max(.03,d)}q.S.push(ao,mix(.12,1,sh))}return q}
const uT={value:0},LG=window.LIGHT(T),uKey=LG.key,uShade={value:1},uFlash={value:new T.Color(0,0,0)},uWet={value:new T.Vector3(0,0,-99)},hitGlow=new T.Color(0,0,0),uGhost={value:0},shades=c=>({value:c.map(q=>new T.Vector3(...q))}),uDark=shades(S.dark),uLight=shades(S.light),furs=[],uB={value:new Float32Array(NBONES*16)};
const short=new T.BufferGeometry();short.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,.4,0,.5,.4,0,-.5,.75,0,.5,.75,0,0,1,0],3));short.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6]);
 const long=new T.BufferGeometry();{const p=[],ix=[],n=14;for(let i=0;i<n;i++){p.push(-.5,i/n,0,.5,i/n,0);const a=i*2;i<n-1?ix.push(a,a+1,a+2,a+2,a+1,a+3):ix.push(a,a+1,a+2)}p.push(0,1,0);long.setAttribute('position',new T.Float32BufferAttribute(p,3));long.setIndex(ix)}
const fur=(o,g,w,blade=short,skinned=false)=>{const q=new T.InstancedBufferGeometry();q.index=blade.index;q.setAttribute('position',blade.attributes.position);for(const[n,s]of[['root',3],['nor',3],['dir',3],['par',4],['sh',3],...(skinned?[['si',4],['sw',4]]:[])])q.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(o[n]),s));q.instanceCount=o.par.length/4;
  const m=new T.Mesh(q,new T.ShaderMaterial({defines:{...(skinned?{SKIN:1}:{}),...(S.mid?{MID:1}:{}),...(S.ghost?{GHOST:1}:{})},vertexShader:furV,fragmentShader:furF,side:T.DoubleSide,uniforms:{uSunC:LG.sun,uSkyC:LG.sky,uLampP:LG.lampAt,uLampC:LG.lamp,uW:{value:w},uT,uKey,uShade,uB,uFlash,uWet,uGhost,uDark,uLight,uMid:shades(S.mid||S.dark),uRoot:{value:S.root||0},uRim:{value:new T.Color(RIMC)}}}));m.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,skinned?.55:0,0),skinned?1.9:1.5);g.add(m);furs.push({m,w,n:q.instanceCount});return m};
 const skin=(q,part,bend)=>{const b=new T.BufferGeometry(),c=[];for(let i=0;i<q.P.length;i+=3){const p=[q.P[i],q.P[i+1],q.P[i+2]],n=[q.N[i],q.N[i+1],q.N[i+2]],a=S.skin(part,p,n);c.push(...a)}
  b.setAttribute('position',new T.Float32BufferAttribute(q.P,3));b.setAttribute('normal',new T.Float32BufferAttribute(q.N,3));b.setAttribute('color',new T.Float32BufferAttribute(c,3));b.setIndex(q.I);const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
  if(bend){const si=[],sw=[];for(let i=0;i<q.P.length/3;i++){const[x,y]=top4(j=>q.W[i*NB+j]);si.push(...x);sw.push(...y)}b.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));b.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4))}
  const o=bend?new T.SkinnedMesh(b,m):new T.Mesh(b,m);o.castShadow=true;return o};
function makeHead(o){setE(o);seed=77;const g=new T.Group();g.position.set(...rg.hp);g.rotation.copy(rot);g.scale.setScalar(hs);
 const q=bake(mesh(S.headF,...S.headBox,(S.headCell||.05)*(S.lite?1.45:1)),'head');g.add(skin(q,'head'));
 const inBody=p=>{const v=new T.Vector3(...p).applyMatrix4(M);return bf(v.x,v.y,v.z)<-.004};
 S.headFur(E,R,inBody).forEach(([count,skip,w])=>fur(strands(q,'head',count,1/hs*.2,skip),g,w/hs));
 const hw1={root:[],nor:[],dir:[],par:[],sh:[]};const wk=(p,d,l,w)=>{hw1.root.push(...p);hw1.nor.push(...norm(d));hw1.dir.push(0,-.32,-.12);hw1.par.push(l,w,S.whiskerTone,.9);hw1.sh.push(1,1,1)};
 S.whiskers(wk,R,E);fur(hw1,g,S.whiskerWidth/hs,long);furs.at(-1).all=true;/* усы рисуем всегда все: это не шерсть, их всего три десятка */const U=[];
 for(const s of S.eyeSides||[-1,1]){const G=new T.Group();G.position.set(s*EC[0],EC[1],EC[2]);G.rotation.y=s*S.toe;const geo=new T.SphereGeometry(1,S.lite?30:96,S.lite?20:64),u={uUp:{value:0},uLo:{value:0},uSl:{value:0},uSd:{value:s},uB:{value:0},uGhost,uKey,uAllC:LG.all,uPup:{value:0},uHl:{value:1},uRound:{value:S.roundPupil?1:0},uPale:{value:S.paleLid?1:0},uLook:{value:new T.Vector2()},uA:{value:new T.Color()},uC:{value:new T.Color()}};
  const a=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:eyeV,fragmentShader:eyeF,uniforms:u,defines:S.ghost?{GHOST:1}:{}})),b=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:eyeV,fragmentShader:lidF,uniforms:u,side:T.DoubleSide,defines:S.ghost?{GHOST:1}:{}}));a.scale.setScalar(ER);b.scale.setScalar(ER*1.02);G.add(a,b);g.add(G);U.push(u)}
 if(!S.nose.own){const nf=(x0,y,z)=>{const x=abs(x0);let d=cap(x,y,z,[0,.03,0],[.07,.03,-.02],.05,.04);d=smin(d,cap(x,y,z,[0,.0,.01],[0,-.06,0],.045,.022),.05);return smax(d,-L(x-.062,(y-.0)*1.3,z-.045)+.02,.02)},q=mesh(nf,[-.18,-.14,-.12],[.18,.14,.12],.011),b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(q.P,3));b.setAttribute('normal',new T.Float32BufferAttribute(q.N,3));b.setIndex(q.I);
  let z=S.headBox[1][2];for(let i=0;i<200;i++){const d=S.headF(0,S.nose.y,z);if(d<.002)break;z-=d*.6}const n=new T.Mesh(b,new T.MeshPhysicalMaterial({color:S.nose.color,roughness:.38,clearcoat:.6,clearcoatRoughness:.3}));n.position.set(0,S.nose.y,z+.005);n.scale.setScalar(S.nose.size);g.add(n)}
 S.extras?.(g,{mesh,bake,skin,strands,fur});
 g.userData.U=U;live(g,o);return g}
function live(g,o){for(const u of g.userData.U){u.uUp.value=o.up;u.uLo.value=o.lo;u.uSl.value=o.sl;u.uPup.value=o.pup;u.uHl.value=o.hl;u.uA.value.set(o.color[0]);u.uC.value.set(o.color[1])}}
/* ---------- скелет: косточки внутри зверя ---------- */
// Каждая косточка: [имя, родитель, где находится сустав]
const FRONT=S.front,HIND=S.hind;
const side=(p,s)=>[p[0]*s,p[1],p[2]];
const TAILAT=[0,2,4,7,10,12];
const JOINTS=[['hips',null,S.hips],['chest','hips',S.chest],['neck','chest',S.neck],['head','neck',rg.hp]];
for(const[n,s]of[['L',1],['R',-1]]){
 FRONT.forEach((p,i)=>JOINTS.push([`f${n}${i}`,i?`f${n}${i-1}`:'chest',side(p,s)]));
 HIND.forEach((p,i)=>JOINTS.push([`h${n}${i}`,i?`h${n}${i-1}`:'hips',side(p,s)]))}
TAILAT.forEach((q,i)=>JOINTS.push(['t'+i,i?'t'+(i-1):'hips',tp[q]]));
const NB=JOINTS.length,ID={},bones=[],BN={};
JOINTS.forEach(([n,par,p],i)=>{ID[n]=i;const b=new T.Bone(),o=par?JOINTS[ID[par]][2]:[0,0,0];b.position.set(p[0]-o[0],p[1]-o[1],p[2]-o[2]);bones.push(b);BN[n]=b;if(par)BN[par].add(b)});

// Где мы на цепочке суставов: 0 — первый сустав, 1 — второй и так далее. И как далеко от неё.
function along(p,ch){let best=9,u=0;for(let i=0;i<ch.length-1;i++){const a=ch[i],b=ch[i+1],v=[0,1,2].map(j=>b[j]-a[j]),w=[0,1,2].map(j=>p[j]-a[j]),t=clamp(dot(v,w)/dot(v,v)),d=L(w[0]-v[0]*t,w[1]-v[1]*t,w[2]-v[2]*t);if(d<best){best=d;u=i+t}}return[u,best]}
// Веса: какая косточка насколько сильно тянет каждую точку кожи
function weights(q,part){if(play)return;const B=S.bend;const nv=q.P.length/3;let W=new Float32Array(nv*NB);
 for(let i=0;i<nv;i++){const p=[q.P[i*3],q.P[i*3+1],q.P[i*3+2]],[x,y,z]=p,w=j=>i*NB+j;
  if(part=='tail'){let bi=0,bd=9;tp.forEach((t,j)=>{const d=L(x-t[0],y-t[1],z-t[2]);if(d<bd){bd=d;bi=j}});
   let k=0;while(k<5&&TAILAT[k+1]<=bi)k++;W[w(ID.t0+k)]=1;continue}
  const n=(z<B.split?'h':'f')+(x>0?'L':'R'),ch=(z<B.split?HIND:FRONT).map(t=>side(t,x>0?1:-1)),[at,d]=along(p,ch);
  let leg=ss(...B.top,y)*(z<B.split?ss(...B.hind,d):ss(...B.front,d));if(y<B.leg[0])leg=max(leg,ss(...B.leg,y));if(B.mid)leg*=mix(1,ss(...B.mid,abs(x)),ss(.28,.38,y)); // середина живота и груди — это туловище, а не лапы
  const last=ch.length-1;let rest=1;for(let j=last;j>0;j--){const t=ss(j-.2,j==last?j-.02:j+.2,at);W[w(ID[n+j])]+=leg*rest*t;rest*=1-t}W[w(ID[n+0])]+=leg*rest;
  const c=ss(...B.chest,z),k=ss(-.02*u,.15*u,((y-S.neck[1])+(z-S.neck[2]))*.707);
  W[w(ID.hips)]+=(1-leg)*(1-c);W[w(ID.chest)]+=(1-leg)*c*(1-k);W[w(ID.neck)]+=(1-leg)*c*k}
 // сглаживаем веса между соседями, чтобы кожа гнулась мягко
 for(let r=0;r<(part=='tail'?7:5);r++){const S=W.slice(),C=new Float32Array(nv).fill(1);
  for(let t=0;t<q.I.length;t+=3)for(let e=0;e<3;e++){const a=q.I[t+e],b=q.I[t+(e+1)%3];C[a]++;C[b]++;for(let j=0;j<NB;j++){S[a*NB+j]+=W[b*NB+j];S[b*NB+j]+=W[a*NB+j]}}
  for(let i=0;i<nv;i++)for(let j=0;j<NB;j++)S[i*NB+j]/=C[i];W=S}
 q.W=W}
function top4(get){const a=[];for(let j=0;j<NB;j++){const v=get(j);if(v>.004)a.push([v,j])}a.sort((p,q)=>q[0]-p[0]);a.length=min(a.length,4);const s=a.reduce((m,v)=>m+v[0],0)||1;while(a.length<4)a.push([0,0]);return[a.map(v=>v[1]),a.map(v=>v[0]/s)]}

/* ---------- собираем зверя ---------- */
const beast=new T.Group(),rig=new T.Group();beast.add(rig);rig.add(BN.hips);beast.updateMatrixWorld(true);
const skeleton=new T.Skeleton(bones),bind=m=>{beast.add(m);m.bind(skeleton,new T.Matrix4());m.boundingSphere=new T.Sphere(new T.Vector3(0,.55,0),1.9);/* шар вокруг зверя: если он не попал в камеру, видеокарта зверя не рисует */return m};
seed=31;setE(S.eyes);
const bm=bake(mesh(bf,...S.box,.0145*u*fat),'body'),tm=bake(mesh(tf,...S.tailBox,.0145*u*fat),'tail');
weights(bm,'body');weights(tm,'tail');bind(skin(bm,'body',true));bind(skin(tm,'tail',true));
const under=S.under||(()=>false); // под одеждой шерсть не растёт
fur(strands(bm,'body',S.count.body,.2,p=>hw(...p)<-.004||tf(...p)<-.004||under(p)),beast,S.furWidth[0],short,true);
fur(strands(tm,'tail',S.count.tail,.2,p=>bf(...p)<-.004,tp),beast,S.furWidth[1],short,true);
const head=makeHead(S.eyes);head.position.set(0,0,0);BN.head.add(head);
// одежда: та же форма тела, только чуть толще, и гнётся вместе со скелетом
for(const c of S.clothes||[]){const q=mesh(c.f,...c.box,c.cell);weights(q,'body');const g=new T.BufferGeometry(),uv=[],si=[],sw=[];
 for(let i=0;i<q.P.length/3;i++){uv.push(...c.uv([q.P[i*3],q.P[i*3+1],q.P[i*3+2]]));const[x,y]=top4(j=>q.W[i*NB+j]);si.push(...x);sw.push(...y)}
 for(const[n,a,k]of[['position',q.P,3],['normal',q.N,3],['uv',uv,2],['skinWeight',sw,4]])g.setAttribute(n,new T.Float32BufferAttribute(a,k));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(q.I);
 const m=bind(new T.SkinnedMesh(g,c.material));m.castShadow=true}
// вещи, которые крепятся к косточке: ошейник, значок
const attach=(bone,o,p)=>{const j=JOINTS[ID[bone]][2];o.position.set(p[0]-j[0],p[1]-j[1],p[2]-j[2]);BN[bone].add(o)};S.wear?.(attach);

/* ---------- когти: видны только во время удара ---------- */
const CLAWS={};{const geo=new T.ConeGeometry(.0085,.05,8);geo.translate(0,.025,0);const mat=new T.MeshStandardMaterial({color:'#f3ead6',roughness:.35});
 for(const n of['L','R']){const g=CLAWS[n]=new T.Group();for(const i of[-1.5,-.5,.5,1.5]){const c=new T.Mesh(geo,mat);c.position.set(i*.021,-.028,.098-abs(i)*.007);c.rotation.x=1.95;g.add(c)}g.scale.setScalar(.001);BN[`f${n}2`].add(g)}}

/* ---------- перчатки с когтями: надеваются на передние лапы ---------- */
let gloves=[];
function gear(look){for(const g of gloves)g.parent.remove(g);gloves=[];if(!look)return;const[a,b,c,hot]=look,m=(color,o)=>new T.MeshStandardMaterial({color,roughness:.38,metalness:.3,...o}),top=m(a),nail=m(b,hot?{emissive:b,emissiveIntensity:.9}:{}),cuff=m(c),cone=new T.ConeGeometry(.0105,.085,10);cone.translate(0,.04,0);const big=S.gloveSize||1;
 for(const n of S.bareLeft?['R']:['L','R']){const g=new T.Group(),add=(q,k,x,y,z)=>{const o=new T.Mesh(q,k);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
  {add(new T.SphereGeometry(1,22,12,0,PI*2,0,PI*.56),top,0,-.036,.036).scale.set(.062,.052,.08);
   // манжета держится за косточку выше стопы: когда лапа сгибается, она остаётся на месте
   const w=new T.Group(),e=JOINTS[ID[`f${n}1`]][2],f=JOINTS[ID[`f${n}2`]][2],cuffAdd=(q,k,y)=>{const o=new T.Mesh(q,k);o.position.y=y;o.castShadow=true;w.add(o);return o};w.position.set(f[0]-e[0],f[1]-e[1],f[2]-e[2]);cuffAdd(new T.CylinderGeometry(.05,.057,.055,20),cuff,.03);for(const y of[.004,.056])cuffAdd(new T.TorusGeometry(y>.01?.051:.057,.007,8,24),nail,y).rotation.x=PI/2;w.scale.set(big,1,big);BN[`f${n}1`].add(w);gloves.push(w)}
  for(const i of[-1.5,-.5,.5,1.5]){const k=add(cone,nail,i*.0235,-.026,.098-abs(i)*.008);k.rotation.x=1.72;k.rotation.z=-i*.07}
  g.scale.setScalar(big);BN[`f${n}2`].add(g);gloves.push(g)}}

/* ---------- движения ---------- */
// обычный взмах лапой. У перчаток свои взмахи: они лежат в strike.js
const MOVE={y:[.46,.36],z:[.12,.4],out:[1.15,-.6]};
const TAU=PI*2,wrap=a=>a-TAU*Math.round(a/TAU),ang=(a,b)=>Math.atan2(b[2]-a[2],b[1]-a[1]),len2=(a,b)=>L(b[1]-a[1],b[2]-a[2]);
const near=(a,b,speed,dt)=>mix(a,b,1-Math.exp(-speed*dt));
// Две косточки должны дотянуться до точки. Программисты называют это «обратная кинематика».
function reach(sy,sz,ty,tz,l1,l2,bend){const dy=ty-sy,dz=tz-sz,d=clamp(L(dy,dz),abs(l1-l2)+.012,(l1+l2)*.992),f0=Math.atan2(dz,dy),a=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),f1=f0+bend*a,ey=sy+l1*cos(f1),ez=sz+l1*sin(f1);
 return[f1,Math.atan2(sz+d*sin(f0)-ez,sy+d*cos(f0)-ey)]}
// Задняя нога: колено не поднимается выше бедра и не выгибается назад, как у живого зверя.
// up — насколько бедро смотрит вперёд (0 — прямо вниз), fold — насколько согнуто колено
// deep — пёс сидит: тогда колену можно согнуться сильнее
function joints(sy,sz,ty,tz,l1,l2,deep=0){const[f]=reach(sy,sz,ty,tz,l1,l2,-1);let up=wrap(PI-f);const M=1.2+.5*deep,s=.35;if(up>M-s)up=M-s+s*Math.tanh((up-M+s)/s);
 const f1=PI-up,y=sy+l1*cos(f1),z=sz+l1*sin(f1);let fold=wrap(Math.atan2(tz-z,ty-y)-f1);if(fold<-1.8)fold+=TAU;fold=clamp(fold,.2,2.1+.4*deep);return[f1,f1+fold]}
// Сдвиг каждой лапы по времени: рысь (лапы идут накрест) и галоп (сначала задние, потом передние)
const LEGS=[{n:'fL',trot:.5,gal:.56,s:1},{n:'fR',trot:0,gal:.44,s:-1},{n:'hL',trot:0,gal:0,s:1},{n:'hR',trot:.5,gal:.1,s:-1}];
const A={frost:0,phase:0,move:0,gallop:0,air:0,up:0,squash:0,sv:0,lean:0,turn:0,dash:0,pup:0,lookX:0,lookY:0,growl:0,ko:0,hurt:0,hurtSide:1,jaw:0,t:0,flat:[0,0,0,0]};
const Mh=new T.Matrix4(),Mc=new T.Matrix4(),Mi=new T.Matrix4(),v3=new T.Vector3();
// s.pose — поза трюка (их список в tricks.js). pw — насколько она сейчас главная
let skins=null,skinK=1;
function animate(s,dt){A.t+=dt;const t=A.t,P=s.pose,pw=P?P.w:0;if(P&&P.run)s={...s,speed:P.run,ground:true};
 A.move=near(A.move,s.ground?ss(.1,1.4,s.speed):0,12,dt);A.gallop=near(A.gallop,ss(...S.gallop,s.speed),9,dt);
 A.air=near(A.air,s.ground?0:1,s.ground?20:13,dt);A.up=near(A.up,clamp(s.vy/5,-1,1),10,dt);
 A.sv+=(-A.squash*260-A.sv*22)*dt;A.squash+=A.sv*dt;
 A.turn=near(A.turn,clamp(s.turn,-6,6),8,dt);A.lean=near(A.lean,clamp(-s.turn*s.speed*.012,-.24,.24),7,dt);
 A.lookX=near(A.lookX,clamp(s.lookX,-.75,.75),6,dt);A.lookY=near(A.lookY,clamp(s.lookY,-.4,.35),6,dt);
 const g=A.gallop,mv=A.move*(1-A.air),air=A.air,stride=mix(mix(.6,1.02,ss(0,3.2,s.speed/u)),2.1,g);
 if(s.ground)A.phase=(A.phase+s.speed*dt/(stride*u))%1;
 const ph=A.phase*TAU,duty=mix(mix(.64,.5,ss(.5,3,s.speed/u)),.32,g),reachZ=mix(min(stride*duty/2,.19),.27,g);
 // корпус
 const flex=mv*g*.34*cos(ph-.5)+air*mix(.16,-.2,ss(-.6,.6,A.up)),pitch=mv*g*.1*sin(ph+.6)-air*A.up*.42;
 const hp=BN.hips,ch=BN.chest;
 hp.position.y=S.hips[1]+u*(sin(t*1.9)*.0025-A.squash-.02*mv+mv*(1-g)*.012*cos(ph*2)+mv*g*.035*sin(ph-.9));
 hp.rotation.set(pitch-flex*.5+A.squash*.25,0,mv*(1-g)*.035*sin(ph));ch.rotation.set(flex,clamp(A.turn*.035,-.16,.16),-hp.rotation.z*1.6);
 // удар: p идёт от 0 до 1. Сначала замах, потом сам удар, потом лапа возвращается
 const at=s.attack,p=at?at.p:0,spin=at&&at.spin?1:0,swing=spin?ss(.5,.64,p):ss(.26,.5,p),W=at?(spin?ss(0,.14,p)*(1-ss(.8,1,p)):ss(0,.24,p)*(1-ss(.6,1,p))):0,sd=at?(at.both||spin?0:at.paw=='L'?1:-1):0;
 const twist=sd*mix(.3,-.42,swing)*W;hp.rotation.x-=mix(.2,.1,swing)*W*(1-air);ch.rotation.x-=.08*W;ch.rotation.y+=twist;
 // третий удар: прыжок с полным оборотом. hop — высота прыжка, slam — удар об землю
 const hop=spin*sin(PI*clamp((p-.1)/.52)),slam=spin*ss(.5,.62,p)*(1-ss(.7,.95,p));
 rig.position.y=hop*.42;rig.rotation.y=spin*TAU*ss(.1,.6,p);hp.position.y-=spin*.09*(ss(0,.08,p)*(1-ss(.1,.2,p))+slam);hp.rotation.x+=slam*.34-hop*.12;
 // рывок: тело вытягивается в струнку
 A.dash=near(A.dash,s.dash?1:0,s.dash?26:11,dt);const D=A.dash;hp.position.y-=.05*D;hp.rotation.x*=1-D;ch.rotation.x=mix(ch.rotation.x,-.1,D);
 // рычит: припадает к земле. Кусает: отводит голову назад и резко бросает вперёд
 const gr=A.growl=near(A.growl,s.growl?1:0,14,dt),bt=s.bite||0,bw=bt?ss(0,.28,bt)*(1-ss(.75,1,bt)):0,snap=ss(.34,.5,bt);
 A.hurt=near(A.hurt,0,7,dt);hp.position.y-=u*.07*gr;hp.rotation.x+=.15*gr+bw*mix(-.12,.14,snap)-.14*A.hurt;rig.position.x=(gr*.004+A.frost*.0035+(s.burn||0)*.003)*sin(t*58);rig.position.z=u*bw*mix(-.07,.16,snap);
 if(P){hp.position.y=mix(hp.position.y,S.hips[1]+u*(P.y||0),pw);hp.rotation.x=mix(hp.rotation.x,P.hip||0,pw);ch.rotation.x=mix(ch.rotation.x,(P.chest||0)+sin(t*2.4)*.012,pw);const q=(P.bend||0)*pw;hp.rotation.y-=q*.7;ch.rotation.y+=q*1.2}
 const tot=hp.rotation.x+ch.rotation.x;
 BN.neck.rotation.set(-tot*.55+.3*g*mv+.22*D+.34*gr+bw*mix(-.4,.3,snap),A.lookX*.35+clamp(A.turn*.03,-.15,.15)-twist*.8+A.hurt*A.hurtSide*.5,0);
 BN.head.rotation.set(-tot*.4-.26*g*mv-A.lookY*.7+sin(t*1.9+1)*.008-.3*gr+bw*mix(.1,-.15,snap),A.lookX*.6,sin(t*.8)*.015);
 if(P){const n=P.neck||[0,0,0],h=P.head||[0,0,0];[[BN.neck,n,-tot*.55],[BN.head,h,-tot*.4]].forEach(([b,q,k])=>b.rotation.set(mix(b.rotation.x,k+q[0],pw),mix(b.rotation.y,q[1],pw),mix(b.rotation.z,q[2],pw)));
  // кружится не вокруг себя, а вокруг точки сбоку
  const a=P.yaw||0,c=(P.pivot||0)*u;rig.rotation.y+=a;rig.position.x+=c*(1-cos(a))+sin(t*70)*.009*(P.shake||0)*pw;rig.position.z+=c*sin(a)}
 // без сил: валится на бок
 A.ko=near(A.ko,s.ko?1:0,8,dt);const ko=max(A.ko,(P&&P.fall||0)*pw);rig.rotation.z=A.lean*(1-ko)+1.46*ko+(P&&P.roll||0)*pw;rig.position.y+=S.lying*ko+(P&&P.lift||0)*pw*u;
 hp.updateMatrix();ch.updateMatrix();Mh.copy(hp.matrix);Mc.multiplyMatrices(Mh,ch.matrix);
 // лапы
 LEGS.forEach((l,i)=>{const front=l.n[0]=='f',C=front?FRONT:HIND,foot=C[C.length-1],par=front?Mc:Mh,o=JOINTS[ID[front?'chest':'hips']][2],pr=front?tot:hp.rotation.x;
  const p=(A.phase+mix(l.trot,l.gal,g))%1,lift=mix(front?.085:.07,front?.15:.1,g),reachL=front?reachZ:mix(reachZ,.24,g);let z,y,curl,push;
  if(p<duty){const q=p/duty;z=reachL*(1-2*q);y=0;curl=0;push=mix(-.3,.6,q)}
  else{const q=(p-duty)/(1-duty);z=-reachL*cos(PI*q);y=lift*sin(PI*q)*(1+.35*cos(PI*q));curl=1.15*sin(PI*min(1,q*1.25))*(1-q*.4);push=mix(.6,-.3,q)+.5*sin(PI*q)}
  z*=mv;y*=mv;curl*=mv;push*=mv;if(g>0)z+=mv*g*(front?.04:-.01);
  // в прыжке: сначала вытягиваемся, потом готовимся приземлиться
  const up=ss(-.5,.7,A.up),az=front?mix(.1,.17,up):mix(.15,-.17,up),ay=front?mix(.04,.2,up):mix(.13,.03,up);
  z=mix(z,az,air);y=mix(y,ay,air);curl=mix(curl,front?mix(.1,.9,up):mix(.3,1,up),air);push=mix(push,mix(-.1,.7,up),air);
  z=mix(z,front?.32:-.27,D);y=mix(y,front?.2:.08,D);curl=mix(curl,front?-.2:1.1,D);push=mix(push,.8,D);
  if(!front&&hop>0){z=mix(z,.08,hop);y=mix(y,.12,hop)}
  z=mix(z,front?.12:-.08,ko);y=mix(y,front?.1:.04,ko);
  const F=P&&P.feet&&P.feet[l.n];if(F){z=mix(z,F.z,pw);y=mix(y,F.y,pw);curl=mix(curl,F.curl||0,pw);push=mix(push,F.push||0,pw)}
  const wide=F?l.s*(F.out||0)*pw:0;if(!at)BN[l.n+0].rotation.z=wide;
  const hit=front&&at&&(at.both||spin||at.paw==l.n[1])?W:0;
  if(hit){const M=!spin&&!at.both&&at.move||MOVE;z=mix(z,mix(M.z[0],M.z[1],swing),hit);y=mix(y,mix(M.y[0],M.y[1],swing)+.12*sin(PI*swing),hit);curl=mix(curl,mix(1.2,-.35,swing),hit)}
  if(front&&at!==undefined){CLAWS[l.n[1]].scale.setScalar(max(.001,hit*ss(.1,.3,p)));BN[l.n+0].rotation.z=hit*l.s*(spin?mix(1.3,-.05,swing):at?.both?mix(.3,-.12,swing):mix((at?.move||MOVE).out[0],(at?.move||MOVE).out[1],swing))+wide*(1-hit)}
  const fz=foot[2]+z*u,fl=s.ground?clamp(s.floor(l.s*foot[0],fz),-.13,.09):0;A.flat[i]=near(A.flat[i],fl,18,dt);
  // лапа только что коснулась земли: сообщаем, где именно, — там останется след (prints.js)
  const down=s.ground&&p<duty&&mv>.3&&pw<.3&&!ko;if(down&&!l.down&&s.step)s.step(l.s*foot[0],fz,front);l.down=down;
  const fy=foot[1]+max(y,0)*u+A.flat[i]*(1-air)*(1-hit)*(1-ko),b=j=>BN[l.n+j];
  Mi.copy(par).invert();
  if(front){v3.set(l.s*foot[0],fy,fz).applyMatrix4(Mi);const S=C[0],E1=C[1],sy=S[1]-o[1],sz=S[2]-o[2],[f1,f2]=reach(sy,sz,v3.y,v3.z,len2(S,E1),len2(E1,foot),1);
   const r1=wrap(f1-ang(S,E1)),r2=wrap(f2-ang(E1,foot));b(0).rotation.x=r1;b(1).rotation.x=wrap(r2-r1);b(2).rotation.x=curl-pr-r2}
  else{const H=C[2],m=[H[1]-foot[1],H[2]-foot[2]],c=cos(push),n=sin(push);v3.set(l.s*foot[0],fy+m[0]*c-m[1]*n,fz+m[0]*n+m[1]*c).applyMatrix4(Mi);
   const S=C[0],K=C[1],[f1,f2]=joints(S[1]-o[1],S[2]-o[2],v3.y,v3.z,len2(S,K),len2(K,H),(P&&P.deep||0)*pw),r1=wrap(f1-ang(S,K)),r2=wrap(f2-ang(K,H));
   b(0).rotation.x=r1;b(1).rotation.x=wrap(r2-r1);b(2).rotation.x=push-pr-r2;b(3).rotation.x=curl*.8-push}});
 // хвост: волна бежит от основания к кончику
 // у собаки хвост висит, поэтому поднимается в другую сторону
 const back=S.tailDown?-(.1+.2*mv+.3*gr+.25*air):mix(mix(0,.1,mv),.3,max(g*mv,air*.7,D*1.2))*(S.tailStiff??1)+(P&&P.tail||0)*pw*(S.tailDown?-1:.4),wag=max(s.wag||0,(P&&P.wag||0)*pw),sd2=(P&&P.side||0)*pw*.42;
 for(let i=0;i<6;i++){const w=sin(t*mix(1.7,5,mv)-i*.75),amp=mix(.055+i*.012,.05,mv);BN['t'+i].rotation.set(-back*(i<1?.25:i<4?1:.35)+sin(t*1.1-i*.6)*.03+(i?0:-hp.rotation.x*.6)+(P&&P.rise?P.rise[i]||0:0)*pw,clamp(-A.turn*.03,-.14,.14)-sd2,w*amp*(1-ko)+wag*sin(t*13-i*.5)*.2+clamp(A.turn*.022,-.1,.1)-sd2)}
 // глаза: моргаем и смотрим
 const b=(t+1.2)%4.6,bl=b<.17?sin(b/.17*PI):0;A.pup=near(A.pup,(P&&P.pup||0)*pw,7,dt);for(const u of head.userData.U){u.uPup.value=S.eyes.pup+A.pup;u.uB.value=max(bl,A.ko,(P&&P.shut||0)*pw*(u.uSd.value>0?1-(P&&P.peek||0):1));const x=(P&&P.cross||0)*pw;u.uLook.value.set(A.lookX*.1-u.uSd.value*.26*x,A.lookY*.1-.16*x)} // cross — косит глазами на кончик носа
 // пасть
 if(head.userData.jaw){const open=bt?ss(.04,.28,bt)*(1-ss(.46,.53,bt))*.72:max(s.jaw||0,(P&&P.jaw||0)*pw,gr*(.16+.05*sin(t*40)));A.jaw=near(A.jaw,open,bt?45:14,dt);head.userData.jaw.rotation.x=A.jaw-.045;for(const q of head.userData.teeth)q.scale.y=max(.01,ss(.03,.14,A.jaw))}
 // s.frost — сколько на звере инея (0 — нет, 1 — весь в инее): кончики шерсти белеют, и он дрожит
 hitGlow.multiplyScalar(Math.exp(-9*dt));const fz=A.frost=near(A.frost,s.frost||0,6,dt);
 // s.wet — мокрая ли шерсть: [вся, нижняя часть, до какой высоты нижняя]
// s.burn — сколько на звере огня: шерсть мерцает оранжевым
 const fb=(s.burn||0)*(.75+.25*sin(t*17)*sin(t*11));const gh=uGhost.value*(.8+.2*sin(t*3));uFlash.value.setRGB(hitGlow.r+.045*fz+.12*fb+.02*gh,hitGlow.g+.075*fz+.032*fb+.13*gh,hitGlow.b+.115*fz+.002*fb+.12*gh);uT.value=t;if(s.wet){uWet.value.set(...s.wet);const k=1-.68*max(s.wet[0],s.wet[1]);skins??=beast.children.length?(()=>{const l=[];beast.traverse(q=>{if(q.isSkinnedMesh&&q.material.isMeshStandardMaterial&&!l.some(m=>m[0]===q.material))l.push([q.material,q.material.color.clone()])});return l})():null;if(k!==skinK&&skins){skinK=k;for(const[m,c]of skins)m.color.copy(c).multiplyScalar(k)}} /* кожа под мокрой шерстью тоже темнеет */ S.tick?.(t);uShade.value=near(uShade.value,s.sun,9,dt);
 beast.updateMatrixWorld(true);skeleton.update();uB.value.set(skeleton.boneMatrices.subarray(0,NB*16))}
return{group:beast,head,animate,gear,load:(o,y)=>attach('chest',o,[0,y,-.08]),paw:(n,v)=>v.setFromMatrixPosition(BN[`f${n}2`].matrixWorld),land:v=>{A.sv+=clamp(v,0,12)*.17},debug:A,
 // получил удар: вспышка и поворот головы
 hurt(side=1){A.hurt=1;A.hurtSide=side;hitGlow.setRGB(.5,.16,.1)},
 // невидимка: 0 — виден как обычно, 1 — остались глаза и еле заметный блеск
 ghost(k){if(!S.ghost||k===uGhost.value)return;uGhost.value=k;beast.traverse(q=>{const m=q.material;if(!q.isMesh||!m.isMeshStandardMaterial)return;q.castShadow=k<.5&&q.isSkinnedMesh||k<.5&&q.parent===head;if(m.transparent!==k>0){m.transparent=k>0;m.needsUpdate=true}m.opacity=1-.93*k;m.depthWrite=k<.5})},
 // издалека шерстинок нужно меньше: оставляем часть, но делаем их толще. 0 — совсем не рисовать
 // тень у зверя: далёким прохожим она не нужна
 shade(on){if(on===beast.userData.shade)return;beast.userData.shade=on;const v=new T.Vector3();beast.traverse(q=>{if(!q.isMesh)return;if(q.userData.cast===undefined){q.userData.cast=q.castShadow;if(S.lite&&q.castShadow&&!q.isSkinnedMesh){q.updateWorldMatrix(true,false);q.geometry.boundingSphere||q.geometry.computeBoundingSphere();q.userData.cast=q.geometry.boundingSphere.radius*v.setFromMatrixScale(q.matrixWorld).x>.11}}/* зубам и пуговицам своя тень не нужна */q.castShadow=on&&q.userData.cast})},
 detail(part){part=part>0?max(.05,part*(window.TUNE?.fur??1)):0;if(S.lite){const few=part<.55;if(few!==beast.userData.few){beast.userData.few=few;if(!beast.userData.tiny){beast.updateMatrixWorld(true);const v=new T.Vector3();beast.userData.tiny=[];beast.traverse(q=>{if(!q.isMesh||q.isSkinnedMesh||q.geometry.isInstancedBufferGeometry||head.userData.U.some(u=>q.material.uniforms===u))return;q.geometry.computeBoundingSphere();if(q.geometry.boundingSphere.radius*v.setFromMatrixScale(q.matrixWorld).x<.03)beast.userData.tiny.push(q)})}for(const q of beast.userData.tiny)q.visible=!few}} // издалека не рисуем зубы и пуговицы
  for(const f of furs){f.m.visible=part>0;if(f.all)continue;f.m.geometry.instanceCount=Math.ceil(f.n*part);f.m.material.uniforms.uW.value=f.w/Math.sqrt(max(part,.05))}}};
};
