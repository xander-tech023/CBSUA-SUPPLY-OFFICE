-- Run after database/schema.sql. Archive and alert tables are created here
-- because they are required by the events but are not part of schema.sql.
USE cbsua_supply_office;

CREATE TABLE IF NOT EXISTS archived_requests LIKE stock_requests;
CREATE TABLE IF NOT EXISTS archived_request_status_history LIKE request_status_history;

CREATE TABLE IF NOT EXISTS archived_request_metadata (
  request_id BIGINT UNSIGNED NOT NULL,
  archived_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  archive_reason VARCHAR(100) NOT NULL,
  PRIMARY KEY (request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stock_alerts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_id BIGINT UNSIGNED NOT NULL,
  quantity_on_hand DECIMAL(12,2) NOT NULL,
  minimum_quantity DECIMAL(12,2) NOT NULL,
  alert_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_stock_alerts_item_date (item_id, alert_date),
  KEY idx_stock_alerts_date (alert_date),
  CONSTRAINT fk_stock_alerts_item
    FOREIGN KEY (item_id) REFERENCES inventory_items (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET GLOBAL event_scheduler = ON;

DROP EVENT IF EXISTS evt_archive_old_pending_requests;
DROP EVENT IF EXISTS evt_stock_low_level_alert;

DELIMITER //

CREATE EVENT evt_archive_old_pending_requests
ON SCHEDULE EVERY 1 DAY
  STARTS '2026-12-10 00:00:00'
ON COMPLETION PRESERVE
ENABLE
DO
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  INSERT INTO archived_requests
  SELECT r.*
    FROM stock_requests AS r
    LEFT JOIN archived_requests AS a ON a.id = r.id
   WHERE r.status = 'Pending'
     AND r.request_date < CURRENT_DATE() - INTERVAL 90 DAY
     AND a.id IS NULL;

  INSERT INTO archived_request_metadata (request_id, archive_reason)
  SELECT r.id, 'Pending request older than 90 days'
    FROM stock_requests AS r
   WHERE r.status = 'Pending'
     AND r.request_date < CURRENT_DATE() - INTERVAL 90 DAY
  ON DUPLICATE KEY UPDATE
    archive_reason = 'Pending request older than 90 days';

  INSERT INTO archived_request_status_history
  SELECT h.*
    FROM request_status_history AS h
    JOIN stock_requests AS r ON r.id = h.request_id
    LEFT JOIN archived_request_status_history AS a ON a.id = h.id
   WHERE r.status = 'Pending'
     AND r.request_date < CURRENT_DATE() - INTERVAL 90 DAY
     AND a.id IS NULL;

  DELETE FROM stock_requests
   WHERE status = 'Pending'
     AND request_date < CURRENT_DATE() - INTERVAL 90 DAY;

  COMMIT;
END//

CREATE EVENT evt_stock_low_level_alert
ON SCHEDULE EVERY 1 DAY
  STARTS '2026-12-10 08:00:00'
ON COMPLETION PRESERVE
ENABLE
DO
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  DELETE FROM stock_alerts
   WHERE alert_date = CURRENT_DATE();

  INSERT INTO stock_alerts
    (item_id, quantity_on_hand, minimum_quantity, alert_date)
  SELECT id, quantity_on_hand, minimum_quantity, CURRENT_DATE()
    FROM inventory_items
   WHERE is_active = 1
     AND minimum_quantity > 0
     AND quantity_on_hand <= minimum_quantity;

  COMMIT;
END//

DELIMITER ;
