import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function crc32(buf) {
  let table = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c;
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function createPng(width, height) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type (RGBA)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const rowBytes = width * 4;
  const rawData = Buffer.alloc(height * (rowBytes + 1));

  for (let y = 0; y < height; y++) {
    const offset = y * (rowBytes + 1);
    rawData[offset] = 0; // filter type 0 (none)

    for (let x = 0; x < width; x++) {
      const px = offset + 1 + x * 4;
      // Draw a sleek stylized Techperty emblem: stylized geometric "T" / crest
      const inTopBar = y >= 12 && y <= 22 && x >= 12 && x <= 52;
      const inStem = y >= 20 && y <= 52 && x >= 27 && x <= 37;
      const inAccent = (x >= 40 && x <= 52 && y >= 32 && y <= 44);

      if (inTopBar || inStem || inAccent) {
        rawData[px] = 255;     // R
        rawData[px + 1] = 255; // G
        rawData[px + 2] = 255; // B
        rawData[px + 3] = inAccent ? 230 : 255; // A
      } else {
        rawData[px] = 0;
        rawData[px + 1] = 0;
        rawData[px + 2] = 0;
        rawData[px + 3] = 0;
      }
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const ihdrChunk = makeChunk("IHDR", ihdr);
  const idatChunk = makeChunk("IDAT", compressed);
  const iendChunk = makeChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

const dir = path.join(process.cwd(), "public", "manus-storage");
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const png = createPng(64, 64);
fs.writeFileSync(path.join(dir, "techperty-logo-white_539a04aa.png"), png);
console.log("Logo created at:", path.join(dir, "techperty-logo-white_539a04aa.png"));
