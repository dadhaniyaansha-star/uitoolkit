import 'dotenv/config';
import crypto from 'crypto';
import http from 'http';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  SMART_HARMONY_STEPS,
  SmartHarmonyContrastTarget,
  SmartHarmonyIntent,
  SmartHarmonyShadeSpec,
  calibrateSmartHarmonyShades,
  hexToRgb,
  normalizeHex,
  rgbToHsl,
} from './src/utils/colorMath.ts';
import { AuthRequest, requireAuth, verifyFirebaseToken } from './src/middleware/auth.ts';
import {
  authorizeRoomAccess,
  createSharedSession,
  createTeam,
  getOrCreateUser,
  getUserSessions,
  getUserTeams,
  joinSharedSession,
  joinTeamByCode,
  leaveTeam,
  updateUserCursorColor,
} from './src/db/collab.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_CONTRAST_TARGETS = new Set<SmartHarmonyContrastTarget>(['AA', 'AAA']);
const ALLOWED_INTENTS = new Set<SmartHarmonyIntent>([
  'balanced',
  'vibrant',
  'editorial',
  'enterprise',
  'organic',
]);
const ALLOWED_TOOLS = new Set([
  'dashboard',
  'colors',
  'buttons',
  'typography',
  'components',
  'layout',
  'effects',
  'icons',
  'playground',
  'tokens',
  'utilities',
]);

interface GeminiSmartHarmonyPayload {
  paletteName?: string;
  undertone?: string;
  theorySummary?: string;
  hueShiftStrategy?: string;
  shades?: SmartHarmonyShadeSpec[];
}

interface CollabClientState {
  connId: string;
  ws: WebSocket;
  isAlive: boolean;
  roomKey: string;
  uid: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  cursorColor: string;
  xPct: number;
  yPx: number;
  activeTool: string;
  visible: boolean;
  updatedAt: number;
}

function sanitizeBriefText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sendWsJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '32kb' }));

  // ============================================================================
  // AI Smart Harmony API
  // ============================================================================
  app.post('/api/smart-harmony', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Request body must be a JSON object.' });
        return;
      }

      const rawBaseColor = typeof body.baseColor === 'string' ? body.baseColor : '';
      const baseColor = normalizeHex(rawBaseColor);
      if (!baseColor) {
        res.status(400).json({
          error: 'Invalid baseColor. Provide a 3- or 6-digit hex value such as #2563EB.',
        });
        return;
      }

      const rawContrast =
        typeof body.contrastTarget === 'string' ? body.contrastTarget.toUpperCase() : 'AA';
      if (!ALLOWED_CONTRAST_TARGETS.has(rawContrast as SmartHarmonyContrastTarget)) {
        res.status(400).json({ error: 'contrastTarget must be either "AA" or "AAA".' });
        return;
      }
      const contrastTarget = rawContrast as SmartHarmonyContrastTarget;

      const rawIntent = typeof body.intent === 'string' ? body.intent.toLowerCase() : 'balanced';
      if (!ALLOWED_INTENTS.has(rawIntent as SmartHarmonyIntent)) {
        res.status(400).json({
          error: 'intent must be one of balanced, vibrant, editorial, enterprise, or organic.',
        });
        return;
      }
      const intent = rawIntent as SmartHarmonyIntent;
      const note = sanitizeBriefText(body.note, 80);

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Check your API key in the Settings > Secrets panel.',
        });
        return;
      }

      const baseHsl = rgbToHsl(hexToRgb(baseColor));
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `You are a senior color systems engineer specializing in perceptual HSL color theory and WCAG 2.1 accessibility.
Given a primary base hex color and its HSL values, design a cohesive 11-shade scale across Tailwind-style steps [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].
Apply genuine HSL color theory:
1. Subtle Bezold-Brücke hue shifting: shift highlights (50-300) slightly toward cooler or brighter hues and shadows (700-950) slightly toward deeper/richer hues (typically 2-12 degrees total drift, unless pure neutral).
2. Perceptual chroma curve: taper saturation softly at extreme tints (50-100) and deep shades (900-950) to keep light surfaces clean and dark inks legible, while peaking chroma cleanly around steps 400-600.
3. Monotonic lightness progression: descend smoothly from ~97% (step 50) down to ~10% (step 950), anchoring step 500 near the base color's character and calibrating middle stops so paired foreground text easily clears WCAG ${contrastTarget} contrast (${contrastTarget === 'AAA' ? '7.0:1' : '4.5:1'}).
Keep theorySummary to 1-2 concise sentences and hueShiftStrategy under 75 characters.`;

      const prompt = [
        `Primary base color: ${baseColor} (HSL: ${baseHsl.h}deg, ${baseHsl.s}%, ${baseHsl.l}%)`,
        `Target minimum WCAG contrast: ${contrastTarget} (${contrastTarget === 'AAA' ? '7.0:1' : '4.5:1'})`,
        `Aesthetic intent: ${intent}`,
        note ? `Designer note: ${note}` : null,
        `Return exactly 11 shades ordered from step 50 to 950.`,
      ]
        .filter(Boolean)
        .join('\n');

      let response;
      const maxAttempts = 3;
      let lastError: unknown;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  paletteName: {
                    type: Type.STRING,
                    description: 'Concise 2-3 word studio name for this 11-shade palette.',
                  },
                  undertone: {
                    type: Type.STRING,
                    description: 'Short color temperature / undertone classification (e.g. Cool Cobalt Undertone).',
                  },
                  theorySummary: {
                    type: Type.STRING,
                    description: '1-2 sentence HSL color-theory rationale explaining hue drift, chroma arc, and accessibility balance.',
                  },
                  hueShiftStrategy: {
                    type: Type.STRING,
                    description: 'Brief summary of hue/saturation adjustments across tints and shadows.',
                  },
                  shades: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        step: {
                          type: Type.INTEGER,
                          description: 'Shade step: 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, or 950.',
                        },
                        role: {
                          type: Type.STRING,
                          description: 'Short UI semantic role for this shade (2-3 words).',
                        },
                        hue: {
                          type: Type.INTEGER,
                          description: 'HSL hue angle from 0 to 359.',
                        },
                        saturation: {
                          type: Type.INTEGER,
                          description: 'HSL saturation percentage from 0 to 100.',
                        },
                        lightness: {
                          type: Type.INTEGER,
                          description: 'HSL lightness percentage from 0 to 100.',
                        },
                      },
                      required: ['step', 'role', 'hue', 'saturation', 'lightness'],
                    },
                  },
                },
                required: ['paletteName', 'undertone', 'theorySummary', 'hueShiftStrategy', 'shades'],
              },
            },
          });
          break;
        } catch (err) {
          lastError = err;
          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          const isTransient = msg.includes('503') || msg.includes('unavailable') || msg.includes('high demand');
          if (!isTransient || attempt === maxAttempts) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        }
      }

      const rawText = response?.text?.trim();
      if (!rawText) {
        if (lastError) throw lastError;
        res.status(502).json({
          error: 'AI Smart Harmony returned an empty response. Please try again.',
        });
        return;
      }

      let parsed: GeminiSmartHarmonyPayload;
      try {
        parsed = JSON.parse(rawText) as GeminiSmartHarmonyPayload;
      } catch {
        res.status(502).json({
          error: 'AI Smart Harmony returned malformed JSON. Please retry.',
        });
        return;
      }

      const rawShades = Array.isArray(parsed.shades) ? parsed.shades : [];
      if (rawShades.length < SMART_HARMONY_STEPS.length) {
        res.status(502).json({
          error: 'AI Smart Harmony returned an incomplete shade scale. Please retry.',
        });
        return;
      }

      const calibratedShades = calibrateSmartHarmonyShades(
        rawShades,
        baseColor,
        contrastTarget
      );

      res.json({
        paletteName: sanitizeBriefText(parsed.paletteName, 48) || `Smart ${baseColor}`,
        undertone: sanitizeBriefText(parsed.undertone, 48) || `HSL ${baseHsl.h}° Profile`,
        theorySummary:
          sanitizeBriefText(parsed.theorySummary, 320) ||
          'Calibrated 11-shade HSL progression with Bezold-Brücke hue compensation and WCAG contrast enforcement.',
        hueShiftStrategy:
          sanitizeBriefText(parsed.hueShiftStrategy, 96) ||
          `Hue-shifted highlights & shadows around ${baseHsl.h}°`,
        baseColor,
        baseHsl,
        contrastTarget,
        intent,
        shades: calibratedShades,
      });
    } catch (error) {
      let message = error instanceof Error ? error.message : 'Unexpected server error';
      try {
        const parsedErr = JSON.parse(message) as { error?: { message?: string } };
        if (parsedErr?.error?.message) {
          message = parsedErr.error.message;
        }
      } catch {
        // Keep raw error string if not JSON
      }
      const lower = message.toLowerCase();

      if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
        res.status(403).json({
          error:
            'Gemini API key was rejected. Please verify your API key in Settings > Secrets.',
        });
        return;
      }

      if (lower.includes('resource_exhausted') || lower.includes('429')) {
        res.status(429).json({
          error:
            'Gemini API quota limit reached. Please wait a moment or check your billing quota in Settings > Secrets.',
        });
        return;
      }

      if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
        res.status(503).json({
          error:
            'Gemini AI is temporarily experiencing high demand. Please try again in a few seconds.',
        });
        return;
      }

      res.status(500).json({
        error: `Smart Harmony generation failed: ${sanitizeBriefText(message, 180)}`,
      });
    }
  });

  // ============================================================================
  // Authenticated Collaboration, Teams & Shared Sessions API (Cloud SQL)
  // ============================================================================
  app.get('/api/collab/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const user = await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? 'designer@formwork.local',
        displayName: (decoded.name as string | undefined) ?? null,
        avatarUrl: (decoded.picture as string | undefined) ?? null,
      });
      const [teams, sessions] = await Promise.all([
        getUserTeams(user.uid),
        getUserSessions(user.uid),
      ]);
      res.json({
        user: {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
          cursorColor: user.cursorColor,
        },
        teams,
        sessions,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to load workspace profile.';
      res.status(500).json({ error: msg });
    }
  });

  app.patch('/api/collab/me/color', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const body = req.body as Record<string, unknown> | undefined;
      const hex = typeof body?.cursorColor === 'string' ? normalizeHex(body.cursorColor) : null;
      if (!hex) {
        res.status(400).json({ error: 'Provide a valid 6-digit hex color for your cursor badge.' });
        return;
      }
      await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? 'designer@formwork.local',
        displayName: (decoded.name as string | undefined) ?? null,
        avatarUrl: (decoded.picture as string | undefined) ?? null,
      });
      const updated = await updateUserCursorColor(decoded.uid, hex);
      res.json({ cursorColor: updated?.cursorColor ?? hex });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to update cursor color.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/collab/teams', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const body = req.body as Record<string, unknown> | undefined;
      const name = sanitizeBriefText(body?.name, 64);
      if (name.length < 2) {
        res.status(400).json({ error: 'Team name must be at least 2 characters.' });
        return;
      }

      await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? 'designer@formwork.local',
        displayName: (decoded.name as string | undefined) ?? null,
        avatarUrl: (decoded.picture as string | undefined) ?? null,
      });

      const team = await createTeam(decoded.uid, name);
      const [teams, sessions] = await Promise.all([
        getUserTeams(decoded.uid),
        getUserSessions(decoded.uid),
      ]);
      res.status(201).json({ team, teams, sessions });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to create team.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/collab/teams/join', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const body = req.body as Record<string, unknown> | undefined;
      const inviteCode = sanitizeBriefText(body?.inviteCode, 16).toUpperCase();
      if (!/^[A-Z0-9]{4,16}$/.test(inviteCode)) {
        res.status(400).json({ error: 'Enter a valid team invite code.' });
        return;
      }

      await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? 'designer@formwork.local',
        displayName: (decoded.name as string | undefined) ?? null,
        avatarUrl: (decoded.picture as string | undefined) ?? null,
      });

      const joined = await joinTeamByCode(decoded.uid, inviteCode);
      if (!joined.ok) {
        res.status(404).json({ error: joined.error });
        return;
      }

      const [teams, sessions] = await Promise.all([
        getUserTeams(decoded.uid),
        getUserSessions(decoded.uid),
      ]);
      res.json({ team: joined.team, teams, sessions });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to join team.';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/collab/teams/:teamId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const teamId = Number(req.params.teamId);
      if (!Number.isInteger(teamId) || teamId <= 0) {
        res.status(400).json({ error: 'Invalid team ID.' });
        return;
      }

      await leaveTeam(decoded.uid, teamId);
      const [teams, sessions] = await Promise.all([
        getUserTeams(decoded.uid),
        getUserSessions(decoded.uid),
      ]);
      res.json({ ok: true, teams, sessions });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to leave team.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/collab/sessions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const body = req.body as Record<string, unknown> | undefined;
      const name = sanitizeBriefText(body?.name, 64) || 'Shared Design Session';
      const rawTeamId = body?.teamId;
      const teamId =
        rawTeamId === null || rawTeamId === undefined || rawTeamId === ''
          ? null
          : Number(rawTeamId);
      if (teamId !== null && (!Number.isInteger(teamId) || teamId <= 0)) {
        res.status(400).json({ error: 'Invalid teamId.' });
        return;
      }
      const activeTool =
        typeof body?.activeTool === 'string' && ALLOWED_TOOLS.has(body.activeTool)
          ? body.activeTool
          : 'dashboard';

      await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? 'designer@formwork.local',
        displayName: (decoded.name as string | undefined) ?? null,
        avatarUrl: (decoded.picture as string | undefined) ?? null,
      });

      const created = await createSharedSession(decoded.uid, name, teamId, activeTool);
      if (!created.ok) {
        res.status(403).json({ error: created.error });
        return;
      }

      const sessions = await getUserSessions(decoded.uid);
      res.status(201).json({ session: created.session, sessions });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to create shared session.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/collab/sessions/join', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const body = req.body as Record<string, unknown> | undefined;
      const codeOrId = sanitizeBriefText(body?.codeOrId, 64);
      if (codeOrId.length < 4) {
        res.status(400).json({ error: 'Provide a valid session ID or share code.' });
        return;
      }

      await getOrCreateUser({
        uid: decoded.uid,
        email: decoded.email ?? 'designer@formwork.local',
        displayName: (decoded.name as string | undefined) ?? null,
        avatarUrl: (decoded.picture as string | undefined) ?? null,
      });

      const joined = await joinSharedSession(decoded.uid, codeOrId);
      if (!joined.ok) {
        res.status(404).json({ error: joined.error });
        return;
      }

      const sessions = await getUserSessions(decoded.uid);
      res.json({ session: joined.session, sessions });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to join shared session.';
      res.status(500).json({ error: msg });
    }
  });

  // ============================================================================
  // Vite Middleware / Static Production Assets
  // ============================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(indexPath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // ============================================================================
  // HTTP Server + Real-Time WebSocket Cursor Broker (/ws/collab)
  // ============================================================================
  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/collab',
    maxPayload: 4096,
  });

  const rooms = new Map<string, Map<string, CollabClientState>>();

  const removeClientFromRoom = (client: CollabClientState | null) => {
    if (!client) return;
    const room = rooms.get(client.roomKey);
    if (!room) return;
    room.delete(client.connId);

    // Check if the same user still has another open connection in the room
    let userStillPresent = false;
    for (const peer of room.values()) {
      if (peer.uid === client.uid) {
        userStillPresent = true;
        break;
      }
    }

    if (!userStillPresent) {
      for (const peer of room.values()) {
        sendWsJson(peer.ws, {
          type: 'presence:left',
          uid: client.uid,
        });
      }
    }

    if (room.size === 0) {
      rooms.delete(client.roomKey);
    }
  };

  wss.on('connection', (ws) => {
    const connId = crypto.randomUUID();
    let authedClient: CollabClientState | null = null;
    let alive = true;

    const authTimeout = setTimeout(() => {
      if (!authedClient && ws.readyState === WebSocket.OPEN) {
        sendWsJson(ws, { type: 'error', message: 'Authentication timeout.' });
        ws.close(4001, 'Auth timeout');
      }
    }, 6000);

    ws.on('pong', () => {
      alive = true;
      if (authedClient) {
        authedClient.isAlive = true;
      }
    });

    ws.on('message', async (rawData) => {
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        const msg = JSON.parse(text) as Record<string, unknown>;
        const msgType = msg?.type;

        if (msgType === 'auth') {
          const token = typeof msg.token === 'string' ? msg.token.trim() : '';
          const roomType = msg.roomType === 'team' || msg.roomType === 'session' ? msg.roomType : null;
          const roomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
          const activeTool =
            typeof msg.activeTool === 'string' && ALLOWED_TOOLS.has(msg.activeTool)
              ? msg.activeTool
              : 'dashboard';

          if (!token || !roomType || !roomId) {
            sendWsJson(ws, { type: 'error', message: 'Missing authentication or room details.' });
            ws.close(4002, 'Invalid auth payload');
            return;
          }

          const decoded = await verifyFirebaseToken(token);
          const dbUser = await getOrCreateUser({
            uid: decoded.uid,
            email: decoded.email ?? 'designer@formwork.local',
            displayName: (decoded.name as string | undefined) ?? null,
            avatarUrl: (decoded.picture as string | undefined) ?? null,
          });

          const access = await authorizeRoomAccess(dbUser.uid, roomType, roomId);
          if (!access.authorized) {
            sendWsJson(ws, {
              type: 'error',
              message: 'Access denied: join this team or shared session first.',
            });
            ws.close(4003, 'Forbidden');
            return;
          }

          clearTimeout(authTimeout);

          // If socket was previously in another room, remove cleanly
          if (authedClient) {
            removeClientFromRoom(authedClient);
          }

          const clientState: CollabClientState = {
            connId,
            ws,
            isAlive: alive,
            roomKey: access.roomKey,
            uid: dbUser.uid,
            displayName: dbUser.displayName,
            email: dbUser.email,
            avatarUrl: dbUser.avatarUrl,
            cursorColor: dbUser.cursorColor,
            xPct: 0.5,
            yPx: 120,
            activeTool,
            visible: false,
            updatedAt: Date.now(),
          };
          authedClient = clientState;

          let room = rooms.get(access.roomKey);
          if (!room) {
            room = new Map();
            rooms.set(access.roomKey, room);
          }
          room.set(connId, clientState);

          // Gather unique peer states (excluding self UID) for initial sync
          const peerMap = new Map<string, Omit<CollabClientState, 'connId' | 'ws' | 'isAlive' | 'roomKey'>>();
          for (const peer of room.values()) {
            if (peer.uid === clientState.uid) continue;
            peerMap.set(peer.uid, {
              uid: peer.uid,
              displayName: peer.displayName,
              email: peer.email,
              avatarUrl: peer.avatarUrl,
              cursorColor: peer.cursorColor,
              xPct: peer.xPct,
              yPx: peer.yPx,
              activeTool: peer.activeTool,
              visible: peer.visible,
              updatedAt: peer.updatedAt,
            });
          }

          sendWsJson(ws, {
            type: 'room:joined',
            roomKey: access.roomKey,
            roomLabel: access.roomLabel,
            selfUid: clientState.uid,
            members: Array.from(peerMap.values()),
          });

          // Broadcast join presence to all other peers in the room
          for (const peer of room.values()) {
            if (peer.uid === clientState.uid) continue;
            sendWsJson(peer.ws, {
              type: 'presence:joined',
              member: {
                uid: clientState.uid,
                displayName: clientState.displayName,
                email: clientState.email,
                avatarUrl: clientState.avatarUrl,
                cursorColor: clientState.cursorColor,
                xPct: clientState.xPct,
                yPx: clientState.yPx,
                activeTool: clientState.activeTool,
                visible: clientState.visible,
                updatedAt: clientState.updatedAt,
              },
            });
          }
          return;
        }

        if (!authedClient) {
          sendWsJson(ws, { type: 'error', message: 'Authenticate before sending cursor events.' });
          return;
        }

        const room = rooms.get(authedClient.roomKey);
        if (!room) return;

        if (msgType === 'cursor:move') {
          const rawX = Number(msg.xPct);
          const rawY = Number(msg.yPx);
          if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return;

          const xPct = Math.min(1, Math.max(0, Number(rawX.toFixed(4))));
          const yPx = Math.min(20000, Math.max(-200, Math.round(rawY)));
          const tool =
            typeof msg.activeTool === 'string' && ALLOWED_TOOLS.has(msg.activeTool)
              ? msg.activeTool
              : authedClient.activeTool;

          authedClient.xPct = xPct;
          authedClient.yPx = yPx;
          authedClient.activeTool = tool;
          authedClient.visible = true;
          authedClient.updatedAt = Date.now();

          for (const peer of room.values()) {
            if (peer.uid === authedClient.uid) continue;
            sendWsJson(peer.ws, {
              type: 'cursor:updated',
              uid: authedClient.uid,
              displayName: authedClient.displayName,
              email: authedClient.email,
              avatarUrl: authedClient.avatarUrl,
              cursorColor: authedClient.cursorColor,
              xPct: authedClient.xPct,
              yPx: authedClient.yPx,
              activeTool: authedClient.activeTool,
              visible: true,
              updatedAt: authedClient.updatedAt,
            });
          }
          return;
        }

        if (msgType === 'tool:change') {
          const tool =
            typeof msg.activeTool === 'string' && ALLOWED_TOOLS.has(msg.activeTool)
              ? msg.activeTool
              : authedClient.activeTool;
          authedClient.activeTool = tool;
          authedClient.updatedAt = Date.now();

          for (const peer of room.values()) {
            if (peer.uid === authedClient.uid) continue;
            sendWsJson(peer.ws, {
              type: 'cursor:updated',
              uid: authedClient.uid,
              displayName: authedClient.displayName,
              email: authedClient.email,
              avatarUrl: authedClient.avatarUrl,
              cursorColor: authedClient.cursorColor,
              xPct: authedClient.xPct,
              yPx: authedClient.yPx,
              activeTool: authedClient.activeTool,
              visible: authedClient.visible,
              updatedAt: authedClient.updatedAt,
            });
          }
          return;
        }

        if (msgType === 'cursor:leave') {
          authedClient.visible = false;
          authedClient.updatedAt = Date.now();

          for (const peer of room.values()) {
            if (peer.uid === authedClient.uid) continue;
            sendWsJson(peer.ws, {
              type: 'cursor:updated',
              uid: authedClient.uid,
              displayName: authedClient.displayName,
              email: authedClient.email,
              avatarUrl: authedClient.avatarUrl,
              cursorColor: authedClient.cursorColor,
              xPct: authedClient.xPct,
              yPx: authedClient.yPx,
              activeTool: authedClient.activeTool,
              visible: false,
              updatedAt: authedClient.updatedAt,
            });
          }
        }
      } catch (err) {
        console.error('WebSocket message error:', err);
        sendWsJson(ws, { type: 'error', message: 'Invalid collaboration message.' });
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      removeClientFromRoom(authedClient);
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const room of rooms.values()) {
      for (const client of room.values()) {
        if (!client.isAlive) {
          client.ws.terminate();
          removeClientFromRoom(client);
          continue;
        }
        client.isAlive = false;
        client.ws.ping();
      }
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Formwork server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
