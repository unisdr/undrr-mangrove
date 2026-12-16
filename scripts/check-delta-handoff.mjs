/** Compare a local DELTA design export with the exact upstream file reviewed. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const source = JSON.parse(
  readFileSync(
    new URL('../tokens/delta-2027.tokens.json', import.meta.url),
    'utf8'
  )
);
const { handoff } = source.$extensions['org.undrr.mangrove'];
const file = process.argv[2];
if (!file) throw new Error('Supply the path to the upstream DELTA tokens.json');
const bytes = readFileSync(file);
const candidate = JSON.parse(bytes);
const sha256 = createHash('sha256').update(bytes).digest('hex');
if (sha256 !== handoff.sha256 || candidate.version !== handoff.version) {
  console.error(
    `DELTA ${candidate.version} (${sha256}) differs from the reviewed ${handoff.version} file at ${handoff.source}`
  );
  process.exitCode = 1;
}
for (const [key, expected] of Object.entries({
  component: handoff.componentSpecifications,
  writing: handoff.writing,
})) {
  if (!isDeepStrictEqual(candidate[key], expected)) {
    console.error(`Review changes to DELTA ${key} metadata.`);
    process.exitCode = 1;
  }
}
if (!process.exitCode)
  console.log(
    `Matched DELTA ${handoff.version} and its component and writing metadata.`
  );
