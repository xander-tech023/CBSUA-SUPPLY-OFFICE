-- Run after database/schema.sql and database/procedures.sql.
-- The approval trigger uses get_unreserved_stock from procedures.sql.
USE cbsua_supply_office;

DELIMITER //

DROP TRIGGER IF EXISTS trg_prevent_over_approval//
CREATE TRIGGER trg_prevent_over_approval
BEFORE UPDATE ON stock_requests
FOR EACH ROW
BEGIN
  DECLARE v_available DECIMAL(12,2) DEFAULT 0;

  IF NEW.status = 'Approved' AND OLD.status <> 'Approved' THEN
    SET v_available = get_unreserved_stock(NEW.item_id);
    IF NEW.quantity > v_available THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Insufficient unreserved stock to approve this request.';
    END IF;
  END IF;
END//

DROP TRIGGER IF EXISTS trg_update_request_status_on_issuance//
CREATE TRIGGER trg_update_request_status_on_issuance
AFTER INSERT ON stock_issuances
FOR EACH ROW
BEGIN
  DECLARE v_requested_quantity DECIMAL(12,2) DEFAULT 0;
  DECLARE v_issued_quantity DECIMAL(12,2) DEFAULT 0;
  DECLARE v_request_status VARCHAR(20) DEFAULT NULL;

  SELECT quantity, status
    INTO v_requested_quantity, v_request_status
    FROM stock_requests
   WHERE id = NEW.request_id;

  SELECT COALESCE(SUM(quantity), 0)
    INTO v_issued_quantity
    FROM stock_issuances
   WHERE request_id = NEW.request_id;

  IF v_request_status = 'Approved'
     AND v_issued_quantity >= v_requested_quantity THEN
    UPDATE stock_requests
       SET status = 'Issued'
     WHERE id = NEW.request_id
       AND status = 'Approved';
  END IF;
END//

DELIMITER ;
