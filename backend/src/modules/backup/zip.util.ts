import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC32_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Creates a standard single-file .zip archive using Node's built-in zlib.
 */
export function createSingleFileZip(
  sourceFilePath: string,
  destZipPath: string,
): void {
  const raw = fs.readFileSync(sourceFilePath);
  const compressed = zlib.deflateRawSync(raw);
  const fileNameBuf = Buffer.from(path.basename(sourceFilePath), 'utf8');
  const checksum = crc32(raw);

  const localHeader = Buffer.alloc(30);
  localHeader.writeUInt32LE(0x04034b50, 0);
  localHeader.writeUInt16LE(20, 4);
  localHeader.writeUInt16LE(0, 6);
  localHeader.writeUInt16LE(8, 8);
  localHeader.writeUInt16LE(0, 10);
  localHeader.writeUInt16LE(0, 12);
  localHeader.writeUInt32LE(checksum, 14);
  localHeader.writeUInt32LE(compressed.length, 18);
  localHeader.writeUInt32LE(raw.length, 22);
  localHeader.writeUInt16LE(fileNameBuf.length, 26);
  localHeader.writeUInt16LE(0, 28);

  const localOffset = 0;
  const centralHeader = Buffer.alloc(46);
  centralHeader.writeUInt32LE(0x02014b50, 0);
  centralHeader.writeUInt16LE(20, 4);
  centralHeader.writeUInt16LE(20, 6);
  centralHeader.writeUInt16LE(0, 8);
  centralHeader.writeUInt16LE(8, 10);
  centralHeader.writeUInt16LE(0, 12);
  centralHeader.writeUInt16LE(0, 14);
  centralHeader.writeUInt32LE(checksum, 16);
  centralHeader.writeUInt32LE(compressed.length, 20);
  centralHeader.writeUInt32LE(raw.length, 24);
  centralHeader.writeUInt16LE(fileNameBuf.length, 28);
  centralHeader.writeUInt16LE(0, 30);
  centralHeader.writeUInt16LE(0, 32);
  centralHeader.writeUInt16LE(0, 34);
  centralHeader.writeUInt16LE(0, 36);
  centralHeader.writeUInt32LE(0, 38);
  centralHeader.writeUInt32LE(localOffset, 42);

  const centralOffset = localHeader.length + fileNameBuf.length + compressed.length;
  const centralSize = centralHeader.length + fileNameBuf.length;

  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(1, 8);
  endRecord.writeUInt16LE(1, 10);
  endRecord.writeUInt32LE(centralSize, 12);
  endRecord.writeUInt32LE(centralOffset, 16);
  endRecord.writeUInt16LE(0, 20);

  const output = Buffer.concat([
    localHeader,
    fileNameBuf,
    compressed,
    centralHeader,
    fileNameBuf,
    endRecord,
  ]);
  fs.writeFileSync(destZipPath, output);
}

/**
 * Extracts the first entry from a single-file .zip archive created with deflate/store.
 */
export function extractFirstFileFromZip(
  zipFilePath: string,
  destDir: string,
): string {
  const buf = fs.readFileSync(zipFilePath);
  if (buf.readUInt32LE(0) !== 0x04034b50) {
    throw new Error('Invalid ZIP header');
  }
  const method = buf.readUInt16LE(8);
  const compressedSize = buf.readUInt32LE(18);
  const nameLen = buf.readUInt16LE(26);
  const extraLen = buf.readUInt16LE(28);
  const entryName = buf.subarray(30, 30 + nameLen).toString('utf8');
  const dataStart = 30 + nameLen + extraLen;
  const payload = buf.subarray(dataStart, dataStart + compressedSize);
  const content = method === 8 ? zlib.inflateRawSync(payload) : payload;

  const outPath = path.join(destDir, path.basename(entryName));
  fs.writeFileSync(outPath, content);
  return outPath;
}
