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

export function relief(hand) {
  return paint(512, (g) => {
    g.translate(256, 256);
    const sheen = g.createLinearGradient(-225, -140, 225, 140);
    for (const [position, color] of [[0, '#aaaaaa'], [0.35, '#e8e8e8'], [0.7, '#bdbdbd'], [1, '#dddddd']]) {
      sheen.addColorStop(position, color);
    }
    g.fillStyle = sheen;
    g.fillRect(-256, -256, 512, 512);
    g.lineWidth = 10;
    g.strokeStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, 244, 0, 7);
    g.stroke();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 48; i++) {
      g.rotate(Math.PI / 24);
      g.fillRect(-4, 210, 8, 14);
    }
    g.shadowColor = '#292929';
    g.shadowOffsetY = 6;
    g.shadowBlur = 4;
    if (hand) {
      g.fill(new Path2D('M-68 146 Q-68 96 -115 68 L-181 15 Q-197 -9 -165 -10 L-85 23 L-125 -99 Q-131 -128 -101 -121 L-41 -24 L-48 -161 Q-43 -189 -17 -171 L10 -32 L42 -145 Q60 -167 75 -142 L59 -8 L141 -82 Q170 -91 166 -62 L97 41 Q54 97 67 146 Z'));
      g.lineWidth = 7;
      g.stroke(new Path2D('M-178 62 Q0 335 186 -23'));
    } else {
      g.textAlign = 'center';
      g.font = 'bold 215px Georgia, serif';
      g.fillText('1', 0, 12);
      g.font = 'bold 73px sans-serif';
      g.fillText('CUARTA', 0, 99);
      g.fill(new Path2D('M-82 142 L-20 136 L0 121 L20 136 L82 142 L20 148 L0 163 L-20 148 Z'));
    }
  });
}
