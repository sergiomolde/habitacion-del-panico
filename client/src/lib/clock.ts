// Reloj sincronizado con el servidor: el temporizador se calcula contra el
// plazo que fija el servidor, así que cambiar la hora del dispositivo no sirve de nada.
let offset = 0;

export function syncClock(serverNow: number, sentAt: number, receivedAt: number) {
  const rtt = receivedAt - sentAt;
  offset = serverNow + rtt / 2 - receivedAt;
}

export function serverNow(): number {
  return Date.now() + offset;
}

export function msUntilMidnightMadrid(): number {
  const now = new Date(serverNow());
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const elapsed = (get('hour') % 24) * 3600 + get('minute') * 60 + get('second');
  return Math.max(0, (86400 - elapsed) * 1000);
}

export function fmtCountdown(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return [h, m, ss].map((n) => String(n).padStart(2, '0')).join(':');
}
