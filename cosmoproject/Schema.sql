CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,          
  created TEXT DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE activity (
  user_id INTEGER NOT NULL,
  item TEXT NOT NULL,
  count INTEGER DEFAULT 0,
  UNIQUE (user_id, item)
);


CREATE TABLE chat_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  question TEXT,
  answer TEXT,
  created TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE planets (
  name TEXT PRIMARY KEY,
  temp TEXT,
  rings INTEGER,                       
  fact TEXT
);

CREATE TABLE constellations (
  name TEXT PRIMARY KEY,
  info TEXT
);

INSERT INTO planets VALUES ('Mercury', '-180 to 430 C', 0, 'A year on Mercury lasts only 88 Earth days.');
INSERT INTO planets VALUES ('Venus', '465 C', 0, 'Venus spins backwards compared to most planets.');
INSERT INTO planets VALUES ('Earth', '15 C average', 0, 'Earth is the only known planet with life.');
INSERT INTO planets VALUES ('Mars', '-63 C average', 0, 'Mars has the tallest volcano in the solar system, Olympus Mons.');
INSERT INTO planets VALUES ('Jupiter', '-110 C', 1, 'The Great Red Spot is a storm bigger than Earth.');
INSERT INTO planets VALUES ('Saturn', '-140 C', 1, 'Saturn is light enough to float on water.');
INSERT INTO planets VALUES ('Uranus', '-195 C', 1, 'Uranus rotates on its side.');
INSERT INTO planets VALUES ('Neptune', '-200 C', 1, 'Neptune has the fastest winds in the solar system.');

INSERT INTO constellations VALUES ('Orion', 'The Hunter, with three stars in his belt.');
INSERT INTO constellations VALUES ('Ursa Major', 'Contains the Big Dipper, which points to the North Star.');
INSERT INTO constellations VALUES ('Scorpius', 'A curved tail and the red star Antares.');
INSERT INTO constellations VALUES ('Cassiopeia', 'A W-shaped group of five bright stars.');
INSERT INTO constellations VALUES ('Cygnus', 'The Swan, also called the Northern Cross.');
INSERT INTO constellations VALUES ('Leo', 'The Lion, with a backwards question mark shape.');
INSERT INTO constellations VALUES ('Crux', 'The Southern Cross, seen from the southern hemisphere.');