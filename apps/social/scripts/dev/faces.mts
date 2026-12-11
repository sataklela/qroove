import sharp from 'sharp';
import { qroovy } from '../../src/mascot/qroovy.js';
const faces = [
  'cool',
  'happy',
  'tongue',
  'sweat',
  'shock',
  'dizzy',
  'love',
  'sleepy',
  'smug',
  'cry',
] as const;
let svg = '';
faces.forEach((f, i) => {
  const p = qroovy({
    face: f,
    sweat: f === 'sweat' ? 3 : 0,
    blush: f === 'love',
    legs: i % 2 ? 'step' : 'stand',
    arms:
      i === 2
        ? [
            { from: 'left', to: [-6, 4] },
            { from: 'top-right', to: [36, -4], hand: 'point' },
          ]
        : [],
  });
  svg += p.toSvg(8, (i % 5) * 360 + 60, Math.floor(i / 5) * 400 + 60);
});
await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="800" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#0f0d14"/>${svg}</svg>`,
  ),
)
  .png()
  .toFile(process.argv[2] ?? 'out/faces.png');
