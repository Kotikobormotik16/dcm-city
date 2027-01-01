// Коты-герои. У всех одно тело и один скелет, а внешность у каждого своя. Общий код зверей — в beast.js.

/* ---------- внешность: эти числа можно менять ---------- */
// muz — длина мордочки, ear — высота ушей, cheek — ширина щёк, wide — ширина тела
// skin — цвет кожи под тёмной и под светлой шерстью, fine — густота шерсти (1 — вся)
// len — длина шерсти, ruff — пышность воротника, tail — пышность хвоста
// baby — котёнок: во сколько раз голова больше, чем у взрослого кота
// eyes — глаза: up и lo — насколько открыты веки, sl — хитрый наклон, pup — ширина зрачка, color — цвет
window.CATS={
 // characters/felix.html, вариант «Хитрый»
 felix:{muz:1.12,ear:1.62,cheek:.52,wide:1,len:1,ruff:1,tail:1,notch:true,
  eyes:{er:.29,ex:.42,ey:.1,up:.44,lo:.56,sl:.24,pup:.3,hl:.8,color:['#b9c41a','#4f8a10']},
  dark:[[.011,.011,.015],[.03,.024,.022]],light:[[.62,.58,.53],[.95,.92,.87]],nose:'#33262a'},
 // characters/purga.html, вариант «Дикая с гор»
 purga:{muz:1.14,ear:1.72,cheek:.56,wide:1.08,len:1.2,ruff:1.35,tail:1.25,white:true,
  eyes:{er:.28,ex:.42,ey:.1,up:.54,lo:.58,sl:.29,pup:.2,hl:.85,color:['#a9daf2','#2c78bd']},
  dark:[[.34,.29,.31],[.42,.36,.38]],light:[[.60,.60,.62],[.93,.93,.94]],nose:'#d58a8c',
  smile:[[.07,-.43],[.17,-.455],[.28,-.445]]}, // линия рта: [в сторону, вверх-вниз]
 // characters/kogot.html, вариант «Громила» с золотистой лапой. mid — цвет меха между тёмными полосками и светлой грудкой
 kogot:{muz:1.18,ear:1.36,cheek:.64,wide:1.2,len:.7,ruff:.8,tail:.8,tabby:true,
  eyes:{er:.265,ex:.42,ey:.11,up:.44,lo:.54,sl:.32,pup:.18,hl:.85,color:['#f2d23e','#a8780e']},
  dark:[[.011,.005,.003],[.022,.010,.006]],mid:[[.135,.042,.012],[.25,.085,.026]],light:[[.42,.24,.115],[.70,.44,.24]],nose:'#7d463c',
  smile:[[.06,-.42],[.15,-.465],[.25,-.5]]},
 // characters/alex.html, вариант «Тень» без вещей. slim — стройное тело с длинными лапами, ghost — умеет становиться невидимым
 alex:{muz:1.02,ear:1.58,cheek:.42,wide:1,len:.36,ruff:.7,tail:.36,slim:true,ghost:true,
  eyes:{er:.3,ex:.425,ey:.085,up:.6,lo:.62,sl:.23,pup:.2,hl:.85,color:['#58d0bc','#0c6a66']},
  dark:[[.038,.048,.066],[.082,.102,.138]],light:[[.6,.62,.65],[.9,.92,.95]],nose:'#b8706a',
  smile:[[.07,-.43],[.17,-.455],[.26,-.455]],smileR:[[.07,-.43],[.18,-.44],[.3,-.39],[.37,-.32]]}, // ухмылка: один уголок рта выше
 // characters/kitten.html, котёнок «Звёздочка» из лаборатории Клыка. Живёт дома, играть за него нельзя. eyeR — цвет правого глаза
 kitten:{baby:1.3,muz:.84,ear:1.5,cheek:.62,wide:1.04,len:1.05,ruff:1.05,tail:1.15,fine:2,coat:'plain',socks:true,eyeR:['#f7c04a','#a8641a'],
  eyes:{er:.315,ex:.47,ey:.03,up:.86,lo:.74,sl:-.2,pup:.5,hl:1.15,color:['#a9daf2','#2c78bd']},
  dark:[[.012,.012,.016],[.035,.03,.034]],light:[[.60,.58,.55],[.94,.92,.89]],skin:[[.0188,.0168,.02],[.616,.6,.576],[.068,.068,.08]],nose:'#3a2b30',
  smile:[[.06,-.42],[.14,-.45],[.23,-.425],[.29,-.385]]},
};

/* ---------- форма ---------- */
window.makeCat=(T,SUN,look,tape)=>window.makeBeast(T,SUN,({L,max,min,abs,floor,clamp,mix,ss,n3,norm,cap,ell,smin,smax,chain,curve,lerp3,eyeE,socket,headAt,eye})=>{
const h={muz:look.muz,ear:look.ear,earx:.8,cheek:look.cheek},wide=look.wide,fine=look.fine||1,thin=Math.sqrt(fine),K=look.tabby&&window.makeKogot(T); // K — вещи Когтя
function baseF(x0,y,z){const x=abs(x0),m=h.muz;let d=ell(x,y,z,0,.12,-.12,.93,.8,.92);d=smin(d,ell(x,y,z,.46,-.2,.12,h.cheek,.42,.5),.25);
 d=smin(d,cap(x,y,z,[0,.38,.62],[0,-.1,.92*m],.24,.13),.22);d=smin(d,ell(x,y,z,.17,-.3,.8*m,.24,.19,.24),.12);d=smin(d,ell(x,y,z,0,-.5,.66*m,.2,.14,.2),.12);
 return d}
function headF(x0,y,z){const x=abs(x0),m=h.muz;let d=baseF(x0,y,z);
 d=socket(d,x0,y,z);
 if(LINES){if(z>.45&&y<0)d=smax(d,-(mouth(x0,y,z)-.014),.05)}else{d=smax(d,-cap(x,y,z,[0,-.2,1.07*m],[0,-.38,1.05*m],.012,.012),.05);d=smax(d,-cap(x,y,z,[0,-.4,1.02*m],[.27,-.41,.84*m],.014,.01),.05)}
 if(y>.1){const zs=1.9,ez=-.14;let e=cap(x,y,(z-ez)*zs,[.5,.5,0],[h.earx,h.ear,0],.4,.035)/1.45;e=smax(e,-cap(x,y,(z-ez-.2)*zs,[.52,.55,0],[h.earx-.015,h.ear-.14,0],.33,.02)/1.45,.05);if(look.notch&&x0>0)e=smax(e,-(L(x-.98,y-1.28,(z-ez)*.4)-.13),.02);if(K&&x0<0)e=smax(e,-(L(x-.93,y-1.08,(z-ez)*.4)-.12),.02);d=smin(d,e,.12)}
 return d}
// стройный кот: видны мышцы на плечах и бёдрах
function slimBody(x0,y,z){const x=abs(x0);let d=chain(x0,y,z,[[0,.55,.2],[0,.565,-.08],[0,.555,-.27]],[.132,.108,.121],.03);
  d=smin(d,ell(x0,y,z,0,.51,.17,.122,.138,.155),.05);d=smin(d,cap(x0,y,z,[0,.59,.21],[0,.7,.33],.115,.098),.085);d=smin(d,ell(x,y,z,.092,.54,.195,.054,.1,.08),.03);d=smin(d,ell(x,y,z,.085,.44,.235,.042,.075,.05),.03);
  d=smin(d,chain(x,y,z,LEGS.front,[.062,.045,.035],.02),.035);d=smin(d,chain(x,y,z,LEGS.hind,[.094,.058,.035,.034],.025),.04);d=smin(d,ell(x,y,z,.088,.46,-.265,.062,.125,.105),.035);
  const[,kn,hk]=LEGS.hind;d=smin(d,ell(x,y,z,mix(kn[0],hk[0],.35),mix(kn[1],hk[1],.35),mix(kn[2],hk[2],.35)-.008,.037,.05,.05),.025);d=smin(d,ell(x,y,z,.085,.326,.196,.049,.078,.051),.025);
  for(const p of[LEGS.front[2],LEGS.hind[3]]){d=smin(d,ell(x,y,z,p[0],.032,p[2]+.032,.046,.034,.06),.025);for(const i of[-1,0,1])d=smin(d,ell(x,y,z,p[0]+i*.024,.027,p[2]+.078-abs(i)*.009,.0145,.022,.02),.01)}return d}
function body(X,y,z){if(look.slim)return slimBody(X/wide,y,z);const x0=X/wide,s=x0>0;let d=cap(x0,y,z,[0,.49,.2],[0,.5,-.26],.145,.14);d=smin(d,ell(x0,y,z,0,.45,0,.13,.13,.25),.08);d=smin(d,cap(x0,y,z,[0,.52,.22],[0,.68,.38],.14,.105),.1);
  const f=[[.085,.44,.21],[.085,.26,.19],[.08,.06,.21]].map(p=>[s?p[0]:-p[0],p[1],p[2]]),b=[[.09,.42,-.26],[.105,.27,-.19],[.1,.17,-.33],[.1,.05,-.30]].map(p=>[s?p[0]:-p[0],p[1],p[2]]);
  const cut=K&&s; // тут вместо живой лапы механическая: от живой остаётся только плечо
  d=smin(d,cut?cap(x0,y,z,f[0],[.085,.37,.2],.082,.062):chain(x0,y,z,f,K?[.084,.054,.044]:[.075,.046,.04],.03),.06);d=smin(d,chain(x0,y,z,b,[.11,.062,.036,.036],.04),.06);
  for(const p of cut?[b[3]]:[f[2],b[3]]){d=smin(d,ell(x0,y,z,p[0],.034,p[2]+.035,.052,.036,.068),.03);for(const i of[-1,0,1])d=smin(d,ell(x0,y,z,p[0]+i*.027,.028,p[2]+.085-abs(i)*.01,.016,.024,.022),.012)}return d}
// линия рта, если она нарисована по точкам: находим эти точки на мордочке
const onFace=(x,y)=>{let z=1.5;for(let i=0;i<200;i++){const d=baseF(x,y,z);if(d<.002)break;z-=d*.6}return[x,y,z]};
const LINES=look.smile&&[[onFace(0,-.19),onFace(0,-.29),onFace(0,-.385)],...[-1,1].map(q=>[onFace(0,-.385),...(q>0&&look.smileR||look.smile).map(p=>onFace(p[0]*q,p[1]))])];
// узоры горожан (look.coat): 0 — тёмная шерсть, .5 — средняя (mid), 1 — светлая
function pattern(part,p,n){const[x0,y,z]=p,x=x0/(part=='body'?wide:1),k=look.coat,b=part=='body',hd=part=='head',big=hd?1.15:7,wob=(n3(p[0]*big*3,p[1]*big*3,p[2]*big*3)-.5);
 const chest=b?ss(.03,-.03,abs(x)+wob*.06-.095)*ss(.14,.28,z)*ss(.25,.4,y):0,snout=hd?ss(.1,-.1,L(x*.9,(y+.34)*1.1,z-.95)-.42+wob*.15):0,sock=b?ss(.2,.14,y+wob*.05):0;
 if(k=='tux')return max(chest,snout,sock);
 if(k=='spots'){const v=n3(p[0]*big+4,p[1]*big,p[2]*big+look.ear*9);return max(ss(.5,.56,v),chest,snout,sock*.9)}
 if(k=='stripes'){const w=b?z*34+abs(x)*6+wob*3:hd?(y>.15?x*13:y*9+abs(x)*4)+wob*2:(z*30-y*30)+wob*2,s=ss(.15,.6,Math.sin(w))*(b?ss(.12,.2,y):1);return max(.5*(1-s),chest,snout*.95)}
 if(k=='siam')return b?ss(.1,.34,y+wob*.05):hd?ss(.25,.75,L(x,y+.12,(z-.8)*.8)+wob*.2)*(y>.5&&abs(x)>.35?ss(.85,.55,y):1):0;
 // tips — светлый, а кончики ушей, хвоста и лапок цветные. socks — белая грудка и носочки
 if(k=='tips')return hd?1-ss(h.ear-.52,h.ear-.2,y+wob*.12)*ss(.2,.4,abs(x)):b?ss(.1,.21,y+wob*.05):1-ss(.84,.95,y+wob*.05);
 if(look.socks)return max(chest*ss(.05,.4,n[2]-n[1]*.5),sock);
 return max(chest*(look.bib||0),0)} // plain — одного цвета
// внутри уха у котёнка светлый пушок и розовая кожа
const earMid=p=>{const t=(p[1]-.76)/(h.ear-.96),w=mix(.2,.05,clamp(t));return t<0||t>1?0:ss(w,w*.45,abs(abs(p[0])-mix(.56,.77,t)))*ss(0,.15,t)*ss(1,.8,t)}; // 1 — самая середина уха
const inEar=(part,p,n)=>part=='head'&&n[2]>0?earMid(p)*ss(.1,.5,n[2]):0;
let stripes;function tone(part,p,n){if(look.slim)return 0;if(look.coat){const q=pattern(part,p,n);return look.baby?max(q,inEar(part,p,n)*.7):q}if(K){stripes??=K.tone(eyeE,mouth,h,TAIL);return clamp(.5-.5*stripes(part,part=='body'?[p[0]/wide,p[1],p[2]]:p,n))}if(look.white)return part!='head'?1:p[1]>.6&&n[2]>.3?mix(1,.72,ss(.3,.7,n[2])*ss(.6,.8,p[1])):mix(.5,1,ss(0,.085,mouth(...p)));
 if(part!='body')return 0;const[x,y,z]=p;
 const w=(n3(x*22,y*16,z*22)-.5)*.07;return ss(.02,-.02,abs(x)+w-.1)*ss(.18,.3,z)*ss(.3,.42,y)*ss(.1,.35,n[2]-n[1]*.3);}
const TAIL=curve(look.baby?[[0,.53,-.36],[-.01,.56,-.49],[-.03,.68,-.59],[-.06,.82,-.6],[-.09,.94,-.53]]:look.slim?[[0,.57,-.33],[-.01,.6,-.5],[-.04,.74,-.66],[-.09,.96,-.68],[-.12,1.14,-.56]]:[[0,.53,-.36],[-.01,.57,-.52],[-.04,.74,-.64],[-.09,.95,-.62],[-.12,1.1,-.5]],14);
// суставы лап: от плеча или бедра вниз до стопы
const LEGS=look.slim?{front:[[.085,.47,.21],[.085,.27,.19],[.08,.055,.21]],hind:[[.09,.47,-.26],[.105,.3,-.19],[.1,.195,-.33],[.1,.05,-.30]]}:{front:[[.085,.44,.21],[.085,.26,.19],[.08,.06,.21]],hind:[[.09,.42,-.26],[.105,.27,-.19],[.1,.17,-.33],[.1,.05,-.30]]};
const mouth=(x0,y,z)=>{if(z<.45||y>0)return 9;if(LINES){let d=9;for(const l of LINES)for(let i=0;i<l.length-1;i++)d=min(d,cap(x0,y,z,l[i],l[i+1],0,0));return d}const x=abs(x0),m=h.muz;return min(cap(x,y,z,[0,-.2,1.07*m],[0,-.38,1.05*m],0,0),cap(x,y,z,[0,-.4,1.02*m],[.27,-.41,.84*m],0,0))};
// Направление и длина шерсти. Все зоны переходят друг в друга плавно, чтобы не было швов.
function fur(part,p,n){const[x,y,z]=p,ax=abs(x),s=x>0?1:-1;let c,l,w=1,lift=.55;
 if(part=='tail')return{c:null,l:.15*look.tail,w,lift:.6};
 if(part=='head'){
  c=lerp3(norm([x*1.05,y+.05,z-.98]),norm([x*.45,-.85,-.5]),ss(.15,-.75,z));
  l=.24*mix(.4,1,ss(.75,-.1,z));lift=mix(.5,.34,ss(-.1,.5,z));const bk=ss(.0,-.65,z)*ss(.6,-.2,y);l*=mix(1,2.6,bk);lift=mix(lift,.42,bk);
  const ck=ss(.45,.8,ax)*ss(.35,-.1,y)*ss(.7,.25,z)*ss(-.55,.0,z);l*=mix(1,look.slim?1.15:2.,ck);c=lerp3(c,norm([x*1.2,-.75,-.35]),ck*.8);lift=mix(lift,.62,ck);
  const ew=ss(.62,1.0,y)*ss(.22,.42,ax)*ss(.4,.2,z);
  if(ew>0){const inn=ss(.15,.55,n[2]),t=ss(.7,h.ear,y);c=lerp3(c,lerp3(norm([s*.2,1,-.1]),norm([-s*.4,.9,.35]),inn),ew);l=mix(l,mix(mix(.2,.09,t),mix(.36,.17,ss(.75,1.2,y)),inn),ew);lift=mix(lift,mix(.45,.7,inn),ew);w=mix(1,1.4,ew);
   const tip=ss(h.ear-.13,h.ear-.03,y);l=mix(l,look.slim?.13:look.baby?.11:.42,tip);lift=mix(lift,.3,tip);c=lerp3(c,[s*.15,1,0],tip)}
  const de=eyeE(x,y,z);if(de<1.2){l*=mix(.42,1,ss(.05,.9,de));lift=mix(.22,lift,ss(.1,.9,de));w=mix(1.4,w,ss(.2,1.2,de))}
  const mo=mouth(x,y,z),fz=ss(.6,.8,z);if(fz>0){l=mix(l,min(max(l,.055*ss(.1,.55,de)),.085),fz);lift=mix(lift,.3,fz);w=mix(w,1.35,fz)}
  if(K){l=mix(min(l,.028),l,ss(.06,.13,K.strapD(x,y,z)));if(x<0&&z>.2&&L(x-K.PA[0],y-K.PA[1])<.36)l=min(l,.02)} // под повязкой и ремешком шерсть прижата
  if(mo<.14)l=min(l,mix(.016,.075,ss(.02,.14,mo)));
  return{c,l:l*mix(1,look.len,.45),w,lift}}
 const f=ss(.05,.32,z)*ss(.34,.5,y)*ss(.8,.15,n[1]),g=ss(.43,.24,y);
 c=lerp3(norm([x*.9,-.55,-1]),norm([x*2.2,-1,-.15]),f);c=lerp3(c,norm([x*.4,-1,-.25]),g);
 l=mix(.095,.135,f);l=mix(l,.055,g);l=mix(l,.028,ss(.2,.1,y));l=mix(l,.013,ss(.1,.045,y));if(look.baby)l=max(l,.024+.02*ss(.03,.14,y));l+=.03*ss(.52,.4,y)*(1-g)*ss(.3,-.4,n[1]);lift=mix(.5,.65,f);
 if(y>.5&&z>.12){const nk=ss(.11,.0,headAt(x,y,z))*ss(.42,.3,z);l*=mix(1,.42,nk);lift=mix(lift,.2,nk)}
 if(K){const lg=ss(.5,.43,y)*ss(.12,.17,z)*ss(-.02,.04,x);l*=mix(1,.2,lg);lift=mix(lift,.25,lg)}
 if(look.slim){l*=mix(1,.75,ss(.52,.42,y));lift*=.72}
 return{c,l:l*look.len*mix(1,look.ruff,ss(.14,.26,z)*ss(.36,.46,y)),w,lift}}
const spread=a=>a.map(([x,y,z])=>[x*wide,y,z]);
return{
 size:1,bareLeft:!!K,gloveSize:look.len>1?1.2:look.slim?1.04:1.15,toe:.3,gallop:[4.2,5.4],lying:.14,
 baseF,headF,body,tone,fur,
 eyes:look.eyes,paleLid:look.white,soft:look.white||look.tabby||!!look.coat,lite:fine<.4,eyeSides:K?[1]:null,mid:look.mid,tick:K&&K.tick,root:look.white?.35:0,
 head:look.baby?{hs:.138*look.baby,hp:[0,.79+.12*(look.baby-1),.47],rot:[.1,.12,-.04]}:look.slim?{hs:.132,hp:[0,.762,.4],rot:[.05,.12,-.03]}:{hs:.138,hp:[0,.79,.47],rot:[.1,.12,-.04]},headBox:[[-1.25,-.85,-1.2],[1.25,1.75,1.3]],box:[[-.24*wide,-.02,-.52],[.24*wide,.84,.55]],
 tail:TAIL,tailR:look.slim?[.034,.02]:[.045,.032],tailBox:[[-.3,-.02,-.8],[.55,1.25,.36]],
 ghost:look.ghost,hips:[0,look.slim?.55:.5,-.2],chest:[0,look.slim?.55:.5,.02],neck:look.slim?[0,.6,.22]:[0,.55,.25],
 front:spread(LEGS.front),hind:spread(LEGS.hind),
 bend:{split:-.03,top:[.5,.35],hind:[.18,.11],front:[.14,.085],leg:[.33,.29],chest:[-.17,.12]},
 dark:look.dark,light:look.light,
 count:look.slim?{body:60000,tail:15000}:{body:52000*fine,tail:15000*fine},furWidth:look.slim?[.0036,.0034]:[.0040/thin,.0038/thin],
 skin(part,p,n){if(look.white){if(part=='head'&&p[1]>.72&&abs(p[0])>.3&&n[2]>.3){const t=ss(.7,1,p[1]);return[.66,.60-.05*t,.62-.05*t]}
   const t=part=='head'&&p[2]>.6?ss(.085,.045,mouth(...p)):0;return[mix(.66,.5,t),mix(.63,.4,t),mix(.65,.42,t)]}
  const w=tone(part,p,n);if(look.slim)return part=='head'&&p[1]>.72&&abs(p[0])>.3&&n[2]>.3?[.05,.045,.052]:[.024,.030,.041];if(K)return part=='head'&&p[1]>.72&&abs(p[0])>.3&&n[2]>.3?[.16,.09,.06]:w<.3?[.02,.011,.006]:w>.65?[.40,.26,.15]:[.15,.075,.034];if(part=='head'&&p[1]>.72&&abs(p[0])>.3&&n[2]>.3){const t=ss(.7,1,p[1]);return[.012+.09*t,.01+.045*t,.012+.045*t]}if(look.baby){const e=inEar(part,p,n),q=lerp3(look.skin[0],look.skin[1],w);return lerp3(q.map(v=>v*1.25),[.72,.36,.35],e)}if(look.skin)return look.mid?w<.5?lerp3(look.skin[0],look.skin[2],w*2):lerp3(look.skin[2],look.skin[1],w*2-1):lerp3(look.skin[0],look.skin[1],w);return[.006+.2*w,.006+.18*w,.008+.16*w]},
 // [сколько шерстинок, где не растут, толщина]
 headFur:(E,rnd,inBody)=>[[34000*fine,p=>inBody(p)||(look.baby&&p[2]>-.17&&rnd()<.75*earMid(p))||(K&&p[0]<0&&p[2]>.3&&L(p[0]-K.PA[0],p[1]-K.PA[1])<.27)||(p[2]>0&&eyeE(...p)<.13)||(p[2]>.93*h.muz&&abs(p[0])<.1&&p[1]>-.2&&p[1]<0),.0034*.138/.14/thin],[46000*fine,p=>rnd()>ss(.6,.95,p[1])*ss(.2,.42,abs(p[0]))*(look.baby&&p[2]>-.17?1-.8*earMid(p):1),.0044*.138/.14/thin]],
 whiskerTone:1,whiskerWidth:.0024*.138/.14,
 whiskers(wk,R,E){for(const s of[-1,1]){for(let i=0;i<11;i++){const r=i%3,c=floor(i/3);wk([s*(.2+c*.045),-.25-r*.055,h.muz*(1.0-c*.05)],[s*1,.22-r*.16+R()*.1,.28-c*.12],1.25+R()*.55,.5)}for(let i=0;i<(K&&s<0?0:3);i++)wk([s*(E.ex-.05+i*.05),E.ey+E.er*E.up+.1,.62],[s*(.25+i*.15),1,.35],.6+R()*.2,.42)}},
 // механическая лапа: каждую часть крепим к своей косточке, поэтому она сгибается вместе со скелетом
 wear:K&&(attach=>{const m=K.mech();for(const[n,bone]of[['up','fL0'],['low','fL1'],['foot','fL2']]){const g=K.glue(m[n]),o=new T.Group();g.scale.x=wide;o.add(g);attach(bone,o,[0,0,0])}}),
 nose:{y:-.12,color:look.nose,size:1.2},
 // рисуем линию рта тонкими трубочками: к концам они сужаются
 extras(g){if(K)K.patch(g,{baseF,smin,...eye()});if(LINES)LINES.forEach((l,j)=>{const c=new T.CatmullRomCurve3(l.map(p=>new T.Vector3(p[0],p[1],p[2]+.006))),n=30,t=new T.TubeGeometry(c,n,.0075,7),a=t.attributes.position,v=new T.Vector3();
  for(let i=0;i<a.count;i++){const e=floor(i/8)/n,o=c.getPointAt(e);v.fromBufferAttribute(a,i).sub(o).multiplyScalar(j?mix(1,.12,e*e):.8).add(o);a.setXYZ(i,v.x,v.y,v.z)}g.add(new T.Mesh(t,new T.MeshStandardMaterial({color:K||look.slim?'#24120c':'#5a3d42',roughness:.8})))})},
}},tape);
