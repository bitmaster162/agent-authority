import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../src/evaluate.mjs', import.meta.url));
const sample = JSON.parse(fs.readFileSync(new URL('../examples/synthetic-workflow.json', import.meta.url), 'utf8'));

test('CLI and action share the required schema and exact gate answer set', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'authority-cli-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'answers.json');
  const run = (doc) => {
    fs.writeFileSync(file, JSON.stringify(doc), 'utf8');
    return spawnSync(process.execPath, [cli, file], { encoding: 'utf8' });
  };
  const valid = run(sample);
  assert.equal(valid.status, 0);
  assert.equal(JSON.parse(valid.stdout).unresolved_gates.length, 4);
  const noSchema = {...sample};
  delete noSchema.schema;
  const extra = structuredClone(sample);
  extra.answers.extra_gate = 'YES';
  for (const invalid of [noSchema, extra, {...sample, answers: []}]) {
    const result = run(invalid);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /bitevo-precheck:/);
  }
});
