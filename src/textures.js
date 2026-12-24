import * as THREE from 'three';

export function paint(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Layer coarse washes and fine aggregate without consuming the game's random stream.
function weather(g) {
  let seed = 19;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [count, size, opacity] of [[2400, 85, 0.016], [12000, 14, 0.028], [95000, 2, 0.085]]) {
    g.globalAlpha = opacity;
    for (let i = 0; i < count; i++) {
      g.fillStyle = random() < 0.5 ? '#ffefc5' : '#351f20';
      g.fillRect(random() * 1024, random() * 1024, size * random(), size * random());
    }
  }
  g.globalAlpha = 1;
}

export function cement() {
  const map = paint(1024, (g) => {
    g.fillStyle = '#422326';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * 256, y = Math.floor(i / 4) * 256;
      g.fillStyle = '#ad6950';
      g.fillRect(x + 1, y + 1, 254, 254);
      g.fillStyle = ['#834839', '#854737', '#804436', '#814638', '#804437'][i % 5];
      g.fillRect(x + 2, y + 2, 253, 253);
    }
    weather(g);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 2.5);
  map.offset.x = 0.125;
  map.anisotropy = 8;
  return map;
}

// Four metres square. Soft silhouettes of palm fronds outside the yard.
export function plaster() {
  const map = paint(1024, (g) => {
    g.fillStyle = '#ffd88b';
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = '#218485';
    g.fillRect(0, 835, 1024, 189);
    g.fillRect(0, 818, 1024, 6);
    g.fillStyle = '#165562';
    g.fillRect(0, 1001, 1024, 23);
    weather(g);
    const shade = g.createLinearGradient(0, 945, 0, 1024);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, '#24152499');
    g.fillStyle = shade;
    g.fillRect(0, 945, 1024, 79);
    g.filter = 'blur(4px)';
    g.fillStyle = '#34375046';
    const leaves = new Path2D();
    for (const [x, y, angle] of [[30, 527, 0.22], [35, 528, 0.82], [1000, 426, 2.15]]) {
      const branch = new Path2D();
      branch.moveTo(0, -10);
      branch.quadraticCurveTo(260, -65, 510, 75);
      branch.quadraticCurveTo(260, -50, 0, 10);
      for (let a = 25; a < 475; a += 32) {
        const b = a * (a - 300) / 1400;
        for (const side of [-1, 1]) {
          const h = side * (185 - a * 0.29);
          branch.moveTo(a, b);
          branch.quadraticCurveTo(a + 60, b + h * 0.16, a + 100, b + h);
          branch.quadraticCurveTo(a + 50, b + h * 0.45, a, b);
        }
      }
      leaves.addPath(branch, new DOMMatrix().translate(x, y).rotate(angle * 180 / Math.PI));
    }
    g.fill(leaves);
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 10;
  map.offset.x = 0.5;
  return map;
}

function rect(g, color, x, y, w, h) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

export function yardFloor(id) {
  const map = paint(1024, (g) => {
    if (id === 'escuela') {
      rect(g, '#293e48', 0, 0, 1024, 1024);
      for (let x = 0; x < 1024; x += 128) {
        for (let y = 0; y < 1024; y += 128) {
          rect(g, '#405968', x + 1, y + 1, 126, 126);
          g.save();
          g.translate(x + 64, y + 64);
          g.rotate(Math.PI / 4);
          rect(g, '#496573', -45, -45, 90, 90);
          rect(g, '#405968', -36, -36, 72, 72);
          rect(g, '#56727a', -10, -10, 20, 20);
          g.restore();
        }
      }
    } else if (id === 'pulperia') {
      rect(g, '#291a20', 0, 0, 1024, 1024);
      for (let i = 0; i < 16; i++) {
        const y = i * 64;
        rect(g, i % 3 ? '#774638' : '#693e34', 0, y + 2, 1024, 62);
        const joint = (i * 389) % 1024;
        rect(g, '#382124', joint, y, 3, 64);
        for (let j = 0; j < 20; j++) rect(g, '#ffcf8a10', (j * 69 + joint) % 1024, y + 3 * j + 3, 190, 1);
      }
    } else {
      rect(g, '#51565a', 0, 0, 1024, 1024);
      weather(g);
      rect(g, '#2b3338', 0, 0, 1024, 3);
      rect(g, '#2b3338', 0, 0, 3, 1024);
    }
    weather(g);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(12, 3);
  map.offset.x = 0.21;
  map.anisotropy = 8;
  return map;
}

export function yardWall(id) {
  const map = paint(1024, (g) => {
    rect(g, '#fff2ce', 0, 0, 1024, 1024);
    if (id === 'pulperia') {
      rect(g, '#31817a', 0, 0, 1024, 1024);
      for (let x = 0; x < 1024; x += 64) {
        rect(g, '#183b41', x, 0, 4, 1024);
        rect(g, '#70a48a', x + 4, 0, 3, 1024);
        rect(g, '#09233919', x + 48, 0, 16, 1024);
        rect(g, x % 128 ? '#faebac' : '#d54834', x, 0, 64, 420);
        g.beginPath();
        g.arc(x + 32, 420, 32, 0, Math.PI);
        g.fill();
        const glow = g.createRadialGradient(x, 475, 0, x, 475, 340);
        glow.addColorStop(0, '#fff2a9cf');
        glow.addColorStop(1, '#ffa73900');
        if (x % 512 === 256) rect(g, glow, 0, 452, 1024, 572);
      }
    } else if (id === 'escuela') {
      rect(g, '#16518c', 0, 710, 1024, 314);
      rect(g, '#16518c', 0, 689, 1024, 8);
      rect(g, '#ffb533', 0, 670, 1024, 12);
    } else {
      rect(g, '#226157', 0, 760, 1024, 264);
      rect(g, '#973f2e', 0, 728, 1024, 24);
      rect(g, '#183834', 0, 412, 1024, 42);
      rect(g, '#22314255', 0, 454, 1024, 88);
      for (let x = 0; x < 1024; x += 256) {
        g.fill(new Path2D(`M${x} 542 h35 l-95 99 h-35 Z M${x + 161} 542 h35 l60 99 h-35 Z`));
      }
      weather(g);
    }
    if (id !== 'pulperia') {
      rect(g, '#293747', 288, 212, 448, 154);
      rect(g, id === 'escuela' ? '#205694' : '#1d5a4e', 294, 218, 436, 142);
      g.fillStyle = '#fff4cf';
      g.textAlign = 'center';
      g.font = 'bold 38px sans-serif';
      g.fillText(id === 'escuela' ? 'E S C U E L A' : 'E S T A C I Ó N', 512, 273);
      g.font = 'bold 65px Georgia, serif';
      g.fillText(id === 'escuela' ? 'Los Higuitos' : 'El Roble', 512, 339, 400);
    }
    rect(g, '#1a253a99', 0, 987, 1024, 37);
    weather(g);
    const shade = g.createLinearGradient(0, 890, 0, 1024);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, '#181424aa');
    rect(g, shade, 0, 890, 1024, 134);
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 10;
  map.offset.x = 0.5;
  return map;
}

export function landmark(id) {
  return paint(512, (g) => {
    g.canvas.height = 256;
    rect(g, '#172e36', 0, 0, 512, 256);
    if (id === 'escuela') {
      for (let x = 12; x < 512; x += 166) {
        for (let y = 10; y < 240; y += 30) {
          rect(g, '#52808c', x, y, 156, 25);
          rect(g, '#b4e1df', x, y + 20, 156, 5);
        }
      }
    } else if (id === 'pulperia') {
      rect(g, '#a73521', 9, 9, 494, 238);
      g.fillStyle = '#fff4af';
      g.textAlign = 'center';
      g.font = 'bold 43px sans-serif';
      g.fillText('P U L P E R Í A', 256, 81);
      g.font = 'italic bold 96px Georgia, serif';
      g.fillText('La Loma', 256, 190, 440);
    } else {
      rect(g, '#176052', 8, 8, 496, 240);
      g.fillStyle = '#fff0c4';
      g.beginPath();
      g.arc(125, 128, 106, 0, 7);
      g.fill();
      g.save();
      g.translate(125, 128);
      for (let i = 0; i < 12; i++) {
        g.rotate(Math.PI / 6);
        rect(g, '#18252e', -4, 80, 8, 18);
      }
      g.rotate(0.9);
      rect(g, '#18252e', -6, -85, 12, 91);
      rect(g, '#18252e', -57, -6, 58, 12);
      g.restore();
      g.fillStyle = '#fff0c4';
      g.font = 'bold 44px sans-serif';
      g.fillText('ANDÉN', 271, 99);
      g.font = 'bold 108px serif';
      g.fillText('1', 320, 203);
    }
  });
}

export function roundMap(shape) {
  return paint(256, g => {
    const band = (color, y, height) => {
      g.fillStyle = color;
      g.fillRect(0, y, 256, height);
    };
    if (shape === 'cone') {
      band('#ff580c', 0, 256);
      band('#fff9df', 78, 34);
      band('#fff9df', 154, 34);
      band('#982d10', 242, 14);
    } else if (shape === 'cylinder') {
      band('#168ddd', 0, 256);
      band('#60dafa', 6, 6);
      band('#09477a', 224, 10);
      band('#60dafa', 234, 8);
      // Wire handle folded up against the inverted bucket.
      g.strokeStyle = '#dce6ed';
      g.lineWidth = 5;
      for (const x of [64, 192]) {
        g.beginPath();
        g.ellipse(x, 201, 62, 116, 0, Math.PI, Math.PI * 2);
        g.stroke();
      }
    } else if (!shape) {
      // Snow cone cart: awning, counter and two wheels.
      for (let x = 0; x < 256; x += 64) {
        rect(g, '#e8483f', x, 0, 32, 62);
        rect(g, '#fff3d6', x + 32, 0, 32, 62);
      }
      band('#7c2620', 62, 7);
      band('#ffc94f', 69, 187);
      band('#b9782a', 118, 7);
      band('#5d3a20', 246, 10);
      g.fillStyle = '#7c2620';
      g.textAlign = 'center';
      g.font = 'bold 50px sans-serif';
      g.fillText('COPOS', 128, 174);
      for (const x of [62, 194]) {
        g.fillStyle = '#2b2422';
        g.beginPath();
        g.arc(x, 222, 32, 0, 7);
        g.fill();
        g.fillStyle = '#d8c7a4';
        g.beginPath();
        g.arc(x, 222, 14, 0, 7);
        g.fill();
      }
    } else {
      band('#fff9e8', 0, 256);
      band('#192535', 0, 23);
      band('#192535', 233, 23);
      for (let i = 0; i < 10; i++) {
        g.beginPath();
        for (let j = 0; j < 5; j++) {
          const a = j * 2 * Math.PI / 5;
          g.lineTo((i + 0.5) * 25.6 + Math.sin(a) * 12, (i % 2 ? 166 : 90) + Math.cos(a) * 23);
        }
        g.fill();
      }
    }
  });
}

export function obstacleMap() {
  return paint(768, (g) => {
    g.canvas.height = 256;
    for (const kind of ['ladrillo', 'cajon', 'banco']) {
      paintBlock(g, kind);
      g.translate(256, 0);
    }
  });
}

function paintBlock(g, kind) {
  rect(g, '#532d22', 0, 0, 256, 256);
  if (kind === 'cajon') {
    rect(g, '#f4b660', 4, 4, 248, 248);
    for (let y = 27; y < 230; y += 41) rect(g, '#97502a', 26, y, 204, 38);
    g.fillStyle = '#efab54';
    g.fill(new Path2D('M27 27 H60 L229 196 V229 H196 L27 60 Z'));
    for (const x of [14, 242]) for (const y of [14, 242]) rect(g, '#462c22', x - 4, y - 4, 8, 8);
  } else if (kind === 'ladrillo') {
    rect(g, '#ffad75', 3, 3, 250, 250);
    rect(g, '#ee6036', 9, 10, 239, 238);
  } else {
    rect(g, '#e4dfbd', 3, 3, 250, 250);
    for (const x of [22, 217]) rect(g, '#2f726d', x, 3, 17, 250);
  }
  g.save();
  g.scale(0.25, 0.25);
  weather(g);
  g.restore();
}

// Dies on a 100-unit grid. Cutouts stay recessed in both metals.
const dies = {
  luna: 'M58 13A37 37 0 1 0 86 62A34 34 0 0 1 58 13 M66 25L70 37L82 41L70 45L66 57L62 45L50 41L62 37Z',
  pez: 'M12 50Q31 26 58 36L73 17L68 40L87 31L81 50L87 69L66 58Q39 78 12 50 M28 46a5 5 0 1 0 10 0a5 5 0 1 0-10 0 M42 42Q60 51 42 59Q49 51 42 42',
  rayo: 'M51 12H74L53 42H78L30 88L44 55H23Z',
  gato: 'M16 26L37 37Q50 32 63 37L84 26L81 61Q50 96 19 61Z M27 47Q42 46 43 56Q29 59 27 47 M73 47Q58 46 57 56Q71 59 73 47 M44 61H56L50 67Z M53 12A10 10 0 1 0 60 25Q47 25 53 12',

  colibri: 'M18 74L34 54Q21 41 21 24Q40 30 47 45Q48 26 61 17L55 39Q64 25 72 35L89 39L72 41Q63 63 42 60L28 81L30 69Z M28 33L41 48L33 42Z M63 36a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  carreta: 'M50 12a38 38 0 1 0 .01 0M50 17a33 33 0 1 0 .01 0M50 39a11 11 0 1 0 .01 0M50 46a4 4 0 1 0 .01 0',
  cafe: 'M25 79Q44 57 51 35L55 36Q48 60 29 82Z M48 35Q29 46 18 30Q34 18 48 35 M24 30L43 35L32 30Z M51 32Q47 14 67 16Q66 29 51 32 M55 59Q66 40 86 52Q75 68 55 59 M60 58L78 53L69 53Z M42 70Q59 62 70 79Q51 88 42 70 M22 49a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M26 47Q31 40 34 47Q30 44 26 47 M56 39a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M60 37Q65 30 68 37Q64 34 60 37',
  tucan: 'M21 77Q29 64 29 39C29 12 80 13 89 48Q82 43 58 45Q53 69 40 73L37 80L28 80L33 70Z M49 28Q31 29 41 46Q44 56 39 64Q53 59 54 42Z M56 27L60 40L78 40Q74 29 56 27 M41 36a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M43 77L76 71L73 76L41 83Z',
  marimba: 'M14 43L85 32L86 39L14 51Z M17 54L24 53V77L17 71Z M76 44L83 43V66L76 72Z M28 52L34 51V75L28 71Z M38 51L44 50V72L38 69Z M48 49L54 48V68L48 65Z M58 48L64 47V63L58 60Z M68 46L73 45V58L68 56Z M43 35L30 30A6 6 0 1 1 33 26L45 32Z M49 33L55 24A6 6 0 1 1 59 26L53 34Z',
  volcan: 'M12 62Q30 52 40 35H59Q70 52 88 62Z M32 54L44 39H55L66 53L53 46L50 55L45 44Z M45 31C24 12 54 6 57 20C76 16 71 36 55 29Q44 20 45 31 M17 67H83L75 73H25Z M31 78H69Q50 89 31 78',
  tren: 'M19 61V55H24V29H21V24H52V29H49V42H62L59 30H74L71 42H76V55L84 61Z M30 30V43H43V30Z M24 72a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M30 72a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M50 71a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M55 71a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M69 64H82L77 71Z M58 25Q49 22 53 16Q58 11 62 16Q72 13 70 22Q63 20 58 25',
  orquidea: 'M46 43C31 18 50 0 57 22Q60 31 53 43Q75 10 87 38Q90 57 64 52Q85 62 72 77Q63 80 59 65L56 54Q50 47 44 54L41 65Q37 80 28 77Q15 62 36 52Q10 57 13 38Q25 10 46 43 M20 37Q22 50 40 48Q26 44 20 37 M80 37Q78 50 60 48Q74 44 80 37 M50 37L48 23L52 23Z M50 55C37 59 50 70 40 77Q50 91 60 77C50 70 63 59 50 55',
  sol: 'M50 29a21 21 0 1 0 .01 0M38 49Q42 40 46 49Z M54 49Q58 40 62 49Z M39 54Q50 60 61 54Q50 69 39 54',
};

export const trailColors = { hielo: '#79ddff', brasa: '#ff8149', menta: '#70ffb5' };

// The card and wall use the same stencil.
const murals = {
  olas: ['#136d92', 'M9 47Q25 18 48 41T91 35 M9 64Q25 35 48 58T91 52'],
  sierra: ['#814161', 'M7 68L32 30L56 68H7 M48 48L65 23L93 68H70'],
  brote: ['#127361', 'M49 81Q58 29 16 30Q14 59 49 57 M51 66Q49 21 84 21Q87 51 54 51'],
  alas: ['#703980', 'M50 51C10 1 -7 45 32 54C9 70 45 87 50 51C90 1 107 45 68 54C91 70 55 87 50 51'],
};

export function decorate(g, id) {
  g.save();
  g.scale(g.canvas.width / 100, g.canvas.height / 100);
  const [color, path] = murals[id] ?? [trailColors[id], 'M13 69Q39 67 84 31 M37 75Q54 69 74 52'];
  g.lineCap = g.lineJoin = 'round';
  for (const [width, ink] of [[12, '#fff1cd'], [7, color]]) {
    g.strokeStyle = ink;
    g.lineWidth = width;
    g.stroke(new Path2D(path));
  }
  g.restore();
}

function stamp(g, id) {
  if (!id) {
    g.textAlign = 'center';
    g.font = 'bold 215px Georgia, serif';
    g.fillText('1', 0, 12);
    g.font = 'bold 73px sans-serif';
    g.fillText('CUARTA', 0, 99);
    g.fill(new Path2D('M-82 142 L-20 136 L0 121 L20 136 L82 142 L20 148 L0 163 L-20 148 Z'));
  } else if (id === 'cuarta') {
    g.fill(new Path2D('M-68 146 Q-68 96 -115 68 L-181 15 Q-197 -9 -165 -10 L-85 23 L-125 -99 Q-131 -128 -101 -121 L-41 -24 L-48 -161 Q-43 -189 -17 -171 L10 -32 L42 -145 Q60 -167 75 -142 L59 -8 L141 -82 Q170 -91 166 -62 L97 41 Q54 97 67 146 Z'));
  } else {
    g.scale(5, 5);
    g.translate(-50, -50);
    g.fill(new Path2D(dies[id]), 'evenodd');
    if (id !== 'carreta' && id !== 'sol') return;
    g.translate(50, 50);
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6);
      g.fill(new Path2D(id === 'carreta' ? 'M-2 10L-4 22L-2 34H2L4 22L2 10Z' :
        i % 2 ? 'M-4 25L0 34L4 25Z' : 'M-5 25Q1 29 0 40Q9 33 4 25Z'));
    }
  }
}

function mint(g, id, copper = false) {
  g.save();
  g.clearRect(0, 0, 512, 512);
  g.translate(256, 256);
  const gradient = (...colors) => {
    const sheen = g.createLinearGradient(-160, -200, 160, 200);
    colors.forEach((color, i) => sheen.addColorStop(i / (colors.length - 1), color));
    return sheen;
  };
  g.beginPath();
  g.arc(0, 0, 255, 0, 7);
  g.fillStyle = copper ? gradient('#ffda88', '#a64b21', '#69341f', '#e29241')
    : gradient('#dddddd', '#999999', '#767676', '#cccccc');
  g.fill();
  g.fillStyle = g.strokeStyle = copper ? gradient('#ffedb1', '#ffaa44', '#fff4b5', '#ffaf42')
    : gradient('#ffffff', '#dddddd', '#ffffff', '#dddddd');
  g.shadowColor = copper ? '#542112' : '#343434';
  g.shadowOffsetY = 6;
  g.shadowBlur = 4;
  g.lineWidth = 12;
  g.beginPath();
  g.arc(0, 0, 243, 0, 7);
  g.stroke();
  for (let i = 0; i < 48; i++) {
    g.rotate(Math.PI / 24);
    g.fillRect(-4, 211, 8, 13);
  }
  stamp(g, id);
  g.restore();
}

export function relief(hand) {
  return paint(512, g => mint(g, hand ? 'cuarta' : null));
}

export function remint(map, id) {
  mint(map.image.getContext('2d'), Object.hasOwn(dies, id) ? id : 'cuarta');
  map.needsUpdate = true;
}

const images = new Map();
export function coinImage(id) {
  if (!Object.hasOwn(dies, id)) id = 'cuarta';
  if (!images.has(id)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    mint(canvas.getContext('2d'), id, true);
    images.set(id, canvas.toDataURL());
  }
  return images.get(id);
}
