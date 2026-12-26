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
// Keep the landmarks in the middle 200 × 88; the scenery goes on beyond the four edges.
function postcard(id, paint, roof) {
  const at = (x,y,body) => group(`translate(${x} ${y})`,body);
  const box = (x,y,w,h,c,s) => path(`M${x} ${y}h${w}v${h}h-${w}Z`,c,s,2);
  const line = (d,c=ink,w=2) => path(d,'none',c,w);
  const pair = (dx,draw) => repeat(2,i => at(160+(i?dx:-dx),0,draw(i)));
  const wood = '#a8683c', shade = '#102e5033', glass = '#54a7ad';
  const sky = box(-640,-480,1600,600,'#74cfee') + circ(49,30,16,'#fff4af') +
    pair(116,i => at(0,i?29:47,path('M-34 0Q-32-10-19-8C-16-25 8-25 11-11Q25-14 29 0Z',paper)));
  const hills = box(-640,66,1600,20,'#1e785c') + path('M0 61Q51 12 91 48T174 55Q210 27 236 50Q266 15 320 55V86H0Z','#498e8d') +
    repeat(10,i => circ(i*36,81,24+i%3*5,i%2?'#479858':'#1e785c'));
  const flowers = path('M-9 0Q-28-26-4-10Q-2-35 4-10Q27-26 9 0Z','#85bb39',ink,2) +
    circ(-5,-15,5,'#f44864',ink)+circ(-5,-15,2,gold)+circ(7,-10,4,gold,ink);
  const bell = circ(0,6,3,gold)+path('M-10 5Q-7 2-7-3A7 7 0 0 1 7-3Q7 2 10 5Z',gold,ink,2)+line('M-3-5L-4 0',paper);
  const door = path('M-13 95V79A13 13 0 0 1 13 79V95Z',wood,ink)+line('M0 67V95M-12 78H12')+circ(-4,85,1.6,gold);
  const church = () =>
    path('M110 95V51L160 23L210 51V95Z',paper,ink) +
    path('M111 60L160 32L209 60V51L160 24L111 51Z',shade) +
    line('M160 15V25M155 19H165',ink,3)+path('M110 46L160 20L210 46V54L160 28L110 54Z',roof,ink,2)+
    circ(160,49,14,ink)+repeat(8,i => group(`translate(160 49) rotate(${45*i})`,path('M0-3Q-6-7 0-12Q6-7 0-3',i%2?'#64d3d0':'#fa9480')))+circ(160,49,3,gold)+at(160,0,door)+
    pair(46,() => box(-16,43,32,52,paper,ink)+box(8,44,7,50,shade)+
      path('M-17 42Q-16 28 0 23Q16 28 17 42Z',roof,ink)+path('M0 25Q7 32 6 41H15Q13 30 0 25',shade)+
      line('M0 17V24M-4 20H4')+box(-19,40,38,5,paper,ink)+
      path('M-11 66V58A11 11 0 0 1 11 58V66Z',ink)+at(0,58,bell)+box(-18,67,36,5,roof,ink)+
      path('M-7 93V82A7 7 0 0 1 7 82V93Z',glass,ink,2)+line('M0 76V93M-7 85H7')+circ(0,85,2,gold)) +
    line('M30 110H290M86 88L-84 248M234 88L404 248M132 98L62 252M188 98L258 252',shade)+
    box(95,95,130,5,'#dcecf3',ink)+box(90,100,140,5,paper,ink)+
    pair(80,() => at(0,91,flowers+path('M-12-2H12L8 11H-8Z',roof,ink,2)+line('M-10 2H10',gold)));

  const beach = () => path('M0 66Q36 24 86 66M236 66Q278 32 320 60V66Z','#498e8d')+
    box(-640,66,1600,26,'#1f86b4')+box(-640,76,1600,16,'#4fc0cd')+
    line('M8 72h25m12 8h16m125-9h12m42 9h26m15-10h23',paper)+
    path('M-640 87H0Q70 75 164 86T320 85H960V600H-640',paint,paper,4)+
    path('M201 70H253L244 80H210Z',red,ink)+line('M206 72H248',paper)+
    path('M225 70V32L248 64H225',gold,ink)+path('M219 43V64H202Z',paper,ink,2)+
    path('M66 99Q66 68 78 46L85 48Q74 72 76 99Z',wood,ink)+
    at(81,48,repeat(5,i=>group(`rotate(${i*48-185})`,path('M0 0Q19-18 30 6Q22 0 14 4L11 0L10 4Z',i%2?'#85bb39':'#479858',ink,2)))+circ(-3,3,5,wood,ink)+circ(5,4,4,wood,ink))+
    path('M60 101L103 89H178L201 103H60',shade)+box(96,58,78,41,wood,ink)+box(103,62,64,21,ink)+
    repeat(6,i=>circ(110+i*10,78,5,[gold,mint,red][i%3],ink))+box(92,82,86,6,'#ffdd97',ink)+
    path('M78 63Q104 50 135 24Q168 51 192 63L183 68L175 64L165 69L155 64L145 69L135 64L125 69L115 64L105 69L95 64L87 68Z',roof,ink)+
    path('M135 27L164 61L175 58L185 64L176 62L165 66Z',shade)+
    line('M103 57L121 44M119 58L128 44M135 58V43M151 58L142 44','#fff4af',3)+line('M104 90v7m12-7v7m12-7v7m12-7v7m12-7v7m12-7v7',shade,3)+at(77,101,flowers);

  function facade() {
    const shop = id === 'pulperia', school = id === 'escuela', station = id === 'estacion';
    const sign = shop ? box(111,20,98,28,'#ad331e',ink)+'<text x="160" y="41" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="20" fill="white">La Loma</text>' :
      school ? path('M136 51V35L160 15L184 35V51Z',paper,ink)+circ(160,38,12,ink)+at(160,39,bell) :
      station ? circ(160,35,19,gold,ink,3)+circ(160,35,15,paper,ink)+line('M160 24V35L169 40',ink,3) : '';
    const shelves = box(116,54,88,41,ink)+repeat(2,j=>at(120,73+j*18,
      repeat(8,i=>at(i*10,0,path(i%2?'M-3 0V-9L-1-12V-15H2V-12L4-9V0Z':'M-3 0V-11H4V0Z',[gold,mint,red][(i+j)%3])+box(-3,-8,7,4,paper)))+box(-6,0,92,4,wood,ink)));
    return box(75,47,170,52,paint,ink)+repeat(5,i=>box(76,54+i*8,168,1,shade))+
      box(75,86,170,13,id==='barrio'?'#1769ae':ink,ink)+box(76,48,168,8,shade)+
      pair(61,()=>box(-16,59,32,24,paper,ink)+box(-13,62,26,18,glass,ink)+path('M-12 79L4 63H12V79Z',ink)+line('M0 61V81M-14 71H14',paper))+
      (shop?shelves:box(144,58,32,39,station?wood:'#225277',ink)+box(149,62,22,12,glass,ink)+circ(169,83,2,gold))+
      (school||station?pair(83,()=>box(-3,46,6,52,wood,ink))+pair(28,()=>box(-3,46,6,52,wood,ink)):'')+
      box(70,96,180,6,wood,ink)+path('M83 27H237L254 49H66Z',roof,ink)+
      repeat(19,i=>line(`M${88+i*8} 30L${79+i*9} 46`,'#ffffff66'))+sign+
      pair(88,()=>at(0,104,flowers));
  }
  const plaza = id === 'iglesia';
  const scene = sky + (id === 'playa' ? beach() : hills + box(-640,86,1600,514,plaza?'#81799b':'#e4a772') +
    path('M60 103L98 91H242L272 104Z',shade)+(plaza?church():facade()));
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
