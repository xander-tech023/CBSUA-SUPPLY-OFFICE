CREATE DATABASE IF NOT EXISTS cbsua_supply_office
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cbsua_supply_office;

-- 1 offices
CREATE TABLE IF NOT EXISTS offices (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  office_code VARCHAR(20) NOT NULL,
  name VARCHAR(150) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_offices_code (office_code),
  UNIQUE KEY uq_offices_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2 users
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) DEFAULT NULL,
  role ENUM('admin','staff','end-user') NOT NULL,
  first_name VARCHAR(80) NOT NULL,
  middle_name VARCHAR(80) DEFAULT NULL,
  surname VARCHAR(80) NOT NULL,
  employee_id VARCHAR(24) DEFAULT NULL,
  position VARCHAR(100) DEFAULT NULL,
  office_id BIGINT UNSIGNED DEFAULT NULL,
  email VARCHAR(254) DEFAULT NULL,
  avatar_data LONGTEXT DEFAULT NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_employee_id (employee_id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_office_role (office_id, role),
  CONSTRAINT fk_users_office FOREIGN KEY (office_id) REFERENCES offices (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3 user_sessions
CREATE TABLE IF NOT EXISTS user_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_sessions_token (token_hash),
  KEY idx_user_sessions_user_expiry (user_id, expires_at),
  CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4 email_verifications
CREATE TABLE IF NOT EXISTS email_verifications (
  email VARCHAR(254) NOT NULL,
  code_hash CHAR(64) DEFAULT NULL,
  code_salt CHAR(32) DEFAULT NULL,
  expires_at DATETIME NOT NULL,
  last_sent_at DATETIME NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  verified_at DATETIME DEFAULT NULL,
  PRIMARY KEY (email),
  KEY idx_email_verifications_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5 item_categories
CREATE TABLE IF NOT EXISTS item_categories (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_code VARCHAR(20) NOT NULL,
  name VARCHAR(50) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_item_categories_code (category_code),
  UNIQUE KEY uq_item_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6 suppliers
CREATE TABLE IF NOT EXISTS suppliers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  supplier_code VARCHAR(30) NOT NULL,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(150) DEFAULT NULL,
  contact_person VARCHAR(150) DEFAULT NULL,
  phone VARCHAR(50) DEFAULT NULL,
  email VARCHAR(254) DEFAULT NULL,
  address TEXT DEFAULT NULL,
  logo_data LONGTEXT DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_suppliers_code (supplier_code),
  UNIQUE KEY uq_suppliers_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7 inventory_items
CREATE TABLE IF NOT EXISTS inventory_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_code VARCHAR(30) NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT DEFAULT NULL,
  category_id BIGINT UNSIGNED DEFAULT NULL,
  supplier_id BIGINT UNSIGNED DEFAULT NULL,
  supply_classification ENUM('Consumable','Semi-expendable','Fixed Asset') DEFAULT NULL,
  unit VARCHAR(40) NOT NULL,
  quantity_on_hand DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  initial_quantity DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  minimum_quantity DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  expiry_date DATE DEFAULT NULL,
  property_number VARCHAR(80) DEFAULT NULL,
  specifications TEXT DEFAULT NULL,
  estimated_useful_life_years DECIMAL(6,2) DEFAULT NULL,
  unit_cost DECIMAL(14,2) DEFAULT NULL,
  date_acquired DATE DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by BIGINT UNSIGNED DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inventory_item_code (item_code),
  KEY idx_inventory_category (category_id),
  KEY idx_inventory_supplier (supplier_id),
  KEY fk_inventory_created_by (created_by),
  CONSTRAINT fk_inventory_category FOREIGN KEY (category_id) REFERENCES item_categories (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_inventory_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_inventory_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8stock_requests
CREATE TABLE IF NOT EXISTS stock_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_code VARCHAR(40) NOT NULL,
  request_date DATE NOT NULL,
  office_id BIGINT UNSIGNED DEFAULT NULL,
  requester_id BIGINT UNSIGNED DEFAULT NULL,
  recipient_name VARCHAR(150) NOT NULL,
  recipient_employee_id VARCHAR(24) DEFAULT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  quantity DECIMAL(12,2) NOT NULL,
  supply_classification ENUM('Consumable','Semi-expendable','Fixed Asset') NOT NULL,
  document_type ENUM('RIS','ICS','PAR') NOT NULL,
  fund_cluster VARCHAR(80) DEFAULT NULL,
  specifications TEXT DEFAULT NULL,
  estimated_useful_life_years DECIMAL(6,2) DEFAULT NULL,
  unit_cost DECIMAL(14,2) DEFAULT NULL,
  supplier_name VARCHAR(150) DEFAULT NULL,
  delivery_receipt_date DATE DEFAULT NULL,
  purchase_order_number VARCHAR(80) DEFAULT NULL,
  purchase_order_date DATE DEFAULT NULL,
  iar_number VARCHAR(80) DEFAULT NULL,
  iar_date DATE DEFAULT NULL,
  property_number VARCHAR(80) DEFAULT NULL,
  date_acquired DATE DEFAULT NULL,
  amount DECIMAL(14,2) DEFAULT NULL,
  status ENUM('Pending','Approved','Rejected','Issued','Cancelled') NOT NULL DEFAULT 'Pending',
  reviewed_by BIGINT UNSIGNED DEFAULT NULL,
  reviewed_at DATETIME DEFAULT NULL,
  cancelled_by BIGINT UNSIGNED DEFAULT NULL,
  cancelled_at DATETIME DEFAULT NULL,
  remarks TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_stock_requests_code (request_code),
  KEY idx_stock_requests_status_date (status, request_date),
  KEY idx_stock_requests_office_date (office_id, request_date),
  KEY idx_stock_requests_item (item_id),
  KEY idx_stock_requests_requester (requester_id),
  KEY fk_requests_reviewer (reviewed_by),
  KEY fk_requests_canceller (cancelled_by),
  CONSTRAINT fk_requests_canceller FOREIGN KEY (cancelled_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_requests_item FOREIGN KEY (item_id) REFERENCES inventory_items (id) ON UPDATE CASCADE,
  CONSTRAINT fk_requests_office FOREIGN KEY (office_id) REFERENCES offices (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_requests_requester FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_requests_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9 item_annual_request_budgets
CREATE TABLE IF NOT EXISTS item_annual_request_budgets (
  item_id BIGINT UNSIGNED NOT NULL,
  allocation_year SMALLINT UNSIGNED NOT NULL,
  annual_limit INT UNSIGNED NOT NULL,
  q1_limit INT UNSIGNED NOT NULL,
  q2_limit INT UNSIGNED NOT NULL,
  q3_limit INT UNSIGNED NOT NULL,
  q4_limit INT UNSIGNED NOT NULL,
  updated_by BIGINT UNSIGNED DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (item_id, allocation_year),
  CONSTRAINT fk_item_request_budget_item FOREIGN KEY (item_id) REFERENCES inventory_items (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_item_request_budget_user FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10 office_item_request_quotas
CREATE TABLE IF NOT EXISTS office_item_request_quotas (
  office_id BIGINT UNSIGNED NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  allocation_year SMALLINT UNSIGNED NOT NULL,
  annual_limit INT UNSIGNED NOT NULL,
  updated_by BIGINT UNSIGNED DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (office_id, item_id, allocation_year),
  KEY idx_office_item_request_quota_year (item_id, allocation_year),
  CONSTRAINT fk_office_item_request_quota_office FOREIGN KEY (office_id) REFERENCES offices (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_office_item_request_quota_item FOREIGN KEY (item_id) REFERENCES inventory_items (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_office_item_request_quota_user FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11 stock_receipts
CREATE TABLE IF NOT EXISTS stock_receipts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  receipt_code VARCHAR(40) NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  supplier_id BIGINT UNSIGNED DEFAULT NULL,
  quantity DECIMAL(12,2) NOT NULL,
  unit_cost DECIMAL(14,2) DEFAULT NULL,
  received_date DATE NOT NULL,
  received_by BIGINT UNSIGNED DEFAULT NULL,
  delivery_reference VARCHAR(100) NOT NULL,
  batch_number VARCHAR(100) DEFAULT NULL,
  expiry_date DATE DEFAULT NULL,
  remarks TEXT DEFAULT NULL,
  attachment_name VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_stock_receipts_code (receipt_code),
  UNIQUE KEY uq_stock_receipts_delivery_reference (delivery_reference),
  KEY idx_stock_receipts_item_date (item_id, received_date),
  KEY fk_receipts_supplier (supplier_id),
  KEY fk_receipts_receiver (received_by),
  CONSTRAINT fk_receipts_item FOREIGN KEY (item_id) REFERENCES inventory_items (id) ON UPDATE CASCADE,
  CONSTRAINT fk_receipts_receiver FOREIGN KEY (received_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_receipts_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12 stock_issuances
CREATE TABLE IF NOT EXISTS stock_issuances (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  issuance_code VARCHAR(40) NOT NULL,
  request_id BIGINT UNSIGNED NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  quantity DECIMAL(12,2) NOT NULL,
  issued_date DATE NOT NULL,
  office_id BIGINT UNSIGNED DEFAULT NULL,
  recipient_name VARCHAR(150) NOT NULL,
  recipient_employee_id VARCHAR(24) DEFAULT NULL,
  handled_by BIGINT UNSIGNED DEFAULT NULL,
  remarks TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_stock_issuances_code (issuance_code),
  KEY idx_stock_issuances_request (request_id),
  KEY idx_stock_issuances_item_date (item_id, issued_date),
  KEY fk_issuances_office (office_id),
  KEY fk_issuances_handler (handled_by),
  CONSTRAINT fk_issuances_handler FOREIGN KEY (handled_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_issuances_item FOREIGN KEY (item_id) REFERENCES inventory_items (id) ON UPDATE CASCADE,
  CONSTRAINT fk_issuances_office FOREIGN KEY (office_id) REFERENCES offices (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_issuances_request FOREIGN KEY (request_id) REFERENCES stock_requests (id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13 stock_movements
CREATE TABLE IF NOT EXISTS stock_movements (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_id BIGINT UNSIGNED NOT NULL,
  movement_type ENUM('Opening','Receipt','Issuance','Adjustment') NOT NULL,
  quantity_change DECIMAL(12,2) NOT NULL,
  quantity_after DECIMAL(12,2) NOT NULL,
  receipt_id BIGINT UNSIGNED DEFAULT NULL,
  issuance_id BIGINT UNSIGNED DEFAULT NULL,
  performed_by BIGINT UNSIGNED DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_stock_movements_item_date (item_id, created_at),
  KEY fk_movements_receipt (receipt_id),
  KEY fk_movements_issuance (issuance_id),
  KEY fk_movements_user (performed_by),
  CONSTRAINT fk_movements_issuance FOREIGN KEY (issuance_id) REFERENCES stock_issuances (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_movements_item FOREIGN KEY (item_id) REFERENCES inventory_items (id) ON UPDATE CASCADE,
  CONSTRAINT fk_movements_receipt FOREIGN KEY (receipt_id) REFERENCES stock_receipts (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_movements_user FOREIGN KEY (performed_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14 request_status_history
CREATE TABLE IF NOT EXISTS request_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  request_id BIGINT UNSIGNED NOT NULL,
  old_status VARCHAR(20) DEFAULT NULL,
  new_status VARCHAR(20) NOT NULL,
  changed_by BIGINT UNSIGNED DEFAULT NULL,
  remarks TEXT DEFAULT NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_request_history_request_date (request_id, changed_at),
  KEY fk_request_history_user (changed_by),
  CONSTRAINT fk_request_history_request FOREIGN KEY (request_id) REFERENCES stock_requests (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_request_history_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15 password_reset_requests
CREATE TABLE IF NOT EXISTS password_reset_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  status ENUM('Pending','Approved','Rejected','Completed') NOT NULL DEFAULT 'Pending',
  requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by BIGINT UNSIGNED DEFAULT NULL,
  reviewed_at DATETIME DEFAULT NULL,
  completed_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_reset_requests_user_status (user_id, status),
  KEY fk_reset_requests_reviewer (reviewed_by),
  CONSTRAINT fk_reset_requests_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_reset_requests_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
