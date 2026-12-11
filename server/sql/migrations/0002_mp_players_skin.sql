-- 0002 · Aspecto (skin) de cada jugador en las salas multijugador.
-- Aditiva y con valor por defecto: el código anterior sigue funcionando mientras se despliega el nuevo.
ALTER TABLE mp_players ADD COLUMN IF NOT EXISTS skin TEXT NOT NULL DEFAULT 'clasico';
