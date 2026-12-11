-- 0004 · Versiones del juego (terror, clásica, dibujos animados, global).
-- Cada pack pertenece a una versión; cada partida, sala y reto diario también.
-- Todo lo anterior es de terror (valor por defecto).

ALTER TABLE packs ADD COLUMN IF NOT EXISTS edition TEXT NOT NULL DEFAULT 'terror';
ALTER TABLE runs ADD COLUMN IF NOT EXISTS edition TEXT NOT NULL DEFAULT 'terror';
ALTER TABLE mp_rooms ADD COLUMN IF NOT EXISTS edition TEXT NOT NULL DEFAULT 'terror';

-- Un reto diario por versión y fecha.
ALTER TABLE daily_schedule ADD COLUMN IF NOT EXISTS edition TEXT NOT NULL DEFAULT 'terror';
ALTER TABLE daily_schedule DROP CONSTRAINT IF EXISTS daily_schedule_pkey;
ALTER TABLE daily_schedule ADD PRIMARY KEY (edition, date);

-- Una partida diaria clasificatoria por jugador, fecha y versión.
DROP INDEX IF EXISTS runs_one_daily;
CREATE UNIQUE INDEX IF NOT EXISTS runs_one_daily ON runs(player_id, edition, date) WHERE mode = 'daily' AND ranked = 1;
DROP INDEX IF EXISTS runs_board;
CREATE INDEX IF NOT EXISTS runs_board ON runs(mode, edition, date, finished, score);
