// Entry program for "THE WORLD — Friday 4 December 2026".
// Competition: news-image-20261204 on make.fun — "Sum up 4 December's
// world news in one image".
//
// The front page ships finished in this repository as entry.png: a dense
// newspaper front page carrying 50 stories from 10 regions, led by Kim
// Jong Un's night cruise on the Haihe River in Tianjin on the last night
// of his first state visit to China since 1982, with the Kyiv mall
// strike, Rubio's warning to NATO, the Pope on the West Bank churches,
// the World Liberty token crash, the Gaza troop decision, and the Canary
// Islands boat rescue pictured. This program's only job is to move that
// finished image to where the grader looks for it. A byte-for-byte copy
// is deterministic, so the grader's two runs see identical output.
//
// Try it outside the grader's container with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// A PNG always opens with these eight bytes.
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

// The gate caps the image at 1024 pixels a side and 1 MiB.
const MAX_SIDE_PX = 1024;
const MAX_FILE_BYTES = 1024 * 1024;

function fail(message) {
  throw new Error(message);
}

function inspect(buf) {
  if (buf.length < 33) fail("entry.png is too short to be a PNG file");
  if (!buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    fail("entry.png does not start with the PNG signature");
  }
  if (buf.toString("ascii", 12, 16) !== "IHDR") {
    fail("entry.png has no IHDR chunk where one belongs");
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width > MAX_SIDE_PX || height > MAX_SIDE_PX) {
    fail(`entry.png is ${width}x${height}, past the 1024x1024 cap`);
  }
  if (buf.length > MAX_FILE_BYTES) {
    fail(`entry.png is ${buf.length} bytes, past the 1 MiB cap`);
  }
  // A PNG is only whole if it ends with the 12-byte IEND chunk: four
  // zero bytes for the length, the letters IEND, then the CRC. A file
  // cut off mid-download would pass the checks above and still reach
  // the judge, so refuse it here. The IEND chunk's CRC is a fixed
  // value (0xAE426082) because the chunk has no data, so a trailer
  // with the right letters but a wrong CRC is still a corrupt file.
  const tail = buf.subarray(buf.length - 12);
  if (tail.readUInt32BE(0) !== 0 || tail.toString("ascii", 4, 8) !== "IEND") {
    fail("entry.png is missing its trailing IEND chunk");
  }
  if (tail.readUInt32BE(8) !== 0xae426082) {
    fail("entry.png has a corrupt IEND trailer (bad CRC)");
  }
  return { width, height };
}

function main() {
  const src = new URL("./entry.png", import.meta.url);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const dst = join(outDir, "entry.png");
  const bytes = readFileSync(src);
  const { width, height } = inspect(bytes);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(dst, bytes);
  // Confirm the copy landed whole before calling it done: the file the
  // grader judges has to be exactly the file that shipped.
  const landed = statSync(dst).size;
  if (landed !== bytes.length) {
    fail(`short write: ${landed} of ${bytes.length} bytes landed`);
  }
  console.log(`wrote ${dst} (${landed} bytes, ${width}x${height})`);
}

main();
