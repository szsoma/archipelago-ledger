import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../apps/web/dist/', import.meta.url));
const maximumBytes = 12 * 1024 * 1024;
const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else files.push(path);
  }
}

await walk(root);
const measurements = await Promise.all(
  files.map(async (path) => {
    const contents = await readFile(path);
    return {
      path: relative(root, path),
      rawBytes: contents.byteLength,
      gzipBytes: gzipSync(contents).byteLength,
    };
  }),
);
const rawBytes = measurements.reduce((total, file) => total + file.rawBytes, 0);
const gzipBytes = measurements.reduce(
  (total, file) => total + file.gzipBytes,
  0,
);

console.log(
  JSON.stringify(
    {
      files: measurements.length,
      rawBytes,
      gzipBytes,
      maximumBytes,
      largest: measurements.sort(
        (left, right) => right.gzipBytes - left.gzipBytes,
      )[0],
    },
    null,
    2,
  ),
);

if (gzipBytes > maximumBytes) process.exitCode = 1;
