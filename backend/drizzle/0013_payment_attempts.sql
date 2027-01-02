CREATE TABLE IF NOT EXISTS payment_attempts (
 applicant TEXT PRIMARY KEY,
 oldest REAL NOT NULL, second REAL NOT NULL, third REAL NOT NULL,
 fourth REAL NOT NULL, newest REAL NOT NULL
) STRICT;
