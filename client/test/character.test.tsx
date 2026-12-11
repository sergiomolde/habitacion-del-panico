import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS, EDITION_IDS, SKINS, skinsFor, type Expression } from '@hdp/shared';
import { Character } from '../src/components/Character';
import { SKIN_ART } from '../src/components/skins';

const EXPRESSIONS: Expression[] = ['normal', 'feliz', 'triste', 'asustado', 'sorprendido', 'pensativo', 'celebrando'];

describe('personajes y aspectos', () => {
  it('cada personaje tiene su clásico y al menos dos aspectos con ilustración', () => {
    for (const c of CHARACTER_IDS) {
      const ids = skinsFor(c).map((s) => s.id);
      expect(ids[0]).toBe('clasico');
      expect(ids.length).toBeGreaterThanOrEqual(3);
      for (const id of ids.slice(1)) expect(SKIN_ART[`${c}:${id}`], `${c}:${id}`).toBeDefined();
    }
  });

  it('cada personaje tiene un aspecto de la colección de cada versión', () => {
    for (const c of CHARACTER_IDS) for (const e of EDITION_IDS) expect(skinsFor(c).filter((s) => s.edition === e), `${c}/${e}`).toHaveLength(1);
  });

  // La tarjeta para compartir rasteriza el SVG con renderToStaticMarkup:
  // si un aspecto (o un hook) no funciona fuera del árbol de React, compartir se rompe.
  it.each(SKINS.map((s) => [s.character, s.id] as const))('%s · %s se dibuja de forma estática en todas las expresiones', (c, skin) => {
    for (const e of EXPRESSIONS) {
      const svg = renderToStaticMarkup(createElement(Character, { id: c, skin, expression: e, size: 100, animate: false }));
      expect(svg).toMatch(/^<svg[^>]*viewBox/);
      expect(svg).toContain(`skin-${skin}`);
      expect(svg).not.toMatch(/NaN|undefined/);
    }
  });

  it('sin aspecto explícito usa el equipado (clásico por defecto)', () => {
    const svg = renderToStaticMarkup(createElement(Character, { id: 'sergio', size: 100 }));
    expect(svg).toContain('skin-clasico');
  });
});
