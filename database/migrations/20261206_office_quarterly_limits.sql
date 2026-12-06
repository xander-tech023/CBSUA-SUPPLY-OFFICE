ALTER TABLE office_item_request_quotas
  ADD COLUMN q1_limit INT UNSIGNED NULL DEFAULT NULL,
  ADD COLUMN q2_limit INT UNSIGNED NULL DEFAULT NULL,
  ADD COLUMN q3_limit INT UNSIGNED NULL DEFAULT NULL,
  ADD COLUMN q4_limit INT UNSIGNED NULL DEFAULT NULL;

UPDATE office_item_request_quotas
   SET q1_limit = FLOOR(annual_limit / 4) + (1 <= MOD(annual_limit, 4)),
       q2_limit = FLOOR(annual_limit / 4) + (2 <= MOD(annual_limit, 4)),
       q3_limit = FLOOR(annual_limit / 4) + (3 <= MOD(annual_limit, 4)),
       q4_limit = FLOOR(annual_limit / 4) + (4 <= MOD(annual_limit, 4));

ALTER TABLE office_item_request_quotas
  MODIFY COLUMN q1_limit INT UNSIGNED NOT NULL,
  MODIFY COLUMN q2_limit INT UNSIGNED NOT NULL,
  MODIFY COLUMN q3_limit INT UNSIGNED NOT NULL,
  MODIFY COLUMN q4_limit INT UNSIGNED NOT NULL;
