#!/usr/bin/env node
import fs from 'node:fs';
import YAML from 'yaml';
import {
  checkDependencyVersions,
  checkPatchResolutions,
} from './lib/dependency-versions.cjs';

const lock = YAML.parse(
  fs.readFileSync(new URL('../yarn.lock', import.meta.url), 'utf8')
);
const { resolutions } = JSON.parse(
  fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')
);
const errors = checkDependencyVersions(lock);
const patchErrors = checkPatchResolutions(resolutions, lock);
if (errors.length) {
  console.error(`Dependency consistency failed:\n${errors.join('\n')}`);
  console.error(
    'Update React/React DOM together and align the Storybook package family. Check nested CLI/addon dependencies too.'
  );
  process.exitCode = 1;
}
if (patchErrors.length) {
  console.error(`Yarn patch check failed:\n${patchErrors.join('\n')}`);
  console.error(
    'A resolution names an exact version, so a version update drops its patch without a warning. See docs/MANIFEST-INPUT-CONTRACT.md for the Storybook bookmark patches.'
  );
  process.exitCode = 1;
}
if (!errors.length && !patchErrors.length) {
  console.log(
    'Dependency consistency: React and Storybook versions are aligned, and every Yarn patch resolution is applied.'
  );
}
