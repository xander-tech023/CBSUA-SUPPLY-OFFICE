-- CBSUA Supply Office database-level accounts and least-privilege grants.
-- Run this with an administrator session after database/procedures.sql.
-- Set these session variables before executing this file:
--   SET @admin_password = '...';
--   SET @staff_password = '...';
--   SET @end_user_password = '...';
-- The PowerShell security-configure script sets and validates these values safely.

SET @cbsua_db = 'cbsua_supply_office';
SET @admin_account = CONCAT("'cbsua_admin'@'localhost'");
SET @staff_account = CONCAT("'cbsua_staff'@'localhost'");
SET @end_user_account = CONCAT("'cbsua_user'@'localhost'");

SET @sql = CONCAT('CREATE USER IF NOT EXISTS ', @admin_account,
                  ' IDENTIFIED BY ', QUOTE(IFNULL(@admin_password, '')));
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @sql = CONCAT('CREATE USER IF NOT EXISTS ', @staff_account,
                  ' IDENTIFIED BY ', QUOTE(IFNULL(@staff_password, '')));
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @sql = CONCAT('CREATE USER IF NOT EXISTS ', @end_user_account,
                  ' IDENTIFIED BY ', QUOTE(IFNULL(@end_user_password, '')));
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @sql = CONCAT('GRANT ALL PRIVILEGES ON cbsua_supply_office.* TO ', @admin_account,
                  ' WITH GRANT OPTION');
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

GRANT PROCESS, SHOW_ROUTINE ON *.* TO 'cbsua_admin'@'localhost';

SET @sql = CONCAT('REVOKE ALL PRIVILEGES, GRANT OPTION FROM ', @staff_account);
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @sql = CONCAT('REVOKE ALL PRIVILEGES, GRANT OPTION FROM ', @end_user_account);
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

GRANT SELECT ON cbsua_supply_office.offices TO 'cbsua_staff'@'localhost';
GRANT SELECT ON cbsua_supply_office.item_categories TO 'cbsua_staff'@'localhost';
GRANT SELECT ON cbsua_supply_office.suppliers TO 'cbsua_staff'@'localhost';
GRANT SELECT ON cbsua_supply_office.inventory_items TO 'cbsua_staff'@'localhost';
GRANT SELECT ON cbsua_supply_office.stock_requests TO 'cbsua_staff'@'localhost';
GRANT SELECT ON cbsua_supply_office.request_status_history TO 'cbsua_staff'@'localhost';
GRANT INSERT ON cbsua_supply_office.stock_receipts TO 'cbsua_staff'@'localhost';
GRANT INSERT ON cbsua_supply_office.stock_issuances TO 'cbsua_staff'@'localhost';
GRANT INSERT ON cbsua_supply_office.stock_movements TO 'cbsua_staff'@'localhost';
GRANT EXECUTE ON PROCEDURE cbsua_supply_office.sp_receive_stock TO 'cbsua_staff'@'localhost';
GRANT EXECUTE ON PROCEDURE cbsua_supply_office.sp_issue_supply TO 'cbsua_staff'@'localhost';
GRANT EXECUTE ON PROCEDURE cbsua_supply_office.sp_get_inventory_status TO 'cbsua_staff'@'localhost';

GRANT EXECUTE ON PROCEDURE cbsua_supply_office.sp_create_stock_request TO 'cbsua_user'@'localhost';
GRANT EXECUTE ON PROCEDURE cbsua_supply_office.sp_cancel_stock_request TO 'cbsua_user'@'localhost';

FLUSH PRIVILEGES;
