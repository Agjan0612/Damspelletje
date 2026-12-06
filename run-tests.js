// Draait dezelfde tests als tests.html, maar dan in de terminal: `npm test`.
import { readFileSync } from 'node:fs';
import { runAllTests } from './tests.js';

// Dammie's eigen stem: welke zinnen er zijn en welke ingesproken zijn.
const readJson = (f) => {
  try {
    return JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
  } catch {
    return null;
  }
};
const voice = { lines: readJson('./voice/lines.json'), manifest: readJson('./voice/alex/index.json') };

const { results, info } = runAllTests({ voice });
let group = null;
for (const r of results) {
  if (r.group !== group) {
    group = r.group;
    console.log(`\n${group}`);
  }
  console.log(`  ${r.ok ? '✔' : '✘'} ${r.name}`);
  if (!r.ok) console.log(`      ${r.error}`);
}
for (const line of info) console.log(`\nℹ ${line}`);

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} van ${results.length} tests geslaagd.`);
process.exit(failed ? 1 : 0);
