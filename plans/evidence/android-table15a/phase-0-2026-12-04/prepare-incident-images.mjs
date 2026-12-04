import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { crc32 } from 'node:zlib';
import { chromium } from 'playwright';

const output = process.argv[2];
assert.ok(output, 'Pass an output directory for the generated test images.');
const directory = resolve(output);
const limit = 10_485_760;

function pngWithSize(png, size) {
  const end = png.length - 12;
  assert.equal(png.toString('ascii', end + 4, end + 8), 'IEND');
  const payloadLength = size - png.length - 12;
  assert.ok(payloadLength >= 8);
  const chunk = Buffer.alloc(payloadLength + 12, 0x61);
  chunk.writeUInt32BE(payloadLength, 0);
  chunk.write('tEXt', 4, 'ascii');
  chunk.write('fixture\0', 8, 'ascii');
  chunk.writeUInt32BE(crc32(chunk.subarray(4, chunk.length - 4)), chunk.length - 4);
  return Buffer.concat([png.subarray(0, end), chunk, png.subarray(end)]);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ offline: true });
  const page = await context.newPage();
  const formats = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const drawing = canvas.getContext('2d');
    drawing.fillStyle = '#284458';
    drawing.fillRect(0, 0, 32, 32);
    drawing.fillStyle = '#efc355';
    drawing.fillRect(4, 4, 24, 24);
    return ['image/jpeg', 'image/png', 'image/webp'].map(mime => canvas.toDataURL(mime));
  });
  const bytes = (index, mime) => {
    const prefix = `data:${mime};base64,`;
    assert.ok(formats[index].startsWith(prefix), `${mime} encoding unavailable`);
    return Buffer.from(formats[index].slice(prefix.length), 'base64');
  };
  const png = bytes(1, 'image/png');
  const files = [
    { name: 'incident.jpg', mime: 'image/jpeg', data: bytes(0, 'image/jpeg'), allowed: true },
    { name: 'incident.png', mime: 'image/png', data: png, allowed: true },
    { name: 'incident.webp', mime: 'image/webp', data: bytes(2, 'image/webp'), allowed: true },
    { name: 'incident-at-limit.png', mime: 'image/png', data: pngWithSize(png, limit), allowed: true },
    { name: 'incident-over-limit.png', mime: 'image/png', data: pngWithSize(png, limit + 1), allowed: false },
    { name: 'incident-unsupported.txt', mime: 'text/plain', data: Buffer.from('Synthetic rejected incident attachment.'), allowed: false },
  ];

  await mkdir(directory, { recursive: true });
  const manifest = [];
  for (const { name, mime, data, allowed } of files) {
    assert.equal(mime.startsWith('image/') && data.length <= limit, allowed, name);
    if (mime.startsWith('image/')) {
      const dimensions = await page.evaluate(async source => {
        const image = new Image();
        image.src = source;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }, `data:${mime};base64,${data.toString('base64')}`);
      assert.deepEqual(dimensions, [32, 32], name);
    }
    await writeFile(join(directory, name), data);
    manifest.push({ name, mime, bytes: data.length, allowed, sha256: createHash('sha256').update(data).digest('hex') });
  }
  await writeFile(join(directory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Prepared and verified ${manifest.length} incident attachment fixtures.`);
} finally {
  await browser.close();
}
