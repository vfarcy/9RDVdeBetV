import { readFile, writeFile } from 'node:fs/promises';

const outputPath = new URL('./build-info.js', import.meta.url);
let previousBuild = 0;

try {
  const existing = await readFile(outputPath, 'utf8');
  const match = existing.match(/["']?build["']?\s*:\s*(\d+)/);
  if (match) previousBuild = Number(match[1]);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const timestamp = new Date().toISOString();
const buildInfo = `window.BUILD_INFO = Object.freeze(${JSON.stringify({
  build: previousBuild + 1,
  generatedAt: timestamp,
  deployedAt: timestamp
}, null, 2)});\n`;

await writeFile(outputPath, buildInfo, 'utf8');
console.log(`Build ${previousBuild + 1} generated at ${timestamp}`);
