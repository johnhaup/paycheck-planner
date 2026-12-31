-- The sync triggers refuse a hard delete: tombstone the sample budget instead
UPDATE assignments SET deleted_at = 1; UPDATE paycheck_overrides SET deleted_at = 1;
UPDATE expenses SET deleted_at = 1; UPDATE income_sources SET deleted_at = 1;
INSERT OR REPLACE INTO income_sources (id, name, pay_amount, pay_frequency, first_pay_date, created_at, updated_at)
  VALUES ('job', 'Job', 2000, 'biweekly', '2026-12-18', 1, 1);
INSERT OR REPLACE INTO expenses (id, kind, payee, amount, is_recurring, income_source_id, goal, flex, created_at, updated_at) VALUES
  ('rent', NULL, 'Rent', 1100, 1, 'job', NULL, NULL, 1, 1),
  ('power', NULL, 'Power', 400, 1, 'job', NULL, NULL, 2, 2),
  ('save', 'set-aside', 'Savings', 500, 1, 'job', 3000, 'shrink', 3, 3);
