// AGENTS.md et llms.txt sont les fichiers que lisent les agents de code : ils partent avec le paquet
// et renvoient au skill, qui porte la marche complète.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json'));
const SKILL = 'skills/site-de-salon/SKILL.md';

for (const file of ['AGENTS.md', 'llms.txt']) {
  test(`${file} is shipped, names the package and points to the skill`, () => {
    const text = read(file);
    assert.ok(pkg.files.includes(file), `${file} is not in package.json "files"`);
    assert.ok(text.includes(`npm install ${pkg.name}`));
    assert.ok(text.includes(SKILL) && existsSync(new URL(`../${SKILL}`, import.meta.url)));
    assert.ok(pkg.files.includes('skills'));
  });
}
