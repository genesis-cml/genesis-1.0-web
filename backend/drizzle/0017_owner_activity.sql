-- Keep the last 30 committed desk actions, including ties within one millisecond.
DELETE FROM v1_audit WHERE rowid IN
 (SELECT rowid FROM v1_audit ORDER BY rowid DESC LIMIT -1 OFFSET 30);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS v1_audit_keep_30 AFTER INSERT ON v1_audit
BEGIN
 DELETE FROM v1_audit WHERE rowid IN
  (SELECT rowid FROM v1_audit ORDER BY rowid DESC LIMIT -1 OFFSET 30);
END;
