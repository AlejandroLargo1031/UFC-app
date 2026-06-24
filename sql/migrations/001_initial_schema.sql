-- Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Peleadores
CREATE TABLE IF NOT EXISTS peleadores (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL,
  apodo VARCHAR(255),
  categoria VARCHAR(100),
  ganadas INT DEFAULT 0,
  perdidas INT DEFAULT 0,
  empates INT DEFAULT 0,
  altura VARCHAR(20),
  alcance VARCHAR(20),
  estilo VARCHAR(50),
  ufc_stats_id VARCHAR(50),
  profile_url TEXT,
  imagen_url TEXT,
  instagram TEXT,
  twitter TEXT,
  facebook TEXT,
  ufc_slug VARCHAR(100),
  ufc_athlete_url TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS peleadores_ufc_stats_id_idx
  ON peleadores (ufc_stats_id)
  WHERE ufc_stats_id IS NOT NULL;

-- Eventos
CREATE TABLE IF NOT EXISTS eventos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL,
  fecha DATE,
  lugar VARCHAR(255),
  ufc_stats_id VARCHAR(50),
  event_url TEXT,
  estado VARCHAR(20) DEFAULT 'completado',
  youtube_video_id VARCHAR(20)
);

CREATE UNIQUE INDEX IF NOT EXISTS eventos_ufc_stats_id_idx
  ON eventos (ufc_stats_id)
  WHERE ufc_stats_id IS NOT NULL;

-- Peleas
CREATE TABLE IF NOT EXISTS peleas (
  id SERIAL PRIMARY KEY,
  evento_id INT NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  peleador1_id INT NOT NULL REFERENCES peleadores(id),
  peleador2_id INT NOT NULL REFERENCES peleadores(id),
  ganador_id INT REFERENCES peleadores(id),
  metodo VARCHAR(100),
  ufc_stats_id VARCHAR(50),
  fight_url TEXT,
  youtube_video_id VARCHAR(20)
);

CREATE UNIQUE INDEX IF NOT EXISTS peleas_ufc_stats_id_idx
  ON peleas (ufc_stats_id)
  WHERE ufc_stats_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS peleas_evento_id_idx ON peleas (evento_id);
