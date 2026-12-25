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
  mando: 'M12 44Q17 17 39 27H61Q83 17 88 44L93 69Q92 87 76 77L63 63H37L24 77Q8 87 7 69ZM26 35V42H19V50H26V57H34V50H41V42H34V35ZM60 49A5 5 0 1 0 70 49A5 5 0 1 0 60 49M72 40A5 5 0 1 0 82 40A5 5 0 1 0 72 40',
  espada: 'M14 78L30 62L18 50L26 42L58 74L50 82L38 70L22 86ZM35 43L62 16L87 13L84 38L57 65ZM49 47L54 52L77 23Z',
  gema: 'M8 39L25 19H75L92 39L50 84ZM38 44H62L50 70ZM26 30L18 38H30ZM74 30L82 38H70ZM50 25L40 37H60Z',
  invasor: 'M21 16H31V26H21ZM69 16H79V26H69ZM31 26H69V35H80V45H90V67H80V55H71V68H29V55H20V67H10V45H20V35H31ZM30 43V53H41V43ZM59 43V53H70V43ZM17 69H29V79H17ZM71 69H83V79H71Z',
  ninja: 'M17 50C17 7 83 7 83 50C83 94 17 94 17 50ZM23 38L50 44L77 38Q77 63 50 58Q23 63 23 38ZM32 46L43 49Q34 59 32 46ZM68 46L57 49Q66 59 68 46ZM75 25L90 13L89 30L80 33ZM82 34L97 39L86 48Z',
  mecha: 'M17 15L41 35L50 11L59 35L83 15L76 45V73L57 87V64H43V87L24 73V45ZM31 44V55L47 58V51ZM69 44V55L53 58V51ZM44 71H56V89H44Z',
  varita: 'M57 8L66 28L88 31L72 47L76 69L56 58L37 68L40 46L25 30L48 28ZM17 81L32 62L41 71L26 90ZM16 34L21 44L31 48L21 52L16 62L12 52L2 48L12 44Z',
  shuriken: 'M50 7Q52 25 67 33L93 50Q75 52 67 67L50 93Q48 75 33 67L7 50Q25 48 33 33ZM40 50A10 10 0 1 0 60 50A10 10 0 1 0 40 50',
  bigote: 'M50 52C31 29 22 73 7 50Q11 91 50 68Q89 91 93 50C78 73 69 29 50 52ZM28 23H40V39H28ZM60 23H72V39H60Z',
  lengua: 'M12 50A38 38 0 1 0 88 50A38 38 0 1 0 12 50M26 42L34 28L45 42H37L34 38L32 42ZM55 42L66 28L74 42H68L66 38L63 42ZM23 49Q50 56 77 49Q75 61 66 66V72Q50 91 34 72V66Q25 61 23 49ZM39 60H47V69H53V60H61V71Q50 82 39 71Z',
  ovni: 'M25 40Q50 -5 75 40ZM8 53L25 46H75L92 53L72 65H28ZM28 52V59H37V52ZM46 52V59H54V52ZM63 52V59H72V52ZM37 70H63L73 84H27Z',
  torre: 'M19 17H34V30H43V17H57V30H66V17H81V41L73 49L79 79H85V87H15V79H21L27 49L19 41ZM41 80H59V65A9 9 0 0 0 41 65Z',
  pluma: 'M12 88L26 43L72 16L84 28L57 74ZM24 81L46 59A9 9 0 1 0 41 54L19 76ZM72 9L79 2L98 21L91 28Z',
  brujula: 'M9 50L39 39L50 9L61 39L91 50L61 61L50 91L39 61ZM50 37L37 50L50 63L63 50ZM17 17L37 26L26 37ZM83 17L74 37L63 26ZM17 83L26 63L37 74ZM83 83L63 74L74 63Z',
  orbita: 'M11 66C0 40 81 8 89 34C100 60 19 92 11 66ZM20 63C25 74 86 48 80 37C75 26 14 52 20 63ZM40 50A10 10 0 1 0 60 50A10 10 0 1 0 40 50',
  gota: 'M50 8C47 22 19 44 20 60A30 30 0 0 0 80 60C81 44 53 22 50 8ZM30 57H39Q39 70 51 71V80Q31 80 30 57Z',
  cubo: 'M50 10L84 29L50 48L16 29ZM14 37L46 55V91L14 73ZM86 37L54 55V91L86 73Z',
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
  mando: [50,56,.8], espada: [52,48,.77], gema: [50,47,.82], invasor: [50,48,.84],
  ninja: [56,46,.82], mecha: [50,47,.83], varita: [46,50,.83], shuriken: [50,50,.88],
  bigote: [50,51,.88], lengua: [50,50], ovni: [50,52,.91], torre: [50,53,.78],
  pluma: [51,49,.69], brujula: [50,50,.81], orbita: [50,50,.89], gota: [50,49,.93],
  cubo: [50,51,.89], audifonos: [50,52,.87], senal: [50,46,.8], camara: [50,52,.81],
  luna: [53, 49.4], pez: [50.6, 46.5], rayo: [51.2, 49.6, 0.88], gato: [49.8, 43.6], colibri: [51.6, 49.6],
  cafe: [49.8, 48.8], tucan: [54, 54.2], marimba: [49.7, 47.2], tren: [49.9, 47.8], orquidea: [49.9, 46.9], volcan: [50, 49.2],
};

export const trailColors = {
  hielo: '#79ddff', brasa: '#ff8149', menta: '#70ffb5', violeta: '#bd91ff', rosa: '#ff599e',
  centellas: '#ffd447', burbujas: '#61edff', astros: '#ffee82', pixeles: '#83ff6e', nieve: '#faffff', latidos: '#ff487d',
  duo: '#ff8859', arcoiris: '#ff618a', cometa: '#76cbff',
};
export const motes = {
  centellas: 'M50 0L60 39L96 50L60 61L50 100L40 61L4 50L40 39Z',
  burbujas: 'M4 50A46 46 0 1 0 96 50A46 46 0 1 0 4 50M15 50A35 35 0 1 0 85 50A35 35 0 1 0 15 50M25 42Q28 25 45 24L45 34Q37 34 35 42Z',
  astros: 'M50 1L65 32L99 37L74 61L80 96L50 79L20 96L26 61L1 37L35 32Z',
  pixeles: 'M5 5H61V61H5ZM65 65H95V95H65Z',
  nieve: 'M42 1H58V36L88 18L96 32L66 50L96 68L88 82L58 64V99H42V64L12 82L4 68L34 50L4 32L12 18L42 36Z',
  latidos: 'M50 94C-43 31 28 -14 50 26C72 -14 143 31 50 94Z',
};
const stripes = {
  duo: ['#ff8058','#fffbb1'], arcoiris: ['#ff4260','#ffac36','#fffb56','#55ff90','#42dbff','#a480ff'],
  cometa: ['#338bff66','#63daff','#ffffff','#63daff','#338bff66'],
};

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
  const lines = nameLines(ranking.name() ?? 'Apodo');
  g.font = '700 100px B, sans-serif';
  const sizes = lines.map(text => Math.min(lines.length > 1 ? 44 : 50, 8300 / g.measureText(text).width));
  const top = lines.length > 1 ? 48 : 50 + sizes[0] * 0.36;
  return lines.map((text, i) => [text, sizes[i], i ? top + sizes[1] * 0.72 + 7 : top, i ? '#ff83a2' : '#ffce38']);
}

// Sole, trim, tread. Dark outlines keep the chalk legible on light tiles.
export const soles = {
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
    disc(g, ink, 50, 50, 48);
    const fade = g.createLinearGradient(10, 76, 80, 26);
    fade.addColorStop(0, trailColors[id] + '00');
    fade.addColorStop(1, trailColors[id]);
    if (motes[id]) {
      for (const [x,y,s] of [[21,66,13],[43,72,17],[45,48,24],[68,47,15]]) {
        g.save();
        g.translate(x-s/2,y-s/2);
        g.scale(s/100,s/100);
        g.fillStyle = trailColors[id];
        g.fill(new Path2D(motes[id]), 'evenodd');
        g.restore();
      }
    } else if (stripes[id]) {
      const step = 18 / stripes[id].length;
      stripes[id].forEach((color, i) => {
        const d = i * step - 9;
        path(g, color, `M15 73Q47 ${65+d} 80 ${26+d}V${26+d+step}Q47 ${65+d+step} 15 73Z`);
      });
    } else {
      path(g, fade, 'M10 76Q43 72 73 21L87 31Q55 77 10 76Z');
      path(g, fade, 'M25 71Q56 59 78 24L81 27Q54 62 25 71Z');
    }
    disc(g, paper, 80, 26, 10);
    disc(g, '#ed853a', 80, 26, 7.5);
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
    if (id !== 'carreta') return;
    g.translate(50, 50);
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      g.fill(new Path2D('M0 10L-6 22L0 34L6 22Z'));
    }
  }
}

function mint(g, id, silver) {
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
