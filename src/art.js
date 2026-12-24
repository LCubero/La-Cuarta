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
  pausa: 'M6 4H9V20H6ZM15 4H18V20H15Z',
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

const ink = '#40252a';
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
export const YARD_IMAGES = {
  barrio: new URL('./assets/barrio.webp', import.meta.url).href,
  escuela: new URL('./assets/escuela.webp', import.meta.url).href,
  pulperia: new URL('./assets/pulperia.webp', import.meta.url).href,
  estacion: new URL('./assets/estacion.webp', import.meta.url).href,
};
export const PAGE_ICON = new URL('./assets/cuarta.svg', import.meta.url).href;
