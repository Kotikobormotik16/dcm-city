// Рисунки всех монет. Их рисует код, поэтому они чёткие в любом размере. Этим файлом пользуются и игра, и страница coins/coins.html
window.coinArt = (() => {
const {sin,cos,PI,abs}=Math;let uid=0,seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const at=(r,a)=>[100+r*cos(a),100+r*sin(a)],P=(r,a)=>at(r,a).map(v=>v.toFixed(1)).join(' ');
const loop=(n,f)=>'M'+[...Array(n)].map((_,i)=>P(f(i*2*PI/n),i*2*PI/n)).join('L')+'Z';
const stops=(...c)=>c.map((q,i)=>`<stop offset="${i/(c.length-1)}" stop-color="${q}"/>`).join('');
const lin=(id,...c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops(...c)}</linearGradient>`;
const rad=(id,x,y,r,...c)=>`<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${stops(...c)}</radialGradient>`;
const svg=(name,body)=>`<svg viewBox="0 0 200 200" role="img" aria-label="${name}">${body}</svg>`;

/* 1. Зырк: стеклянный глаз в бронзовой оправе. Зрачок узкий днём и широкий ночью */
seed=11;const rays=[...Array(110)].map((_,i)=>{const a=i*2*PI/110+rnd()*.04;return[a,24+rnd()*22,64+rnd()*10,rnd()]});
function eye(s){const k='e'+uid++,n=1-abs(s.hour-13)/13,w=7+36*(1-Math.min(1,n*1.5));
return svg('Зырк',`<defs>${lin(k+'m','#ffe2ae','#b98544','#6d4420','#d09a56')}${rad(k+'i',.5,.5,.5,'#f4f07a','#b9d84e','#4f9a3f','#1c4a2c')}${rad(k+'v',.5,.5,.5,'rgba(0,0,0,0)','rgba(0,0,0,0)','rgba(0,0,0,0)','rgba(0,14,8,.75)')}</defs>
<ellipse cx="106" cy="110" rx="96" ry="94" opacity=".4"/><path d="${loop(120,a=>95+2.2*Math.sign(sin(a*30)))}" fill="url(#${k}m)" stroke="#432710" stroke-width="1.5"/><circle cx="100" cy="100" r="80" fill="#2b180a"/><circle cx="100" cy="100" r="76" fill="url(#${k}i)"/>
<g stroke-linecap="round">${rays.map(([a,b,c,q])=>`<path d="M${P(b,a)}L${P(c,a+.03)}" stroke="${q<.5?'#e9f59a':'#1f5a30'}" stroke-width="${1+q*1.4}" opacity=".5"/>`).join('')}</g><circle cx="100" cy="100" r="76" fill="url(#${k}v)"/>
<path d="M100 38C${100+w*1.25} 66 ${100+w*1.25} 134 100 162C${100-w*1.25} 134 ${100-w*1.25} 66 100 38Z" fill="#07100b"/><ellipse cx="73" cy="66" rx="17" ry="11" fill="#fff" opacity=".85" transform="rotate(-38 73 66)"/><circle cx="130" cy="137" r="6" fill="#fff" opacity=".45"/>`)}

/* 2. Искра: уголёк, внутри которого не гаснет огонь */
seed=23;const coal=[...Array(11)].map((_,i)=>[86+rnd()*12,(i+rnd()*.45)*2*PI/11]),coalD='M'+coal.map(q=>P(...q)).join('L')+'Z';
const cracks=coal.map(([r,a],i)=>{const b=a+(rnd()-.5)*.5,c=a+(rnd()-.5)*.25;return`M${P(30,b)}L${P(50+rnd()*8,c+.12)}L${P(68,c-.08)}L${P(r-5,a)}`+(i%2?`M${P(56,c+.1)}L${P(74,c+.36)}`:'')}).join('');
function ember(){const k='s'+uid++;return svg('Искра',`<defs>${lin(k+'c','#5b5450','#2b2624','#151211')}${rad(k+'g',.5,.55,.5,'#fff3b0','#ffb035','#e2501a','rgba(120,20,0,0)')}<linearGradient id="${k}f" x1="0" y1="0" x2="0" y2="1">${stops('#ff7a1f','#ffc23d','#fff6c8')}</linearGradient></defs>
<path d="${coalD}" transform="translate(6 10)" opacity=".4"/><path d="${coalD}" fill="url(#${k}c)" stroke="#0c0a09" stroke-width="3" stroke-linejoin="round"/>${coal.map((q,i)=>{const z=coal[(i+1)%11];return`<path d="M${P(...q)}L${P(...z)}L${P(62,(z[1]+(i===10?2*PI:0)+q[1])/2)}Z" fill="${['#8a7f78','#000','#6a605b'][i%3]}" opacity=".28"/>`}).join('')}
<path class="glow" d="${cracks}" fill="none" stroke="#ff4a12" stroke-width="7" stroke-linejoin="round" opacity=".9"/><path d="${cracks}" fill="none" stroke="#ffd25a" stroke-width="2.6" stroke-linejoin="round"/><circle class="glow" cx="100" cy="106" r="62" fill="url(#${k}g)"/>
<path d="M102 48C108 68 134 82 132 114C131 136 117 149 100 149C82 149 68 136 68 116C68 103 75 95 79 86C82 94 86 97 90 98C86 78 92 62 102 48Z" fill="url(#${k}f)" stroke="#a32c08" stroke-width="2.5"/><path d="M101 99C106 111 116 116 115 130C114 139 108 144 100 144C91 144 85 138 85 130C85 119 97 113 101 99Z" fill="#fffbe6"/>`)}

/* 3. Янтарик: окаменевшая смола. Внутри застыло что-нибудь древнее */
const blob=loop(90,a=>84+7*sin(a*2+.6)+4*sin(a*3+2)+2*sin(a*5));
const INSIDE={
'Стрекоза':'<g fill="#fff1c0" opacity=".5" stroke="#5c2a05" stroke-width="1.5"><ellipse cx="70" cy="82" rx="33" ry="8.5" transform="rotate(14 70 82)"/><ellipse cx="130" cy="82" rx="33" ry="8.5" transform="rotate(-14 130 82)"/><ellipse cx="73" cy="102" rx="29" ry="7.5" transform="rotate(-13 73 102)"/><ellipse cx="127" cy="102" rx="29" ry="7.5" transform="rotate(13 127 102)"/></g><g fill="#3d1a04"><circle cx="100" cy="66" r="9"/><ellipse cx="100" cy="87" rx="8" ry="15"/><path d="M96 98L98 150Q100 154 102 150L104 98Z"/></g><circle cx="95" cy="63" r="3.4" fill="#ffd88a"/><circle cx="105" cy="63" r="3.4" fill="#ffd88a"/>',
'Перо':'<g transform="rotate(32 100 100)"><path d="M100 42C122 62 124 104 102 134L98 134C76 104 78 62 100 42Z" fill="#5a2806" opacity=".85"/><path d="M100 46V160" stroke="#ffe2a0" stroke-width="3" stroke-linecap="round"/><path d="M100 64L88 74M100 64L112 74M100 80L84 92M100 80L116 92M100 96L85 108M100 96L115 108M100 112L90 122M100 112L110 122" stroke="#ffd27a" stroke-width="1.6" opacity=".75"/></g>',
'Папоротник':'<g fill="none" stroke="#3f3d0a" stroke-linecap="round"><path d="M88 156C96 122 96 96 118 74C132 60 146 74 136 86C129 93 120 86 125 80" stroke-width="5"/><path d="M93 136L70 130M94 122L68 112M97 108L74 94M102 95L84 76M95 134L116 136M97 120L122 122M101 106L126 110" stroke-width="7"/></g>'};
function amber(s){const k='a'+uid++;return svg('Янтарик',`<defs>${rad(k+'b',.62,.68,.75,'#ffe58a','#ffb62e','#e27c0c','#8c3a04')}<clipPath id="${k}c"><path d="${blob}"/></clipPath></defs>
<path d="${blob}" transform="translate(6 10)" fill="#e27c0c" opacity=".28"/><path d="${blob}" fill="url(#${k}b)" stroke="#7a3203" stroke-width="2.5"/><g clip-path="url(#${k}c)"><path d="M6 128C50 110 80 158 194 118V200H6Z" fill="#fff0a0" opacity=".22"/>${INSIDE[s.in]}<g fill="none" stroke="#fff4c4" stroke-width="1.6" opacity=".8"><circle cx="52" cy="126" r="5"/><circle cx="62" cy="139" r="3"/><circle cx="147" cy="126" r="4"/><circle cx="154" cy="62" r="3"/></g><path d="M22 92C24 52 54 26 92 22C64 36 42 58 36 96Z" fill="#fff" opacity=".6"/><path d="M170 118C164 144 146 164 122 172C142 156 156 140 160 116Z" fill="#fff" opacity=".25"/></g>`)}

/* 4. Луник: чем больше луны, тем дороже монета */
const CRATER=[[62,72,13],[92,48,8],[60,118,17],[96,150,9],[118,86,15],[142,122,12],[134,58,8],[104,118,7],[158,90,6],[36,94,6]];
function moon(s){const k='m'+uid++,D={1:'M112 8A92 92 0 1 0 112 192A104 104 0 0 1 112 8Z',5:'M104 8A92 92 0 0 0 104 192C98 160 110 130 101 100C94 70 109 40 104 8Z',10:'M100 8a92 92 0 1 0 .01 0Z'}[s.v];
return svg('Луник',`<defs>${rad(k+'b',.35,.3,.95,'#ffffff','#dfe3ea','#9aa4b8','#4c566e')}<clipPath id="${k}c"><path d="${D}"/></clipPath></defs>${s.v<10?'<circle cx="100" cy="100" r="92" fill="none" stroke="#56627a" stroke-width="2" stroke-dasharray="3 7"/>':''}
<path d="${D}" transform="translate(5 8)" opacity=".45"/><path d="${D}" fill="url(#${k}b)"/><g clip-path="url(#${k}c)">${CRATER.map(([x,y,r])=>`<circle cx="${x+1.4}" cy="${y+1.6}" r="${r}" fill="#fff" opacity=".75"/><circle cx="${x}" cy="${y}" r="${r}" fill="#8791a6"/><circle cx="${x+r*.16}" cy="${y+r*.18}" r="${r*.8}" fill="#aab3c4"/>`).join('')}<path d="${D}" fill="none" stroke="#fff" stroke-width="7" opacity=".55"/><path d="${D}" fill="none" stroke="#3c465c" stroke-width="2.5"/></g>`)}

/* 5. Осколок: кусок древнего диска. Соберёшь четыре — получится целый */
const CUT=[[0,'M100 100L112 74L98 52L108 4A96 96 0 0 1 196 92L160 104L134 92Z',12,-12],[1,'M100 100L134 92L160 104L196 92A96 96 0 0 1 90 196L96 160L84 132Z',12,12],[2,'M100 100L84 132L96 160L90 196A96 96 0 0 1 6 82L40 90L66 82Z',-13,11],[3,'M100 100L66 82L40 90L6 82A96 96 0 0 1 108 4L98 52L112 74Z',-12,-13]];
const relic='<circle cx="100" cy="100" r="80" class="l"/><circle cx="100" cy="100" r="88" class="l" stroke-dasharray="2 9" stroke-width="6"/><path d="M34 118L70 62L88 88L108 50L166 118" class="l" stroke-width="5"/><path d="M96 72L108 50L122 67L114 74L107 67Z" class="q"/><path d="M28 132C40 122 50 122 60 132S82 142 92 132S114 122 124 132S146 142 156 132S168 124 173 130M42 150C52 141 62 141 72 150S94 159 104 150S126 141 136 150S152 156 158 150" class="l" stroke-width="4.5"/><circle cx="144" cy="58" r="11" class="q"/><path d="M144 38V32M162 46L167 42M164 60H171M126 46L121 42" class="l" stroke-width="3.5"/>';
function shard(s){const k='o'+uid++,open=s.open;return svg('Осколок',`<defs>${lin(k+'b','#b9d8bf','#5f9683','#2f6259','#1d413f')}${CUT.map(([i,d])=>`<clipPath id="${k}${i}"><path d="${d}"/></clipPath>`).join('')}</defs><style>.l{fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}</style>
${CUT.map(([i,d,x,y])=>`<g class="piece" data-x="${x}" data-y="${y}" style="transform:translate(${open?x:0}px,${open?y:0}px) rotate(${open?(i%2?-3:3):0}deg)"><path d="${d}" transform="translate(4 7)" fill="#0e2424"/><path d="${d}" fill="url(#${k}b)"/><g clip-path="url(#${k}${i})"><g transform="translate(1.5 1.8)" style="stroke:#d6efd6;fill:#d6efd6" opacity=".6">${relic}</g><g style="stroke:#143331;fill:#143331">${relic}</g><path d="${loop(40,a=>30+14*sin(a*3))}" transform="translate(${i%2?40:-46} ${i>1?30:-30})" fill="#c98b4e" opacity=".3"/></g><path class="edge" d="${d}" fill="none" stroke-linejoin="round"/></g>`).join('')}`)}

/* 6. Шорох: тонкая звонкая пластинка, по которой навсегда разошёлся звук */
const wob=(r,p)=>loop(120,a=>r+r*.055*sin(a*7+p)+r*.03*sin(a*4-p));
function rustle(){const k='h'+uid++,C=['#e8d9b8','#d99a6a','#a8627c','#5a6fa8','#4aa0b0','#a9d2c0','#e6d8a8','#c98a78'];
return svg('Шорох',`<defs>${lin(k+'b','#f3ead2','#c98f7a','#6a6f9c','#3f8fa0','#dfe6cc')}<mask id="${k}h"><path d="${wob(97,0)}" fill="#fff"/><circle cx="100" cy="100" r="13" fill="#000"/></mask></defs><path d="${wob(97,0)}" transform="translate(5 9)" opacity=".4"/><g mask="url(#${k}h)"><path d="${wob(97,0)}" fill="url(#${k}b)"/>${[86,74,62,50,38,27].map((r,i)=>`<g class="wave" style="animation-delay:${.42-i*.07}s"><path d="${wob(r,i*.8)}" fill="${C[i+1]}" opacity=".5"/><path d="${wob(r,i*.8)}" fill="none" stroke="#2a2f45" stroke-width="3.4" opacity=".7"/><path d="${wob(r-1.8,i*.8)}" fill="none" stroke="#fff" stroke-width="1.7" opacity=".75"/></g>`).join('')}<path d="M20 70L90 0H128L10 124Z" fill="#fff" opacity=".2"/></g><circle cx="100" cy="100" r="13" fill="none" stroke="#2a2f45" stroke-width="3"/><path d="${wob(96,0)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".6"/>`)}
return { eye, ember, amber, moon, shard, rustle, INSIDE };
})();
