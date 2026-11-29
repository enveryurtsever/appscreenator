import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** Encodes an RGB PNG from a pixel callback (x, y) => [r, g, b]. */
export function encodePng(width, height, pixel) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  let o = 0;
  for (let y = 0; y < height; y++) {
    raw[o++] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y);
      raw[o++] = r;
      raw[o++] = g;
      raw[o++] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/**
 * Screenshot test pattern: distinct solid corner markers (to prove nothing is cropped)
 * over a mid-grey body with horizontal bands (to prove nothing is stretched).
 */
export const CORNER_COLORS = {
  tl: [230, 30, 30],
  tr: [30, 200, 60],
  bl: [30, 70, 230],
  br: [240, 200, 20]
};

export function makeTestPattern(width, height) {
  const cw = Math.round(width * 0.18);
  const ch = Math.round(height * 0.09);
  return encodePng(width, height, (x, y) => {
    const left = x < cw;
    const right = x >= width - cw;
    const top = y < ch;
    const bottom = y >= height - ch;
    if (top && left) return CORNER_COLORS.tl;
    if (top && right) return CORNER_COLORS.tr;
    if (bottom && left) return CORNER_COLORS.bl;
    if (bottom && right) return CORNER_COLORS.br;
    const band = Math.floor((y / height) * 10) % 2 === 0;
    return band ? [128, 128, 128] : [180, 180, 180];
  });
}
