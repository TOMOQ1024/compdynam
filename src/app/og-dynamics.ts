import { deflateSync } from "node:zlib";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const typeBytes = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([length, typeBytes, data, crc]);
}

function encodeRgbaPng(width: number, height: number, rgba: Uint8Array): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), rowStart + 1);
  }

  const compressed = deflateSync(raw, { level: 6 });
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function fract(x: number): number {
  return x - Math.floor(x);
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function hsv2rgb(h: number, s: number, v: number): [number, number, number] {
  const r = (clamp01(Math.abs(fract(h) * 6 - 3) - 1) - 1) * s + 1;
  const g = (clamp01(Math.abs(fract(h + 2 / 3) * 6 - 3) - 1) - 1) * s + 1;
  const b = (clamp01(Math.abs(fract(h + 1 / 3) * 6 - 3) - 1) - 1) * s + 1;
  return [r * v, g * v, b * v];
}

function toByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value * 255)));
}

/**
 * src/dynamics/shader.ts と同一の数式・HSV 着色ルールで
 * z_0 = 0, f(z) = z^2 + c のマンデルブロ集合を 2x2 スーパーサンプリング描画し、
 * PNG の Data URL を返す。
 */
export function renderMandelbrotDataUrl(options: {
  size: number;
  iterations?: number;
  origin?: { x: number; y: number };
  radius?: number;
}): string {
  const {
    size,
    iterations = 50,
    origin = { x: -0.55, y: 0 },
    radius = 1.4,
  } = options;

  const ss = 2;
  const rgba = new Uint8Array(size * size * 4);

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;

      for (let sy = 0; sy < ss; sy++) {
        const ny = 1 - ((py + (sy + 0.5) / ss) / size) * 2;
        const cy = ny * radius + origin.y;

        for (let sx = 0; sx < ss; sx++) {
          const nx = ((px + (sx + 0.5) / ss) / size) * 2 - 1;
          const cx = nx * radius + origin.x;

          let zr = 0;
          let zi = 0;
          let escaped = false;
          for (let i = 0; i < iterations; i++) {
            const nextR = zr * zr - zi * zi + cx;
            const nextI = 2 * zr * zi + cy;
            zr = nextR;
            zi = nextI;
            if (!Number.isFinite(zr) || !Number.isFinite(zi)) {
              escaped = true;
              break;
            }
          }

          if (!escaped) {
            const len = Math.hypot(zr, zi);
            if (Number.isFinite(len)) {
              const angle =
                zr !== 0 ? Math.atan2(zi, zr) : zi < 0 ? -Math.PI / 2 : Math.PI / 2;
              const value = (1 / (1 + len)) ** 0.1;
              const [r, g, b] = hsv2rgb(angle / (2 * Math.PI) + 1, 1, value);
              rSum += r;
              gSum += g;
              bSum += b;
            }
          }
        }
      }

      const inv = 1 / (ss * ss);
      const dst = (py * size + px) * 4;
      rgba[dst] = toByte(rSum * inv);
      rgba[dst + 1] = toByte(gSum * inv);
      rgba[dst + 2] = toByte(bSum * inv);
      rgba[dst + 3] = 255;
    }
  }

  const png = encodeRgbaPng(size, size, rgba);
  return `data:image/png;base64,${png.toString("base64")}`;
}
