import http from 'http';
import path from 'path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { DorakEngine } from './server/engine.ts';
import type { StationId, User } from './src/shared/types.ts';

interface AuthenticatedRequest extends Request {
  user?: User;
  token?: string;
}

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const engine = new DorakEngine();

  app.use(express.json({ limit: '100kb' }));

  // WebSocket setup on same HTTP server/port
  const wss = new WebSocketServer({ server, path: '/ws' });

  function broadcastBoardUpdate(eventType = 'board:updated') {
    const payload = JSON.stringify({
      type: eventType,
      board: engine.getPublicBoardState(),
    });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  wss.on('connection', (ws) => {
    ws.send(
      JSON.stringify({
        type: 'board:init',
        board: engine.getPublicBoardState(),
      })
    );
  });

  // Auth middleware
  function requireAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;
    const user = engine.getUserByToken(token);
    if (!user || !token) {
      res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً.' });
      return;
    }
    req.user = user;
    req.token = token;
    next();
  }

  // Public state & availability
  app.get('/api/state', (_req, res) => {
    res.json(engine.getPublicBoardState());
  });

  app.get('/api/stations/availability', (req, res) => {
    const stationId = String(req.query.stationId || '') as StationId;
    const time = String(req.query.time || '09:00');
    const seats = Number(req.query.seats || 1);
    if (!['sinaa', 'zaytouna', 'hurriya'].includes(stationId)) {
      res.status(400).json({ error: 'معرف الموقف غير صالح.' });
      return;
    }
    const suggestion = engine.getBalanceSuggestion(
      stationId,
      time,
      Number.isInteger(seats) && seats >= 1 && seats <= 4 ? seats : 1
    );
    res.json(suggestion);
  });

  // Auth endpoints
  app.post('/api/auth/login', (req, res) => {
    try {
      const { name, phone, role, carPlate } = req.body ?? {};
      const session = engine.loginOrRegister({
        name: String(name ?? ''),
        phone: String(phone ?? ''),
        role,
        carPlate: carPlate ? String(carPlate) : undefined,
      });
      res.json(session);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'تعذر تسجيل الدخول.',
      });
    }
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    engine.logout(req.token);
    res.json({ ok: true });
  });

  // Authenticated workspace
  app.get('/api/me/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    if (user.role === 'driver') {
      res.json({
        role: 'driver',
        user,
        workspace: engine.getDriverWorkspace(user),
      });
    } else {
      res.json({
        role: 'passenger',
        user,
        workspace: engine.getPassengerWorkspace(user),
      });
    }
  });

  // Driver endpoints
  app.post('/api/driver/queue', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const stationId = String(req.body?.stationId || '') as StationId;
      const entry = engine.joinDriverQueue(req.user!, stationId);
      broadcastBoardUpdate('driver:joined');
      res.json({
        entry,
        workspace: engine.getDriverWorkspace(req.user!),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'تعذر التسجيل في الدور.',
      });
    }
  });

  app.post('/api/driver/depart', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const queueEntryId = String(req.body?.queueEntryId || '');
      const entry = engine.departTaxi(req.user!, queueEntryId);
      broadcastBoardUpdate('driver:departed');
      res.json({
        entry,
        workspace: engine.getDriverWorkspace(req.user!),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'تعذر تسجيل الانطلاق.',
      });
    }
  });

  app.post(
    '/api/driver/complete',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      try {
        const queueEntryId = String(req.body?.queueEntryId || '');
        const entry = engine.completeTrip(req.user!, queueEntryId);
        broadcastBoardUpdate('driver:completed');
        res.json({
          entry,
          workspace: engine.getDriverWorkspace(req.user!),
        });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'تعذر إنهاء الرحلة.',
        });
      }
    }
  );

  app.post(
    '/api/driver/withdraw',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      try {
        const queueEntryId = String(req.body?.queueEntryId || '');
        const result = engine.withdrawDriver(req.user!, queueEntryId);
        broadcastBoardUpdate('driver:withdrawn');
        res.json({
          ...result,
          workspace: engine.getDriverWorkspace(req.user!),
        });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'تعذر الانسحاب من الدور.',
        });
      }
    }
  );

  // Passenger endpoints
  app.post(
    '/api/passenger/request',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      try {
        const { stationId, requestedTime, seats } = req.body ?? {};
        const result = engine.createPassengerRequest(req.user!, {
          stationId: String(stationId || '') as StationId,
          requestedTime: String(requestedTime || ''),
          seats: Number(seats || 1),
        });
        broadcastBoardUpdate('passenger:requested');
        res.json({
          ...result,
          workspace: engine.getPassengerWorkspace(req.user!),
        });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'تعذر تسجيل الطلب.',
        });
      }
    }
  );

  app.post(
    '/api/passenger/cancel',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      try {
        const requestId = String(req.body?.requestId || '');
        const cancelled = engine.cancelPassengerRequest(req.user!, requestId);
        broadcastBoardUpdate('passenger:cancelled');
        res.json({
          request: cancelled,
          workspace: engine.getPassengerWorkspace(req.user!),
        });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'تعذر إلغاء الحجز.',
        });
      }
    }
  );

  app.post(
    '/api/passenger/switch-station',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      try {
        const requestId = String(req.body?.requestId || '');
        const stationId = String(req.body?.stationId || '') as StationId;
        const result = engine.switchPassengerStation(
          req.user!,
          requestId,
          stationId
        );
        broadcastBoardUpdate('passenger:switched');
        res.json({
          ...result,
          workspace: engine.getPassengerWorkspace(req.user!),
        });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'تعذر تبديل الموقف.',
        });
      }
    }
  );

  // Reset morning scenario helper for live multi-user testing
  app.post('/api/scenario/reset', (_req, res) => {
    const board = engine.resetScenario(true);
    broadcastBoardUpdate('board:reset');
    res.json({ ok: true, board });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Dorak Sabboura server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
