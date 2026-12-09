-- Run after database/schema.sql and the office quarterly-limit migration.
-- The application bootstrap adds the quarterly columns automatically.
USE cbsua_supply_office;

DELIMITER //

DROP PROCEDURE IF EXISTS sp_receive_stock//
DROP PROCEDURE IF EXISTS review_stock_request//
DROP PROCEDURE IF EXISTS sp_issue_supply//
DROP PROCEDURE IF EXISTS sp_cancel_stock_request//
DROP PROCEDURE IF EXISTS sp_create_stock_request//
DROP PROCEDURE IF EXISTS sp_set_office_item_quota//
DROP PROCEDURE IF EXISTS sp_get_inventory_status//
DROP PROCEDURE IF EXISTS sp_list_inventory_items//
DROP FUNCTION IF EXISTS get_unreserved_stock//

CREATE PROCEDURE sp_receive_stock(
  IN p_receipt_code VARCHAR(40),
  IN p_item_code VARCHAR(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_quantity DECIMAL(12,2),
  IN p_unit_cost DECIMAL(14,2),
  IN p_supplier_code VARCHAR(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_received_by BIGINT UNSIGNED,
  IN p_received_date DATE,
  IN p_delivery_reference VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_batch_number VARCHAR(100),
  IN p_expiry_date DATE,
  IN p_remarks TEXT,
  IN p_attachment_name VARCHAR(255),
  OUT p_new_quantity DECIMAL(12,2),
  OUT p_message VARCHAR(255)
)
BEGIN
  DECLARE v_item_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_current_quantity DECIMAL(12,2) DEFAULT NULL;
  DECLARE v_supplier_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_receiver_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_receipt_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_new_quantity DECIMAL(12,2) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  IF p_receipt_code IS NULL OR TRIM(p_receipt_code) = ''
     OR p_delivery_reference IS NULL OR TRIM(p_delivery_reference) = '' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Receipt code and delivery reference are required.';
  END IF;
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Received quantity must be greater than zero.';
  END IF;
  IF p_unit_cost IS NOT NULL AND p_unit_cost < 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Unit cost cannot be negative.';
  END IF;

  SELECT id INTO v_receiver_id
    FROM users
   WHERE id = p_received_by AND is_active = 1 AND role IN ('admin', 'staff')
   FOR UPDATE;
  IF v_receiver_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an active staff or administrator account.';
  END IF;

  SELECT id, quantity_on_hand
    INTO v_item_id, v_current_quantity
    FROM inventory_items
   WHERE item_code = p_item_code AND is_active = 1
   FOR UPDATE;
  IF v_item_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an active inventory item.';
  END IF;

  IF p_supplier_code IS NOT NULL THEN
    SELECT id INTO v_supplier_id
      FROM suppliers
     WHERE supplier_code = p_supplier_code AND is_active = 1;
    IF v_supplier_id IS NULL THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Choose an active supplier.';
    END IF;
  END IF;

  INSERT INTO stock_receipts
    (receipt_code, item_id, supplier_id, quantity, unit_cost, received_date, received_by,
     delivery_reference, batch_number, expiry_date, remarks, attachment_name)
  VALUES
    (TRIM(p_receipt_code), v_item_id, v_supplier_id, p_quantity, p_unit_cost,
     COALESCE(p_received_date, CURRENT_DATE()), v_receiver_id,
     TRIM(p_delivery_reference), p_batch_number, p_expiry_date, p_remarks, p_attachment_name);
  SET v_receipt_id = LAST_INSERT_ID();
  SET v_new_quantity = v_current_quantity + p_quantity;

  UPDATE inventory_items
     SET quantity_on_hand = v_new_quantity,
         initial_quantity = CASE
           WHEN initial_quantity <= 0 THEN v_new_quantity
           ELSE initial_quantity
         END,
         unit_cost = COALESCE(p_unit_cost, unit_cost),
         expiry_date = COALESCE(p_expiry_date, expiry_date)
   WHERE id = v_item_id;

  INSERT INTO stock_movements
    (item_id, movement_type, quantity_change, quantity_after, receipt_id, performed_by, notes)
  VALUES
    (v_item_id, 'Receipt', p_quantity, v_new_quantity, v_receipt_id, v_receiver_id, p_remarks);

  COMMIT;
  SET p_new_quantity = v_new_quantity;
  SET p_message = 'Stock received and inventory updated.';
END//

CREATE FUNCTION get_unreserved_stock(p_item_id BIGINT UNSIGNED)
RETURNS DECIMAL(12,2)
NOT DETERMINISTIC
READS SQL DATA
BEGIN
  DECLARE v_on_hand DECIMAL(12,2) DEFAULT 0;
  DECLARE v_reserved DECIMAL(12,2) DEFAULT 0;

  SELECT COALESCE(quantity_on_hand, 0)
    INTO v_on_hand
    FROM inventory_items
   WHERE id = p_item_id AND is_active = 1
   LIMIT 1;

  SELECT COALESCE(SUM(GREATEST(r.quantity - COALESCE(i.issued, 0), 0)), 0)
    INTO v_reserved
    FROM stock_requests AS r
    LEFT JOIN (
      SELECT request_id, SUM(quantity) AS issued
        FROM stock_issuances
       GROUP BY request_id
    ) AS i ON i.request_id = r.id
   WHERE r.item_id = p_item_id AND r.status = 'Approved';

  RETURN GREATEST(v_on_hand - v_reserved, 0);
END//

CREATE PROCEDURE review_stock_request(
  IN p_request_code VARCHAR(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_status VARCHAR(20),
  IN p_reviewer_id BIGINT UNSIGNED
)
BEGIN
  DECLARE v_request_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_old_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_item_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_quantity DECIMAL(12,2) DEFAULT NULL;
  DECLARE v_reviewer BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_on_hand DECIMAL(12,2) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT id INTO v_reviewer
    FROM users
   WHERE id = p_reviewer_id AND role = 'admin' AND is_active = 1
   FOR UPDATE;
  IF v_reviewer IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Only an active administrator can review requests.';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('Approved', 'Rejected') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose Approved or Rejected.';
  END IF;

  SELECT id, status, item_id, quantity
    INTO v_request_id, v_old_status, v_item_id, v_quantity
    FROM stock_requests
   WHERE request_code = p_request_code
   FOR UPDATE;
  IF v_request_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'The stock request could not be found.';
  END IF;
  IF v_old_status <> 'Pending' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Only pending requests can be reviewed.';
  END IF;

  IF p_status = 'Approved' THEN
    SELECT quantity_on_hand INTO v_on_hand
      FROM inventory_items
     WHERE id = v_item_id AND is_active = 1
     FOR UPDATE;
    IF v_on_hand IS NULL OR v_quantity > get_unreserved_stock(v_item_id) THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'There is not enough unreserved stock to approve this request.';
    END IF;
  END IF;

  UPDATE stock_requests
     SET status = p_status, reviewed_by = v_reviewer, reviewed_at = NOW()
   WHERE id = v_request_id;
  INSERT INTO request_status_history
    (request_id, old_status, new_status, changed_by)
  VALUES
    (v_request_id, v_old_status, p_status, v_reviewer);

  COMMIT;
END//

CREATE PROCEDURE sp_issue_supply(
  IN p_issuance_code VARCHAR(40),
  IN p_request_code VARCHAR(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_item_code VARCHAR(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_quantity DECIMAL(12,2),
  IN p_issue_date DATE,
  IN p_handled_by BIGINT UNSIGNED,
  IN p_remarks TEXT,
  OUT p_new_stock DECIMAL(12,2),
  OUT p_request_status VARCHAR(20),
  OUT p_message VARCHAR(255)
)
BEGIN
  DECLARE v_request_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_request_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_request_item_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_request_quantity DECIMAL(12,2) DEFAULT NULL;
  DECLARE v_office_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_recipient_name VARCHAR(150) DEFAULT NULL;
  DECLARE v_employee_id VARCHAR(24) DEFAULT NULL;
  DECLARE v_item_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_stock DECIMAL(12,2) DEFAULT NULL;
  DECLARE v_issued DECIMAL(12,2) DEFAULT 0;
  DECLARE v_remaining DECIMAL(12,2) DEFAULT 0;
  DECLARE v_handler BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_issuance_id BIGINT UNSIGNED DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT id INTO v_handler
    FROM users
   WHERE id = p_handled_by AND is_active = 1 AND role IN ('admin', 'staff')
   FOR UPDATE;
  IF v_handler IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an active staff or administrator account.';
  END IF;
  IF p_issuance_code IS NULL OR TRIM(p_issuance_code) = ''
     OR p_quantity IS NULL OR p_quantity <= 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Issuance code and a positive issue quantity are required.';
  END IF;

  SELECT id, status, item_id, quantity, office_id, recipient_name, recipient_employee_id
    INTO v_request_id, v_request_status, v_request_item_id, v_request_quantity,
         v_office_id, v_recipient_name, v_employee_id
    FROM stock_requests
   WHERE request_code = p_request_code
   FOR UPDATE;
  IF v_request_id IS NULL OR v_request_status <> 'Approved' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an approved stock request.';
  END IF;

  SELECT id, quantity_on_hand
    INTO v_item_id, v_stock
    FROM inventory_items
   WHERE item_code = p_item_code AND is_active = 1
   FOR UPDATE;
  IF v_item_id IS NULL OR v_item_id <> v_request_item_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'The selected item does not match the approved request.';
  END IF;

  SELECT COALESCE(SUM(quantity), 0) INTO v_issued
    FROM stock_issuances
   WHERE request_id = v_request_id;
  SET v_remaining = GREATEST(v_request_quantity - v_issued, 0);
  IF p_quantity > v_remaining OR p_quantity > v_stock THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Issue quantity exceeds the remaining request or available stock.';
  END IF;

  INSERT INTO stock_issuances
    (issuance_code, request_id, item_id, quantity, issued_date, office_id,
     recipient_name, recipient_employee_id, handled_by, remarks)
  VALUES
    (TRIM(p_issuance_code), v_request_id, v_item_id, p_quantity,
     COALESCE(p_issue_date, CURRENT_DATE()), v_office_id,
     v_recipient_name, v_employee_id, v_handler, p_remarks);
  SET v_issuance_id = LAST_INSERT_ID();
  SET p_new_stock = v_stock - p_quantity;

  UPDATE inventory_items SET quantity_on_hand = p_new_stock WHERE id = v_item_id;
  INSERT INTO stock_movements
    (item_id, movement_type, quantity_change, quantity_after, issuance_id, performed_by, notes)
  VALUES
    (v_item_id, 'Issuance', -p_quantity, p_new_stock, v_issuance_id, v_handler, p_remarks);

  SET p_request_status = 'Approved';
  IF p_quantity >= v_remaining THEN
    UPDATE stock_requests SET status = 'Issued' WHERE id = v_request_id;
    INSERT INTO request_status_history
      (request_id, old_status, new_status, changed_by)
    VALUES
      (v_request_id, 'Approved', 'Issued', v_handler);
    SET p_request_status = 'Issued';
  END IF;

  COMMIT;
  SET p_message = 'Supplies issued and inventory deducted.';
END//

CREATE PROCEDURE sp_cancel_stock_request(
  IN p_request_code VARCHAR(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_cancel_reason TEXT,
  IN p_cancelled_by BIGINT UNSIGNED,
  OUT p_message VARCHAR(255)
)
BEGIN
  DECLARE v_request_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_old_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_admin BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_reason TEXT DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT id INTO v_admin
    FROM users
   WHERE id = p_cancelled_by AND role = 'admin' AND is_active = 1
   FOR UPDATE;
  IF v_admin IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Only an active administrator can cancel requests.';
  END IF;

  SELECT id, status INTO v_request_id, v_old_status
    FROM stock_requests
   WHERE request_code = p_request_code
   FOR UPDATE;
  IF v_request_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'The stock request could not be found.';
  END IF;
  IF v_old_status NOT IN ('Pending', 'Approved') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Only pending or approved requests can be cancelled.';
  END IF;

  SET v_reason = NULLIF(TRIM(p_cancel_reason), '');
  UPDATE stock_requests
     SET status = 'Cancelled', cancelled_by = v_admin, cancelled_at = NOW(),
         remarks = COALESCE(v_reason, remarks)
   WHERE id = v_request_id;
  INSERT INTO request_status_history
    (request_id, old_status, new_status, changed_by, remarks)
  VALUES
    (v_request_id, v_old_status, 'Cancelled', v_admin, v_reason);

  COMMIT;
  SET p_message = CONCAT('Request ', p_request_code, ' cancelled.');
END//

CREATE PROCEDURE sp_create_stock_request(
  IN p_request_code VARCHAR(40),
  IN p_request_date DATE,
  IN p_requester_id BIGINT UNSIGNED,
  IN p_office_code VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_recipient_name VARCHAR(150),
  IN p_recipient_employee_id VARCHAR(24),
  IN p_item_code VARCHAR(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_quantity DECIMAL(12,2),
  IN p_document_type VARCHAR(3),
  IN p_remarks TEXT,
  OUT p_message VARCHAR(255)
)
BEGIN
  DECLARE v_office_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_item_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_item_class VARCHAR(30) DEFAULT NULL;
  DECLARE v_item_quantity DECIMAL(12,2) DEFAULT NULL;
  DECLARE v_requester_role VARCHAR(20) DEFAULT NULL;
  DECLARE v_requester_office BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_active_requester BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_q1_limit INT UNSIGNED DEFAULT NULL;
  DECLARE v_q2_limit INT UNSIGNED DEFAULT NULL;
  DECLARE v_q3_limit INT UNSIGNED DEFAULT NULL;
  DECLARE v_q4_limit INT UNSIGNED DEFAULT NULL;
  DECLARE v_year SMALLINT UNSIGNED DEFAULT YEAR(CURRENT_DATE());
  DECLARE v_quarter TINYINT UNSIGNED DEFAULT QUARTER(CURRENT_DATE());
  DECLARE v_annual_limit INT UNSIGNED DEFAULT NULL;
  DECLARE v_quarter_limit INT UNSIGNED DEFAULT NULL;
  DECLARE v_annual_used DECIMAL(12,2) DEFAULT 0;
  DECLARE v_quarter_used DECIMAL(12,2) DEFAULT 0;
  DECLARE v_request_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_employee_id VARCHAR(24) DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  IF p_request_code IS NULL OR TRIM(p_request_code) = '' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Request code is required.';
  END IF;
  IF p_recipient_name IS NULL OR TRIM(p_recipient_name) = '' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Recipient name is required.';
  END IF;
  SET v_employee_id = UPPER(TRIM(p_recipient_employee_id));
  IF v_employee_id IS NULL OR v_employee_id NOT REGEXP '^[A-Z0-9-]{3,24}$' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Enter a valid recipient employee ID.';
  END IF;
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity <> FLOOR(p_quantity) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Request quantity must be a positive whole number.';
  END IF;

  SELECT id, role, office_id
    INTO v_active_requester, v_requester_role, v_requester_office
    FROM users
   WHERE id = p_requester_id AND is_active = 1
   FOR UPDATE;
  IF v_active_requester IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an active requesting account.';
  END IF;

  SELECT id, supply_classification, quantity_on_hand
    INTO v_item_id, v_item_class, v_item_quantity
    FROM inventory_items
   WHERE item_code = p_item_code AND is_active = 1
   FOR UPDATE;
  IF v_item_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an active inventory item.';
  END IF;
  SELECT id INTO v_office_id
    FROM offices
   WHERE office_code = p_office_code AND is_active = 1
   FOR UPDATE;
  IF v_office_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an active requesting office.';
  END IF;
  IF v_requester_role = 'end-user'
     AND (v_requester_office IS NULL OR v_requester_office <> v_office_id) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'End-users can only submit requests for their assigned office.';
  END IF;
  IF p_document_type IS NULL OR NOT (
       (p_document_type = 'RIS' AND v_item_class = 'Consumable')
    OR (p_document_type = 'ICS' AND v_item_class = 'Semi-expendable')
    OR (p_document_type = 'PAR' AND v_item_class = 'Fixed Asset')) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'The document type does not match the item classification.';
  END IF;
  IF p_quantity > v_item_quantity THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Request quantity exceeds the current stock on hand.';
  END IF;

  SELECT annual_limit, q1_limit, q2_limit, q3_limit, q4_limit
    INTO v_annual_limit,
         v_q1_limit, v_q2_limit, v_q3_limit, v_q4_limit
    FROM office_item_request_quotas
   WHERE office_id = v_office_id AND item_id = v_item_id
     AND allocation_year = v_year
   FOR UPDATE;
  IF v_annual_limit IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'No current-year allocation exists for this office and item.';
  END IF;
  SET v_quarter_limit = CASE v_quarter
    WHEN 1 THEN v_q1_limit
    WHEN 2 THEN v_q2_limit
    WHEN 3 THEN v_q3_limit
    ELSE v_q4_limit
  END;

  SELECT COALESCE(SUM(quantity), 0),
         COALESCE(SUM(CASE WHEN QUARTER(created_at) = v_quarter THEN quantity ELSE 0 END), 0)
    INTO v_annual_used, v_quarter_used
    FROM stock_requests
   WHERE office_id = v_office_id AND item_id = v_item_id
     AND YEAR(created_at) = v_year
     AND status NOT IN ('Rejected', 'Cancelled');
  IF v_annual_used + p_quantity > v_annual_limit THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'The request exceeds the office annual allocation.';
  END IF;
  IF v_quarter_used + p_quantity > v_quarter_limit THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'The request exceeds the office quarterly allocation.';
  END IF;

  INSERT INTO stock_requests
    (request_code, request_date, office_id, requester_id, recipient_name,
     recipient_employee_id, item_id, quantity, supply_classification,
     document_type, status, remarks)
  VALUES
    (TRIM(p_request_code), COALESCE(p_request_date, CURRENT_DATE()), v_office_id,
     v_active_requester, TRIM(p_recipient_name), v_employee_id, v_item_id,
     p_quantity, v_item_class, p_document_type, 'Pending', NULLIF(TRIM(p_remarks), ''));
  SET v_request_id = LAST_INSERT_ID();
  INSERT INTO request_status_history
    (request_id, old_status, new_status, changed_by)
  VALUES
    (v_request_id, NULL, 'Pending', v_active_requester);

  COMMIT;
  SET p_message = CONCAT('Request ', p_request_code, ' submitted for approval.');
END//

CREATE PROCEDURE sp_set_office_item_quota(
  IN p_admin_id BIGINT UNSIGNED,
  IN p_office_code VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_item_code VARCHAR(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  IN p_year SMALLINT UNSIGNED,
  IN p_annual_budget INT UNSIGNED,
  IN p_office_limit INT UNSIGNED,
  OUT p_message VARCHAR(255)
)
BEGIN
  DECLARE v_admin BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_office_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_item_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_existing_allocations DECIMAL(20,0) DEFAULT 0;
  DECLARE v_q1 INT UNSIGNED DEFAULT 0;
  DECLARE v_q2 INT UNSIGNED DEFAULT 0;
  DECLARE v_q3 INT UNSIGNED DEFAULT 0;
  DECLARE v_q4 INT UNSIGNED DEFAULT 0;
  DECLARE v_annual_used DECIMAL(12,2) DEFAULT 0;
  DECLARE v_q1_used DECIMAL(12,2) DEFAULT 0;
  DECLARE v_q2_used DECIMAL(12,2) DEFAULT 0;
  DECLARE v_q3_used DECIMAL(12,2) DEFAULT 0;
  DECLARE v_q4_used DECIMAL(12,2) DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT id INTO v_admin
    FROM users
   WHERE id = p_admin_id AND role = 'admin' AND is_active = 1
   FOR UPDATE;
  IF v_admin IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Only an active administrator can assign allocations.';
  END IF;
  IF p_year IS NULL OR p_year <> YEAR(CURRENT_DATE()) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Allocations can only be changed for the current year.';
  END IF;
  IF p_annual_budget IS NULL OR p_office_limit IS NULL
     OR p_office_limit > p_annual_budget THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'The office allocation must not exceed the campus annual budget.';
  END IF;

  SELECT id INTO v_item_id
    FROM inventory_items
   WHERE item_code = p_item_code AND is_active = 1
   FOR UPDATE;
  IF v_item_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an active inventory item.';
  END IF;
  SELECT id INTO v_office_id
    FROM offices
   WHERE office_code = p_office_code AND is_active = 1
   FOR UPDATE;
  IF v_office_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose an active office.';
  END IF;

  SET v_q1 = FLOOR(p_office_limit / 4) + (1 <= MOD(p_office_limit, 4));
  SET v_q2 = FLOOR(p_office_limit / 4) + (2 <= MOD(p_office_limit, 4));
  SET v_q3 = FLOOR(p_office_limit / 4) + (3 <= MOD(p_office_limit, 4));
  SET v_q4 = FLOOR(p_office_limit / 4) + (4 <= MOD(p_office_limit, 4));

  INSERT INTO item_annual_request_budgets
    (item_id, allocation_year, annual_limit, updated_by)
  VALUES
    (v_item_id, p_year, p_annual_budget, v_admin)
  ON DUPLICATE KEY UPDATE
    annual_limit = VALUES(annual_limit), updated_by = VALUES(updated_by);

  SELECT COALESCE(SUM(annual_limit), 0)
    INTO v_existing_allocations
    FROM office_item_request_quotas
   WHERE item_id = v_item_id AND allocation_year = p_year
     AND office_id <> v_office_id;
  IF v_existing_allocations + p_office_limit > p_annual_budget THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Total office allocations would exceed the campus annual budget.';
  END IF;

  INSERT INTO office_item_request_quotas
    (office_id, item_id, allocation_year, annual_limit, q1_limit, q2_limit,
     q3_limit, q4_limit, updated_by)
  VALUES
    (v_office_id, v_item_id, p_year, p_office_limit, v_q1, v_q2, v_q3, v_q4, v_admin)
  ON DUPLICATE KEY UPDATE
    annual_limit = VALUES(annual_limit),
    q1_limit = VALUES(q1_limit),
    q2_limit = VALUES(q2_limit),
    q3_limit = VALUES(q3_limit),
    q4_limit = VALUES(q4_limit),
    updated_by = VALUES(updated_by);

  SELECT COALESCE(SUM(quantity), 0),
         COALESCE(SUM(CASE WHEN QUARTER(created_at) = 1 THEN quantity ELSE 0 END), 0),
         COALESCE(SUM(CASE WHEN QUARTER(created_at) = 2 THEN quantity ELSE 0 END), 0),
         COALESCE(SUM(CASE WHEN QUARTER(created_at) = 3 THEN quantity ELSE 0 END), 0),
         COALESCE(SUM(CASE WHEN QUARTER(created_at) = 4 THEN quantity ELSE 0 END), 0)
    INTO v_annual_used, v_q1_used, v_q2_used, v_q3_used, v_q4_used
    FROM stock_requests
   WHERE office_id = v_office_id AND item_id = v_item_id
     AND YEAR(created_at) = p_year
     AND status NOT IN ('Rejected', 'Cancelled');
  IF v_annual_used > p_office_limit
     OR v_q1_used > v_q1 OR v_q2_used > v_q2
     OR v_q3_used > v_q3 OR v_q4_used > v_q4 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'The allocation cannot be lower than requests already recorded.';
  END IF;

  COMMIT;
  SET p_message = CONCAT('Allocation saved: ', p_office_code, ' / ', p_item_code, ' / ', p_year, '.');
END//

CREATE PROCEDURE sp_get_inventory_status(
  IN p_status_filter VARCHAR(20)
)
BEGIN
  DECLARE v_status_filter VARCHAR(20) DEFAULT NULL;

  SET v_status_filter = NULLIF(TRIM(p_status_filter), '');
  IF v_status_filter IS NOT NULL
     AND v_status_filter NOT IN ('Out of stock', 'Expiring soon', 'Low stock', 'Low expiring', 'In stock') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Choose a valid inventory status filter.';
  END IF;

  SELECT t.*
    FROM (
      SELECT i.item_code, i.name, c.name AS category, i.supply_classification,
             i.quantity_on_hand, i.initial_quantity, i.minimum_quantity, i.unit,
             i.expiry_date, s.name AS supplier,
             CASE
               WHEN i.quantity_on_hand <= 0 THEN 'Out of stock'
               WHEN i.expiry_date IS NOT NULL
                    AND DATEDIFF(i.expiry_date, CURRENT_DATE()) <= 45
                 THEN CASE
                   WHEN i.initial_quantity > 0
                        AND i.quantity_on_hand <= i.initial_quantity * 0.25
                     THEN 'Low expiring'
                   ELSE 'Expiring soon'
                 END
               WHEN i.initial_quantity > 0
                    AND i.quantity_on_hand <= i.initial_quantity * 0.25
                 THEN 'Low stock'
               ELSE 'In stock'
             END AS status
        FROM inventory_items AS i
        LEFT JOIN item_categories AS c ON c.id = i.category_id
        LEFT JOIN suppliers AS s ON s.id = i.supplier_id
       WHERE i.is_active = 1
    ) AS t
   WHERE v_status_filter IS NULL OR t.status = v_status_filter
   ORDER BY t.item_code;
END//

CREATE PROCEDURE sp_list_inventory_items(
  IN p_search VARCHAR(200),
  IN p_category_id BIGINT UNSIGNED,
  IN p_active_only TINYINT
)
BEGIN
  IF p_active_only IS NULL OR p_active_only NOT IN (0, 1) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'p_active_only must be 0 or 1';
  END IF;

  SELECT i.id, i.item_code, i.name, i.description, i.category_id,
         c.name AS category_name, i.supply_classification, i.unit,
         i.quantity_on_hand, i.minimum_quantity, i.expiry_date, i.is_active,
         i.created_at, i.updated_at
    FROM inventory_items AS i
    LEFT JOIN item_categories AS c ON c.id = i.category_id
   WHERE (p_search IS NULL
          OR i.item_code LIKE CONCAT('%', p_search, '%')
          OR i.name LIKE CONCAT('%', p_search, '%'))
     AND (p_category_id IS NULL OR i.category_id = p_category_id)
     AND (p_active_only = 0 OR i.is_active = 1)
   ORDER BY i.name, i.item_code;
END//

DELIMITER ;
