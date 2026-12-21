CREATE TABLE arei_profiles (
 actor TEXT PRIMARY KEY NOT NULL,
 nickname TEXT NOT NULL CHECK(length(nickname) BETWEEN 2 AND 40),
 interest TEXT NOT NULL CHECK(interest IN ('Buy','Research','Sell')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
