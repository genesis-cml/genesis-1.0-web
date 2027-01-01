-- A display name never grants access, including for the configured owner.
CREATE TABLE IF NOT EXISTS v1_member_names (
 email TEXT PRIMARY KEY COLLATE NOCASE,
 name TEXT NOT NULL
);
