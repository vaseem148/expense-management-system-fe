// node scripts/icons.mjs: every icon of the app, for phones and browsers, out of the one mark in public/icon.svg.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const flamingo = '#ff7f93';
const mark = readFileSync('public/icon.svg', 'utf8');
/** Only the paper, without the round ground: phones cut out a shape of their own. */
const paper = mark.replace(/<rect[^>]*rx[^>]*\/>/, '');

const drawn = (svg, size) =>
  sharp(Buffer.from(svg), { density: (72 * size) / 48 })
    .resize(size, size)
    .png({ compressionLevel: 9 });

/** The paper small enough that no shape cuts into it, on `ground` or on nothing. */
async function centred(size, share, ground) {
  const inner = Math.round(size * share);
  return sharp({
    create: { width: size, height: size, channels: 4, background: ground ?? '#ff7f9300' },
  })
    .composite([{ input: await drawn(paper, inner).toBuffer() }])
    .png({ compressionLevel: 9 });
}

// The browser and the installed web app.
await drawn(mark, 192).toFile('public/icon-192.png');
await drawn(mark, 512).toFile('public/icon-512.png');
await (await centred(512, 0.82, flamingo)).toFile('public/icon-full.png');
await (await centred(180, 0.92, flamingo)).toFile('public/icon-180.png');
// An .ico is a small head and then the picture itself.
const small = await drawn(mark, 32).toBuffer();
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.writeUInt8(32, 6);
head.writeUInt8(32, 7);
head.writeUInt16LE(1, 10);
head.writeUInt16LE(32, 12);
head.writeUInt32LE(small.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([head, small]));

// The apps for phones. The store wants the icon without transparency; Android moves the paper over its ground.
await (
  await centred(1024, 0.9, flamingo)
)
  .flatten({ background: flamingo })
  .toFile('assets/images/icon.png');
await (await centred(1024, 0.62)).toFile('assets/images/adaptive-icon.png');
await drawn(mark, 288).toFile('assets/images/splash-icon.png');
