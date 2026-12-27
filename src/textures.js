import { t } from './i18n.js';
import { nameLines } from './murals.js';
import { ranking } from './ranking.js';
import * as THREE from 'three';

export function paint(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const ink = '#102e50', paper = '#fffdf3', yellow = '#ffce38', red = '#e55232';
function path(g, color, d, stroke = 0) {
  const shape = new Path2D(d);
  g.fillStyle = color;
  g.fill(shape);
  if (stroke) {
    g.strokeStyle = ink;
    g.lineWidth = stroke;
    g.stroke(shape);
  }
}

function disc(g, color, x, y, r) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

export function cement() { return yardFloor('barrio'); }
export function plaster() { return yardWall('barrio'); }

function rect(g, color, x, y, w, h) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

export function yardFloor(id) {
  const map = paint(1024, (g) => {
    if (id === 'iglesia') {
      rect(g, '#403957', 0, 0, 1024, 1024);
      for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 1024; x += 256) {
        g.save();
        g.translate(x, y);
        const glaze = g.createLinearGradient(0, 0, 256, 256);
        glaze.addColorStop(0, '#635d85');
        glaze.addColorStop(.45, '#81799b');
        glaze.addColorStop(.46, '#787094');
        glaze.addColorStop(1, '#605978');
        rect(g, glaze, 1, 1, 254, 254);
        rect(g, '#ffffff48', 2, 2, 252, 3);
        path(g, '#afa0aa', 'M0 0H30L0 30ZM256 0V30L226 0ZM0 256V226L30 256ZM256 256H226L256 226Z');
        g.restore();
      }
    } else if (id === 'escuela') {
      rect(g, '#547175', 0, 0, 1024, 1024);
      for (let x = 0; x < 1024; x += 128) {
        for (let y = 0; y < 1024; y += 128) {
          rect(g, '#749394', x + 1, y + 1, 126, 126);
          g.save();
          g.translate(x + 64, y + 64);
          g.rotate(Math.PI / 4);
          rect(g, '#819fa0', -45, -45, 90, 90);
          rect(g, '#749394', -36, -36, 72, 72);
          rect(g, '#a1b6ac', -10, -10, 20, 20);
          g.restore();
        }
      }
    } else if (id === 'pulperia') {
      rect(g, '#714335', 0, 0, 1024, 1024);
      for (let i = 0; i < 16; i++) {
        const y = i * 64;
        rect(g, i % 3 ? '#b47350' : '#ad6c49', 0, y + 2, 1024, 62);
        const joint = (i * 389) % 1024;
        rect(g, '#905438', joint, y, 3, 64);
        for (let j = 0; j < 20; j++) rect(g, '#ffcf8a10', (j * 69 + joint) % 1024, y + 3 * j + 3, 190, 1);
      }
    } else if (id === 'playa') {
      // Seafront paving with sand blown over the joints.
      rect(g, '#a98f6d', 0, 0, 1024, 1024);
      for (let y = 0; y < 1024; y += 256) {
        for (let x = 0; x < 1024; x += 256) {
          rect(g, (x + y) % 512 ? '#c9b28a' : '#c2a980', x, y, 253, 253);
          rect(g, '#ffffff30', x, y, 253, 3);
        }
      }
      for (const [x, y, s] of [[230, 250, 1.1], [760, 150, .8], [600, 560, 1.25], [180, 790, .9], [850, 830, 1]]) {
        g.save();
        g.translate(x, y);
        g.scale(s, s);
        path(g, '#dcc594', 'M-160 8Q-120-42-40-30Q30-66 92-26Q168-18 158 18Q96 50 28 34Q-60 62-160 8Z');
        path(g, '#e6d3a6', 'M-96 0Q-50-30 6-14Q64-36 104-6Q60 18 6 12Q-50 30-96 0Z');
        g.restore();
      }
    } else {
      const station = id === 'estacion';
      rect(g, station ? '#526677' : '#ad8771', 0, 0, 1024, 1024);
      const step = station ? 128 : 256;
      for (let y = 0; y < 1024; y += step) {
        for (let x = 0; x < 1024; x += 256) {
          rect(g, station ? '#80909a' : '#d2b39a', x, y, 254, step - 2);
          rect(g, '#ffffff35', x, y, 254, 3);
        }
      }
    }
    // Flecks of aggregate, below the coins' contrast.
    for (let i = 0; i < 390; i++) {
      rect(g, i % 3 ? '#ffffff3a' : '#102e501c', i * 67 % 1024, i * i * 19 % 1024, 3 + i % 6, 3);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(12, 3);
  map.offset.x = 0.21;
  map.anisotropy = 8;
  return map;
}

// One illustrated elevation, 256 texels per metre. Keep the central four
// metres below y=2.4 free of buildings, plants and lettering.
const palette = {
  barrio: ['#c3dfd4', '#247fc1', '#a3b3b7'],
  escuela: ['#f7efd4', '#267f82', '#c04d32'],
  pulperia: ['#ffcc86', '#247571', '#b64945'],
  estacion: ['#a1c7da', '#224f67', '#8598a3'],
  iglesia: ['#fffaf0', '#554574', '#ba6346'],
  playa: ['#f7a596', '#1f8f9c', '#d9a552'],
};

function hills(g) {
  const sky = g.createLinearGradient(0, 0, 0, 380);
  sky.addColorStop(0, '#59b7e2');
  sky.addColorStop(1, '#d8f1df');
  rect(g, sky, 0, 0, 2048, 420);
  disc(g, '#fff3b0', 1280, 160, 75);
  path(g, '#689fa8', 'M0 270Q270 95 460 225Q680 175 846 99L920 99Q1040 208 1300 231Q1540 78 1800 230L2048 270V420H0Z');
  path(g, '#477e82', 'M919 99L863 184L925 152L997 243L963 181L1125 225Q1000 170 919 99');
  path(g, '#478b70', 'M0 325Q245 115 565 287Q770 193 1080 291Q1350 155 1630 268Q1850 198 2048 325V430H0Z');
  for (let x = 0; x <= 2048; x += 40) {
    disc(g, '#266663', x, 359 + Math.sin(x) * 25, 64);
    disc(g, '#75b658', x, 392 + Math.cos(x) * 25, 54);
  }
  g.strokeStyle = '#203c50';
  g.lineWidth = 4;
  g.stroke(new Path2D('M0 60Q1024 238 2048 60M0 86Q1024 255 2048 86'));
}

function sea(g) {
  const sky = g.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#4fb4e6');
  sky.addColorStop(1, '#ffe9bd');
  rect(g, sky, 0, 0, 2048, 300);
  disc(g, '#fff3b0', 1330, 205, 70);
  path(g, '#6aa3a8', 'M560 290Q640 214 720 246Q800 190 890 290Z');
  path(g, '#3f8a78', 'M640 290Q700 240 760 262Q820 236 850 290Z');
  rect(g, '#1f86b4', 0, 286, 2048, 124);
  rect(g, '#35a9c4', 0, 326, 2048, 84);
  rect(g, '#68cfd0', 0, 366, 2048, 44);
  for (let i = 0; i < 44; i++) rect(g, '#ffffff88', i * 197 % 2048, 296 + i * 31 % 92, 34 + i * 13 % 60, 4);
}

function palm(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  path(g, '#a8754a', 'M-15 0Q-2-120 24-236L44-230Q24-110 19 0Z', 4);
  for (let i = 1; i < 8; i++) rect(g, '#6d4630', -11 + i * 4.4, -i * 28, 25, 4);
  g.translate(34, -234);
  for (const [turn, color] of [[-2.5, '#338458'], [-.65, '#338458'], [-1.95, '#4f9f55'], [-1.2, '#4f9f55'], [-3.1, '#75b957'], [0, '#75b957']]) {
    g.save();
    g.rotate(turn);
    if (Math.cos(turn) < 0) g.scale(1, -1);
    path(g, color, 'M0 0Q70-52 156 26Q120 16 108 30Q92 8 78 24Q62 2 48 16Q30-2 0 0Z', 4);
    g.restore();
  }
  for (const dx of [-13, 9]) disc(g, '#6d4630', dx, 10, 13);
  g.restore();
}

// A thatched hut with boards against it. It is mirrored on the far side: no lettering here.
function hut(g) {
  rect(g, '#f6c67d', 0, 330, 500, 694);
  for (let x = 0; x < 500; x += 34) rect(g, '#9a613a55', x, 330, 5, 694);
  rect(g, '#1c4056', 34, 430, 432, 300);
  for (let i = 0; i < 7; i++) {
    const x = 62 + i * 60;
    rect(g, [red, yellow, '#94c29b', '#71baba'][i % 4], x, 640, 34, 78);
    rect(g, [red, yellow, '#94c29b', '#71baba'][i % 4], x + 10, 618, 14, 26);
    disc(g, i % 2 ? '#75b957' : '#e9973e', x + 17, 520, 23);
  }
  rect(g, '#ce905c', 34, 545, 432, 10);
  rect(g, '#a8683c', 14, 722, 472, 26);
  rect(g, paper, 14, 722, 472, 5);
  for (const x of [10, 462]) rect(g, '#7d4c30', x, 330, 28, 694);
  path(g, '#d9a552', 'M-20 256Q240 196 500 256L552 420L520 408L492 428L458 408L424 430L388 408L352 430L316 408L280 430L244 408L208 430L172 408L136 430L100 408L64 430L28 408L-20 428Z', 5);
  for (let i = 0; i < 26; i++) rect(g, '#8f632c66', 8 + i * 19, 262 + i * 37 % 92, 4, 46);
  for (const [x, body, stripe] of [[110, '#f2674a', paper], [214, paper, '#1f8f9c'], [318, yellow, red]]) {
    path(g, body, `M${x} 1008Q${x - 46} 880 ${x} 742Q${x + 46} 880 ${x} 1008Z`, 5);
    path(g, stripe, `M${x - 6} 985L${x - 6} 775L${x + 6} 775L${x + 6} 985Z`);
  }
}

function zinc(g, x, y, w, color) {
  g.save();
  g.translate(x, y);
  rect(g, ink, -28, 53, w + 56, 13);
  path(g, color, 'M0 0h' + w + 'l34 54H-34Z', 4);
  for (let i = 5; i < w; i += 17) {
    g.strokeStyle = '#ffffff55';
    g.lineWidth = 5;
    g.stroke(new Path2D('M' + i + ' 3l' + (i / w - .5) * 56 + ' 47'));
  }
  g.restore();
}

function heliconia(g) {
  for (let i = -2; i <= 2; i++) {
    g.save();
    g.rotate(i * .52);
    path(g, i % 2 ? '#338458' : '#75b957', 'M0 0Q-62-105 8-175Q41-88 0 0', 4);
    path(g, '#236854', 'M0 0L6-143L-6-29Z');
    g.restore();
  }
  for (const x of [-44, 20]) {
    rect(g, '#225851', x, -185, 6, 180);
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(x + 3, -80 - i * 28);
      g.scale(i % 2 ? -1 : 1, 1);
      path(g, '#ed4741', 'M0 0Q-42 0-42-49L5-25Z', 3);
      path(g, yellow, 'M-42-49L-21-38L-34-25Z');
      g.restore();
    }
  }
}

function facade(g, id) {
  if (id === 'playa') return hut(g);
  if (id === 'iglesia') {
    rect(g, paper, 0, 330, 500, 694);
    zinc(g, -20, 262, 526, palette[id][2]);
    for (const x of [119, 360]) {
      g.save();
      g.translate(x, 520);
      path(g, ink, 'M-84 320V0A84 84 0 0 1 84 0V320Z', 6);
      path(g, '#54a7ad', 'M-68 300V0A68 68 0 0 1 68 0V300Z');
      for (let y = 0; y < 300; y += 96) {
        rect(g, ink, -70, y, 140, 9);
        disc(g, yellow, 0, y, 19);
      }
      rect(g, ink, -5, -70, 10, 370);
      g.restore();
    }
    rect(g, palette[id][1], 0, 840, 500, 184);
    g.translate(360, 1024);
    g.scale(.86, .86);
    heliconia(g);
    return;
  }
  const [, base, roof] = palette[id];
  const shop = id === 'pulperia', school = id === 'escuela', house = id === 'barrio';
  rect(g, house ? '#fff9e6' : base, 0, 310, 500, 714);
  for (let y = 320; y < 1024; y += 37) rect(g, '#102e5033', 0, y, 500, 4);
  rect(g, base, 0, 789, 500, 235);
  rect(g, '#1c4056', 30, 415, 428, school ? 550 : 337);
  if (shop) {
    for (let y = 438; y < 730; y += 100) {
      for (let i = 0; i < 8; i++) {
        const x = 44 + i * 50, h = i % 3 ? 43 : 66;
        const color = [red, '#94c29b', '#ffb756', '#71baba'][i % 4];
        rect(g, color, x, y + 75 - h, 34, h);
        rect(g, color, x + 9, y + 62 - h, 16, 15);
        rect(g, paper, x + 8, y + 59 - h, 18, 6);
        rect(g, paper, x, y + 48, 34, 16);
        disc(g, red, x + 17, y + 56, 6);
      }
      rect(g, '#ce905c', 30, y + 75, 428, 12);
    }
    for (let y = 415; y < 747; y += 23) rect(g, '#4ba89b', 365, y, 93, 19);
  } else {
    for (let x = 45; x < 435; x += 100) {
      rect(g, house ? '#5395ac' : '#eeae68', x, 445, 85, 193);
      rect(g, paper, x, 500, 85, 9);
      rect(g, paper, x, 441, 9, 202);
    }
  }
  rect(g, paper, 18, 747, 451, 17);
  for (const x of [8, 466]) rect(g, house ? base : '#fbe6bd', x, 309, 25, 715);
  if (school) for (let x = 48; x < 450; x += 55) rect(g, '#fbe6bd', x, 760, 11, 174);
  rect(g, '#102e5044', 0, 320, 500, 54);
  zinc(g, 0, 256, 500, roof);
  if (id === 'estacion') {
    rect(g, '#9a6145', 0, 765, 500, 259);
    for (let y = 770; y < 1024; y += 45) {
      rect(g, '#633d37', 0, y, 500, 6);
      rect(g, '#f3b673', 0, y + 6, 500, 4);
    }
    for (const x of [30, 406]) rect(g, '#603e35', x, 330, 45, 694);
    rect(g, '#efbe7a', 0, 938, 500, 28);
    rect(g, ink, 0, 966, 500, 58);
  }
  if (house || shop) {
    g.translate(399, 1024);
    heliconia(g);
  }
}

function crest(g, id) {
  g.translate(1024, 400);
  if (id === 'iglesia') {
    path(g, paper, 'M-300 0V-118L0-244L300-118V0Z', 6);
    path(g, '#bd6745', 'M-300-118L0-250L300-118V-94L0-222L-300-94Z', 4);
    disc(g, ink, 0, -104, 84);
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(0, -104);
      g.rotate(i * Math.PI / 4);
      path(g, i % 2 ? '#64d3d0' : '#fa9480', 'M0-16Q-42-48 0-75Q42-48 0-16');
      g.restore();
    }
    disc(g, yellow, 0, -104, 16);
    for (const x of [-316, 316]) {
      g.save();
      g.translate(x, 0);
      path(g, paper, 'M-93 0V-236H93V0Z', 5);
      path(g, '#bd6745', 'M-108-230Q-88-330 0-345Q88-330 108-230Z', 5);
      rect(g, yellow, -7, -389, 14, 48);
      rect(g, yellow, -24, -378, 48, 12);
      path(g, ink, 'M-62-42V-140A62 62 0 0 1 62-140V-42Z');
      disc(g, yellow, 0, -75, 13);
      path(g, yellow, 'M-50-82C-21-123-45-167 0-169C45-167 21-123 50-82Z');
      rect(g, '#bd6745', -99, -42, 198, 12);
      g.restore();
    }
    return;
  }
  if (id === 'playa') {
    // A fishing boat between the palms.
    path(g, paper, 'M-150-62H128L96-14H-112Z', 5);
    path(g, red, 'M-143-50H120L112-38H-134Z');
    rect(g, '#7d4c30', -24, -178, 8, 116);
    path(g, yellow, 'M-12-174L76-78H-12Z', 4);
    palm(g, -400, 8, 1.08);
    palm(g, 330, 8, 1.2);
    palm(g, 420, 8, .86);
    return;
  }
  if (id === 'barrio') {
    for (let i = -4; i <= 4; i++) {
      const x = i * 108;
      rect(g, i % 2 ? '#fff5cf' : '#8bc1bc', x - 44, -50, 88, 50);
      rect(g, ink, x - 24, -35, 23, 35);
      zinc(g, x - 34, -97, 68, i % 2 ? red : '#7998a6');
    }
    return;
  }
  rect(g, '#185566', -376, -101, 752, 105);
  zinc(g, -384, -161, 768, palette[id][2]);
  if (id === 'pulperia') {
    rect(g, '#ffeeba', -351, -92, 702, 86);
    g.textAlign = 'center';
    g.font = 'italic bold 60px Georgia, serif';
    g.fillStyle = '#983629';
    g.fillText('Pulpería La Loma', 0, -27, 660);
    return;
  }
  for (let x = -352; x < 370; x += 88) rect(g, '#ffdf92', x + 9, -80, 63, 80);
  path(g, paper, 'M-145-79L0-210L145-79Z', 7);
  disc(g, ink, 0, -84, 84);
  if (id === 'escuela') {
    disc(g, yellow, 0, -36, 13);
    path(g, yellow, 'M-53-48C-21-78-54-125 0-130C54-125 21-78 53-48Z');
    rect(g, red, -39, -69, 78, 8);
  } else {
    disc(g, paper, 0, -84, 69);
    rect(g, ink, -6, -140, 12, 62);
    path(g, ink, 'M-6-78L6-91L45-61L38-49Z');
  }
}

export function landmark(id) {
  return paint(512, g => {
    g.canvas.height = 256;
    g.scale(.5, .5);
    g.translate(-512, 0);
    crest(g, id);
  });
}

// Stencilled details on the plinth remain visible even in a narrow crop.
function trim(g, id) {
  g.save();
  g.globalAlpha = id === 'iglesia' ? .47 : .27;
  for (let x = 576; x < 1536; x += 128) {
    g.save();
    g.translate(x, 964);
    if (id === 'iglesia') {
      path(g, paper, 'M-42 26V-4A42 36 0 0 1 42-4V26H30V-4A30 24 0 0 0-30-4V26Z');
      path(g, yellow, 'M-20 12Q-14-16 0-18Q14-16 20 12Z');
      disc(g, yellow, 0, 17, 5);
    } else if (id === 'barrio') {
      for (let i = 0; i < 8; i++) {
        g.rotate(Math.PI / 4);
        path(g, paper, 'M0-7Q-11-19 0-31Q11-19 0-7');
      }
      disc(g, yellow, 0, 0, 5);
    } else if (id === 'escuela') {
      path(g, paper, 'M-37 0L0-26L37 0L0 26Z');
      path(g, ink, 'M-19 0L0-14L19 0L0 14Z');
    } else if (id === 'pulperia') {
      path(g, paper, 'M0 7Q-36 6-38-22Q-5-25 0 7M0 7Q36 6 38-22Q5-25 0 7');
      disc(g, yellow, 0, 14, 11);
    } else if (id === 'playa') {
      path(g, paper, 'M-46 8Q-30-26-6-14Q8-6-2 4Q-10-6-18 2Q-16 14 4 12Q30 8 46-16Q40 22 0 24Q-34 26-46 8Z');
    } else {
      for (const dx of [-46, 46]) disc(g, paper, dx, 0, 6);
      rect(g, paper, -29, -4, 58, 8);
    }
    g.restore();
  }
  g.restore();
}

export function yardWall(id) {
  const map = paint(2048, g => {
    g.canvas.height = 1024;
    const [wall, base] = palette[id];
    if (id === 'playa') sea(g);
    else hills(g);
    g.save();
    crest(g, id);
    g.restore();
    rect(g, wall, 0, 400, 2048, 624);
    rect(g, paper, 0, 400, 2048, 10);
    rect(g, '#102e5022', 0, 410, 2048, 13);
    if (id === 'pulperia' || id === 'estacion' || id === 'playa') {
      for (let i = 0; i < 2048; i += 80) {
        if (id === 'pulperia') rect(g, '#793c2418', i, 425, 3, 500);
        else rect(g, '#102e501a', 0, 425 + i, 2048, 3);
      }
    }
    rect(g, base, 0, 912, 2048, 112);
    rect(g, base, 0, 891, 2048, 8);
    rect(g, '#102e5077', 0, 1003, 2048, 21);
    for (let x = 0; x < 2048; x += 256) {
      rect(g, '#ffffff34', x, 918, 248, 5);
      rect(g, '#102e5022', x, 925, 4, 73);
    }
    trim(g, id);
    for (let i = 0; i < 64; i++) {
      const x = 530 + i * 127 % 980, y = 455 + i * 83 % 418;
      rect(g, '#102e500c', x, y, 12 + i % 17, 5);
      rect(g, '#ffffff33', x, y + 5, 10, 3);
    }
    for (const side of [1, -1]) {
      g.save();
      if (side < 0) { g.translate(2048, 0); g.scale(-1, 1); }
      facade(g, id);
      g.restore();
    }
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 5;
  return map;
}

export function roundMap(shape) {
  return paint(256, g => {
    const band = (color, y, height) => {
      g.fillStyle = color;
      g.fillRect(0, y, 256, height);
    };
    if (shape === 'pot') {
      // Pack the planting above the side strip, on the cylinder's top cap.
      g.save();
      g.translate(0, 128);
      g.scale(1, .5);
      band('#ba4d31', 0, 256);
      band('#77352c', 0, 54);
      band('#ffa468', 8, 34);
      band('#ffdb91', 76, 105);
      for (let x = 0; x <= 256; x += 64) {
        for (const dx of [-12, 12]) for (const dy of [-22, 22]) disc(g, '#ac234d', x + dx, 128 + dy, 16);
        disc(g, '#663748', x, 128, 10);
      }
      band('#77352c', 235, 21);
      g.restore();
      g.translate(128, 64);
      g.scale(2, 1);
      disc(g, '#ffa468', 0, 0, 64);
      disc(g, '#54302b', 0, 0, 56);
      for (let i = 0; i < 13; i++) {
        g.rotate(2.4);
        path(g, i % 2 ? '#4daf57' : '#23815a', 'M0 0Q-24-31 0-53Q24-25 0 0Z');
      }
      for (const [x,y,color] of [[-26,-13,'#fd5182'],[19,-23,paper],[14,22,'#ff7655'],[-18,23,paper]]) {
        for (let i = 0; i < 5; i++) disc(g, color, x+10*Math.cos(i*1.257), y+10*Math.sin(i*1.257), 8);
        disc(g, yellow, x, y, 7);
      }
    } else if (shape === 'cone') {
      band('#e55232', 0, 256);
      band('#fff9df', 78, 34);
      band('#fff9df', 154, 34);
      band('#102e50', 242, 14);
    } else if (shape === 'cylinder') {
      band('#247fc1', 0, 256);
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
      // Painted panel, syrup bottles, counter and wheels.
      band('#258881', 0, 256);
      band(ink, 0, 12);
      for (let x = 13; x < 240; x += 48) {
        const syrup = x % 96 === 13 ? red : yellow;
        rect(g, syrup, x, 53, 34, 47);
        rect(g, syrup, x + 9, 32, 16, 22);
        rect(g, paper, x + 6, 26, 22, 8);
        rect(g, paper, x, 67, 34, 18);
      }
      band(ink, 99, 12);
      band('#ffdc73', 111, 78);
      band('#5d3a20', 246, 10);
      g.fillStyle = '#102e50';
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
      band('#102e50', 0, 23);
      band('#102e50', 233, 23);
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
  rect(g, '#102e50', 0, 0, 256, 256);
  if (kind === 'cajon') {
    rect(g, '#f4b660', 4, 4, 248, 248);
    for (let y = 27; y < 230; y += 41) rect(g, '#97502a', 26, y, 204, 38);
    g.fillStyle = '#efab54';
    g.fill(new Path2D('M27 27 H60 L229 196 V229 H196 L27 60 Z'));
    for (const x of [14, 242]) for (const y of [14, 242]) rect(g, '#462c22', x - 4, y - 4, 8, 8);
  } else if (kind === 'ladrillo') {
    rect(g, '#ffad75', 3, 3, 250, 250);
    rect(g, '#e55232', 9, 10, 239, 238);
  } else {
    rect(g, '#f7d694', 3, 3, 250, 250);
    for (const x of [22, 217]) rect(g, '#2f726d', x, 3, 17, 250);
  }
  rect(g, ink, 0, 243, 256, 13);
}

// Dies on a 100-unit grid. Cutouts stay recessed in both metals.
const dies = {
  abeto: 'M50 9L73 39H63L81 60H69L85 77H57V89H43V77H15L31 60H19L37 39H27Z',
  regalo: 'M15 39H44V86H20V55H15ZM56 39H85V55H80V86H56ZM50 28C28 -14 5 39 42 34H58C95 39 72 -14 50 28ZM40 28Q22 28 33 20ZM60 28Q78 28 67 20Z',
  cascabel: 'M43 21A9 9 0 1 1 57 21Q76 26 76 51L86 69H14L24 51Q24 26 43 21ZM24 76H76V82H59Q50 98 41 82H24ZM33 51H41L45 31Q34 36 33 51Z',
  baston: 'M24 81L51 23C63 -2 100 19 83 43L68 36Q76 22 65 24L39 89ZM48 37L54 44L51 51L45 44ZM38 58L44 65L41 72L35 65Z',
  mando: 'M6 23L23 6H62V19L77 33L92 18L98 27L85 42H96V78L80 95V60L68 48L19 97L4 82L53 33L43 23Z',
  espada: 'M50 14C57 33 89 43 89 68C89 84 71 86 50 86C29 86 11 84 11 68C11 43 43 33 50 14ZM30 62A5 5 0 1 0 40 62A5 5 0 1 0 30 62ZM60 62A5 5 0 1 0 70 62A5 5 0 1 0 60 62ZM40 70Q50 82 60 70Q50 75 40 70Z',
  gema: 'M8 64L14 49L29 45L40 29H66L79 45L92 51V66H83A11 11 0 0 0 61 66H39A11 11 0 0 0 17 66H8ZM41 44L47 35H53V44ZM58 35H63L70 44H58ZM21 67A7 7 0 1 0 35 67A7 7 0 1 0 21 67ZM65 67A7 7 0 1 0 79 67A7 7 0 1 0 65 67Z',
  invasor: 'M11 50A39 39 0 1 0 89 50A39 39 0 1 0 11 50ZM50 34L65 45L59 63H41L35 45ZM50 12L62 16L50 25L38 16ZM87 40L88 55L78 47L80 34ZM74 80L61 87L64 75L76 70ZM26 80L39 87L36 75L24 70ZM13 40L12 55L22 47L20 34Z',
  ninja: 'M50 6L60 26L74 12L74 34L92 30L80 50L93 66L74 68L70 88L50 78L30 88L26 68L7 66L20 50L8 30L26 34L26 12L40 26ZM31 51A19 19 0 1 0 69 51A19 19 0 1 0 31 51ZM39 51A11 11 0 1 0 61 51A11 11 0 1 0 39 51Z',
  mecha: 'M32 80V46Q32 24 50 20Q68 24 68 46V80L58 86V60H42V86ZM38 47H62V54H38ZM50 25L56 33L50 41L44 33ZM28 58L6 52L13 45L3 33L16 33L10 18L28 32ZM72 58L94 52L87 45L97 33L84 33L90 18L72 32Z',
  varita: 'M50 8C72 8 84 40 84 60C84 82 68 92 50 92C32 92 16 82 16 60C16 40 28 8 50 8ZM17 50L30 42L40 54L50 42L60 54L70 42L83 50L84 58L70 50L60 62L50 50L40 62L30 50L16 58ZM33 73A5 5 0 1 0 43 73A5 5 0 1 0 33 73ZM57 73A5 5 0 1 0 67 73A5 5 0 1 0 57 73ZM44 26A6 6 0 1 0 56 26A6 6 0 1 0 44 26Z',
  shuriken: 'M5 62C5 53 25 51 30 48C31 27 39 20 50 20C61 20 69 27 70 48C75 51 95 53 95 62C95 74 72 79 50 79C28 79 5 74 5 62ZM31 45Q50 53 69 45L70 54Q50 62 30 54Z',
  bigote: 'M50 52C31 29 22 73 7 50Q11 91 50 68Q89 91 93 50C78 73 69 29 50 52ZM28 23H40V39H28ZM60 23H72V39H60Z',
  lengua: 'M12 50A38 38 0 1 0 88 50A38 38 0 1 0 12 50M26 42L34 28L45 42H37L34 38L32 42ZM55 42L66 28L74 42H68L66 38L63 42ZM23 49Q50 56 77 49Q75 61 66 66V72Q50 91 34 72V66Q25 61 23 49ZM39 60H47V69H53V60H61V71Q50 82 39 71Z',
  ovni: 'M25 40Q50 -5 75 40ZM8 53L25 46H75L92 53L72 65H28ZM28 52V59H37V52ZM46 52V59H54V52ZM63 52V59H72V52ZM37 70H63L73 84H27Z',
  dado: 'M18 16H82V39H74V87H26V39H18ZM26 24H32V32H26ZM34 45H41V81H34Z',
  abanico: 'M28 12H72Q84 50 72 88H28Q16 50 28 12ZM24 25H76L78 33H22ZM22 67H78L76 75H24ZM39 36H43V64H39ZM57 36H61V64H57Z',
  patito: 'M56 46C60 30 50 17 37 19C27 20 21 28 22 36L9 41Q14 51 26 49C18 56 15 66 20 75C27 87 70 88 80 74C88 63 89 52 87 40C78 51 68 52 56 46ZM32 33A4 4 0 1 0 40 33A4 4 0 1 0 32 33ZM40 59C48 73 66 73 73 58C62 62 50 62 40 59Z',
  banana: 'M41 9H56V29Q67 60 92 55Q87 81 59 63L47 92L34 81L41 59Q21 80 8 53Q40 55 41 29ZM45 21H54V27H45Z',
  caballo: 'M18 77Q23 50 43 45L22 53L12 41L34 21L30 6L47 15Q83 14 81 77ZM34 29L45 24L42 33ZM52 26Q71 42 64 68H74Q78 34 52 26ZM16 82H84V90H16Z',
  rey: 'M45 5H55V14H64V23H55V35C85 9 99 51 70 66H30C1 51 15 9 45 35ZM29 42Q25 51 39 57L43 51ZM71 42L57 51L61 57Q75 51 71 42ZM29 72H71L80 88H20Z',
  triangulo: 'M50 8L90 76H10ZM50 30L29 65H71Z',
  hexagono: 'M29 15H71L91 50L71 85H29L9 50ZM35 26L22 50L35 74H65L78 50L65 26Z',
  compu: 'M12 19H88V68H56V75H71V84H29V75H44V68H12ZM21 28V57H79V28Z',
  chip: 'M21 21H31V10H39V21H46V10H54V21H61V10H69V21H79V31H90V39H79V46H90V54H79V61H90V69H79V79H69V90H61V79H54V90H46V79H39V90H31V79H21V69H10V61H21V54H10V46H21V39H10V31H21ZM33 33V67H67V33ZM41 41H59V59H41Z',
  palmera: 'M39 78Q57 58 44 36L18 60Q17 39 35 32L8 37Q19 12 42 24L26 8Q48 4 52 24Q72 3 88 21L65 29Q95 26 91 52L61 38L67 57L55 43Q64 64 55 78Q78 78 81 87H19Q21 80 39 78Z',
  arbolito: 'M43 76V52C14 74-5 37 22 31Q19 12 38 18Q50-3 64 18Q82 9 81 33C110 49 77 73 56 52V76Q80 77 87 89H13Q19 78 43 76ZM26 43L46 47L50 30L54 47L74 43L50 57Z',
  colonoro: 'M46 9H54V15L77 23L54 27V61H46ZM39 23V55H13ZM61 31L85 55H61ZM9 67H91L72 83H28Z',
  cinco: 'M49 10H55V90H49ZM44 39Q8 43 10 15Q40 9 44 39ZM44 71Q5 75 8 47Q42 41 44 71ZM60 53Q58 17 91 24Q95 51 60 53ZM60 85Q58 55 90 58Q93 85 60 85ZM17 20L36 34L30 22ZM15 52L36 65L28 53ZM66 47L85 31L73 34ZM66 79L84 64L71 67Z',
  provincias: 'M50 39a11 11 0 1 0 .1 0',
  torre: 'M19 17H34V30H43V17H57V30H66V17H81V41L73 49L79 79H85V87H15V79H21L27 49L19 41ZM41 80H59V65A9 9 0 0 0 41 65Z',
  pluma: 'M50 6L65 24L45 46L52 53L71 32Q85 58 59 64L67 75H33L41 64Q7 52 50 6ZM22 80H78V90H22Z',
  brujula: 'M12 24L33 42L36 15L50 37L64 15L67 42L88 24L74 62H26ZM29 68H71L81 85H19ZM43 47H57V56H43Z',
  orbita: 'M50 10a40 40 0 1 0 .1 0M50 20a30 30 0 1 0 .1 0M50 30a20 20 0 1 0 .1 0M50 40a10 10 0 1 0 .1 0',
  gota: 'M50 6L85 50L50 94L15 50ZM50 24L29 50L50 76L71 50ZM50 38L60 50L50 62L40 50Z',
  cubo: 'M50 10L84 29L50 48L16 29ZM14 37L46 55V91L14 73ZM86 37L54 55V91L86 73ZM22 51L38 60V77L22 68Z',
  audifonos: 'M13 52A37 37 0 0 1 87 52V69Q87 82 62 82V46H76C71 17 29 17 24 46H38V82Q13 82 13 69Z',
  senal: 'M7 35Q50 -4 93 35L85 44Q50 13 15 44ZM21 51Q50 23 79 51L71 60Q50 41 29 60ZM35 67Q50 51 65 67L50 84Z',
  camara: 'M13 30H32L39 18H61L68 30H87V80H13ZM30 55A20 20 0 1 0 70 55A20 20 0 1 0 30 55M40 55A10 10 0 1 0 60 55A10 10 0 1 0 40 55M72 36V43H81V36Z',
  estrella: 'M50 16L59 39L84 40L65 56L71 81L50 67L29 81L35 56L16 40L41 39ZM50 35L44 49L50 60L56 49Z',
  ancla: 'M46 37A11 11 0 1 1 54 37V42H67V49H54V73Q66 70 70 60L64 58L81 50L79 68L75 65Q68 79 50 85Q32 79 25 65L21 68L19 50L36 58L30 60Q34 70 46 73V49H33V42H46ZM50 21a5 5 0 1 0 .1 0',
  luna: 'M48 13A37 37 0 1 0 86 69A38 38 0 0 1 48 13 M66 25L70 37L82 41L70 45L66 57L62 45L50 41L62 37Z',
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
  sol: 'M50 17a33 33 0 1 0 .01 0M38 49Q42 40 46 49Z M54 49Q58 40 62 49Z M39 54Q50 60 61 54Q50 69 39 54',
};

// Where the eye sees the middle of a drawing, and its size when it would touch the rim.
const middles = {
  abeto: [50,51,.87], regalo: [50,51,.82], cascabel: [50,48,.9], baston: [54,50,.86],
  mando: [50,50,.7], espada: [50,52,.84], gema: [50,52,.92], invasor: [50,50,.94],
  ninja: [50,48,.86], mecha: [50,52,.84], varita: [50,50,.84], shuriken: [50,50,.9],
  bigote: [50,51,.88], lengua: [50,50], ovni: [50,52,.91], torre: [50,53,.78],
  caballo: [50,50,.74], rey: [50,50,.8], dado: [50,51,.86], compu: [50,50,.78],
  chip: [50,50,.79], abanico: [50,50,.82], patito: [50,50,.81], banana: [50,50,.8],
  triangulo: [50,53,.79], hexagono: [50,50,.87], palmera: [50,50,.74], arbolito: [50,50,.74],
  colonoro: [50,50,.77], cinco: [50,50,.78], provincias: [50,50,.83],
  pluma: [50,50,.8], brujula: [50,50,.81], orbita: [50,50,.89], gota: [50,49,.93],
  cubo: [50,51,.89], audifonos: [50,52,.87], senal: [50,46,.8], camara: [50,52,.81],
  luna: [53, 49.4], pez: [50.6, 46.5], rayo: [51.2, 49.6, 0.88], gato: [49.8, 43.6], colibri: [51.6, 49.6],
  cafe: [49.8, 48.8], tucan: [54, 54.2], marimba: [49.7, 47.2], tren: [49.9, 47.8], orquidea: [49.9, 46.9], volcan: [50, 49.2],
};

export const trailColors = {
  guarias: '#ee92ff',
  granos: '#ffc280',
  correo: '#ffcf61',
  binario: '#75ff76',
  cables: '#60fbaf',
  nubeweb: '#9fdcff',
  cursores: '#fffde3',
  zigzag: '#6cffc5',
  panel: '#ffbf36',
  espiral: '#aa94ff',
  aros: '#ff96da',
  triada: '#b2ff52',
  ladrillos: '#ff8751',
  redes: '#aaff7a',
  derrape: '#e8ebf4',
  pociones: '#fe79ca',
  picos: '#6fe6db',
  olaje: '#49ddff',
  papel: '#faf5e3',
  alitas: '#ffc85c',
  aura: '#ffe63a',
  abejitas: '#ffe34b',
  plumitas: '#9fffea',
  lunas: '#fff0a1',
  lluvia: '#77ddff',
  rayitos: '#ffce29',
  diamantes: '#75ffff',
  cerezas: '#ff5371',
  planetas: '#ffc073',
  caracoles: '#ffaf83',
  peces: '#6cfff5',
  hojitas: '#85ff6c',
  mariposas: '#ff7ad3',
  libelulas: '#74ffed',
  notas: '#9ffaff',
  pinitos: '#66ffa5',
  campanas: '#ffdb49',
  lazos: '#ff6179',
  calcetines: '#ff715f',
  trenza: '#ff68ad', pulso: '#59fff2',
  hielo: '#79ddff', brasa: '#ff8149', menta: '#70ffb5', violeta: '#bd91ff', rosa: '#ff599e',
  centellas: '#ffd447', burbujas: '#61edff', astros: '#ffee82', pixeles: '#83ff6e', nieve: '#faffff', latidos: '#ff487d',
  duo: '#ff8859', arcoiris: '#ff618a', cometa: '#76cbff',
};
export const motes = {
  guarias: 'M36 38C-4-9 51-5 50 30C63-15 109 11 69 40C112 26 104 74 66 63L73 90L50 98L26 90L36 64C0 85-15 25 36 38ZM37 49L50 70L65 49Z',
  granos: 'M19 83C-31 30 76-23 86 23Q50 15 47 49Q42 80 19 83ZM27 92Q58 81 58 55Q58 28 92 33Q99 97 27 92Z',
  correo: 'M4 15H96V86H4ZM12 26L50 66L88 26H74L50 47L26 26Z',
  binario: 'M6 28L19 14H37V87H21V34L6 43ZM50 14H95V87H50ZM65 29V72H80V29Z',
  cables: 'M19 13H39V34H60V13H80V34H92Q92 68 61 73V97H39V73Q8 67 8 34H19Z',
  nubeweb: 'M20 78C-6 76-5 37 20 39C25 2 77 2 80 39C108 38 106 78 81 78Z',
  cursores: 'M12 3L91 58L57 61L76 89L58 98L41 68L17 92Z',
  zigzag: 'M3 64L32 18L57 52L78 18L97 34L58 86L34 52L19 79Z',
  panel: 'M26 7H74L99 50L74 93H26L1 50ZM35 24L19 50L35 76H65L81 50L65 24Z',
  espiral: 'M89 84C-12 150-30 6 53 4C113 4 105 85 53 75C20 72 25 29 60 36V50Q39 47 49 60C75 75 97 21 52 19C-9 21 14 116 83 71Z',
  aros: 'M5 50a29 29 0 1 0 58 0a29 29 0 1 0-58 0M17 50a17 17 0 1 0 34 0a17 17 0 1 0-34 0M37 50a29 29 0 1 0 58 0a29 29 0 1 0-58 0M49 50a17 17 0 1 0 34 0a17 17 0 1 0-34 0',
  triada: 'M4 12L35 50L4 88ZM36 12L67 50L36 88ZM68 12L99 50L68 88Z',
  ladrillos: 'M4 15H46V45H4ZM54 15H96V45H54ZM27 53H73V85H27ZM4 53H19V85H4ZM81 53H96V85H81Z',
  redes: 'M3 12H97V89H3ZM14 23V43H32V23ZM42 23V43H58V23ZM68 23V43H86V23ZM14 54V78H32V54ZM42 54V78H58V54ZM68 54V78H86V54Z',
  derrape: 'M4 93Q68 64 26 5H47Q90 58 24 93ZM41 93Q103 62 66 5H86Q118 61 62 93Z',
  pociones: 'M30 3H70V16H62V38Q113 90 67 96H33Q-13 90 38 38V16H30ZM47 16V40L32 58H68L53 40V16Z',
  picos: 'M6 23L23 6H62V19L77 33L92 18L98 27L85 42H96V78L80 95V60L68 48L19 97L4 82L53 33L43 23Z',
  olaje: 'M3 82C27 73 19 4 69 12Q94 14 97 48C71 19 50 68 96 72Q50 110 3 82ZM21 79Q50 74 55 34Q32 69 21 79Z',
  papel: 'M7 34L37 4L78 12L97 54L70 94L23 83ZM22 36L42 20L59 23L38 42L65 65L69 38L81 54L63 80L24 64L45 63Z',
  alitas: 'M7 6L94 41Q95 55 71 53L80 70L49 66L54 90Q21 84 7 6ZM26 30L33 44L66 49Z',
  aura: 'M12 80L4 28L31 52L26 7L49 33L66 2L68 47L98 27L83 80L51 98ZM31 75L49 54L70 75L49 85Z',
  abejitas: 'M38 37C-21-8 66-12 49 34C75-14 110 22 62 39Q94 42 95 60L82 62Q72 92 31 83L4 61Q12 40 38 37ZM35 46L28 73L40 76L47 44ZM59 44L53 76L64 73L71 47Z',
  plumitas: 'M5 89L26 61Q18 1 95 5L88 32L62 44L83 41Q66 78 36 70L12 98ZM32 59L76 19L41 61Z',
  lunas: 'M65 3C10 43 57 93 95 60C84 117-6 98 6 39Q20 0 65 3Z',
  lluvia: 'M32 5Q-21 76 32 76Q85 76 32 5ZM78 42Q43 93 78 96Q113 93 78 42Z',
  rayitos: 'M37 2H89L58 37H93L17 99L36 56H9Z',
  diamantes: 'M21 11H79L98 40L50 96L2 40ZM20 34H38L46 17H33ZM42 48L50 78L60 48Z',
  cerezas: 'M26 49L52 4Q96 0 97 30Q70 32 59 19L77 54A22 22 0 1 1 65 57L52 25L37 54A22 22 0 1 1 26 49Z',
  planetas: 'M14 49A37 37 0 0 1 80 27Q110 12 91 44L86 50A37 37 0 0 1 19 75Q-9 87 8 57ZM12 68Q55 56 90 29Q70 60 12 68Z',
  caracoles: 'M8 78Q-4 22 39 15Q87 11 75 61L85 52L84 26H96L97 71Q86 90 5 90ZM17 61Q11 27 43 26C81 27 67 77 41 67Q24 61 36 42L48 43Q39 60 53 55Q65 37 42 36Q21 39 29 61Z',
  peces: 'M3 22L29 39Q66-3 98 50Q67 99 29 62L3 83L11 50ZM68 43a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
  hojitas: 'M9 94L20 70Q-3 17 94 4Q91 96 30 79L17 99ZM27 68L76 23L39 69Z',
  mariposas: 'M50 39C-7-32-6 45 21 53C-9 79 32 119 50 65C68 119 109 79 79 53C106 45 107-32 50 39Z',
  libelulas: 'M43 29V7H57V29C101-19 119 50 59 43C114 47 95 85 57 56L53 98H47L43 56C5 85-14 47 41 43C-19 50-1-19 43 29Z',
  notas: 'M28 20L91 4V68A19 16 0 1 1 77 54V28L42 37V80A19 16 0 1 1 28 66Z',
  pinitos: 'M50 1L83 39H69L94 75H61V97H39V75H6L31 39H17Z',
  campanas: 'M42 14V3H58V14Q81 21 81 49L96 75H4L19 49Q19 21 42 14ZM35 82H65Q50 112 35 82Z',
  lazos: 'M49 32C-14-23-4 73 32 55L12 86L39 95L50 56L61 95L88 86L68 55C104 73 114-23 49 32Z',
  calcetines: 'M39 4H94V23H39ZM45 30H88V68L45 94Q4 100 8 67Q11 51 45 48Z',
  centellas: 'M50 0L60 39L96 50L60 61L50 100L40 61L4 50L40 39Z',
  burbujas: 'M4 50A46 46 0 1 0 96 50A46 46 0 1 0 4 50M15 50A35 35 0 1 0 85 50A35 35 0 1 0 15 50M25 42Q28 25 45 24L45 34Q37 34 35 42Z',
  astros: 'M50 1L65 32L99 37L74 61L80 96L50 79L20 96L26 61L1 37L35 32Z',
  pixeles: 'M5 5H61V61H5ZM65 65H95V95H65Z',
  nieve: 'M42 1H58V36L88 18L96 32L66 50L96 68L88 82L58 64V99H42V64L12 82L4 68L34 50L4 32L12 18L42 36Z',
  latidos: 'M50 94C-43 31 28 -14 50 26C72 -14 143 31 50 94Z',
};
const stripes = {
  rosa: ['#ff599e','#ffbad7','#ff599e'],
  hielo: ['#9bebff','transparent','#9bebff'],
  menta: ['#70ffb5','transparent','#70ffb5','transparent','#70ffb5'],
  trenza: ['#ff68ad','transparent','#ffee88'], pulso: ['#42d1ef','#fff','#42d1ef'],
  duo: ['#ff8058','#fffbb1'], arcoiris: ['#ff4260','#ffac36','#fffb56','#55ff90','#42dbff','#a480ff'],
  cometa: ['#338bff66','#63daff','#ffffff','#63daff','#338bff66'],
};

/** How wide a ribbon is after `gone` metres, with `left` of its life: shared by the throw and its preview. */
export function trailWidth(id, gone, left) {
  return id === 'brasa' ? .7 + (gone * 9) % 1
    : id === 'trenza' ? 1.8 * Math.cos(gone * 21)
    : id === 'pulso' ? .5 + 2 * Math.pow(Math.cos(gone * 15), 8)
    : id === 'cometa' ? 1.8 * left * left : id === 'arcoiris' ? 1.6 : 1;
}

// Same stamp on the card and on a camera-facing quad in flight.
export function trailStamp(g, id) {
  const size = g.canvas.width;
  if (motes[id]) {
    g.translate(size * .06, size * .06);
    g.scale(size * .0088, size * .0088);
    const shape = new Path2D(motes[id]);
    g.strokeStyle = '#102e50aa';
    g.lineWidth = 10;
    g.lineJoin = 'round';
    g.stroke(shape);
    g.fillStyle = trailColors[id];
    g.fill(shape, 'evenodd');
  } else if (stripes[id]) {
    const step = size / stripes[id].length;
    stripes[id].forEach((color, i) => {
      g.fillStyle = color;
      g.fillRect(0, i * step, size, step + 1);
    });
  } else {
    const fade = g.createLinearGradient(0, 0, 0, size);
    fade.addColorStop(0, trailColors[id] + '00');
    fade.addColorStop(.5, trailColors[id]);
    fade.addColorStop(1, trailColors[id] + '00');
    g.fillStyle = fade;
    g.fillRect(0, 0, size, size);
  }
}

// The editor, cards and wall share a 100-unit drawing.
const murals = {
  energia: [
    ['#ff7c30', 'M48 96L12 78L4 26L26 49L19 9L46 29L57 3L70 44L94 16L87 76Z'],
    [yellow, 'M26 72L20 57L42 65L50 30L62 59L81 48L71 76L48 89Z'],
    [paper, 'M39 72L52 53L63 72L49 81Z'],
  ],
  casco: [
    [yellow, 'M25 83L20 39Q50-14 80 39L75 83L61 92L65 58L53 67L50 82L46 67L34 58L39 92Z'],
    [paper, 'M23 60Q5 51 4 12L27 35L22 38L36 46ZM77 60Q95 51 96 12L73 35L78 38L64 46Z'],
    ['#4ebeff', 'M50 22L60 38L50 52L40 38Z'],
  ],
  barril: [
    ['#c87937', 'M17 17Q50 2 83 17Q97 52 83 84Q50 96 17 84Q3 52 17 17Z'],
    [ink, 'M30 17H34Q26 50 34 84H30Q22 50 30 17ZM66 17H70Q78 50 70 84H66Q74 50 66 17Z'],
    ['#b4c5d3', 'M13 26Q50 33 87 26L90 37Q50 44 10 37ZM10 62Q50 69 90 62L87 73Q50 80 13 73Z'],
  ],
  ajolote: [
    ['#fc6595', 'M24 33L10 9L5 25L15 35L3 38L13 49L5 61L28 66L72 66L95 61L87 49L97 38L85 35L95 25L90 9L76 33Z'],
    ['#ffbdcf', 'M18 54C18 11 82 11 82 54Q82 79 50 76Q18 79 18 54Z'],
    [ink, 'M30 42H39V53H30ZM61 42H70V53H61ZM38 59Q50 66 62 59Q50 79 38 59Z'],
  ],
  bloque: [
    ['#9d5e3c', 'M10 28L50 8L90 28V73L50 93L10 73Z'],
    ['#60c543', 'M10 28L50 8L90 28L50 48Z'],
    ['#a7dd58', 'M10 28L50 48V68L38 62V54L21 46V54L10 49Z'],
    ['#449d43', 'M90 28L50 48V68L61 62V53L74 47V55L90 47Z'],
  ],
  alada: [
    [yellow, 'M12 65Q50 29 88 65L82 79Q50 56 18 79Z'],
    [paper, 'M25 63Q3 57 4 10L40 37L31 39L45 49ZM75 63Q97 57 96 10L60 37L69 39L55 49Z'],
    [red, 'M50 41L61 58L50 76L39 58Z'],
  ],
  cancha: [
    ['#42bf6a', 'M5 19H95V81H5Z'],
    [paper, 'M48 19H52V81H48ZM6 33H25V67H6V62H20V38H6ZM94 33H75V67H94V62H80V38H94Z'],
    [yellow, 'M50 37a13 13 0 1 0 .1 0'],
  ],
  tubo: [
    ['#36ad7b', 'M23 13H56V52H85V84H44Q23 84 23 63Z'],
    ['#78e594', 'M14 11H65V29H14ZM72 43H91V92H72Z'],
    [paper, 'M31 33H39V58Q39 68 55 68H66V75H48Q31 75 31 59Z'],
  ],
  piramide: [
    [yellow, 'M50 7L6 75L49 94L94 75Z'],
    ['#f28732', 'M50 7L49 94L94 75Z'],
    [paper, 'M42 20L50 7L58 20L50 26Z'],
  ],
  mosaico: [
    ['#67dbee', 'M50 4L96 50L50 96L4 50Z'],
    [red, 'M50 4L73 27L50 50L27 27ZM27 73L50 50L73 73L50 96Z'],
    [yellow, 'M33 50L50 33L67 50L50 67Z'],
  ],
  prisma: [
    ['#bdbaff', 'M9 75L32 21L77 8L94 63L54 91Z'],
    ['#70ccff', 'M32 21L54 91L94 63L77 8Z'],
    [paper, 'M9 75L32 21L54 91Z'],
  ],
  diana: [
    ['#6156ad', 'M50 7a43 43 0 1 0 .1 0'],
    [yellow, 'M50 17a33 33 0 1 0 .1 0'],
    ['#6156ad', 'M50 28a22 22 0 1 0 .1 0'],
    [yellow, 'M50 40a10 10 0 1 0 .1 0'],
  ],
  tesela: [
    [yellow, 'M39 7H61L72 27L61 47H39L28 27Z'],
    ['#65d295', 'M16 49H38L49 69L38 89H16L5 69Z'],
    [red, 'M62 49H84L95 69L84 89H62L51 69Z'],
  ],
  portatil: [
    ['#78bcff', 'M15 14H85V68H15Z'],
    [ink, 'M22 22H78V60H22Z'],
    [paper, 'M15 68H85L96 85H4Z'],
    ['#7ce7b6', 'M33 30L47 41L33 52V45L39 41L33 37ZM48 46H68V52H48Z'],
  ],
  wifi: [
    ['#65d8ff', 'M4 31Q50-9 96 31L87 43Q50 12 13 43ZM22 52Q50 26 78 52L69 64Q50 46 31 64Z'],
    [yellow, 'M50 65a12 12 0 1 0 .1 0'],
  ],
  asistente: [
    [paper, 'M46 11H54V25H72Q92 25 92 50Q92 80 68 80H51L29 93V80Q8 80 8 50Q8 25 31 25H46Z'],
    [ink, 'M30 36H70Q90 53 70 69H30Q10 53 30 36Z'],
    ['#42f8cf', 'M34 45H42V60H34ZM58 45H66V60H58Z'],
    [red, 'M50 4a7 7 0 1 0 .1 0'],
  ],
  movil: [
    ['#b88aff', 'M23 6H77V94H23Z'],
    ['#7afffa', 'M30 18H70V76H30Z'],
    [paper, 'M43 82H57V88H43ZM32 51L59 20H68L32 63Z'],
  ],
  codigo: [
    ['#25d693', 'M31 20L6 50L31 80L40 69L22 50L40 31Z'],
    ['#ff8c52', 'M69 20L94 50L69 80L60 69L78 50L60 31Z'],
    [yellow, 'M54 13H65L46 87H35Z'],
  ],
  perezoso: [
    ['#9b7150', 'M10 44C15-5 85-5 90 44Q103 90 50 92Q-3 90 10 44Z'],
    ['#ffdda0', 'M17 55Q19 15 50 36Q81 15 83 55Q81 86 50 85Q19 86 17 55Z'],
    ['#573627', 'M16 52L34 41L42 50L20 68ZM84 52L66 41L58 50L80 68Z'],
    [ink, 'M40 57H60Q50 72 40 57ZM38 69Q50 77 62 69Q50 87 38 69Z'],
  ],
  yiguirro: [
    ['#bd8856', 'M8 80L26 54Q23 30 56 33Q61 5 82 18Q96 28 80 42Q79 79 45 75L34 92L29 73Z'],
    [yellow, 'M83 24L97 32L83 35Z'],
    ['#805037', 'M17 70L45 40L65 46Q60 68 17 70Z'],
    [ink, 'M72 22a4 4 0 1 0 .1 0'],
  ],
  chorreador: [
    ['#b26c30', 'M8 84H92V94H8ZM12 8H88V19H12ZM14 19H24V84H14ZM76 19H86V84H76Z'],
    [yellow, 'M29 19H71V27H29Z'],
    [paper, 'M32 27H68Q66 47 55 58Q50 62 45 58Q34 47 32 27Z'],
    ['#723c24', 'M39 44H61Q58 53 53 58Q50 60 47 58Q42 53 39 44ZM50 61Q55 67 50 69Q45 67 50 61Z'],
    [red, 'M36 70H64Q64 84 54 84H46Q36 84 36 70Z'],
  ],
  esfera: [
    ['#9facae', 'M50 8a41 41 0 1 0 .1 0'],
    ['#526a7d', 'M19 75Q80 87 78 20Q109 58 68 85Q42 99 19 75Z'],
    [paper, 'M20 48Q19 20 49 17L49 25Q29 28 27 48Z'],
  ],
  playa: [
    [yellow, 'M49 10a30 30 0 1 0 .1 0'],
    ['#45bafd', 'M5 47Q26 64 51 47Q74 30 95 47V74H5Z'],
    ['#ffb758', 'M6 70Q30 57 56 73L94 67V88H6Z'],
  ],
  solcito: [
    ['#ff8438', 'M50 3L61 20L82 13L80 34L98 47L81 60L87 82L64 79L50 97L36 79L14 83L18 61L3 49L20 36L14 14L37 21Z'],
    [yellow, 'M50 19a31 31 0 1 0 .1 0'],
    [ink, 'M35 39H41V48H35ZM59 39H65V48H59ZM34 56Q50 65 66 56Q50 79 34 56Z'],
  ],
  nube: [
    [paper, 'M22 67C-3 65 0 32 22 33C25 4 69 4 72 33C98 26 106 67 78 67Z'],
    ['#48cafa', 'M27 74Q9 96 26 94Q39 94 27 74ZM51 70Q33 92 50 90Q63 90 51 70ZM75 74Q57 96 74 94Q87 94 75 74Z'],
  ],
  celeste: [
    [red, 'M6 77V59A44 44 0 0 1 94 59V77Z'],
    [yellow, 'M16 77V59A34 34 0 0 1 84 59V77Z'],
    ['#65db92', 'M26 77V59A24 24 0 0 1 74 59V77Z'],
    ['#69beff', 'M36 77V59A14 14 0 0 1 64 59V77Z'],
    [paper, 'M12 90Q-5 83 9 71Q16 51 29 66Q47 61 43 81Q39 92 12 90ZM64 89Q49 74 67 71Q79 49 87 71Q104 78 90 89Z'],
  ],
  flor: [
    ['#ff81be', 'M34 33C20 0 80 0 66 33C98 17 108 68 74 60C104 91 49 108 50 72C46 105-3 91 26 60C-8 68 2 17 34 33Z'],
    [yellow, 'M50 30a19 19 0 1 0 .1 0'],
    [paper, 'M38 44L43 37L49 41L43 48Z'],
  ],
  tambor: [
    [red, 'M9 41H91V76Q50 103 9 76Z'],
    [yellow, 'M10 43L26 81L40 49L53 87L69 48L81 79L90 39L80 46L77 58L70 42H36L26 61L20 46Z'],
    [paper, 'M9 41C9 16 91 16 91 41C91 61 9 61 9 41Z'],
    ['#fe9246', 'M7 12L12 6L43 31Q56 37 45 43Q36 44 35 36ZM93 12L88 6L64 31Q51 37 62 43Q71 44 72 36Z'],
  ],
  casete: [
    ['#b392ff', 'M7 21H93V81H7Z'],
    [paper, 'M14 29H86V62H14Z'],
    [ink, 'M30 35a10 10 0 1 0 .1 0M70 35a10 10 0 1 0 .1 0M45 42H55V48H45Z'],
    [yellow, 'M22 81L28 68H72L78 81Z'],
  ],
  trompeta: [
    [yellow, 'M7 36H52Q76 35 89 11V76Q75 49 52 47H7Z'],
    ['#ff9536', 'M26 46H36V66H55V47H65V68Q63 83 47 81Q26 83 26 67Z'],
    [paper, 'M19 23H29V36H19ZM37 23H47V36H37ZM54 23H64V36H54Z'],
  ],
  patineta: [
    ['#62d5c4', 'M6 50Q8 35 22 48L71 26Q85 4 94 20Q99 35 83 41L26 68Q11 72 6 50Z'],
    [red, 'M34 67a10 10 0 1 0 .1 0M78 46a10 10 0 1 0 .1 0'],
    [yellow, 'M36 43L53 35L65 49L48 57Z'],
  ],
  papalote: [
    [red, 'M51 5L90 31L51 72L12 31Z'],
    [yellow, 'M51 5V31H12ZM51 31H90L51 72Z'],
    ['#58d8d2', 'M48 70Q31 77 33 93H40Q39 81 51 79L65 91L74 76L52 72Z'],
  ],
  pizza: [
    [yellow, 'M10 29Q49-3 91 27L52 94Z'],
    ['#e08843', 'M7 22Q51-9 93 21L88 35Q51 11 14 36Z'],
    [red, 'M37 31a8 8 0 1 0 .1 0M66 33a8 8 0 1 0 .1 0M50 55a8 8 0 1 0 .1 0'],
  ],
  dona: [
    ['#ef993e', 'M50 13a41 41 0 1 0 .1 0'],
    ['#ff79b4', 'M9 48C13-4 89-4 91 48Q85 75 70 60Q65 79 47 64Q27 79 25 61Q9 68 9 48Z'],
    ['#854128', 'M50 34a13 13 0 1 0 .1 0'],
    [yellow, 'M22 36L28 27L32 31L27 40ZM64 26L72 30L70 35L62 31ZM36 16L47 18L46 24L35 22Z'],
  ],
  rana: [
    ['#79d84a', 'M14 42C-1 7 46 3 45 31H55C54 3 101 7 86 42C131 104-31 104 14 42Z'],
    [paper, 'M29 22a11 11 0 1 0 .1 0M71 22a11 11 0 1 0 .1 0'],
    [ink, 'M29 28a5 5 0 1 0 .1 0M71 28a5 5 0 1 0 .1 0M22 55Q50 67 78 55Q50 93 22 55Z'],
  ],
  oso: [
    ['#c88049', 'M17 42C-14 15 33-7 38 23H62C67-7 114 15 83 42C121 108-21 108 17 42Z'],
    ['#ffdb92', 'M27 69C27 43 73 43 73 69C73 89 27 89 27 69Z'],
    [ink, 'M30 37a5 5 0 1 0 .1 0M70 37a5 5 0 1 0 .1 0M40 59Q50 54 60 59L50 70Z'],
  ],
  palmar: [
    ['#c98148', 'M40 89Q62 67 46 30L56 28Q79 68 59 89Z'],
    ['#39c67b', 'M50 29Q63-3 94 14L65 29Q94 22 96 55L65 40L68 61L50 40L21 66Q20 41 38 34L4 42Q10 13 41 25L21 6Q47 1 50 29Z'],
    [yellow, 'M10 94Q46 73 90 94Z'],
  ],
  velero: [
    ['#48ccf7', 'M48 7V67H9Z'],
    [red, 'M55 22L88 66H55Z'],
    [yellow, 'M5 72H95L77 90H24Z'],
    [paper, 'M25 59L42 32V59Z'],
  ],
  sandia: [
    ['#279963', 'M6 41L89 18C109 83 26 119 6 41Z'],
    [paper, 'M6 41L89 18C98 73 33 99 6 41Z'],
    [red, 'M6 41L89 18C89 63 40 84 6 41Z'],
    [ink, 'M31 43q8 0 4 8q-7 1-4-8M53 48q8 5 1 9q-6-2-1-9M73 33q6 7-2 8q-5-3 2-8'],
  ],
  corazon: [
    [red, 'M50 88C-37 32 33-10 50 31C71-11 133 32 50 88Z'],
    [paper, 'M18 40Q18 20 35 25L32 31Q25 30 24 41Z'],
    [yellow, 'M78 4L82 17L95 21L82 25L78 38L74 25L61 21L74 17Z'],
  ],
  chispa: [
    [red, 'M40 12H84L58 41H85L24 94L38 58H16Z'],
    [yellow, 'M34 7H77L49 37H76L23 85L33 53H10Z'],
    [paper, 'M79 63L83 73L94 77L83 80L79 91L75 80L64 77L75 73Z'],
  ],
  balon: [
    [paper, 'M50 8a42 42 0 1 0 .1 0'],
    [ink, 'M39 10H61L56 20H44ZM50 32L68 45L61 65H39L32 45ZM9 43L20 48L17 62L10 66ZM91 43L80 48L83 62L90 66ZM21 80L35 78L42 91ZM79 80L65 78L58 91Z'],
    [ink, 'M50 32V20M32 45L19 52M68 45L81 52M39 65L33 80M61 65L67 80'],
  ],
  minino: [
    ['#ffa337', 'M13 54L14 12L38 29Q50 25 62 29L86 12L87 54C97 99 3 99 13 54Z'],
    [paper, 'M50 64C21 47 19 86 50 82C81 86 79 47 50 64Z'],
    [ink, 'M27 53Q32 38 39 53Q32 49 27 53M61 53Q68 38 73 53Q68 49 61 53M45 61H55L50 67ZM24 64L5 59M24 70L6 75M76 64L95 59M76 70L94 75'],
    [red, 'M43 70Q50 74 57 70Q50 84 43 70Z'],
  ],
  guitarra: [
    ['#ee8137', 'M64 54Q67 68 52 70C51 110-13 63 26 51Q30 29 47 37L71 13L86 28Z'],
    [yellow, 'M50 45L67 23L65 17L80 6L94 20L83 35L77 33L55 50Z'],
    [ink, 'M45 45a10 10 0 1 0 .1 0M22 64L35 77L39 73L26 60Z'],
    [paper, 'M32 69L75 26M29 66L72 23M75 17L81 23'],
    [red, 'M12 19L35 11V28a6 5 0 1 1-4-5V17L16 22V35a6 5 0 1 1-4-5Z'],
  ],
  taza: [
    [red, 'M64 45C109 27 99 77 62 72V65Q93 57 79 50L64 56Z'],
    [yellow, 'M9 81Q48 76 87 81L73 89H23Z'],
    [paper, 'M12 41Q13 82 43 82Q73 82 74 41Z'],
    ['#85432a', 'M12 41a31 8 0 1 0 62 0a31 8 0 1 0-62 0'],
    [red, 'M43 74Q21 58 36 56Q41 56 43 61Q46 53 53 57Q60 62 43 74Z'],
    [paper, 'M33 30C14 20 37 15 29 6C50 16 25 21 33 30M52 29C38 22 59 18 51 9C70 19 47 21 52 29'],
  ],
  pico: [
    [ink, 'M15 88Q28 70 22 46C17 10 58 3 65 30L57 51Q60 84 15 88Z'],
    [paper, 'M36 43Q33 19 57 24L58 45Q55 79 36 63Z'],
    [yellow, 'M54 20Q99 18 92 64Q85 46 53 46Z'],
    [red, 'M76 24Q97 31 92 64Q89 55 77 51Q85 41 76 24Z'],
    [ink, 'M45 30a4 4 0 1 0 .1 0'],
    ['#29babb', 'M12 74Q10 49 33 51Q36 67 12 74Z'],
  ],
  helado: [
    ['#ffc352', 'M24 44H76L50 94ZM33 55L58 77M66 55L42 77'],
    ['#ff83a2', 'M20 41C20 2 80 2 80 41Q91 56 71 51Q65 63 55 52Q45 46 45 59Q39 72 33 54Q10 58 20 41Z'],
    [red, 'M51 9a8 8 0 1 0 .1 0M55 11Q58 5 65 5'],
    [paper, 'M29 35L37 28M48 40L55 32M62 28L69 35'],
  ],
  hongo: [
    [paper, 'M37 44Q10 90 50 90Q90 90 63 44Z'],
    [red, 'M8 47C16-4 84-4 92 47Q95 63 50 56Q5 63 8 47Z'],
    [paper, 'M50 19a11 11 0 1 0 .1 0M23 35a7 7 0 1 0 .1 0M77 35a7 7 0 1 0 .1 0'],
    [ink, 'M40 65V71M60 65V71M44 75Q50 82 56 75Z'],
  ],
  olas: [
    [yellow, 'M74 12a14 14 0 1 0 .1 0'],
    ['#36bdec', 'M9 63C20-5 94 12 62 45Q45 34 51 58Z'],
    [paper, 'M23 32Q38 6 54 18Q74 12 71 28Q82 45 58 43Q51 37 60 31Q48 24 38 35Z'],
    ['#22aaa6', 'M8 59Q25 38 47 55T92 49V65Q70 86 47 69T8 74Z'],
    ['#2464ae', 'M9 75Q25 54 47 71T92 65V76Q70 97 47 80T9 85Z'],
  ],
  sierra: [
    [yellow, 'M70 10a14 14 0 1 0 .1 0'],
    ['#499b6b', 'M6 78L37 20L73 78Z'],
    [paper, 'M24 44L37 20L52 45L39 39L35 48L32 39Z'],
    ['#146761', 'M33 79L66 38L95 79Z'],
    [paper, 'M53 54L66 38L79 56L66 51L61 57Z'],
    ['#93c958', 'M8 79Q47 63 93 79L84 86H16Z'],
  ],
  brote: [
    ['#16785b', 'M45 82V55Q7 56 11 19Q50 17 52 51Q52 13 90 12Q91 49 55 53V82Z'],
    ['#a6d956', 'M55 51Q53 14 90 12Z'],
    ['#a6d956', 'M11 19L45 52Q10 52 11 19Z'],
    ['#e67239', 'M28 64H72L66 90Q50 94 34 90Z'],
    [yellow, 'M24 60H76V69H24ZM44 78Q45 73 50 77Q55 73 56 78Q56 81 50 85Q44 81 44 78Z'],
  ],
  alas: [
    [red, 'M50 56C-6-28-4 67 38 58C0 76 48 98 50 56C52 98 100 76 62 58C104 67 106-28 50 56Z'],
    [yellow, 'M17 31Q38 36 39 51Q20 53 17 31M83 31Q62 36 61 51Q80 53 83 31'],
    [paper, 'M32 62a6 6 0 1 0 .1 0M68 62a6 6 0 1 0 .1 0'],
    [ink, 'M50 46Q49 23 37 19M50 46Q51 23 63 19'],
    [ink, 'M50 34Q60 48 50 74Q40 48 50 34'],
  ],
};

// Lettering in the game's own font: each line with its size, baseline and color.
const words = {
  puravida: [['¡PURA', 46, 47, '#ffce38'], ['VIDA!', 50, 90, '#29babb']],
  tuanis: [['¡TUANIS!', 37, 63, '#ff83a2']],
};

function letter(g, lines) {
  g.translate(50, 50);
  g.rotate(-0.1);
  g.translate(-50, -50);
  g.textAlign = 'center';
  for (const [text, size, y, color] of lines) {
    g.font = `700 ${size}px B, sans-serif`;
    g.strokeStyle = g.fillStyle = ink;
    g.lineWidth = 7;
    g.strokeText(text, 51.5, y + 2.5, 94);
    g.strokeText(text, 50, y, 94);
    g.fillStyle = color;
    g.fillText(text, 50, y, 94);
  }
  if (lines.length === 1) path(g, yellow, 'M14 77Q50 68 87 76Q52 75 18 84Z', 2.5);
}

/** The player's own nickname, as large as it fits. */
function signature(g) {
  const lines = nameLines(ranking.name() ?? t('Apodo'));
  g.font = '700 100px B, sans-serif';
  const sizes = lines.map(text => Math.min(lines.length > 1 ? 44 : 50, 8300 / g.measureText(text).width));
  const top = lines.length > 1 ? 48 : 50 + sizes[0] * 0.36;
  return lines.map((text, i) => [text, sizes[i], i ? top + sizes[1] * 0.72 + 7 : top, i ? '#ff83a2' : '#ffce38']);
}

// Sole, trim, tread. Dark outlines keep the chalk legible on light tiles.
export const soles = {
  llama: ['#ffb740','M0 31Q-27 23-13-17L-7-3Q3-13-2-33Q25-7 10 7L19-1Q22 24 0 31Z','M0 22Q-13 18 2 4Q11 15 0 22Z'],
  grebas: ['#ffce37','M-13-25L0-32L13-25L9-13L20-24L16-5L9 1L13 23L0 31L-13 23L-9 1L-16-5L-20-24L-9-13Z','M-8-20L0-26L8-20L0-11ZM-3-5H3V21L0 25L-3 21Z'],
  parches: ['#81c66c','M-16-17Q-15-34 1-31L15-25L13 12L16 26L4 32L-11 26Z','M-11-15L2-20L7-6L-6-1ZM-4 10H9V23H-4ZM-10 0L-6 5L-9 9L-13 4Z'],
  brotitos: ['#67df56','M-3 4Q-22-2-18-24Q-5-23 0-11Q3-28 18-32Q20-5 3 4V9Q20 21 3 31Q-15 32-12 17L-3 9Z','M-8 22L4 13L6 17L-5 26Z'],
  mapa: ['#f3d682','M-17-30L-5-23L6-31L17-23V30L6 23L-5 30L-17 23Z','M-12-16L-8-20L0-13L8-20L12-16L5-8L12 0L8 4L0-3L-8 4L-12 0L-5-8ZM-8 9H-2V15H-8ZM3 16H9V22H3Z'],
  bloques: ['#91d845','M-17-30H3V-12H17V8H3V28H-17V9H-4V-11H-17Z','M-13-25H-2V-21H-13ZM2-6H13V0H2ZM-13 15H-3V20H-13Z'],
  gelatina: ['#f185dc','M-18 10Q-8 0 0-28Q5-9 18 9Q23 27 0 28Q-24 27-18 10Z','M-10 6H-5V13H-10ZM5 6H10V13H5ZM-6 17Q0 23 6 17Z'],
  llantas: ['#9eb7d4','M-16-30H16V30H-16Z','M-16-26L0-18L16-26V-19L0-11L-16-19ZM-16-8L0 0L16-8V-1L0 7L-16-1ZM-16 10L0 18L16 10V17L0 25L-16 17Z'],
  cesped: ['#86ec55','M-16-7L-20-28L-8-19L0-34L7-19L19-30L14-5L10 21L0 30L-10 21Z','M-11-12H-3V-4H-11ZM3-12H11V-4H3ZM-5 8H5V18H-5Z'],
  conos: ['#ff914c','M0-33L15 17H19V28H-19V17H-15Z','M-6-13H6L8-5H-8ZM-11 5H11L13 12H-13Z'],
  ovalos: ['#91d0ff','M0-31a17 31 0 1 0 .1 0','M0-22a10 22 0 1 0 .1 0'],
  rombos: ['#b880ff','M0-32L15-15L0 0L-15-15ZM0 2L15 17L0 32L-15 17Z','M0-22L6-15L0-9L-6-15Z'],
  trapecio: ['#ffc944','M-10-29H10L18-5H-18ZM-18 5H18L10 29H-10Z','M-9-15H9V-10H-9ZM-9 10H9V15H-9Z'],
  cruzados: ['#55e6d5','M-18-22L-8-29L0-10L8-29L18-22L7 0L18 22L8 29L0 10L-8 29L-18 22L-7 0Z','M-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
  raton: ['#c4caff','M-3-14Q-15-26-1-33L4-29Q-6-24 3-14Q17-12 17 8Q17 31 0 31Q-17 31-17 8Q-17-12-3-14Z','M-3-14H3V1H16V6H-16V1H-3Z'],
  antenas: ['#57dcff','M-16 30L-4-12Q-16-24 0-31Q16-24 4-12L16 30H9L6 21H-6L-9 30Z','M0-3L5 13H-5Z'],
  circuito: ['#58ffb3','M-4-30H4V-18L16-6V14H7V-2L3-6V19H8V31H-8V19H-3V9L-15-3V-21H-8V-7L-4-3Z'],
  bateria: ['#bcfb56','M-6-32H6V-26H15V29H-15V-26H-6Z','M-10-20H10V-5H-10ZM-10 0H10V5H-10ZM-10 12H10V17H-10Z'],
  teclas: ['#efeffa','M-14-29H14V-2H-14ZM-14 2H14V29H-14Z','M-10-18L0-26L10-18V-12L0-19L-10-12ZM-10 18L0 26L10 18V12L0 19L-10 12Z'],
  vaqueras: ['#b5793f','M0-36L12-16Q14-2 9 8H-9Q-14-2-12-16ZM-10 14H10V30Q0 35-10 30Z','M0-25L3-17L11-16L5-10L7-2L0-7L-7-2L-5-10L-11-16L-3-17Z'],
  payaso: ['#ff5b4a','M0-34Q21-34 20-16Q19-4 10 2L11 24Q0 36-11 24L-10 2Q-19-4-20-16Q-21-34 0-34Z','M-13-18a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3-18a5 5 0 1 0 10 0a5 5 0 1 0-10 0M-5 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0'],
  herradura: ['#fac653','M-18 27V-12C-18-40 18-40 18-12V27H5V-9Q0-25-5-9V27Z','M-15-9H-9V-3H-15ZM9-9H15V-3H9ZM-15 11H-9V17H-15ZM9 11H15V17H9Z'],
  escalera: ['#8af7e3','M-16-30H-9V30H-16ZM9-30H16V30H9ZM-9-24H9V-17H-9ZM-9-5H9V2H-9ZM-9 14H9V21H-9Z'],
  ruedas: ['#ff964a','M-12-25Q0-35 12-25V25Q0 35-12 25ZM-19-21H-12V-7H-19ZM12-21H19V-7H12ZM-19 7H-12V21H-19ZM12 7H19V21H12Z','M-3-23H3V23H-3Z'],
  lapiz: ['#ffcc52','M-12-12L0-32L12-12V29H-12Z','M-5-23H5L0-31ZM-11-12H11V-7H-11ZM-3-7H3V14H-3ZM-11 13H11V19H-11Z'],
  tenedor: ['#fc8bba','M-13-32H13V-3L5 3V30H-5V3L-13-3Z','M-8-28H-3V-7H-8ZM3-28H8V-7H3Z'],
  martillo: ['#a0cfef','M-18-30H7L19-19L8-21V-11H5V30H-6V-11H-18Z','M-5-7H5V0H-5Z'],
  llave: ['#ffdd71','M-5-1A16 16 0 1 1 5-1V10H14V18H5V22H11V30H-5Z','M-7-18a7 7 0 1 0 14 0a7 7 0 1 0-14 0'],
  garras: ['#ff7166','M-18 24Q-20-17-7-29L-11 15ZM-5 29Q-6-20 6-33L3 19ZM9 25Q9-11 20-22L17 17Z'],
  dragon: ['#9bdd4c','M-15-26L-3-18L3-32L8-16L19-22L13-4L19 5L8 7Q19 29-12 31Q3 17-10 8L-18 13L-14-3L-20-9L-10-11Z','M-10-7L-3-4L-5 1L-11-1ZM4-4L11-7V-1L5 1Z'],
  momia: ['#eee5c1','M-15-18Q-12-36 7-29Q17-24 15-8L11 26Q0 34-12 26Z','M-14-18L14-11V-1L-14-6ZM-10-2L12 6V10L-10 3ZM-10 14L11 10V15L-10 20Z'],
  aletas: ['#34d7d4','M-19-32Q0-24 19-32L10 23Q0 36-10 23Z','M-7 8Q0-5 7 8V20Q0 30-7 20ZM-14-24L-8-22L-4-2ZM14-24L8-22L4-2Z'],
  concha: ['#ffb188','M-6 19L-19-9Q-21-23-10-20Q0-36 10-20Q21-23 19-9L6 19L11 27H-11Z','M-14-12L-9-15L-4 10ZM14-12L9-15L4 10ZM-3-19H3L0 11Z'],
  tortuga: ['#55dea1','M-5-17Q-9-33 0-33Q9-33 5-17L10-12L19-21L20-7L13-1L11 12L17 21L11 26L5 19L0 30L-5 19L-11 26L-17 21L-11 12L-13-1L-20-7L-19-21L-10-12Z','M0-12L9-4L6 11L-6 11L-9-4Z'],
  venado: ['#c79364','M-4-31Q-26-2-12 16Q-2 20-2 6ZM4-31Q26-2 12 16Q2 20 2 6ZM-15 22H-7V30H-15ZM7 22H15V30H7Z'],
  conejo: ['#ffe6fa','M-11-4Q-22-33-10-33Q-3-33-3-5H3Q3-33 10-33Q22-33 11-4C33 28-33 28-11-4ZM-6 26a6 6 0 1 0 12 0a6 6 0 1 0-12 0','M-10 2H-5V8H-10ZM5 2H10V8H5Z'],
  pajaro: ['#ffc853','M-4 4L-20-16L-17-22L-4-10L-3-32H3L4-10L17-22L20-16L4 4L1 31Z'],
  serpiente: ['#a0ed39','M-2-12Q-20-22-6-32L9-31Q19-21 8-15C-21 2 29-6 15 17Q9 28-16 31C13 12 4 10-9 5Q-23 0-2-12Z','M-7-26H-2V-21H-7ZM4-26H9V-21H4Z'],
  elefante: ['#b3baff','M-18-8Q0-26 18-8L17 12Q15 32-2 30Q-21 26-18-8ZM-18-23H-10V-14H-18ZM-5-32H5V-19H-5ZM10-23H18V-14H10Z','M-10 11Q0 20 10 11L9 18Q0 25-9 18Z'],
  resorte: ['#81f7fe','M-16-30H16V-23L-5-14L16-6V1L-5 10L16 19V29H-16V22L4 22L-16 14V6L4-2L-16-10V-18L-4-23H-16Z'],
  astronauta: ['#dfe8f2','M-15-20Q-14-34 0-34Q15-34 15-20V18Q15 32 0 32Q-15 32-15 18Z','M-11-24H11V-20H-11ZM-12-14H12V-10H-12ZM-12-4H12V0H-12ZM-12 8H12V12H-12ZM-10 18H10V22H-10Z'],
  patines: ['#ff7ab0','M-10-32Q0-38 10-32L12 8Q0 16-12 8ZM-18-25H-12V-12H-18ZM12-25H18V-12H12ZM-18-7H-12V6H-18ZM12-7H18V6H12ZM-6 16H6V31H-6Z','M-6-24H6V-20H-6ZM-6-14H6V-10H-6ZM-6-4H6V0H-6Z'],
  raquetas: ['#d99a55','M0-34Q18-34 17-12Q16 10 5 20L3 34H-3L-5 20Q-16 10-17-12Q-18-34 0-34Z','M-11-22H11V-18H-11ZM-12-10H12V-6H-12ZM-9 2H9V6H-9ZM-2-28H2V16H-2Z'],
  botas: ['#e68c41','M-15 3V-22Q-14-37 6-31L15-22V4L9 10H-10ZM-12 15H12V29H-12Z','M-11-21H10V-15H-11ZM-11-9H11V-3H-11ZM-7 19H7V24H-7Z'],
  tacos: ['#82dc49','M-9 9C-12-2-22-32-2-32Q19-32 12-3L10 20Q0 39-11 21Z','M-10-23H-3V-16H-10ZM3-20H10V-13H3ZM-9-7H-2V0H-9ZM2-5H9V2H2ZM-5 15H4V24H-5Z'],
  tacones: ['#ff648a','M-6-34Q24-14 6 1Q-19 9-15-15ZM-6 19H6V31H-6Z','M-9-12Q-3-6 7-12L5-6Q-4 1-9-6Z'],
  altas: ['#5cbdfa','M-12 24L-16-16Q-15-33-2-33Q14-32 15-14L12 25Q0 35-12 24Z','M-12-17Q-4-39 11-17ZM-10-10L-6-13L0-7L6-13L10-10L4-3L10 4L6 8L0 1L-6 8L-10 4L-4-3ZM-9 15H9V23H-9Z'],
  zuecos: ['#ffe459','M-12 16L-18-15Q-18-31-3-31Q18-31 17-11L12 18Q-1 41-12 16Z','M-13-21H-7V-15H-13ZM-4-23H2V-17H-4ZM5-20H11V-14H5ZM-9-11H-3V-5H-9ZM1-11H7V-5H1ZM-12 3Q0 11 12 3V10Q0 18-12 10Z'],
  patitas: ['#ff9884','M-18 15Q-3-19 16 10Q24 31 2 24Q-21 33-18 15ZM-20-8A4 7 0 1 0-12-8A4 7 0 1 0-20-8M-11-20A5 8 0 1 0-1-20A5 8 0 1 0-11-20M1-19A5 8 0 1 0 11-19A5 8 0 1 0 1-19M12-6A4 7 0 1 0 20-6A4 7 0 1 0 12-6'],
  dino: ['#6bdf89','M-10 25L-21-17L-8-5L-3-34L5-6L20-20L10 24L0 31Z','M-5 14L0 4L5 14L0 22Z'],
  robot: ['#b8aeff','M-16-27H15V-14H-16ZM-18-9H18V14H-18ZM-13 19H13V31H-13Z','M-11-4H-4V9H-11ZM4-4H11V9H4Z'],
  pato: ['#ffae35','M-18-23Q-9-12-4-33Q6-10 18-20L7 18Q-1 38-10 16Z','M-4-12L2 9L-3 11Z'],
  fantasma: ['#f7f1ff','M-18 25V-11C-18-37 18-37 18-11V27L7 18L0 28L-8 18Z','M-12-13H-5V-2H-12ZM2-13H9V-2H2Z'],
};

export function decorate(g, id) {
  g.save();
  g.scale(g.canvas.width / 100, g.canvas.height / 100);
  g.lineJoin = 'round';
  if (id === 'arena' || id === 'sandalias' || soles[id]) {
    for (const side of [-1, 1]) {
      g.save();
      g.translate(50 + side * 24, 50);
      g.scale(side, 1);
      g.rotate(0.13);
      if (soles[id]) {
        const [color, sole, tread] = soles[id];
        path(g, color, sole, 2.4);
        if (tread) path(g, ink, tread);
      } else if (id === 'arena') {
        path(g, '#ffcd89', 'M-10 8C-10-2-22-17-6-19C13-22 14-9 10 5C9 14 16 27 1 28Q-12 28-10 8Z', 2);
        for (let i = 0; i < 5; i++) {
          const x = -11 + i * 6.8, y = -27 + i * i * .6;
          disc(g, ink, x, y, 4.6 - i * .45);
          disc(g, '#ffcd89', x, y, 3.4 - i * .45);
        }
      } else {
        path(g, '#21b7ad', 'M-12 6C-12-7-22-29-1-30C18-31 15-10 13 7Q16 29 1 29Q-15 29-12 6Z', 2);
        path(g, yellow, 'M-13 3L-3-21L13-4L12 4L-2-12L-12 11Z', 2);
      }
      g.restore();
    }
  } else if (id === 'apodo') letter(g, signature(g));
  else if (Object.hasOwn(words, id)) letter(g, words[id]);
  else if (Object.hasOwn(murals, id)) {
    for (const [color, shape] of murals[id]) path(g, color, shape, 2.5);
  } else {
    // Outlined, so white and pale trails read on a light card.
    const outlined = shapes => {
      for (const [, d] of shapes) path(g, ink, d, 5);
      for (const [color, d] of shapes) path(g, color, d);
    };
    if (motes[id]) {
      const shape = new Path2D(motes[id]);
      g.strokeStyle = ink;
      g.fillStyle = trailColors[id];
      for (const [x, y, s] of [[23, 77, 28], [62, 76, 34], [37, 35, 54]]) {
        g.save();
        g.translate(x - s / 2, y - s / 2);
        g.scale(s / 100, s / 100);
        g.lineWidth = 480 / s;
        g.stroke(shape);
        g.fill(shape, 'evenodd');
        g.restore();
      }
    } else if (id === 'brasa') {
      outlined([['#ff8149', 'M10 78L43 48L38 59L71 19L86 29L46 70L55 54Z']]);
    } else if (id === 'pulso') {
      outlined([[trailColors[id], 'M10 65L32 52L34 25L51 62L57 41L81 22L80 32L63 49L53 83L37 48L37 58Z']]);
    } else if (id === 'trenza') {
      outlined([['#ff68ad', 'M11 69C37 25 57 76 80 21L87 26C65 88 34 40 11 69Z'],
        [yellow, 'M11 69C44 84 44 20 79 22L83 30C50 26 52 97 11 69Z']]);
    } else if (stripes[id]) {
      const step = 24 / stripes[id].length;
      outlined(stripes[id].map((color, i) => {
        const d = i * step - 10;
        return [color, `M12 77Q47 ${65 + d} 80 ${26 + d}V${26 + d + step}Q47 ${65 + d + step} 12 77Z`];
      }));
    } else {
      outlined([[trailColors[id], 'M10 76Q43 72 73 21L87 31Q55 77 10 76Z'], ['#ffffff66', 'M25 71Q56 59 78 24L81 27Q54 62 25 71Z']]);
    }
    disc(g, ink, 80, 24, 13);
    disc(g, paper, 80, 24, 10.5);
    disc(g, '#ed853a', 80, 24, 7.5);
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
    g.translate(9, 14);
    g.fill(new Path2D('M-68 146 Q-68 96 -115 68 L-181 15 Q-197 -9 -165 -10 L-85 23 L-125 -99 Q-131 -128 -101 -121 L-41 -24 L-48 -161 Q-43 -189 -17 -171 L10 -32 L42 -145 Q60 -167 75 -142 L59 -8 L141 -82 Q170 -91 166 -62 L97 41 Q54 97 67 146 Z'));
  } else {
    const [x, y, size = 1] = middles[id] ?? [50, 50];
    g.scale(5 * size, 5 * size);
    g.translate(-x, -y);
    g.fill(new Path2D(dies[id]), 'evenodd');
    if (id === 'provincias') {
      g.translate(50, 50);
      for (let i = 0; i < 7; i++) {
        g.rotate(2 * Math.PI / 7);
        g.fill(new Path2D('M0 15Q-21 28 0 43Q21 28 0 15Z'));
      }
    }
    if (id !== 'carreta') return;
    g.translate(50, 50);
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      g.fill(new Path2D('M0 10L-6 22L0 34L6 22Z'));
    }
  }
}

export function mint(g, id, silver) {
  g.save();
  g.clearRect(0, 0, 512, 512);
  disc(g, ink, 256, 256, 256);
  disc(g, silver ? '#829db6' : '#a7421c', 256, 256, silver ? 244 : 232);
  disc(g, silver ? '#ffffff' : '#ffb256', 256, 256, silver ? 236 : 220);
  disc(g, silver ? '#9fb8cc' : '#8e3316', 256, 256, 199);
  disc(g, silver ? '#eef6fc' : '#bd4b1b', 256, 256, silver ? 184 : 191);
  g.translate(256, 256);
  g.scale(.89, .89);
  g.fillStyle = silver ? '#3f6690' : '#fff0ad';
  stamp(g, id);
  g.restore();
}

export function relief(hand, silver = false) {
  const map = paint(512, g => mint(g, hand ? 'cuarta' : null, silver));
  map.userData.silver = silver;
  return map;
}

export function remint(map, id) {
  mint(map.image.getContext('2d'), Object.hasOwn(dies, id) ? id : 'cuarta', map.userData.silver);
  map.needsUpdate = true;
}

const images = new Map();
export function coinImage(id, metal) {
  if (!Object.hasOwn(dies, id)) id = 'cuarta';
  const silver = metal === 'plata';
  const key = id + (silver ? '-plata' : '');
  if (!images.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    mint(canvas.getContext('2d'), id, silver);
    images.set(key, canvas.toDataURL());
  }
  return images.get(key);
}
