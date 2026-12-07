import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { openAtomDatabase } from '../src/db/client.js';

function findRepoRoot(startDir: string): string {
  let dir = startDir;
  for (let i = 0; i < 12; i++) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { workspaces?: unknown };
        if (Array.isArray(pkg.workspaces)) return dir;
      } catch {
        // ignore
      }
    }
    if (fs.existsSync(path.join(dir, '.git'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return startDir;
}

test('relative ATOM_DB_PATH resolves against the repo root, never the process cwd', () => {
  const prevCwd = process.cwd();
  const prevPath = process.env.ATOM_DB_PATH;
  const repoRoot = findRepoRoot(prevCwd);
  // A scratch directory *inside* the repo, so workspace-root detection still
  // applies while the cwd differs from both the repo root and server/.
  const tmp = fs.mkdtempSync(path.join(repoRoot, '.tmp-cwd-'));

  try {
    process.chdir(tmp);
    process.env.ATOM_DB_PATH = './data/atom.db';

    const { db, dbPath } = openAtomDatabase();
    assert.equal(dbPath, path.join(repoRoot, 'data', 'atom.db'));
    assert.ok(!dbPath.startsWith(tmp), 'must not resolve inside the cwd');
    assert.ok(fs.existsSync(dbPath));
    db.close();
  } finally {
    process.chdir(prevCwd);
    if (prevPath === undefined) delete process.env.ATOM_DB_PATH;
    else process.env.ATOM_DB_PATH = prevPath;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('custom and :memory: paths are honored unchanged', () => {
  const { db, dbPath } = openAtomDatabase(':memory:');
  assert.equal(dbPath, ':memory:');
  db.close();
});
