CREATE TABLE home_media(
 id TEXT PRIMARY KEY NOT NULL,
 listing TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
 author TEXT NOT NULL,
 mime TEXT NOT NULL CHECK(mime IN ('image/jpeg','video/mp4','video/webm')),
 caption TEXT NOT NULL,
 approved INTEGER NOT NULL CHECK(approved IN (0,1)),
 version INTEGER NOT NULL DEFAULT 1,
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX home_gallery ON home_media(listing,approved);
--> statement-breakpoint
CREATE TABLE media_likes(
 media TEXT NOT NULL REFERENCES home_media(id) ON DELETE CASCADE,
 actor TEXT NOT NULL,
 PRIMARY KEY(media,actor)
);
--> statement-breakpoint
ALTER TABLE listings ADD COLUMN cover_media TEXT;
