CREATE TABLE IF NOT EXISTS galerias (
  id_profesional INT PRIMARY KEY,
  ficha VARCHAR(64) UNIQUE,
  fotos JSON NOT NULL,
  version INT NOT NULL DEFAULT 1,
  FOREIGN KEY (id_profesional) REFERENCES profesionales(id) ON DELETE CASCADE
);
