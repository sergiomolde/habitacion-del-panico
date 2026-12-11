import { describe, expect, it } from 'vitest';
import { db, reseed, toPg } from '../src/db.js';
import { PACKS, SEED_QUESTIONS } from '../src/data/questions.js';
import { allow } from '../src/security.js';

describe('base de datos', () => {
  it('se inicializa con TODAS las preguntas y packs de la semilla', async () => {
    const q = await db.one<{ n: number }>('SELECT COUNT(*) AS n FROM questions');
    const p = await db.one<{ n: number }>('SELECT COUNT(*) AS n FROM packs');
    expect(SEED_QUESTIONS.length).toBeGreaterThanOrEqual(100);
    expect(q!.n).toBe(SEED_QUESTIONS.length);
    expect(p!.n).toBe(PACKS.length);
    // Toda pregunta pertenece a un pack existente
    const orphan = await db.one<{ n: number }>('SELECT COUNT(*) AS n FROM questions q LEFT JOIN packs p ON p.id = q.pack WHERE p.id IS NULL');
    expect(orphan!.n).toBe(0);
  });

  it('al arrancar añade las preguntas de la semilla que falten sin pisar las existentes', async () => {
    const [a, b] = SEED_QUESTIONS;
    await db.run('DELETE FROM questions WHERE id = ?', a!.id);
    await db.run('UPDATE questions SET text = ? WHERE id = ?', 'editada', b!.id);
    await reseed();
    expect((await db.one<{ text: string }>('SELECT text FROM questions WHERE id = ?', a!.id))!.text).toBe(a!.text);
    expect((await db.one<{ text: string }>('SELECT text FROM questions WHERE id = ?', b!.id))!.text).toBe('editada');
    await db.run('UPDATE questions SET text = ? WHERE id = ?', b!.text, b!.id);
  });

  it('traduce los marcadores «?» sin tocar los literales', () => {
    expect(toPg("SELECT ? , '¿qué?' , ?")).toBe("SELECT $1 , '¿qué?' , $2");
  });

  it('el limitador compartido corta al agotar la ráfaga', async () => {
    const key = `test-${Date.now()}`;
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await allow(key, 1, 3));
    expect(results).toEqual([true, true, true, false, false]);
  });
});
