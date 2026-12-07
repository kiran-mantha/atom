import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface AtomDatabase {
  db: DatabaseSync;
  dbPath: string;
}

// SQLite is file-only: there is no TCP port and no external endpoint. The
// database stays under data/ at the repo root and data/ is never served by
// Express (see the path guard in src/index.ts).

/**
 * Walks up from `startDir` to find the workspace root (a package.json that
 * declares `workspaces`, or a .git directory). Falls back to `startDir`.
 */
function findRepoRoot(startDir: string): string {
  let dir = startDir;
  for (let i = 0; i < 12; i++) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { workspaces?: unknown };
        if (Array.isArray(pkg.workspaces)) return dir;
      } catch {
        // ignore malformed package.json
      }
    }
    if (fs.existsSync(path.join(dir, '.git'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return startDir;
}

export function openAtomDatabase(customPath?: string): AtomDatabase {
  // Relative paths (including the default ./data/atom.db and any relative
  // ATOM_DB_PATH) resolve against the repo root, never the process cwd. Running
  // from server/, the repo root, or a systemd WorkingDirectory always opens the
  // same file — otherwise a cwd change silently splits the data across two
  // databases.
  const repoRoot = findRepoRoot(process.cwd());
  const configured = customPath ?? process.env.ATOM_DB_PATH?.trim();
  const dbPath =
    !configured
      ? path.resolve(repoRoot, 'data', 'atom.db')
      : configured === ':memory:'
        ? ':memory:'
        : path.resolve(repoRoot, configured);

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true, mode: 0o700 });
  }

  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:' && process.platform !== 'win32') {
    // Restrict the database file and its directory to the owning user. Ignore
    // errors from exotic filesystems that do not support chmod.
    try {
      fs.chmodSync(dbPath, 0o600);
    } catch {
      // best effort
    }
    try {
      fs.chmodSync(path.dirname(dbPath), 0o700);
    } catch {
      // best effort
    }
  }
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);

  seedDefaults(db);
  return { db, dbPath };
}

function seedDefaults(db: DatabaseSync): void {
  const now = new Date().toISOString();

  // Default connector toggles: core connectors enabled; optional job_tracker disabled by default
  const defaultConnectors: Array<{ id: string; enabled: number; config: string }> = [
    { id: 'system', enabled: 1, config: '{}' },
    { id: 'checklist', enabled: 1, config: '{}' },
    { id: 'logs', enabled: 1, config: '{}' },
    { id: 'calendar', enabled: 1, config: '{"provider":"local_sandbox"}' },
    { id: 'gmail', enabled: 0, config: '{"reason":"OAuth not configured yet"}' },
    { id: 'job_tracker', enabled: 0, config: '{"optional":true}' }
  ];

  const insertConn = db.prepare(`
    INSERT OR IGNORE INTO connector_configs (connector_id, enabled, config_json, updated_at)
    VALUES (?, ?, ?, ?)
  `);
  for (const c of defaultConnectors) {
    insertConn.run(c.id, c.enabled, c.config, now);
  }

  // Seed starter checklist items only if checklist table is empty
  const checklistCount = db
    .prepare('SELECT COUNT(*) as count FROM checklist_items')
    .get() as { count: number };

  if (checklistCount.count === 0) {
    const insertItem = db.prepare(`
      INSERT INTO checklist_items (id, title, tag, priority, completed, due_date, position, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertItem.run(
      'chk-1',
      'Test live voice & caption loop in Atom HUD',
      'today',
      2,
      0,
      now.slice(0, 10),
      0,
      now,
      now
    );
    insertItem.run(
      'chk-2',
      'Select an item and ask Atom to prioritize or update it',
      'today',
      1,
      0,
      now.slice(0, 10),
      1,
      now,
      now
    );
    insertItem.run(
      'chk-3',
      'Configure Google OAuth for live Gmail & Calendar sync',
      'work',
      1,
      0,
      null,
      2,
      now,
      now
    );
  }

  // Seed initial self-improvement ideas so Atom can discuss & evolve its own roadmap
  const ideasCount = db
    .prepare('SELECT COUNT(*) as count FROM improvement_ideas')
    .get() as { count: number };

  if (ideasCount.count === 0) {
    const insertIdea = db.prepare(`
      INSERT INTO improvement_ideas (id, title, category, rationale, status, votes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertIdea.run(
      'idea-1',
      'Add local Silero VAD / wake-word ("Hey Atom")',
      'ux',
      'Avoid streaming silence to Gemini Live while keeping hands-free activation snappy on local hardware.',
      'proposed',
      3,
      now
    );
    insertIdea.run(
      'idea-2',
      'Wire Google OAuth 2.0 PKCE flow for Gmail & Calendar',
      'connector',
      'Replace sandbox calendar/email store with real Google Workspace read + HITL-gated write actions.',
      'proposed',
      2,
      now
    );
  }
}
