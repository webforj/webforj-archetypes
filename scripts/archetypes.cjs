/**
 * The archetypes of this repository and the combinations they support, shared by the tooling.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const FLAVORS = ['webforj', 'webforj-spring', 'webforj-bbj'];

// The first language is the reference the parity checks compare the others with
const LANGUAGES = ['java', 'kotlin'];

const ARCHETYPES = [
  { id: 'hello-world', name: 'Hello World' },
  { id: 'blank', name: 'Blank' },
  { id: 'tabs', name: 'Tabs' },
  { id: 'sidemenu', name: 'Sidemenu' }
];

/** Reads the version of the archetypes from the root POM, the release workflow bumps it there. */
function readVersion() {
  const pom = fs.readFileSync(path.join(ROOT, 'pom.xml'), 'utf8');
  const match = pom.match(/<artifactId>webforj-archetypes<\/artifactId>\s*<version>([^<]+)<\/version>/);
  if (!match) {
    throw new Error('No archetype version found in pom.xml');
  }

  return match[1];
}

/** Java projects keep the plain name, the screenshots script looks them up by it. */
function projectName(archetype, flavor, language) {
  const suffix = language === 'java' ? '' : `-${language}`;

  return `${archetype}-${flavor.replace('webforj-', '')}${suffix}`;
}

/** Picks the requested values and rejects unknown ones. An empty request picks everything. */
function select(label, available, requested) {
  const unknown = (requested || []).filter((value) => !available.includes(value));
  if (unknown.length > 0) {
    throw new Error(`Unknown ${label} ${unknown.join(', ')}. Available: ${available.join(', ')}`);
  }

  return requested && requested.length > 0 ? available.filter((value) => requested.includes(value)) : available;
}

module.exports = { ROOT, FLAVORS, LANGUAGES, ARCHETYPES, readVersion, projectName, select };
