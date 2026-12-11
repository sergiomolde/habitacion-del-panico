import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_SKIN, RARITY_BY_ID, SKINS, rankFor, type CharacterId, type RunAnswerSummary } from '@hdp/shared';
import { Character } from '../components/Character';
import { skinArt } from '../components/skins';
import { getProfile } from './profile';
import { CHARACTERS } from './dialogue';

import { emojiRow } from './emoji';
export { emojiRow };

export interface ShareData {
  title: string; // «DESAFÍO DIARIO #129», «NOCHE SIN FIN»…
  character: CharacterId;
  /** Aspecto con el que se jugó (por defecto, el equipado). */
  skin?: string;
  score: number;
  answers: RunAnswerSummary[];
  showRank: boolean;
  footer: string; // «7 habitaciones exploradas»
}

/** Aspecto, nombre visible y color de acento con los que se presenta al personaje. */
function presentation(d: ShareData) {
  const skin = d.skin ?? getProfile().skins?.[d.character] ?? DEFAULT_SKIN;
  const info = SKINS.find((s) => s.character === d.character && s.id === skin);
  const custom = !!info && skin !== DEFAULT_SKIN;
  return {
    skin,
    label: custom ? `${CHARACTERS[d.character].name} · ${info!.name.toUpperCase()}` : CHARACTERS[d.character].name,
    accent: skinArt(d.character, skin)?.accent ?? CHARACTERS[d.character].accent,
  };
}

export function shareText(d: ShareData): string {
  const lines = [
    'HABITACIÓN DEL PÁNICO',
    d.title,
    `Personaje: ${presentation(d).label}`,
    `Puntuación: ${d.score} puntos`,
  ];
  if (d.showRank) lines.push(`Rango: ${rankFor(d.score).name.toUpperCase()}`);
  lines.push(d.footer, emojiRow(d.answers), location.origin);
  return lines.join('\n');
}

function loadSvg(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

export async function renderShareCard(d: ShareData): Promise<Blob> {
  await document.fonts.ready;
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const look = presentation(d);

  // Fondo: negro profundo con viñeta y halo rojo
  g.fillStyle = '#0b0a0a';
  g.fillRect(0, 0, W, H);
  const halo = g.createRadialGradient(W / 2, 560, 40, W / 2, 560, 640);
  halo.addColorStop(0, 'rgba(142,27,27,0.45)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, W, H);
  // Resplandor del color del aspecto detrás del personaje
  const glow = g.createRadialGradient(W / 2, 680, 20, W / 2, 680, 300);
  glow.addColorStop(0, look.accent);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = 0.28;
  g.fillStyle = glow;
  g.fillRect(0, 380, W, 600);
  g.globalAlpha = 1;
  // Ruido
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  // Líneas de escaneo
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);

  // Marco
  g.strokeStyle = '#ece6d9';
  g.lineWidth = 4;
  g.strokeRect(40, 40, W - 80, H - 80);

  g.textAlign = 'center';
  g.fillStyle = '#ece6d9';
  g.font = '92px Anton, Impact, sans-serif';
  g.fillText('HABITACIÓN', W / 2, 170);
  g.fillStyle = '#c8312f';
  g.font = '40px "Special Elite", monospace';
  g.fillText('— DEL —', W / 2, 225);
  g.fillStyle = '#ece6d9';
  g.font = '120px Anton, Impact, sans-serif';
  g.fillText('PÁNICO', W / 2, 340);

  g.font = '44px VT323, monospace';
  g.fillStyle = '#d9c9a3';
  g.fillText(`▶ ${d.title}`, W / 2, 410);

  // Personaje
  const svg = renderToStaticMarkup(createElement(Character, { id: d.character, skin: look.skin, expression: d.score >= 300 ? 'celebrando' : 'feliz', size: 300, animate: false }));
  try {
    const img = await loadSvg(svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));
    g.drawImage(img, W / 2 - 150, 440, 300, 427);
  } catch {
    /* sin personaje si el navegador no puede rasterizar el SVG */
  }
  g.font = `${look.label.length > 24 ? 32 : 40}px Anton, Impact, sans-serif`;
  g.fillStyle = look.accent;
  g.fillText(look.label, W / 2, 905, W - 160);

  g.fillStyle = '#ece6d9';
  g.font = '150px Anton, Impact, sans-serif';
  g.fillText(String(d.score), W / 2, 1060);
  g.font = '36px "Special Elite", monospace';
  g.fillText('PUNTOS', W / 2, 1105);

  if (d.showRank) {
    const r = rankFor(d.score);
    g.font = '52px Anton, Impact, sans-serif';
    g.fillStyle = r.color;
    g.fillText(r.name.toUpperCase(), W / 2, 1175);
  }

  // Fila de rarezas
  const n = d.answers.length;
  const size = Math.min(64, (W - 200) / Math.max(1, n) - 10);
  const startX = W / 2 - (n * (size + 10) - 10) / 2;
  d.answers.forEach((a, i) => {
    const x = startX + i * (size + 10);
    g.fillStyle = a.verdict.isValid ? RARITY_BY_ID[a.verdict.rarity].color : '#2a2726';
    g.fillRect(x, 1205, size, size);
    if (!a.verdict.isValid) {
      g.strokeStyle = '#8e1b1b';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x + 12, 1217);
      g.lineTo(x + size - 12, 1205 + size - 12);
      g.moveTo(x + size - 12, 1217);
      g.lineTo(x + 12, 1205 + size - 12);
      g.stroke();
    }
  });
  g.fillStyle = '#8a8580';
  g.font = '30px VT323, monospace';
  g.fillText(d.footer.toUpperCase(), W / 2, 1300);

  return new Promise((resolve) => c.toBlob((b) => resolve(b!), 'image/png'));
}

export async function shareResult(d: ShareData): Promise<'shared' | 'copied' | 'downloaded'> {
  const text = shareText(d);
  const blob = await renderShareCard(d);
  const file = new File([blob], 'habitacion-del-panico.png', { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData | { files: File[] }) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ text, files: [file] });
      return 'shared';
    } catch {
      /* cancelado: seguimos con el plan B */
    }
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* sin permiso de portapapeles */
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'habitacion-del-panico.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}
