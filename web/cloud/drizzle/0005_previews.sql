CREATE TABLE plan_previews (
 account TEXT PRIMARY KEY NOT NULL,
 ticket TEXT NOT NULL UNIQUE,
 requested TEXT NOT NULL CHECK(requested IN ('Advanced','Pro')),
 state TEXT NOT NULL CHECK(state IN ('Pending','Approved','Declined','Cancelled')),
 submitted TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 expires TEXT
);
