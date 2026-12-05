// Fastest Line Counter: counts lines, distinct lines, and the most repeated
// line (ties broken by smallest UTF-8 byte order) of a text file.
// Reads /input/<id>.in, writes /output/<id>.out:
//   <total lines>\n<distinct lines>\n<most repeated line> <count>\n
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// The harness mounts the case at /input and /output in its sandbox and
// tells the entry where they are on the host through these variables
// (the process driver points them at host temp dirs instead).
const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const inName = readdirSync(inputDir).find((f) => f.endsWith(".in"))!;
const id = inName.slice(0, -3);
const buf = readFileSync(`${inputDir}/${inName}`);

const counts = new Map<string, number>();
let total = 0;
let bestCount = 0;
let bestKey = "";
let bestStart = 0;
let bestEnd = 0;

const n = buf.length;
let start = 0;
while (start < n) {
  const nl = buf.indexOf(10, start);
  const lineEnd = nl === -1 ? n : nl;
  // Strip the CR of a CRLF line break; a lone CR never occurs in the input.
  const end = lineEnd > start && buf[lineEnd - 1] === 13 ? lineEnd - 1 : lineEnd;
  // latin1 is a byte-for-byte bijection, so equal keys mean equal line bytes,
  // and it decodes (and hashes) faster than UTF-8; the answer line is
  // re-decoded as UTF-8 from the stored byte range at the end.
  const key = buf.toString("latin1", start, end);
  const c = (counts.get(key) ?? 0) + 1;
  counts.set(key, c);
  total++;
  if (c > bestCount) {
    bestCount = c;
    bestKey = key;
    bestStart = start;
    bestEnd = end;
  } else if (c === bestCount && key < bestKey) {
    // Tie: keep the line smallest in byte order. latin1 code units are the
    // raw bytes, so string order here is exactly byte order.
    bestKey = key;
    bestStart = start;
    bestEnd = end;
  }
  start = nl === -1 ? n : nl + 1;
}

const bestLine = bestCount > 0 ? buf.toString("utf8", bestStart, bestEnd) : "";
mkdirSync(outputDir, { recursive: true });
writeFileSync(
  `${outputDir}/${id}.out`,
  `${total}\n${counts.size}\n${bestLine} ${bestCount}\n`,
  "utf8",
);
