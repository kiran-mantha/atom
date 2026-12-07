import http from 'node:http';
import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import { WebSocketServer, type WebSocket } from 'ws';
import type {
  CardLayout,
  ClientToServerMessage,
  ConnectorId,
  ImprovementIdeaItem,
  PendingProposal,
  ServerToClientMessage
} from '@atom/shared';
import { loadLocalEnv } from './utils/env.js';
import { openAtomDatabase } from './db/client.js';
import { AuditLogger } from './utils/auditLog.js';
import { GoogleOAuthManager } from './auth/googleOAuth.js';
import { GoogleLoginOAuthManager, LoginDeniedError } from './auth/loginOAuth.js';
import {
  SESSION_COOKIE_NAME,
  attachSession,
  buildClearSessionCookie,
  buildSessionCookie,
  createSessionToken,
  getRequestEmail,
  getSessionSecret,
  parseCookieHeader,
  readSessionToken,
  requireAuth
} from './auth/session.js';
import { ConnectorRegistry } from './connectors/registry.js';
import { ChecklistConnector } from './connectors/checklist.js';
import { LogsConnector } from './connectors/logs.js';
import { CalendarConnector } from './connectors/calendar.js';
import { GmailConnector } from './connectors/gmail.js';
import { JobTrackerConnector } from './connectors/jobTracker.js';
import { SystemConnector } from './connectors/system.js';
import { AtomSessionBridge } from './gemini/liveBridge.js';
import { GeminiHealthTracker } from './gemini/health.js';
import { getTextModel } from './gemini/models.js';
import { authRateLimit, csrfOriginCheck, isAllowedOrigin, securityHeaders } from './security.js';

export function createAtomApp(customDbPath?: string) {
  loadLocalEnv();
  // Fail fast in production when the signing secret is missing, rather than
  // returning 500s on the first request.
  getSessionSecret();
  const { db, dbPath } = openAtomDatabase(customDbPath);
  const audit = new AuditLogger(db);
  const googleAuth = new GoogleOAuthManager(db);
  // Login OAuth is deliberately separate from the connector OAuth manager:
  // it never stores Google tokens and only establishes a signed Atom session.
  const loginOAuth = new GoogleLoginOAuthManager();
  const geminiHealth = new GeminiHealthTracker();
  const registry = new ConnectorRegistry(db, audit);

  const checklist = new ChecklistConnector(db);
  const logs = new LogsConnector(db);
  const calendar = new CalendarConnector(db, googleAuth);
  const gmail = new GmailConnector(db, googleAuth);
  const jobTracker = new JobTrackerConnector(db);

  let activeBridgeMeta = {
    model: getTextModel(),
    voiceActive: false
  };

  const system = new SystemConnector(
    db,
    dbPath,
    audit,
    () => registry.getStatuses(),
    () => activeBridgeMeta
  );

  registry.register(system);
  registry.register(checklist);
  registry.register(logs);
  registry.register(calendar);
  registry.register(gmail);
  registry.register(jobTracker);

  const app = express();
  // Trust the first proxy hop: Nginx/TLS terminates in front of this process,
  // so req.ip / req.secure / req.protocol must reflect X-Forwarded-* headers.
  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(
    cors({
      origin: (origin, callback) => {
        // No Origin (curl, same-origin GET) or a foreign Origin: emit no CORS
        // headers. WebSocket upgrades are unaffected by CORS.
        callback(null, isAllowedOrigin(origin) ? origin || false : false);
      },
      credentials: true
    })
  );
  app.use(express.json());
  app.use(attachSession);

  // Defense in depth: never let a request path reach a SQLite file. data/ must
  // never be served statically (there is deliberately no express.static here).
  app.use((req, res, next) => {
    const requestPath = req.path;
    const dbFileSegment = /(^|\/)[^/]*\.(?:db|db-wal|db-shm)(?:\/|$)/i.test(requestPath);
    if (requestPath === '/data' || requestPath.startsWith('/data/') || dbFileSegment) {
      res.status(404).send('Not Found');
      return;
    }
    next();
  });

  const escapeHtml = (value: string): string =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const activeSockets = new Set<WebSocket>();
  const broadcast = (msg: ServerToClientMessage) => {
    const raw = JSON.stringify(msg);
    for (const ws of activeSockets) {
      if (ws.readyState === ws.OPEN) {
        ws.send(raw);
      }
    }
  };

  const getLayouts = (): CardLayout[] => {
    const rows = db
      .prepare(
        `SELECT card_id as cardId, card_type as cardType, connector_id as connectorId,
                zone, x, y, width, height, is_collapsed as isCollapsed, z_index as zIndex
         FROM ui_layouts`
      )
      .all() as Array<Omit<CardLayout, 'isCollapsed'> & { isCollapsed: number }>;
    return rows.map((r) => ({ ...r, isCollapsed: Boolean(r.isCollapsed) }));
  };

  const getPendingProposals = (): PendingProposal[] => {
    const rows = db
      .prepare(
        `SELECT proposal_id as proposalId, idempotency_key as idempotencyKey, connector_id as connectorId,
                tool_name as toolName, action_label as actionLabel, summary, payload_json as payloadJson,
                status, created_at as createdAt
         FROM proposals WHERE status = 'PENDING' ORDER BY created_at DESC`
      )
      .all() as Array<{
      proposalId: string;
      idempotencyKey: string;
      connectorId: ConnectorId;
      toolName: string;
      actionLabel: string;
      summary: string;
      payloadJson: string;
      status: PendingProposal['status'];
      createdAt: string;
    }>;

    return rows.map((r) => ({
      proposalId: r.proposalId,
      idempotencyKey: r.idempotencyKey,
      connectorId: r.connectorId,
      toolName: r.toolName,
      actionLabel: r.actionLabel,
      summary: r.summary,
      details: JSON.parse(r.payloadJson) as Record<string, unknown>,
      status: r.status,
      createdAt: r.createdAt
    }));
  };

  // Cheap liveness probe for containers/orchestrators; deliberately never runs
  // the Gemini probe or touches the database.
  app.get('/healthz', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/health', async (req, res) => {
    if (req.query.probe === 'gemini') {
      await geminiHealth.probe();
      const g = geminiHealth.getState();
      broadcast({
        type: 'session.state',
        state: 'idle',
        mode: activeBridgeMeta.voiceActive ? 'live' : 'text',
        model: activeBridgeMeta.model,
        liveConnected: activeBridgeMeta.voiceActive,
        geminiStatus: g.status,
        geminiDetail: g.detail
      });
    }
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      geminiHealth: geminiHealth.getState(),
      googleOAuth: googleAuth.getStatus(),
      dbPath
    });
  });

  // ---- Public auth routes (registered before requireAuth) ----

  app.get('/api/auth/me', (req, res) => {
    const email = getRequestEmail(req);
    if (email) {
      res.json({ authenticated: true, email });
      return;
    }
    res.json({ authenticated: false });
  });

  app.get('/api/auth/google/start', authRateLimit, (_req, res) => {
    try {
      res.redirect(loginOAuth.createAuthUrl());
    } catch (err) {
      res.status(400).send(
        `<pre>${escapeHtml(err instanceof Error ? err.message : String(err))}</pre>`
      );
    }
  });

  app.get('/api/auth/google/callback', authRateLimit, async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const errParam = typeof req.query.error === 'string' ? req.query.error : '';
    const clientOrigin = process.env.CLIENT_ORIGIN?.trim() || 'http://localhost:5173';

    if (errParam) {
      res.redirect(`${clientOrigin}/?login_error=${encodeURIComponent(errParam)}`);
      return;
    }

    try {
      const { email } = await loginOAuth.handleCallback(code, state);
      res.setHeader('Set-Cookie', buildSessionCookie(createSessionToken(email)));
      res.redirect(`${clientOrigin}/?login=success`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (err instanceof LoginDeniedError) {
        res.status(err.status).send(
          '<!doctype html><html><head><meta charset="utf-8"><title>Login denied</title></head>' +
            `<body><h1>Login denied</h1><p>${escapeHtml(msg)}</p>` +
            `<p><a href="${escapeHtml(clientOrigin)}/">Back to Atom</a></p></body></html>`
        );
        return;
      }
      res.redirect(`${clientOrigin}/?login_error=${encodeURIComponent(msg)}`);
    }
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.setHeader('Set-Cookie', buildClearSessionCookie());
    res.json({ ok: true });
  });

  // State-changing requests must come from our own origin (or carry no Origin
  // header at all: curl, server-to-server, tests). Registered after the public
  // auth routes so they stay usable, and before requireAuth; the OAuth
  // callback is a GET and is unaffected.
  app.use('/api', csrfOriginCheck);

  // Everything below this point is private. The connector OAuth callbacks are
  // top-level GET navigations, so SameSite=Lax session cookies are sent on them.
  app.use('/api', requireAuth);

  // Initial background Gemini probe on boot (zero-token metadata check)
  void geminiHealth.probe().then((g) => {
    broadcast({
      type: 'session.state',
      state: 'idle',
      mode: activeBridgeMeta.voiceActive ? 'live' : 'text',
      model: activeBridgeMeta.model,
      liveConnected: activeBridgeMeta.voiceActive,
      geminiStatus: g.status,
      geminiDetail: g.detail
    });
  });

  // Periodic cleanup: purge completed checklist items past their retention
  // window (CHECKLIST_DONE_RETENTION_HOURS, default 12; <= 0 disables the
  // purge, so the timer becomes a no-op).
  const cleanupTimer = setInterval(() => {
    const deleted = checklist.purgeCompletedOlderThan();
    if (deleted > 0) {
      audit.log({
        correlationId: `cleanup-${Date.now()}`,
        connectorId: 'checklist',
        action: 'checklist.purge_completed',
        status: 'OK',
        detail: { deletedCount: deleted }
      });
      broadcast({ type: 'cards.upsert', cards: [checklist.getDefaultCard()] });
    }
  }, 30 * 60_000);
  cleanupTimer.unref();

  app.get('/api/bootstrap', async (_req, res) => {
    const cards = [...(await registry.getInitialCards()), system.getIdeasCard()];
    res.json({
      cards,
      layouts: getLayouts(),
      connectors: registry.getStatuses(),
      pendingProposals: getPendingProposals(),
      auditLogs: audit.recentAll(20),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      googleAuth: googleAuth.getStatus(),
      preferredHonorific: system.getPreferredHonorific()
    });
  });

  app.get('/api/settings/persona', (_req, res) => {
    res.json({ preferredHonorific: system.getPreferredHonorific() });
  });

  app.put('/api/settings/persona', (req, res) => {
    const honorific =
      typeof req.body?.preferredHonorific === 'string'
        ? req.body.preferredHonorific
        : 'Sir';
    const saved = system.setPreferredHonorific(honorific);
    res.json({ preferredHonorific: saved });
  });

  // Google OAuth 2.0 routes
  app.get('/api/oauth/google/status', (_req, res) => {
    res.json(googleAuth.getStatus());
  });

  app.get('/api/oauth/google/start', (_req, res) => {
    try {
      const url = googleAuth.createAuthUrl();
      res.redirect(url);
    } catch (err) {
      res.status(400).send(
        `<pre>${err instanceof Error ? err.message : String(err)}\n\nCreate a .env file in the project root with GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.</pre>`
      );
    }
  });

  app.get('/api/oauth/google/callback', async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const errParam = typeof req.query.error === 'string' ? req.query.error : '';
    const clientOrigin = process.env.CLIENT_ORIGIN?.trim() || 'http://localhost:5173';

    if (errParam) {
      res.redirect(`${clientOrigin}/?google_error=${encodeURIComponent(errParam)}`);
      return;
    }

    try {
      const { email } = await googleAuth.handleCallback(code, state);
      audit.log({
        correlationId: `oauth-${Date.now()}`,
        connectorId: 'system',
        action: 'oauth.google.connected',
        status: 'OK',
        detail: { email }
      });

      const cards = [...(await registry.getInitialCards()), system.getIdeasCard()];
      broadcast({ type: 'connector.snapshot', connectors: registry.getStatuses() });
      broadcast({ type: 'cards.upsert', cards });

      res.redirect(`${clientOrigin}/?google=connected`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      audit.log({
        correlationId: `oauth-err-${Date.now()}`,
        connectorId: 'system',
        action: 'oauth.google.error',
        status: 'ERROR',
        detail: { message: msg }
      });
      res.redirect(`${clientOrigin}/?google_error=${encodeURIComponent(msg)}`);
    }
  });

  app.post('/api/oauth/google/disconnect', async (_req, res) => {
    googleAuth.disconnect();
    const cards = [...(await registry.getInitialCards()), system.getIdeasCard()];
    const connectors = registry.getStatuses();
    broadcast({ type: 'connector.snapshot', connectors });
    broadcast({ type: 'cards.upsert', cards });
    res.json({
      googleAuth: googleAuth.getStatus(),
      connectors,
      cards
    });
  });

  app.put('/api/layouts', (req, res) => {
    const layouts = Array.isArray(req.body?.layouts)
      ? (req.body.layouts as CardLayout[])
      : [];
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO ui_layouts (card_id, card_type, connector_id, zone, x, y, width, height, is_collapsed, z_index, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(card_id) DO UPDATE SET
        zone = excluded.zone,
        x = excluded.x,
        y = excluded.y,
        width = excluded.width,
        height = excluded.height,
        is_collapsed = excluded.is_collapsed,
        z_index = excluded.z_index,
        updated_at = excluded.updated_at
    `);
    for (const l of layouts) {
      stmt.run(
        l.cardId,
        l.cardType,
        l.connectorId,
        l.zone,
        l.x,
        l.y,
        l.width,
        l.height,
        l.isCollapsed ? 1 : 0,
        l.zIndex,
        now
      );
    }
    res.json({ ok: true });
  });

  app.post('/api/checklist', (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    if (!title) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }
    const item = checklist.addItem({
      title,
      tag: typeof req.body?.tag === 'string' ? req.body.tag : undefined,
      priority: typeof req.body?.priority === 'number' ? req.body.priority : undefined,
      dueDate: typeof req.body?.dueDate === 'string' ? req.body.dueDate : undefined
    });
    const card = checklist.getDefaultCard();
    broadcast({ type: 'cards.upsert', cards: [card] });
    res.status(201).json({ item, card });
  });

  app.patch('/api/checklist/:id', (req, res) => {
    const id = req.params.id;
    let updated = null;
    if (typeof req.body?.completed === 'boolean' && Object.keys(req.body).length === 1) {
      updated = checklist.toggleItem(id, req.body.completed);
    } else {
      if (typeof req.body?.completed === 'boolean') {
        checklist.toggleItem(id, req.body.completed);
      }
      updated = checklist.updateItem(id, {
        title: typeof req.body?.title === 'string' ? req.body.title : undefined,
        tag: typeof req.body?.tag === 'string' ? req.body.tag : undefined,
        priority: typeof req.body?.priority === 'number' ? req.body.priority : undefined,
        dueDate: typeof req.body?.dueDate === 'string' ? req.body.dueDate : undefined
      });
    }
    if (!updated) {
      res.status(404).json({ error: 'Checklist item not found' });
      return;
    }
    const card = checklist.getDefaultCard();
    broadcast({ type: 'cards.upsert', cards: [card] });
    res.json({ item: updated, card });
  });

  app.delete('/api/checklist/:id', (req, res) => {
    const ok = checklist.deleteItem(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Checklist item not found' });
      return;
    }
    const card = checklist.getDefaultCard();
    broadcast({ type: 'cards.upsert', cards: [card] });
    res.json({ ok: true, card });
  });

  app.post('/api/logs', (req, res) => {
    const content = String(req.body?.content ?? '').trim();
    if (!content) {
      res.status(400).json({ error: 'Log content is required' });
      return;
    }
    const date = typeof req.body?.date === 'string' && req.body.date.trim() ? req.body.date.trim() : undefined;
    const entry = logs.addEntry({ content, date, source: 'manual' });
    const card = logs.getDefaultCard();
    broadcast({ type: 'cards.upsert', cards: [card] });
    res.status(201).json({ entry, card });
  });

  app.delete('/api/logs/:id', (req, res) => {
    const ok = logs.deleteEntry(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Log entry not found' });
      return;
    }
    const card = logs.getDefaultCard();
    broadcast({ type: 'cards.upsert', cards: [card] });
    res.json({ ok: true, card });
  });

  app.post('/api/connectors/:id/toggle', async (req, res) => {
    const id = req.params.id as ConnectorId;
    const enabled = Boolean(req.body?.enabled);
    try {
      const connectors = registry.setConnectorEnabled(id, enabled);
      const cards = [...(await registry.getInitialCards()), system.getIdeasCard()];
      broadcast({ type: 'connector.snapshot', connectors });
      broadcast({ type: 'cards.upsert', cards });
      res.json({ connectors, cards });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  app.post('/api/ideas/:id/vote', (req, res) => {
    const idea = system.voteIdea(req.params.id);
    if (!idea) {
      res.status(404).json({ error: 'Idea not found' });
      return;
    }
    const card = system.getIdeasCard();
    broadcast({ type: 'cards.upsert', cards: [card] });
    res.json({ idea, card });
  });

  app.patch('/api/ideas/:id', (req, res) => {
    const status = String(req.body?.status ?? '') as ImprovementIdeaItem['status'];
    if (!['proposed', 'accepted', 'dismissed', 'implemented'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const idea = system.updateIdeaStatus(req.params.id, status);
    if (!idea) {
      res.status(404).json({ error: 'Idea not found' });
      return;
    }
    const card = system.getIdeasCard();
    broadcast({ type: 'cards.upsert', cards: [card] });
    res.json({ idea, card });
  });

  app.post('/api/proposals/:id/decide', async (req, res) => {
    const decision = req.body?.decision === 'APPROVE' ? 'APPROVE' : 'REJECT';
    try {
      const { proposal, result } = await registry.resolveProposal(
        req.params.id,
        decision,
        `rest-${crypto.randomBytes(4).toString('hex')}`
      );
      if (result?.status === 'OK' && result.cards) {
        broadcast({ type: 'cards.upsert', cards: result.cards });
      }
      broadcast({
        type: 'proposal.resolved',
        proposalId: proposal.proposalId,
        status: proposal.status,
        message: `${proposal.actionLabel}: ${proposal.status}`
      });
      res.json({ proposal, result });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    verifyClient: (info, cb) => {
      const session = readSessionToken(
        parseCookieHeader(info.req.headers.cookie, SESSION_COOKIE_NAME)
      );
      if (!session?.email) {
        cb(false, 401, 'Unauthorized');
        return;
      }
      cb(true);
    }
  });

  wss.on('connection', (ws) => {
    activeSockets.add(ws);
    const send = (msg: ServerToClientMessage) => {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify(msg));
      }
    };

    const bridge = new AtomSessionBridge(registry, system, audit, geminiHealth, send);
    activeBridgeMeta = bridge.getRuntimeMeta();
    const g = geminiHealth.getState();

    send({ type: 'connector.snapshot', connectors: registry.getStatuses() });
    void registry.getInitialCards().then((initial) => {
      send({
        type: 'cards.upsert',
        cards: [...initial, system.getIdeasCard()]
      });
    });
    send({
      type: 'session.state',
      state: 'idle',
      mode: 'text',
      model: activeBridgeMeta.model,
      liveConnected: false,
      geminiStatus: g.status,
      geminiDetail: g.detail
    });

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString()) as ClientToServerMessage;
        void bridge.handleMessage(parsed).then(() => {
          activeBridgeMeta = bridge.getRuntimeMeta();
        });
      } catch (err) {
        send({
          type: 'error',
          message: err instanceof Error ? err.message : 'Invalid WebSocket payload',
          recoverable: true
        });
      }
    });

    ws.on('close', () => {
      activeSockets.delete(ws);
      bridge.closeLiveSession();
    });
  });

  return { app, server, db, registry, googleAuth, loginOAuth };
}

const isEntry = process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js');
if (isEntry) {
  const port = Number(process.env.PORT ?? 8787);
  const { server } = createAtomApp();
  server.listen(port, () => {
    console.log(`[Atom] Orchestrator listening on http://localhost:${port}`);
  });
}
