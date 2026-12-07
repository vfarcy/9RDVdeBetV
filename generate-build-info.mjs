import { readFile, writeFile } from 'node:fs/promises';

const outputPath = new URL('./build-info.js', import.meta.url);
const pagePath = new URL('./index.html', import.meta.url);
let previousBuild = 0;

try {
  const existing = await readFile(outputPath, 'utf8');
  const match = existing.match(/["']?build["']?\s*:\s*(\d+)/);
  if (match) previousBuild = Number(match[1]);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const timestamp = new Date().toISOString();
const build = previousBuild + 1;
const buildInfo = `window.BUILD_INFO = Object.freeze(${JSON.stringify({
  build,
  generatedAt: timestamp,
  deployedAt: timestamp
}, null, 2)});\n`;

await writeFile(outputPath, buildInfo, 'utf8');
const page = await readFile(pagePath, 'utf8');
const versionedPage = page
  .replace(/build-info\.js(?:\?v=\d+)?/, `build-info.js?v=${build}`)
  .replace(/app\.js(?:\?v=\d+)?/, `app.js?v=${build}`);
await writeFile(pagePath, versionedPage, 'utf8');
console.log(`Build ${build} generated at ${timestamp}`);
