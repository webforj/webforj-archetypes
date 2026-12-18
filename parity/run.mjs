#!/usr/bin/env node

/**
 * Generates every archetype in every language, runs the applications one after the other, captures
 * them and compares each language with the reference language.
 *
 * The applications run one at a time because Jetty uses a fixed port and BBj accepts an entry class
 * only once.
 *
 * Usage:
 *   node parity/run.mjs [--archetype <id>]... [--flavor <flavor>]... [--skip-generate] [--compare-only]
 *
 * --skip-generate keeps the projects of the last run, --compare-only also keeps its captures.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { AppError, checkRequirements, startApp } from './apps.mjs';
import { captureApp, findRoutes } from './capture.mjs';
import { CAPTURES, OUT, PROJECTS } from './paths.mjs';

const { ARCHETYPES, FLAVORS, LANGUAGES, ROOT, projectName, select } = createRequire(import.meta.url)('../scripts/archetypes.cjs');

const PREFIX = 'parity-';

const { values: options } = parseArgs({
  options: {
    archetype: { type: 'string', multiple: true },
    flavor: { type: 'string', multiple: true },
    'skip-generate': { type: 'boolean', default: false },
    'compare-only': { type: 'boolean', default: false }
  }
});
const archetypes = select('archetype', ARCHETYPES.map(({ id }) => id), options.archetype);
// BBj needs a local BBjServices, so it only runs when asked for
const flavors = select('flavor', FLAVORS, options.flavor ?? ['webforj-spring', 'webforj']);

function run(args) {
  const { status } = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
  if (status !== 0) {
    process.exit(status ?? 1);
  }
}

// The application that is starting or running right now
let current;
let interrupted = false;
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
  process.once(signal, async () => {
    interrupted = true;
    console.log('\nStopping the running application');
    const app = await current?.catch(() => undefined);
    await app?.stop().catch((error) => console.error(error.message));
    process.exit(code);
  });
}

/** Parks the run once it is interrupted, the signal handler ends the process. */
const parkIfInterrupted = () => (interrupted ? new Promise(() => {}) : undefined);

async function capture(browser, archetype, flavor, language) {
  const projectDir = join(PROJECTS, PREFIX + projectName(archetype, flavor, language));
  const captureDir = join(CAPTURES, archetype, flavor, language);
  mkdirSync(captureDir, { recursive: true });
  console.log(`\nCapturing ${archetype} ${flavor} ${language}`);

  let result;
  let app;
  try {
    const routes = findRoutes(projectDir);
    result = { routes };
    current = startApp(flavor, projectDir);
    app = await current;
    await parkIfInterrupted();
    const save = (file, content) => writeFileSync(join(captureDir, file), content);
    Object.assign(result, await captureApp(browser, { archetype, url: app.url, routes, save }));
  } catch (error) {
    await parkIfInterrupted();
    if (!(error instanceof AppError)) {
      throw error;
    }
    console.error(`  ${error.message}`);
    result = { ...result, failure: error.message };
  } finally {
    await parkIfInterrupted();
    await app?.stop();
    current = undefined;
  }

  writeFileSync(join(captureDir, 'capture.json'), JSON.stringify(result));
}

if (!options['compare-only']) {
  for (const flavor of flavors) {
    try {
      await checkRequirements(flavor);
    } catch (error) {
      console.error(error.message);
      process.exit(1);
    }
  }

  if (!options['skip-generate']) {
    const filters = [...archetypes.flatMap((id) => ['--archetype', id]), ...flavors.flatMap((id) => ['--flavor', id])];
    run(['scripts/generate.cjs', '--skip-build', '--out', PROJECTS, '--prefix', PREFIX, '--group-id', 'com.webforj.parity', ...filters]);
  }

  rmSync(CAPTURES, { recursive: true, force: true });
  // Playwright would end the process on its own when interrupted, before the application is stopped
  const browser = await chromium.launch({ handleSIGINT: false, handleSIGTERM: false });
  try {
    for (const archetype of archetypes) {
      for (const flavor of flavors) {
        for (const language of LANGUAGES) {
          await capture(browser, archetype, flavor, language);
        }
      }
    }
  } finally {
    await browser.close();
  }
} else if (!existsSync(CAPTURES)) {
  throw new Error(`No captures in ${OUT}, run without --compare-only first`);
}

run(['node_modules/@playwright/test/cli.js', 'test', '--config', 'parity/playwright.config.mjs']);
