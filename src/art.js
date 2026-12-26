const speaker = 'M3 9H7L12 5V19L7 15H3Z';
const paths = {
  retos: 'M5 21V4Q9 1 13 4T21 4V14Q17 17 13 14T5 14',
  racha: 'M12 21C2 21 3 11 8 8Q8 12 10 12Q14 8 12 2C23 10 21 21 12 21ZM9 20Q9 17 13 14Q16 17 15 20',
  dia: 'M4 5H20V21H4ZM4 10H20M8 3V7M16 3V7M9 15L11 17L15 13',
  practica: 'M12 3A9 9 0 1 0 21 12M12 8A4 4 0 1 0 16 12M12 12L21 3M17 3V7H21',
  duelo: 'M9 13A6 6 0 1 0 9 1A6 6 0 1 0 9 13M13 9A7 7 0 1 1 8 16M7 7H11M15 14V18',
  coleccion: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM18 14V22M14 18H22',
  logros: 'M7 4H17V9Q17 15 12 15Q7 15 7 9ZM7 6H3Q3 12 8 12M17 6H21Q21 12 16 12M12 15V20M8 21H16',
  sonido: speaker + 'M16 9Q19 12 16 15M19 6Q25 12 19 18',
  silencio: speaker + 'M16 10L21 15M21 10L16 15',
  completa: 'M9 3H3V9M15 3H21V9M9 21H3V15M15 21H21V15',
  reducir: 'M3 9H9V3M21 9H15V3M3 15H9V21M21 15H15V21',
  menu: 'M4 6H20M4 12H20M4 18H20',
  elegir: 'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
  reiniciar: 'M4 4V10H10M4.5 10A8 8 0 1 1 4 14',
  seguir: 'M6 4L20 12L6 20Z',
  ayuda: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3M9 9C10 5 17 7 14 11L12 13M12 16V16.3',
  inicio: 'M2 11L12 3L22 11M5 9V21H10V15H14V21H19V9',
  ajustar: 'M3 7H6M12 7H21M3 17H12M18 17H21M9 4A3 3 0 1 0 9 10A3 3 0 1 0 9 4M15 14A3 3 0 1 0 15 20A3 3 0 1 0 15 14',
  izquierda: 'M11 5L4 12L11 19M4 12H21',
  derecha: 'M13 5L20 12L13 19M20 12H3',
  cerca: 'M5 12L12 5L19 12M5 19L12 12L19 19',
  lejos: 'M5 5L12 12L19 5M5 12L12 19L19 12',
  candado: 'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17',
  estrella: 'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
  vida: 'M12 21C10 19 2 14 2 9C2 3 9 2 12 7C15 2 22 3 22 9Q22 13 12 21Z',
};
export const ICONS = Object.fromEntries(Object.entries(paths).map(([name, d]) => [name,
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`,
]));

const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join(''),svg=(body,v='0 0 64 64',a='')=>`<svg aria-hidden="true" viewBox="${v}" ${a}>${body}</svg>`,path=(d,c='none',s='',w=3)=>`<path d="${d}" fill="${c}" ${s?'stroke="'+s+'" stroke-width="'+w+'"':''} stroke-linecap="round" stroke-linejoin="round"/>`,circ=(x,y,r,c,s='none',w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`,group=(tr,b)=>`<g transform="${tr}">${b}</g>`,ink='#102e50',gold='#ffcc36',paper='#fffdf3',red='#f05432',mint='#54dcc0'
function star(x=32,y=32,r=28,c=gold,s=ink){return path('M'+repeat(10,i=>[x+Math.sin(i*.62832)*r*(i%2?.53:1),y-Math.cos(i*.62832)*r*(i%2?.53:1)]+' ')+'Z',c,s,3)}
const icons={
star:star(),play:path('M16 7L55 32 16 57Z',ink,ink,5),pause:path('M20 13V51M44 13V51','none',ink,12),
back:path('M39 12L18 32 39 52M19 32H56','none','currentColor',7),
fire:path('M29 3Q31 22 13 29L11 21Q-6 55 30 60Q61 60 56 24L46 32Q48 14 29 3',red,ink,3)+path('M32 27Q31 35 21 43Q17 57 33 57Q52 52 32 27',gold),
duel:repeat(2,i=>group(i?'translate(64 0) scale(-1 1)':'',path('M7 5L22 9 49 40 39 48 9 20Z',i?mint:'#ff8051',ink)+path('M34 52L52 34M46 46L57 57','none',ink,8)+path('M34 52L52 34','none',gold,4))),
daily:circ(31,32,24,gold,ink,3)+repeat(8,i=>group('rotate('+45*i+' 31 32)',path('M31 1V11','none',ink,4)))+path('M19 33L28 42 45 22','none',ink,6),
target:circ(30,35,25,paper,ink,3)+circ(30,35,17,red)+circ(30,35,10,paper)+circ(30,35,5,red)+path('M30 35L57 7M44 20V10L53 3V12H62L55 20Z',mint,ink,3),
map:path('M4 12L22 6 42 14 60 7V52L42 58 22 50 4 56Z',paper)+path('M22 6L42 14V58L22 50Z','#e6b96e')+path('M11 40Q20 13 32 36T52 24','none','#166a6b',4)+star(50,19,13,red),
podium:path('M4 38H22V57H4Z',mint,paper)+path('M42 44H60V57H42Z','#ff8051',paper)+path('M22 28H42V57H22Z',gold,paper)+star(32,13,11,red,paper),
brush:path('M17 38L46 6Q60 -1 57 14L29 46Z',gold,paper)+path('M4 55Q9 51 11 41Q16 27 29 38Q40 56 4 55Z',mint,paper),
cup:path('M14 14H4Q3 36 26 36M50 14H60Q61 36 38 36','none',gold,5)+path('M13 7H51Q51 35 36 39V50L49 53V58H15V53L28 50V39Q13 35 13 7',gold,paper)+star(32,22,10,red,red),
move:path('M32 4V60M4 32H60M22 14L32 4 42 14M22 50L32 60 42 50M14 22L4 32 14 42M50 22L60 32 50 42','none','currentColor',5),
lock:path('M18 32V21A14 14 0 0 1 46 21V32','none',ink,6)+path('M11 27H53V57H11Z',ink,ink)+circ(32,41,5,paper),
heart:path('M32 56Q-9 26 9 11Q22 2 32 16Q43 2 55 11Q73 26 32 56',red,paper)}
function birdShape(){return path('M55 100L52 134M44 134H62M79 97L75 133M67 133H85','none',ink,6)+path('M82 73L165 93 153 104 101 103 138 117 124 123 69 108','#694b3b',ink,6)+path('M24 42C14 -5 75 -8 88 26Q95 43 119 82C103 126 32 134 20 81Q16 61 24 42','#a87550',ink,6)+path('M24 57Q39 73 72 68Q86 103 104 97Q62 137 29 94Q19 80 24 57','#e3b786')+path('M60 55Q84 26 128 92Q72 104 60 55','#805539',ink,5)+path('M78 60L100 77M75 70L88 81','none','#d79661',4)+path('M28 34L0 45 28 49Z','#ffcd50',ink,5)+circ(48,32,12,'#fff2ca')+circ(46,32,9,ink)+circ(43,28,3,'white')+path('M30 12Q43 2 54 8','none','#e9ae74',4)}
export function songbird(){return svg(birdShape(),'-8 -8 185 148')}
export function logo(){
let letters=['M83 15Q61 -5 32 3Q0 11 0 66Q0 126 46 125Q73 124 86 102L60 80Q38 106 38 63Q38 23 60 46Z','M0 0H37V78Q44 100 54 78V0H91V77Q91 125 45 125Q0 125 0 77Z','M0 122L25 0H78L100 122H62L59 101H39L36 122ZM43 74H56L50 30Z','M0 122V0H52Q98 0 92 47Q90 67 73 74L99 122H57L37 80V122ZM37 29V56Q56 56 56 42Q56 27 37 29Z','M0 0H91V35H64V122H26V35H0Z']
let word=(i,x,y,s,r)=>group(`translate(${x} ${y}) rotate(${r}) scale(${s})`,`<path fill-rule="evenodd" d="${letters[i]||'M0 0H38V87H78V122H0Z'}"/>`)
let shapes=word(0,27,144,1.03,-4)+word(1,125,137,1,-2)+word(2,217,133,1,0)+word(3,322,132,1,1)+word(4,422,135,1,2)+word(2,502,141,1,3)
let la='M225 77C268 57 309 -7 262 23C232 43 250 93 206 111Q252 94 277 113M335 67C321 32 268 106 297 105Q311 103 334 69Q312 127 361 87'
let bird=group('translate(393 11) scale(.86)',birdShape())
let script=[34,17].map((v,i)=>path(la,'none',i?'#fffdf1':ink,v)).join('')
let underline=path('M43 310Q288 242 589 302Q276 275 43 310Z','#de2344','#fff8ec',5)

return svg(group('translate(4 12) rotate(-5 310 159)',`<g class="bird">${bird}</g>`+script+group('translate(16 0) skewX(-6)',[[12,ink,22],[8,'#2272ad',13],[0,ink,13],[0,'#fffdf1',1]].map(([y,c,w])=>`<g transform="translate(0 ${y})" fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round">${shapes}</g>`).join('')+underline)),'-8 -6 640 362','class="logo pop"')}
for (const [name, drawing] of Object.entries({
  racha: icons.fire, dia: icons.daily, practica: icons.target, duelo: icons.duel,
  retos: icons.map, ranking: icons.podium, coleccion: icons.brush, logros: icons.cup, vida: icons.heart,
  seguir: icons.play, estrella: icons.star,
})) ICONS[name] = svg(drawing);

function portrait(id, happy) {
  const luz = id === 'luz', memo = id === 'memo';
  const skin = luz ? '#e3a16e' : memo ? '#c97849' : '#a95537';
  const hair = luz ? '#fff3d4' : ink;
  const shirt = luz ? '#af3945' : memo ? '#246860' : '#ffbc43';
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="50" fill="${luz ? '#409986' : memo ? '#f3ae50' : '#79c8be'}"/>
    ${luz ? '<circle cx="52" cy="20" r="17" fill="#cbb7ae"/>' : ''}
    <path fill="${shirt}" d="M10 80Q14 68 50 66Q86 68 90 80A50 50 0 0 1 10 80"/>
    <path fill="#803e30" d="M38 56H62V75Q50 91 38 75Z"/>
    ${memo ? '<path fill="#fff1c7" d="M35 65L50 81L65 65L72 69L61 86L50 81L39 86L28 69Z"/><path fill="#183c3e" d="M26 71H32V87H68V71H74V94Q50 106 26 94Z"/>' : ''}
    ${luz ? '<path fill="none" stroke="#ffdb82" stroke-width="4" stroke-dasharray="1 5" stroke-linecap="round" d="M30 70Q50 110 70 70"/>' : ''}
    <path fill="${hair}" d="M22 47Q12 13 48 12Q86 9 78 48L70 54H30Z"/>
    <path fill="${skin}" d="M25 42C14 34 14 56 26 55Q30 73 50 73Q70 73 74 55C86 56 86 34 75 42Q77 20 50 20Q23 20 25 42"/>
    <path fill="${hair}" d="${luz ? 'M22 45Q23 12 51 13Q79 15 77 44Q62 39 55 23Q47 38 22 45' : memo ? 'M23 47Q25 11 50 15Q76 13 77 46L69 38L66 24Q50 31 34 24L31 38Z' : 'M23 44Q9 32 21 25Q16 13 31 15Q37 2 48 10Q57 1 66 13Q82 12 78 27Q86 36 74 44L66 29Q59 34 52 28Q44 37 38 31Q32 37 29 31Z'}"/>
    <g stroke="${ink}" stroke-width="3" stroke-linecap="round" fill="none">
      <path d="M33 40Q37 37 42 39M58 39Q63 37 67 40"/>
      <path stroke-width="4" d="${happy ? 'M34 48Q38 42 42 48M58 48Q62 42 66 48' : 'M38 46V48M62 46V48'}"/>
      <path stroke="#8c422f" stroke-width="2" d="M49 47L47 53L51 54"/>
      ${luz ? '<g stroke="#653433" stroke-width="2"><circle cx="37" cy="48" r="9"/><circle cx="63" cy="48" r="9"/><path d="M46 47Q50 44 54 47"/></g><path stroke="#ffdf74" stroke-width="6" d="M22 55V58M78 55V58"/>' : ''}
      <path fill="${happy ? '#fff7d9' : 'none'}" stroke-width="2" d="${happy ? 'M40 60Q50 62 60 60Q50 76 40 60' : 'M43 61Q50 65 57 61'}"/>
    </g>
    ${memo ? '<path fill="#412427" d="M50 55Q38 51 33 61Q43 61 50 58Q57 61 67 61Q62 52 50 56"/>' : ''}
    ${!memo && !luz ? '<path fill="none" stroke="#fff1bf" stroke-width="5" d="M34 71Q50 99 66 71M16 77L27 91M84 77L73 91"/>' : ''}
  </svg>`;
}

const portraits = happy => Object.fromEntries(['beto', 'memo', 'luz'].map(id => [id, portrait(id, happy)]));
export const PORTRAITS = portraits(false);
export const HAPPY_PORTRAITS = portraits(true);
// Painted façades share the same hillside, scale and corrugated zinc roof.
function postcard(id, paint, roof) {
  const rect = (x,y,w,h,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const windows = repeat(3, i => group('translate(' + (65+i*72) + ' 55)',
    rect(0,0,44,35,paper)+rect(3,3,38,29,ink)+path('M22 2V33M2 17H42','none',paper,2)));
  const shop = rect(88,48,144,57,ink) + repeat(2,j =>
    rect(88,76+j*24,144,4,'#e4a772') + repeat(10,i => group('translate('+(96+14*i)+' '+(76+j*24)+')',
      path(i%3?'M-4 0V-12L-2 -14V-19H2V-14L4 -12V0Z':'M-5 0V-12H5V0Z',[mint,gold,red][(i+j)%3]) + rect(-4,-9,8,5,paper)))) +
    rect(113,21,94,32,'#ad331e')+'<text x="160" y="44" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="20" fill="white">La Loma</text>';
  const bell = path('M134 30L160 4L186 30V48H134Z',paper,ink)+circ(160,43,4,ink)+path('M147 40Q151 37 151 30A9 9 0 0 1 169 30Q169 37 173 40Z',gold,ink);
  const clock = circ(160,44,24,paper,ink,4)+path('M160 28V44L170 51','none',ink,4);
  const corridor = repeat(4,i=>rect(46+74*i,42,7,70,'#804534'))+rect(38,105,244,9,'#804534');
  const palm = (x,s) => group(`translate(${x} 104) scale(${s})`, path('M-4 0Q0 -34 8 -66L14 -64Q9 -32 6 0Z','#a8754a',ink,2)+
    [-155,-110,-70,-25,10,180].map(a => group(`translate(11 -65) rotate(${a})`, path('M0 0Q20 -14 44 6Q22 4 0 0Z',a%20?'#4f9f55':'#85bb39',ink,1.5))).join('')+circ(8,-60,4,'#6d4630'));
  const beach = () => rect(0,0,320,120,'#74cfee')+circ(222,30,18,'#fff4af')+path('M96 56Q124 30 150 44Q176 24 204 56Z','#498e8d')+
    rect(0,54,320,30,'#1f86b4')+rect(0,68,320,18,'#4fc0cd')+repeat(9,i=>rect(12+i*36,58+i*7%22,16,2,'#ffffffaa'))+
    path('M0 84Q80 76 160 84T320 82V120H0Z',paint)+path('M0 84Q80 76 160 84T320 82','none',paper,4)+
    path('M196 62H262L252 76H206Z',paper,ink,2)+path('M200 66H258','none',red,3)+path('M228 60V34L246 56H228',gold,ink,2)+
    rect(52,58,96,46,'#f6c67d')+rect(60,64,80,22,ink)+repeat(5,i=>circ(70+i*15,80,5,[red,gold,mint][i%3]))+rect(54,86,92,6,'#a8683c')+rect(50,58,6,46,'#7d4c30')+rect(144,58,6,46,'#7d4c30')+
    path('M100 24L166 62L154 60L146 66L134 60L122 66L110 60L98 66L86 60L74 66L62 60L48 66L34 62Z',roof,ink,2)+
    path('M176 108Q168 88 176 66Q184 88 176 108Z',red,ink,2)+palm(26,1)+palm(286,1.1);
  const church = () => rect(0,0,320,120,'#86ceec')+group('translate(-40 25) scale(1.25 .76)', circ(65,28,17,'#fff4af')+
    path('M0 84L59 36L160 91L265 33L320 70V120H0Z','#498e8d')+
    path('M70 112V64L160 18L250 64V112Z',paint,ink,2)+path('M70 64L160 18L250 64','none',roof,6)+
    circ(160,50,15,'#54beba',ink,3)+star(160,50,11)+path('M142 112V88A18 18 0 0 1 178 88V112Z',ink)+
    repeat(2,i=>group('translate('+(i?235:85)+' 0)',rect(-24,32,48,80,paint)+
      path('M-27 33Q-23 11 0 9Q23 11 27 33Z',roof,ink,2)+path('M0 1V10M-5 5H5','none',ink,2)+
      path('M-17 80V58A17 17 0 0 1 17 58V80Z',ink)+circ(0,72,4,gold)+
      path('M-13 69Q-8 64-8 58A8 8 0 0 1 8 58Q8 64 13 69Z',gold)+rect(-25,84,50,6,roof)))+
    rect(0,102,320,30,'#635d85'));
  const scene = id === 'iglesia' ? church() : id === 'playa' ? beach() : rect(0,0,320,120,'#74cfee') + circ(51,25,19,'#fff4af') +
    path('M0 58L90 12L155 62L252 14L320 58V120H0Z','#498e8d') +
    repeat(5,i => circ(i*78,90,43,i%2?'#479858':'#1e785c')) +
    rect(44,42,232,70,paint) + repeat(11,i=>rect(44,44+6*i,232,1,'#102e5022')) +
    rect(44,90,232,22,id==='barrio'?'#1769ae':'#183c51') +
    path('M50 20H270L293 45H27Z',roof,ink,2)+
    repeat(28,i=>path('M'+(52+i*8)+' 21L'+(32+i*9.5)+' 44','none','#ffffff66',2))+
    windows + (id==='pulperia'?shop:id==='escuela'?corridor+bell:id==='estacion'?corridor+clock:rect(136,53,48,59,'#225277')+circ(173,85,3,gold))+
    repeat(2,i=>group(i?'translate(320 0) scale(-1 1)':'',path('M23 120Q-7 71 31 110Q6 57 37 90Q57 64 39 108Q67 89 56 112L42 120Z','#85bb39')+circ(33,88,7,'#f44864')));
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120">${scene}</svg>`);
}
export const YARD_IMAGES = {
  barrio: postcard('barrio', paper, '#7894a1'),
  escuela: postcard('escuela', '#ffdd97', '#d95737'),
  pulperia: postcard('pulperia', '#44b5a4', '#386580'),
  estacion: postcard('estacion', '#ce8253', '#46566b'),
  iglesia: postcard('iglesia', paper, '#bd6745'),
  playa: postcard('playa', '#f3dda6', '#d9a552'),
};
export const PAGE_ICON = new URL('./assets/cuarta.svg', import.meta.url).href;
