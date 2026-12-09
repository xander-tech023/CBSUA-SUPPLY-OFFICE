USE cbsua_supply_office;

-- Seed ITM-101 through ITM-120 for the existing inventory schema.
-- Foreign-key references are kept when the supplied IDs exist; otherwise they
-- are stored as NULL so this script also runs on a freshly bootstrapped schema.
-- Re-running updates the item rows and does not add duplicate Opening movements.

INSERT INTO inventory_items (
  item_code, name, description, category_id, supplier_id, supply_classification,
  unit, quantity_on_hand, initial_quantity, minimum_quantity, expiry_date,
  property_number, specifications, estimated_useful_life_years, unit_cost,
  date_acquired, created_by
) VALUES
('ITM-101','Bond Paper A3 80gsm (500 sheets)',NULL,(SELECT id FROM item_categories WHERE id = 1),(SELECT id FROM suppliers WHERE id = 2),'Consumable','ream',12,12,20,NULL,NULL,NULL,NULL,540.00,'2026-02-10',(SELECT id FROM users WHERE id = 2)),
('ITM-102','Ballpen Red 0.5mm (50 pcs/box)',NULL,(SELECT id FROM item_categories WHERE id = 1),(SELECT id FROM suppliers WHERE id = 1),'Consumable','box',4,4,10,NULL,NULL,NULL,NULL,185.00,'2026-02-10',(SELECT id FROM users WHERE id = 2)),
('ITM-103','Pencil No. 2 (100 pcs/box)',NULL,(SELECT id FROM item_categories WHERE id = 1),(SELECT id FROM suppliers WHERE id = 1),'Consumable','box',3,3,8,NULL,NULL,NULL,NULL,380.00,'2026-02-10',(SELECT id FROM users WHERE id = 2)),
('ITM-104','Ring Binder Long 2 inches',NULL,(SELECT id FROM item_categories WHERE id = 1),(SELECT id FROM suppliers WHERE id = 1),'Consumable','pc',6,6,15,NULL,NULL,NULL,NULL,95.00,'2026-02-10',(SELECT id FROM users WHERE id = 2)),
('ITM-105','Clear Book Long 20 Pockets',NULL,(SELECT id FROM item_categories WHERE id = 1),(SELECT id FROM suppliers WHERE id = 1),'Consumable','pc',9,9,25,NULL,NULL,NULL,NULL,78.00,'2026-02-10',(SELECT id FROM users WHERE id = 2)),
('ITM-106','Double-Sided Tape 1/2 inch x 10m',NULL,(SELECT id FROM item_categories WHERE id = 1),(SELECT id FROM suppliers WHERE id = 10),'Consumable','roll',10,10,20,NULL,NULL,NULL,NULL,30.00,'2026-02-12',(SELECT id FROM users WHERE id = 2)),
('ITM-107','Desktop Calculator 12-Digit',NULL,(SELECT id FROM item_categories WHERE id = 1),(SELECT id FROM suppliers WHERE id = 10),'Consumable','pc',2,2,6,NULL,NULL,NULL,NULL,420.00,'2026-02-12',(SELECT id FROM users WHERE id = 2)),
('ITM-108','Glass Cleaner 500ml',NULL,(SELECT id FROM item_categories WHERE id = 2),(SELECT id FROM suppliers WHERE id = 3),'Consumable','bottle',5,5,15,NULL,NULL,NULL,NULL,95.00,'2026-02-18',(SELECT id FROM users WHERE id = 3)),
('ITM-109','Toilet Bowl Cleaner 900ml',NULL,(SELECT id FROM item_categories WHERE id = 2),(SELECT id FROM suppliers WHERE id = 3),'Consumable','bottle',0,0,20,NULL,NULL,NULL,NULL,78.00,'2026-02-18',(SELECT id FROM users WHERE id = 3)),
('ITM-110','Plastic Garbage Bin 20 liters',NULL,(SELECT id FROM item_categories WHERE id = 2),(SELECT id FROM suppliers WHERE id = 3),'Consumable','pc',4,4,10,NULL,NULL,NULL,NULL,165.00,'2026-02-18',(SELECT id FROM users WHERE id = 3)),
('ITM-111','Toner Cartridge Black 12A Compatible',NULL,(SELECT id FROM item_categories WHERE id = 3),(SELECT id FROM suppliers WHERE id = 4),'Consumable','pc',2,2,5,NULL,NULL,NULL,NULL,2150.00,'2026-03-02',(SELECT id FROM users WHERE id = 2)),
('ITM-112','Label Sticker Paper A4 (100 sheets/pack)',NULL,(SELECT id FROM item_categories WHERE id = 3),(SELECT id FROM suppliers WHERE id = 4),'Consumable','pack',7,7,15,NULL,NULL,NULL,NULL,145.00,'2026-03-02',(SELECT id FROM users WHERE id = 2)),
('ITM-113','SD Memory Card 64GB',NULL,(SELECT id FROM item_categories WHERE id = 3),(SELECT id FROM suppliers WHERE id = 4),'Consumable','pc',3,3,8,NULL,NULL,NULL,NULL,390.00,'2026-03-02',(SELECT id FROM users WHERE id = 2)),
('ITM-114','Isopropyl Alcohol 70% 500ml',NULL,(SELECT id FROM item_categories WHERE id = 4),(SELECT id FROM suppliers WHERE id = 5),'Consumable','bottle',6,6,20,'2028-02-29',NULL,NULL,NULL,85.00,'2026-03-09',(SELECT id FROM users WHERE id = 3)),
('ITM-115','Disposable Syringe 3ml (100 pcs/box)',NULL,(SELECT id FROM item_categories WHERE id = 4),(SELECT id FROM suppliers WHERE id = 5),'Consumable','box',2,2,6,'2028-09-30',NULL,NULL,NULL,650.00,'2026-03-09',(SELECT id FROM users WHERE id = 3)),
('ITM-116','Absorbent Cotton Roll 400g',NULL,(SELECT id FROM item_categories WHERE id = 4),(SELECT id FROM suppliers WHERE id = 5),'Consumable','roll',0,0,6,NULL,NULL,NULL,NULL,210.00,'2026-03-09',(SELECT id FROM users WHERE id = 3)),
('ITM-117','Foliar Fertilizer 1 liter',NULL,(SELECT id FROM item_categories WHERE id = 5),(SELECT id FROM suppliers WHERE id = 6),'Consumable','bottle',8,8,20,'2028-01-31',NULL,NULL,NULL,420.00,'2026-03-16',(SELECT id FROM users WHERE id = 3)),
('ITM-118','Garden Hose 1/2 inch x 50m',NULL,(SELECT id FROM item_categories WHERE id = 5),(SELECT id FROM suppliers WHERE id = 6),'Consumable','roll',2,2,5,NULL,NULL,NULL,NULL,1250.00,'2026-03-16',(SELECT id FROM users WHERE id = 3)),
('ITM-119','Organic Insecticide Neem-Based 1 liter',NULL,(SELECT id FROM item_categories WHERE id = 5),(SELECT id FROM suppliers WHERE id = 6),'Consumable','bottle',3,3,10,'2027-12-31',NULL,NULL,NULL,780.00,'2026-03-16',(SELECT id FROM users WHERE id = 3)),
('ITM-120','LED Bulb 9W Daylight',NULL,(SELECT id FROM item_categories WHERE id = 8),(SELECT id FROM suppliers WHERE id = 9),'Consumable','pc',15,15,40,NULL,NULL,NULL,NULL,85.00,'2026-03-23',(SELECT id FROM users WHERE id = 3))
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  category_id = VALUES(category_id),
  supplier_id = VALUES(supplier_id),
  supply_classification = VALUES(supply_classification),
  unit = VALUES(unit),
  quantity_on_hand = VALUES(quantity_on_hand),
  initial_quantity = VALUES(initial_quantity),
  minimum_quantity = VALUES(minimum_quantity),
  expiry_date = VALUES(expiry_date),
  property_number = VALUES(property_number),
  specifications = VALUES(specifications),
  estimated_useful_life_years = VALUES(estimated_useful_life_years),
  unit_cost = VALUES(unit_cost),
  date_acquired = VALUES(date_acquired),
  created_by = VALUES(created_by),
  is_active = 1;

-- Record an opening movement only when the item has no Opening movement yet.
INSERT INTO stock_movements
  (item_id, movement_type, quantity_change, quantity_after, performed_by, notes)
SELECT i.id, 'Opening', i.initial_quantity, i.initial_quantity,
       (SELECT id FROM users WHERE id = 1), 'Opening balance'
  FROM inventory_items AS i
 WHERE i.item_code BETWEEN 'ITM-101' AND 'ITM-120'
   AND NOT EXISTS (
     SELECT 1
       FROM stock_movements AS sm
      WHERE sm.item_id = i.id
        AND sm.movement_type = 'Opening'
   );

-- Low-stock report: items on hand at or below their configured minimum.
SELECT i.item_code,
       i.name,
       c.name AS category,
       i.unit,
       i.quantity_on_hand,
       i.minimum_quantity,
       CASE WHEN i.quantity_on_hand = 0 THEN 'Out of Stock' ELSE 'Low Stock' END AS stock_status
  FROM inventory_items AS i
  LEFT JOIN item_categories AS c ON c.id = i.category_id
 WHERE i.is_active = 1
   AND i.quantity_on_hand <= i.minimum_quantity
 ORDER BY i.quantity_on_hand = 0 DESC,
          (i.quantity_on_hand / NULLIF(i.minimum_quantity, 0)) ASC;
