#!/usr/bin/env node
import { execFile as execFileCallback } from 'node:child_process';
import { mkdir, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFile = promisify(execFileCallback);

const root = fileURLToPath(new URL('..', import.meta.url));
const sourceDir = join(root, 'public', 'raw');
const outputDir = join(root, 'apps', 'web', 'public');
const outputIconDir = join(outputDir, 'icons');

/**
 * @typedef {Object} OutputSpec
 * @property {string} source
 * @property {string} target
 * @property {number[]} dimensions
 * @property {string[]} args
 */

/** @type {OutputSpec[]} */
const outputs = [];

/**
 * Register an output file.
 * @param {string} sourceFilename
 * @param {string} targetFilename
 * @param {number} width
 * @param {string[]} extraArgs
 */
function add(sourceFilename, targetFilename, width, extraArgs = []) {
  outputs.push({
    source: join(sourceDir, sourceFilename),
    target: join(outputDir, targetFilename),
    dimensions: [width],
    args: extraArgs,
  });
}

add('caribbean.png', 'art/caribbean.gif', 1600, [
  '-coalesce',
  '-resize',
  '1600x1000>',
  '-dither',
  'None',
  '-colors',
  '64',
  '-deconstruct',
]);

add('splash-screen.png', 'art/splash-screen.jpg', 1920, [
  '-quality',
  '82',
  '-sampling-factor',
  '4:2:0',
]);

add('town.png', 'art/town.jpg', 1600, [
  '-quality',
  '82',
  '-sampling-factor',
  '4:2:0',
]);

async function optimizeIcons() {
  const entries = await readdir(sourceDir, { withFileTypes: true });
  const rawIconDir = join(sourceDir, 'icons');
  if (!entries.some((entry) => entry.isDirectory() && entry.name === 'icons')) {
    console.warn(`No raw icon directory found at ${rawIconDir}`);
    return;
  }

  const icons = await readdir(rawIconDir);
  for (const icon of icons) {
    if (!icon.endsWith('.png')) continue;
    const targetName = icon === 'rum.png' ? 'spirits.png' : icon;
    outputs.push({
      source: join(rawIconDir, icon),
      target: join(outputIconDir, targetName),
      dimensions: [64],
      args: ['-strip', '-colors', '128'],
    });
  }
}

async function runMagick(input, output, width, extraArgs) {
  const args = [input, ...extraArgs, '-resize', `${width}x>`, output];
  await execFile('magick', args);
}

async function main() {
  await rm(join(outputDir, 'art'), { recursive: true, force: true });
  await mkdir(join(outputDir, 'art'), { recursive: true });
  await mkdir(outputIconDir, { recursive: true });

  await optimizeIcons();

  for (const { source, target, dimensions, args } of outputs) {
    console.log(`Optimizing ${target}...`);
    await runMagick(source, target, dimensions[0], args);
  }

  console.log(`\nAssets written to ${outputDir}`);
}

main().catch((reason) => {
  console.error(reason);
  process.exitCode = 1;
});
