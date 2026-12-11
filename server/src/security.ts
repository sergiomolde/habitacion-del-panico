import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { config } from './config.js';
import { db } from './db.js';

// ── Tokens firmados (HMAC) ───────────────────────────────────
function sign(payload: string): string {
  return crypto.createHmac('sha256', config.secret).update(payload).digest('base64url');
}

export function issuePlayerToken(playerId: string): string {
  return `${playerId}.${sign('player:' + playerId)}`;
}

export function verifyPlayerToken(token: string | undefined): string | null {
  if (!token || typeof token !== 'string') return null;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const id = token.slice(0, dot);
  const mac = token.slice(dot + 1);
  const expected = sign('player:' + id);
  if (mac.length !== expected.length) return null;
  return crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected)) ? id : null;
}

export function issueAdminToken(): string {
  const exp = Date.now() + 12 * 3600_000;
  return `${exp}.${sign('admin:' + exp)}`;
}

export function verifyAdminToken(token: string | undefined): boolean {
  if (!token || !config.adminPassword) return false;
  const [expStr, mac] = token.split('.');
  const exp = Number(expStr);
  if (!exp || exp < Date.now() || !mac) return false;
  const expected = sign('admin:' + exp);
  return mac.length === expected.length && crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected));
}

export function checkAdminPassword(given: string): boolean {
  if (!config.adminPassword) return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(config.adminPassword).digest();
  return crypto.timingSafeEqual(a, b);
}

export function hashIp(ip: string): string {
  return crypto.createHmac('sha256', config.secret).update('ip:' + ip).digest('hex').slice(0, 16);
}

// ── Limitador de peticiones (cubeta de fichas en Postgres) ──
// Compartido por todas las instancias de las funciones: una única sentencia atómica.
/** Devuelve true si se permite la acción. `perMinute` fichas por minuto, ráfaga = burst. */
export async function allow(key: string, perMinute: number, burst = perMinute): Promise<boolean> {
  const now = Date.now();
  const row = await db.one(
    `INSERT INTO rate_limits AS r (key, tokens, updated) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET
       tokens = LEAST(?::float8, r.tokens + (?::bigint - r.updated) / 60000.0 * ?::float8) - 1,
       updated = excluded.updated
     WHERE LEAST(?::float8, r.tokens + (?::bigint - r.updated) / 60000.0 * ?::float8) >= 1
     RETURNING 1 AS ok`,
    key.slice(0, 200),
    burst - 1,
    now,
    burst,
    now,
    perMinute,
    burst,
    now,
    perMinute,
  );
  return !!row;
}

export function clientIp(req: Request): string {
  if (config.serverless) {
    const nf = req.header('x-nf-client-connection-ip');
    if (nf) return nf;
  }
  return (config.trustProxy ? req.ip : req.socket.remoteAddress) ?? 'unknown';
}

export function rateLimit(name: string, perMinute: number, burst?: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Por jugador si trae un token válido (comprobar la firma no toca la base de datos); si no, por IP.
    // Así un grupo que juega en la misma red (misma IP) no agota un cupo compartido.
    const who = (req as AuthedRequest).playerId ?? verifyPlayerToken(req.header('x-player-token')) ?? hashIp(clientIp(req));
    if (!(await allow(`${name}:${who}`, perMinute, burst))) {
      res.status(429).json({ error: 'Demasiadas peticiones. Respira hondo: algo te observa.' });
      return;
    }
    next();
  };
}

// ── Middleware de jugador ────────────────────────────────────
export interface AuthedRequest extends Request {
  playerId?: string;
}

export async function requirePlayer(req: AuthedRequest, res: Response, next: NextFunction) {
  const id = verifyPlayerToken(req.header('x-player-token'));
  if (!id) {
    res.status(401).json({ error: 'Identidad no válida' });
    return;
  }
  // Actualiza last_seen y comprueba el veto en una sola consulta.
  const p = await db.one<{ banned: number }>('UPDATE players SET last_seen = ? WHERE id = ? RETURNING banned', Date.now(), id);
  if (!p) {
    res.status(401).json({ error: 'Jugador desconocido' });
    return;
  }
  if (p.banned) {
    res.status(403).json({ error: 'Tu acceso a la habitación ha sido revocado.' });
    return;
  }
  req.playerId = id;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!config.adminPassword) {
    res.status(503).json({ error: 'Panel desactivado: define ADMIN_PASSWORD en el servidor.' });
    return;
  }
  if (!verifyAdminToken(req.header('x-admin-token'))) {
    res.status(401).json({ error: 'Sesión de administración no válida' });
    return;
  }
  next();
}

// ── Nombres ──────────────────────────────────────────────────
export function sanitizeName(raw: unknown): string {
  const s = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  return s || 'Anónimo';
}
