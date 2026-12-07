import assert from 'node:assert/strict';
import test from 'node:test';
import { openAtomDatabase } from '../src/db/client.js';
import { AuditLogger } from '../src/utils/auditLog.js';
import { ConnectorRegistry } from '../src/connectors/registry.js';
import { ChecklistConnector } from '../src/connectors/checklist.js';
import { CalendarConnector } from '../src/connectors/calendar.js';
import { GmailConnector } from '../src/connectors/gmail.js';
import { JobTrackerConnector } from '../src/connectors/jobTracker.js';
import { SystemConnector } from '../src/connectors/system.js';
import { LogsConnector } from '../src/connectors/logs.js';
import { GoogleOAuthManager } from '../src/auth/googleOAuth.js';

function setupTestRegistry() {
  const { db, dbPath } = openAtomDatabase(':memory:');
  const audit = new AuditLogger(db);
  const registry = new ConnectorRegistry(db, audit);
  const checklist = new ChecklistConnector(db);
  const logs = new LogsConnector(db);
  const calendar = new CalendarConnector(db);
  const gmail = new GmailConnector(db);
  const jobTracker = new JobTrackerConnector(db);
  const system = new SystemConnector(
    db,
    dbPath,
    audit,
    () => registry.getStatuses(),
    () => ({ model: 'test-model', voiceActive: false })
  );

  registry.register(system);
  registry.register(checklist);
  registry.register(logs);
  registry.register(calendar);
  registry.register(gmail);
  registry.register(jobTracker);

  return { db, registry, checklist, logs, calendar, gmail, system };
}

test('optional connectors omit tools when disabled and expose them when enabled', async () => {
  const { registry } = setupTestRegistry();

  const initialNames = registry.getActiveToolDeclarations().map((d) => d.name);
  assert.ok(initialNames.includes('get_checklist'));
  assert.ok(initialNames.includes('get_atom_capabilities'));
  assert.ok(!initialNames.includes('list_job_applications'));
  assert.ok(!initialNames.includes('search_emails'));

  const denied = await registry.dispatchTool(
    'list_job_applications',
    {},
    { correlationId: 'c1', uiContext: { selectedItemIds: [], visibleCardSummaries: [] } }
  );
  assert.equal(denied.status, 'ERROR');

  registry.setConnectorEnabled('job_tracker', true);
  const enabledNames = registry.getActiveToolDeclarations().map((d) => d.name);
  assert.ok(enabledNames.includes('list_job_applications'));

  const ok = await registry.dispatchTool(
    'list_job_applications',
    {},
    { correlationId: 'c2', uiContext: { selectedItemIds: [], visibleCardSummaries: [] } }
  );
  assert.equal(ok.status, 'OK');
});

test('HITL proposal gate blocks calendar write until explicitly approved', async () => {
  const { registry, calendar } = setupTestRegistry();
  const initialCount = calendar.listEvents().length;

  const proposalRes = await registry.dispatchTool(
    'propose_calendar_event',
    {
      title: 'Test Sync',
      startIso: '2026-12-04T15:00:00.000Z',
      endIso: '2026-12-04T15:30:00.000Z'
    },
    { correlationId: 'c3', uiContext: { selectedItemIds: [], visibleCardSummaries: [] } }
  );

  assert.equal(proposalRes.status, 'PENDING_APPROVAL');
  assert.equal(calendar.listEvents().length, initialCount);

  const { proposal } = await registry.resolveProposal(
    proposalRes.proposal.proposalId,
    'APPROVE',
    'c4'
  );
  assert.equal(proposal.status, 'EXECUTED');
  assert.equal(calendar.listEvents().length, initialCount + 1);
});

test('checklist resolves selectedItemIds when itemId is omitted and system logs ideas', async () => {
  const { registry, checklist, system } = setupTestRegistry();
  const first = checklist.listItems()[0];
  assert.ok(first);

  const toggleRes = await registry.dispatchTool(
    'toggle_checklist_item',
    { completed: true },
    {
      correlationId: 'c5',
      uiContext: {
        focusedCardId: 'card-checklist-main',
        selectedItemIds: [first.id],
        visibleCardSummaries: []
      }
    }
  );
  assert.equal(toggleRes.status, 'OK');
  assert.equal(checklist.listItems().find((i) => i.id === first.id)?.completed, true);

  const ideaRes = await registry.dispatchTool(
    'propose_improvement_idea',
    {
      title: 'Add Slack Connector',
      category: 'connector',
      rationale: 'Summarize channel mentions directly into HUD cards.'
    },
    { correlationId: 'c6', uiContext: { selectedItemIds: [], visibleCardSummaries: [] } }
  );
  assert.equal(ideaRes.status, 'OK');
  assert.ok(system.listIdeas().some((i) => i.title === 'Add Slack Connector'));
});

test('GoogleOAuthManager reports unconfigured status cleanly when env keys are absent', () => {
  const { db } = setupTestRegistry();
  const prevId = process.env.GOOGLE_CLIENT_ID;
  const prevSecret = process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;

  try {
    const auth = new GoogleOAuthManager(db);
    const status = auth.getStatus();
    assert.equal(status.configured, false);
    assert.equal(status.connected, false);
    assert.throws(() => auth.createAuthUrl(), /not set/);
  } finally {
    if (prevId !== undefined) process.env.GOOGLE_CLIENT_ID = prevId;
    if (prevSecret !== undefined) process.env.GOOGLE_CLIENT_SECRET = prevSecret;
  }
});

test('LogsConnector records entries by date and Mail Feed caps to 7 emails', async () => {
  const { registry, logs, gmail } = setupTestRegistry();

  const res = await registry.dispatchTool(
    'add_log_entry',
    {
      content: 'Completed Stitch HUD updates and wired daily log card.',
      date: '2026-12-01'
    },
    { correlationId: 'c-log-1', uiContext: { selectedItemIds: [], visibleCardSummaries: [] } }
  );
  assert.equal(res.status, 'OK');
  assert.ok(logs.listAvailableDates().includes('2026-12-01'));
  assert.equal(logs.listEntries('2026-12-01').length, 1);

  registry.setConnectorEnabled('gmail', true);
  const mailCard = await gmail.getDefaultCard();
  assert.equal(mailCard.type, 'EmailListCard');
  assert.equal(mailCard.title, 'Mail Feed (Sandbox)');
  if (mailCard.type === 'EmailListCard') {
    assert.ok(mailCard.emails.length <= 7);
  }

  const sortSearch = await registry.dispatchTool(
    'search_emails',
    { query: 'sort:date' },
    { correlationId: 'c-mail-1', uiContext: { selectedItemIds: [], visibleCardSummaries: [] } }
  );
  assert.equal(sortSearch.status, 'OK');
  if (sortSearch.status === 'OK' && sortSearch.cards?.[0]?.type === 'EmailListCard') {
    assert.ok(sortSearch.cards[0].emails.length > 0);
  }
});

test('Butler persona instructions include preferredHonorific and courtesy guidelines', () => {
  const { system } = setupTestRegistry();

  // Default honorific is Sir
  assert.equal(system.getPreferredHonorific(), 'Sir');
  const defaultPrompt = system.buildSystemInstruction();
  assert.match(defaultPrompt, /personal butler/i);
  assert.match(defaultPrompt, /Address the user respectfully as "Sir"/);
  assert.match(defaultPrompt, /Shall I place this on your calendar/);

  // Update honorific to Ma'am
  system.setPreferredHonorific("Ma'am");
  const updatedPrompt = system.buildSystemInstruction();
  assert.match(updatedPrompt, /Address the user respectfully as "Ma'am"/);

  // Neutral honorific
  system.setPreferredHonorific('');
  const neutralPrompt = system.buildSystemInstruction();
  assert.match(neutralPrompt, /neutral polite phrasing/);
});

test('ChecklistConnector purges completed tasks older than 12 hours while keeping recent and incomplete items', () => {
  const { db, checklist } = setupTestRegistry();
  const thirteenHoursAgo = new Date(Date.now() - 13 * 3600_000).toISOString();
  const oneHourAgo = new Date(Date.now() - 1 * 3600_000).toISOString();

  const oldDone = checklist.addItem({ title: 'Old completed task' });
  checklist.toggleItem(oldDone.id, true);
  db.prepare('UPDATE checklist_items SET updated_at = ? WHERE id = ?').run(
    thirteenHoursAgo,
    oldDone.id
  );

  const recentDone = checklist.addItem({ title: 'Recent completed task' });
  checklist.toggleItem(recentDone.id, true);
  db.prepare('UPDATE checklist_items SET updated_at = ? WHERE id = ?').run(
    oneHourAgo,
    recentDone.id
  );

  const oldIncomplete = checklist.addItem({ title: 'Old incomplete task' });
  db.prepare('UPDATE checklist_items SET updated_at = ? WHERE id = ?').run(
    thirteenHoursAgo,
    oldIncomplete.id
  );

  const items = checklist.listItems();
  assert.equal(items.some((i) => i.id === oldDone.id), false);
  assert.equal(items.some((i) => i.id === recentDone.id), true);
  assert.equal(items.some((i) => i.id === oldIncomplete.id), true);
});

test('CHECKLIST_DONE_RETENTION_HOURS overrides the purge window and 0 disables purging', () => {
  const { db, checklist } = setupTestRegistry();
  const prevRetention = process.env.CHECKLIST_DONE_RETENTION_HOURS;
  const twentySixHoursAgo = new Date(Date.now() - 26 * 3600_000).toISOString();
  const thirteenHoursAgo = new Date(Date.now() - 13 * 3600_000).toISOString();

  const seedDone = (title: string) => {
    const item = checklist.addItem({ title });
    checklist.toggleItem(item.id, true);
    return item;
  };

  try {
    // 48h retention: a 26h-old completed item survives (it would be purged
    // under the 12h default).
    process.env.CHECKLIST_DONE_RETENTION_HOURS = '48';
    const oldDone = seedDone('Kept at 48h');
    db.prepare('UPDATE checklist_items SET updated_at = ? WHERE id = ?').run(
      twentySixHoursAgo,
      oldDone.id
    );
    checklist.listItems();
    const kept = db
      .prepare('SELECT COUNT(*) AS n FROM checklist_items WHERE id = ?')
      .get(oldDone.id) as { n: number };
    assert.equal(kept.n, 1);

    // 0 (or negative) disables the purge: even 26h+ completed items stay.
    process.env.CHECKLIST_DONE_RETENTION_HOURS = '0';
    const ancient = seedDone('Kept forever');
    db.prepare('UPDATE checklist_items SET updated_at = ? WHERE id = ?').run(
      twentySixHoursAgo,
      ancient.id
    );
    assert.equal(checklist.purgeCompletedOlderThan(), 0);
    const still = checklist.listItems();
    assert.equal(still.some((i) => i.id === ancient.id), true);

    // Invalid value falls back to the 12h default: a 13h-old item is purged.
    process.env.CHECKLIST_DONE_RETENTION_HOURS = 'not-a-number';
    const stale = seedDone('Purged at 12h default');
    db.prepare('UPDATE checklist_items SET updated_at = ? WHERE id = ?').run(
      thirteenHoursAgo,
      stale.id
    );
    checklist.listItems();
    const after = checklist.listItems();
    assert.equal(after.some((i) => i.id === stale.id), false);
  } finally {
    if (prevRetention === undefined) {
      delete process.env.CHECKLIST_DONE_RETENTION_HOURS;
    } else {
      process.env.CHECKLIST_DONE_RETENTION_HOURS = prevRetention;
    }
  }
});
