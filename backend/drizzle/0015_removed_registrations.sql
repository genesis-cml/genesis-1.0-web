-- The audit decision identifies the encrypted record independently of the deleted application.
CREATE TABLE v1_removed_registrations (
 sequence INTEGER PRIMARY KEY,
 id TEXT NOT NULL UNIQUE,
 payload TEXT NOT NULL
) STRICT;
