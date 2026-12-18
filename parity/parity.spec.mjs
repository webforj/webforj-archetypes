/**
 * Compares the captures of each language with the captures of the reference language. Started by
 * run.mjs, which writes the captures.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { findDifferences } from './compare.mjs';
import { CAPTURES } from './paths.mjs';

const { LANGUAGES } = createRequire(import.meta.url)('../scripts/archetypes.cjs');
const [REFERENCE, ...OTHERS] = LANGUAGES;
const SHOWN_DIFFERENCES = 15;

const read = (...path) => JSON.parse(readFileSync(join(CAPTURES, ...path, 'capture.json'), 'utf8'));

for (const archetype of readdirSync(CAPTURES)) {
  for (const flavor of readdirSync(join(CAPTURES, archetype))) {
    const reference = read(archetype, flavor, REFERENCE);

    for (const language of OTHERS) {
      const other = read(archetype, flavor, language);

      test.describe(`${archetype} ${flavor}: ${language} matches ${REFERENCE}`, () => {
        test('has the same routes', () => {
          expect(reference.routes, `No routes found in the ${REFERENCE} project`).not.toEqual([]);
          expect(other.routes).toEqual(reference.routes);
        });

        for (const [name, { failure }] of [[REFERENCE, reference], [language, other]]) {
          test(`the ${name} app loads correctly`, () => {
            expect(failure, `The ${name} app did not load correctly, so it could not be compared.\n${failure}`).toBeUndefined();
          });
        }

        if (reference.failure || other.failure) {
          return;
        }

        for (const [name, expected] of Object.entries(reference.pages)) {
          const actual = other.pages[name];
          if (!actual) {
            continue; // reported by the routes test
          }

          test(`looks the same on ${name}`, () => {
            expect.soft(actual.title, 'page title').toBe(expected.title);
            expect.soft(actual.errors, 'browser errors').toEqual(expected.errors);

            const differences = findDifferences(expected.tree, actual.tree);
            const shown = differences.slice(0, SHOWN_DIFFERENCES).join('\n');
            expect.soft(differences.length, `${differences.length} differences, ${REFERENCE} -> ${language}\n${shown}`).toBe(0);

            const screenshot = readFileSync(join(CAPTURES, archetype, flavor, language, actual.screenshot));
            expect.soft(screenshot).toMatchSnapshot([archetype, flavor, REFERENCE, expected.screenshot]);
          });
        }

        for (const [name, expected] of Object.entries(reference.interactions)) {
          test(name, () => {
            expect(expected.error, `The ${REFERENCE} app could not complete this`).toBeUndefined();
            expect(other.interactions[name].error, `The ${language} app could not complete this`).toBeUndefined();
            expect(other.interactions[name].result).toEqual(expected.result);
          });
        }
      });
    }
  }
}
