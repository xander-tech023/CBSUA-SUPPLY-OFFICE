-- Stored procedure starter for CBSUA Supply Office (MySQL/MariaDB).
-- Run this file manually in MySQL Workbench after database/schema.sql has been applied.
-- Keep procedures in this separate file: the application's schema bootstrapper parses
-- schema.sql as semicolon-delimited statements and does not process DELIMITER commands.

DELIMITER //

DROP PROCEDURE IF EXISTS sp_list_inventory_items//

-- Example procedure: list inventory items with optional name/code and category filters.
-- Set p_active_only to 1 to return active items only, or 0 to include inactive items.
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

  SELECT
    i.id,
    i.item_code,
    i.name,
    i.description,
    i.category_id,
    c.name AS category_name,
    i.supply_classification,
    i.unit,
    i.quantity_on_hand,
    i.minimum_quantity,
    i.expiry_date,
    i.is_active,
    i.created_at,
    i.updated_at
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

-- Example call (replace NULL values with filters as needed):
-- CALL sp_list_inventory_items(NULL, NULL, 1);

-- Template for adding procedures:
-- DROP PROCEDURE IF EXISTS sp_your_procedure_name;
-- DELIMITER //
-- CREATE PROCEDURE sp_your_procedure_name(
--   IN p_example_id BIGINT UNSIGNED
-- )
-- BEGIN
--   -- Add parameter validation and database logic here.
--   SELECT ...;
-- END//
-- DELIMITER ;
