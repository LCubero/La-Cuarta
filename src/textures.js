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
