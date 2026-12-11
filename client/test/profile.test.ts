import { describe, expect, it } from 'vitest';
import { defaultProfile, migrateProfile, type Profile } from '../src/lib/profile';

describe('perfil local', () => {
  it('un perfil de una versión anterior recibe los ajustes nuevos sin perder los suyos', () => {
    const old = { onboarded: true, name: 'Antiguo', settings: { sound: false, music: true, vhs: 2, reducedMotion: true, highContrast: true } };
    const p = migrateProfile(old as unknown as Partial<Profile>);
    expect(p.name).toBe('Antiguo');
    expect(p.settings).toMatchObject({ sound: false, music: true, vhs: 2, reducedMotion: true, highContrast: true });
    // Campos que no existían: valores por defecto, nunca undefined
    expect(p.settings.textSize).toBe(100);
    expect(p.settings.sfxVolume).toBe(80);
    expect(p.settings.ambienceVolume).toBe(60);
    expect(p.settings.musicVolume).toBe(50);
    expect(p.skins).toEqual({});
    expect(p.stats.gamesPlayed).toBe(0);
  });

  it('sin perfil guardado devuelve el perfil por defecto', () => {
    expect(migrateProfile(null)).toMatchObject({ ...defaultProfile(), createdAt: expect.any(Number) });
  });
});
