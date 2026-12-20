-- =====================================================================
--  Maison — Niche Perfume House
--  E-Commerce Order Processing System · database_DDL.sql
--  MySQL 8.0.16+  (CHECK constraints are enforced from 8.0.16)
--
--  Run:  mysql -u root -p < database_DDL.sql
--  Creates the database, 13 tables (3NF), views, triggers and the
--  checkout stored procedure. Load sample data with database_DML.sql.
-- =====================================================================

-- Read this file as UTF-8 and give every view, trigger and procedure the same
-- collation as the tables, whatever client or console runs the script.
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

DROP DATABASE IF EXISTS maison_store;
CREATE DATABASE maison_store CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE maison_store;

-- ---------------------------------------------------------------------
-- 1. Accounts: every user (admin or customer) logs in with an account.
-- ---------------------------------------------------------------------
CREATE TABLE account (
  account_id     INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  email          VARCHAR(120)  NOT NULL,
  password_hash  CHAR(60)      NOT NULL,              -- bcrypt hash, never the password
  role           VARCHAR(10)   NOT NULL,
  first_name     VARCHAR(50)   NOT NULL,
  last_name      VARCHAR(50)   NOT NULL,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_account        PRIMARY KEY (account_id),
  CONSTRAINT uq_account_email  UNIQUE (email),
  CONSTRAINT ck_account_role   CHECK (role IN ('admin', 'customer')),
  -- a well-formed address; customers must use a real email provider (staff accounts may use the shop's own domain)
  CONSTRAINT ck_account_email  CHECK (email REGEXP '^[a-z0-9]([a-z0-9._+-]*[a-z0-9])?@[a-z0-9-]+([.][a-z0-9-]+)+$'
                                      AND email NOT LIKE '%..%@%'),
  -- stored in lower case only (the comparison is byte by byte, because the column's collation ignores case)
  CONSTRAINT ck_account_email_lower CHECK (CAST(email AS BINARY) = CAST(LOWER(email) AS BINARY)),
  CONSTRAINT ck_account_email_provider CHECK (role = 'admin' OR SUBSTRING_INDEX(email, '@', -1) IN
                                      ('gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'outlook.com', 'hotmail.com',
                                       'live.com', 'msn.com', 'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com')),
  -- real names: letters (any alphabet) with single spaces, hyphens or apostrophes between them
  CONSTRAINT ck_account_names  CHECK (CHAR_LENGTH(first_name) >= 2 AND CHAR_LENGTH(last_name) >= 2
                                      AND first_name REGEXP '^[\\p{L}\\p{M}]+([ ''’-][\\p{L}\\p{M}]+)*$'
                                      AND last_name  REGEXP '^[\\p{L}\\p{M}]+([ ''’-][\\p{L}\\p{M}]+)*$'),
  -- only a bcrypt hash can be stored, never a plain password
  CONSTRAINT ck_account_hash   CHECK (REGEXP_LIKE(password_hash, '^[$]2[aby][$][0-9]{2}[$][./A-Za-z0-9]{53}$', 'c'))
) ENGINE = InnoDB;

-- Customer-only details (1:1 with account, specialisation of account).
-- No postal code: city does not determine anything here, and a city name
-- alone does not determine the country (Alexandria, Egypt / Alexandria, VA),
-- so the address has no transitive dependency.
CREATE TABLE customer (
  customer_id  INT UNSIGNED NOT NULL,
  phone        VARCHAR(20)  NOT NULL,
  street       VARCHAR(120) NOT NULL,
  city         VARCHAR(60)  NOT NULL,
  country      VARCHAR(60)  NOT NULL DEFAULT 'Egypt',      -- the store delivers inside Egypt only
  CONSTRAINT pk_customer         PRIMARY KEY (customer_id),
  CONSTRAINT fk_customer_account FOREIGN KEY (customer_id) REFERENCES account (account_id)
                                 ON UPDATE CASCADE ON DELETE CASCADE,
  -- an Egyptian mobile (010, 011, 012, 015), stored as +20 1XX XXX XXXX
  CONSTRAINT ck_customer_phone   CHECK (phone REGEXP '^[+]20 1[0125][0-9] [0-9]{3} [0-9]{4}$'),
  CONSTRAINT ck_customer_country CHECK (country = 'Egypt'),
  CONSTRAINT ck_customer_street  CHECK (CHAR_LENGTH(TRIM(street)) >= 5),
  -- cities the store delivers to (same list as website/shared/rules.js)
  CONSTRAINT ck_customer_city    CHECK (city IN ('Alexandria', 'Cairo', 'Giza', '6th of October', 'New Cairo', 'Sheikh Zayed', 'Aswan', 'Asyut', 'Banha',
                                    'Beni Suef', 'Damanhur', 'Damietta', 'El Alamein', 'El Arish', 'Faiyum', 'Hurghada', 'Ismailia',
                                    'Kafr El Sheikh', 'Luxor', 'Mansoura', 'Marsa Matruh', 'Minya', 'Port Said', 'Qena',
                                    'Sharm El Sheikh', 'Shebin El Kom', 'Sohag', 'Suez', 'Tanta', 'Zagazig'))
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 2. Catalogue
-- ---------------------------------------------------------------------
-- A supplier is the perfume house that makes and ships the fragrance.
CREATE TABLE supplier (
  supplier_id   SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(80)  NOT NULL,
  city          VARCHAR(60)  NOT NULL,
  country       VARCHAR(60)  NOT NULL,
  contact_name  VARCHAR(80)  NOT NULL,
  email         VARCHAR(120) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  lead_days     TINYINT UNSIGNED NOT NULL DEFAULT 7,   -- usual delivery time
  CONSTRAINT pk_supplier        PRIMARY KEY (supplier_id),
  CONSTRAINT uq_supplier_name   UNIQUE (name),
  CONSTRAINT uq_supplier_email  UNIQUE (email),
  CONSTRAINT ck_supplier_email  CHECK (email REGEXP '^[a-z0-9]([a-z0-9._+-]*[a-z0-9])?@[a-z0-9-]+([.][a-z0-9-]+)+$'),
  CONSTRAINT ck_supplier_phone  CHECK (phone REGEXP '^[+][0-9]{1,3}( ?[0-9]){6,14}$'),   -- international form
  CONSTRAINT ck_supplier_text   CHECK (CHAR_LENGTH(TRIM(name)) >= 2 AND CHAR_LENGTH(TRIM(city)) >= 2
                                       AND CHAR_LENGTH(TRIM(country)) >= 2 AND CHAR_LENGTH(TRIM(contact_name)) >= 2),
  CONSTRAINT ck_supplier_lead   CHECK (lead_days BETWEEN 1 AND 90)
) ENGINE = InnoDB;

-- Olfactive family: Floral, Woody, Amber, ...
CREATE TABLE scent_family (
  family_id    TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name         VARCHAR(30)  NOT NULL,
  description  VARCHAR(200) NOT NULL,
  CONSTRAINT pk_scent_family  PRIMARY KEY (family_id),
  CONSTRAINT uq_family_name   UNIQUE (name),
  CONSTRAINT ck_family_name   CHECK (CHAR_LENGTH(TRIM(name)) >= 2)
) ENGINE = InnoDB;

CREATE TABLE product (
  product_id     INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  name           VARCHAR(80)       NOT NULL,
  supplier_id    SMALLINT UNSIGNED NOT NULL,
  family_id      TINYINT UNSIGNED  NOT NULL,
  concentration  VARCHAR(20)       NOT NULL,
  audience       VARCHAR(6)        NOT NULL DEFAULT 'Unisex',  -- who it is made for: Men, Women or Unisex
  launch_year    SMALLINT UNSIGNED NOT NULL,
  description    VARCHAR(600)      NOT NULL,
  accent_hex     CHAR(7)           NOT NULL DEFAULT '#7A1E3A',  -- colour of the juice, used for the bottle drawing
  is_active      BOOLEAN           NOT NULL DEFAULT TRUE,       -- products are retired, never deleted (orders refer to them)
  created_at     DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_product              PRIMARY KEY (product_id),
  CONSTRAINT uq_product_name_house   UNIQUE (supplier_id, name),
  CONSTRAINT fk_product_supplier     FOREIGN KEY (supplier_id) REFERENCES supplier (supplier_id)
                                     ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_product_family       FOREIGN KEY (family_id) REFERENCES scent_family (family_id)
                                     ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_product_audience     CHECK (audience IN ('Men', 'Women', 'Unisex')),
  CONSTRAINT ck_product_conc         CHECK (concentration IN ('Eau de Cologne', 'Eau de Toilette', 'Eau de Parfum', 'Extrait de Parfum')),
  CONSTRAINT ck_product_year         CHECK (launch_year BETWEEN 1900 AND 2100),
  CONSTRAINT ck_product_hex          CHECK (accent_hex REGEXP '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT ck_product_name         CHECK (CHAR_LENGTH(TRIM(name)) > 0),
  CONSTRAINT ck_product_desc         CHECK (CHAR_LENGTH(TRIM(description)) >= 20)
) ENGINE = InnoDB;

-- SKU = one bottle size of a product. Price and stock belong to the size,
-- so they live here (they depend on the whole key {product, size}).
CREATE TABLE sku (
  sku_id         INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  product_id     INT UNSIGNED      NOT NULL,
  size_ml        SMALLINT UNSIGNED NOT NULL,
  price          DECIMAL(10,2)     NOT NULL,
  stock_qty      INT               NOT NULL DEFAULT 0,
  reorder_level  INT               NOT NULL,   -- threshold: below this we reorder
  reorder_qty    INT               NOT NULL,   -- how many bottles one supplier order brings
  CONSTRAINT pk_sku               PRIMARY KEY (sku_id),
  CONSTRAINT uq_sku_product_size  UNIQUE (product_id, size_ml),
  CONSTRAINT fk_sku_product       FOREIGN KEY (product_id) REFERENCES product (product_id)
                                  ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_sku_size          CHECK (size_ml BETWEEN 2 AND 500),
  CONSTRAINT ck_sku_price         CHECK (price > 0),
  CONSTRAINT ck_sku_stock         CHECK (stock_qty >= 0),
  CONSTRAINT ck_sku_level         CHECK (reorder_level >= 0),
  CONSTRAINT ck_sku_reorder_qty   CHECK (reorder_qty > reorder_level AND reorder_qty <= 1000)
) ENGINE = InnoDB;

-- Notes are a multi-valued attribute of a product, so they get their own
-- table (1NF) and a junction table that also records the pyramid layer.
CREATE TABLE note (
  note_id  SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name     VARCHAR(40) NOT NULL,
  CONSTRAINT pk_note       PRIMARY KEY (note_id),
  CONSTRAINT uq_note_name  UNIQUE (name),
  CONSTRAINT ck_note_name  CHECK (CHAR_LENGTH(TRIM(name)) >= 2 AND name NOT REGEXP '[0-9]')
) ENGINE = InnoDB;

CREATE TABLE product_note (
  product_id  INT UNSIGNED      NOT NULL,
  note_id     SMALLINT UNSIGNED NOT NULL,
  layer       VARCHAR(5)        NOT NULL,
  CONSTRAINT pk_product_note     PRIMARY KEY (product_id, note_id),
  CONSTRAINT fk_pnote_product    FOREIGN KEY (product_id) REFERENCES product (product_id)
                                 ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_pnote_note       FOREIGN KEY (note_id) REFERENCES note (note_id)
                                 ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_pnote_layer      CHECK (layer IN ('top', 'heart', 'base'))
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 3. Stock replenishment
-- ---------------------------------------------------------------------
-- The supplier is not stored: it follows from sku -> product -> supplier.
CREATE TABLE supplier_order (
  supplier_order_id  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  sku_id             INT UNSIGNED NOT NULL,
  quantity           INT          NOT NULL,
  status             VARCHAR(10)  NOT NULL DEFAULT 'pending',
  placed_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  placed_by          INT UNSIGNED NULL,      -- admin who placed it; NULL = placed automatically
  resolved_at        DATETIME     NULL,      -- when it was confirmed or cancelled
  resolved_by        INT UNSIGNED NULL,
  CONSTRAINT pk_supplier_order    PRIMARY KEY (supplier_order_id),
  CONSTRAINT fk_sorder_sku        FOREIGN KEY (sku_id) REFERENCES sku (sku_id)
                                  ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_sorder_placed_by  FOREIGN KEY (placed_by) REFERENCES account (account_id)
                                  ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_sorder_resolved   FOREIGN KEY (resolved_by) REFERENCES account (account_id)
                                  ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT ck_sorder_qty        CHECK (quantity BETWEEN 1 AND 1000),
  CONSTRAINT ck_sorder_status     CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  CONSTRAINT ck_sorder_resolved   CHECK ((status = 'pending') = (resolved_at IS NULL)),
  CONSTRAINT ck_sorder_dates      CHECK (resolved_at IS NULL OR resolved_at >= placed_at)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 4. Promotions
-- ---------------------------------------------------------------------
-- Times used is NOT stored: it is derived from customer_order (no
-- redundant counter that could drift out of sync).
CREATE TABLE promo_code (
  promo_id          SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code              VARCHAR(20)   NOT NULL,
  description       VARCHAR(160)  NOT NULL,
  discount_type     VARCHAR(7)    NOT NULL,
  discount_value    DECIMAL(10,2) NOT NULL,
  min_order_total   DECIMAL(10,2) NOT NULL DEFAULT 0,
  max_uses          INT           NULL,            -- NULL = unlimited
  one_per_customer  BOOLEAN       NOT NULL DEFAULT TRUE,
  starts_at         DATETIME      NOT NULL,
  ends_at           DATETIME      NOT NULL,
  is_active         BOOLEAN       NOT NULL DEFAULT TRUE,
  created_by        INT UNSIGNED  NOT NULL,
  created_at        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_promo_code      PRIMARY KEY (promo_id),
  CONSTRAINT uq_promo_code      UNIQUE (code),
  CONSTRAINT fk_promo_creator   FOREIGN KEY (created_by) REFERENCES account (account_id)
                                ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_promo_code_fmt  CHECK (code REGEXP '^[A-Z0-9]{3,20}$' AND CAST(code AS BINARY) = CAST(UPPER(code) AS BINARY)),
  CONSTRAINT ck_promo_type      CHECK (discount_type IN ('percent', 'fixed')),
  CONSTRAINT ck_promo_value     CHECK (discount_value > 0 AND (discount_type = 'fixed' OR discount_value <= 90)),
  CONSTRAINT ck_promo_min       CHECK (min_order_total >= 0),
  CONSTRAINT ck_promo_max_uses  CHECK (max_uses IS NULL OR max_uses > 0),
  CONSTRAINT ck_promo_dates     CHECK (ends_at > starts_at),
  CONSTRAINT ck_promo_desc      CHECK (CHAR_LENGTH(TRIM(description)) >= 5),
  -- a fixed discount needs a minimum order at least as large, so no order is ever free
  CONSTRAINT ck_promo_fixed     CHECK (discount_type = 'percent' OR min_order_total >= discount_value)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 5. Shopping and orders
-- ---------------------------------------------------------------------
-- Each customer has exactly one cart, so the cart is identified by the customer.
CREATE TABLE cart_item (
  customer_id  INT UNSIGNED      NOT NULL,
  sku_id       INT UNSIGNED      NOT NULL,
  quantity     SMALLINT UNSIGNED NOT NULL,
  added_at     DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_cart_item       PRIMARY KEY (customer_id, sku_id),
  CONSTRAINT fk_cart_customer   FOREIGN KEY (customer_id) REFERENCES customer (customer_id)
                                ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_cart_sku        FOREIGN KEY (sku_id) REFERENCES sku (sku_id)
                                ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_cart_qty        CHECK (quantity BETWEEN 1 AND 10)
) ENGINE = InnoDB;

-- The shipping address is copied into the order on purpose: it records
-- where THIS order went, even if the customer moves later. It depends on
-- order_id, not on customer_id, so it is not a transitive dependency.
-- Only the card's last 4 digits are kept (never the full number or CVC).
CREATE TABLE customer_order (
  order_id         INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  customer_id      INT UNSIGNED      NOT NULL,
  placed_at        DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  promo_id         SMALLINT UNSIGNED NULL,
  discount_amount  DECIMAL(10,2)     NOT NULL DEFAULT 0,
  ship_street      VARCHAR(120)      NOT NULL,
  ship_city        VARCHAR(60)       NOT NULL,
  ship_country     VARCHAR(60)       NOT NULL,
  card_holder      VARCHAR(80)       NOT NULL,
  card_last4       CHAR(4)           NOT NULL,
  CONSTRAINT pk_customer_order   PRIMARY KEY (order_id),
  CONSTRAINT fk_order_customer   FOREIGN KEY (customer_id) REFERENCES customer (customer_id)
                                 ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_order_promo      FOREIGN KEY (promo_id) REFERENCES promo_code (promo_id)
                                 ON UPDATE RESTRICT ON DELETE RESTRICT,  -- no cascade: MySQL forbids it with ck_order_promo_disc
  CONSTRAINT ck_order_discount   CHECK (discount_amount >= 0),
  CONSTRAINT ck_order_promo_disc CHECK (promo_id IS NOT NULL OR discount_amount = 0),
  CONSTRAINT ck_order_last4      CHECK (card_last4 REGEXP '^[0-9]{4}$'),
  CONSTRAINT ck_order_country    CHECK (ship_country = 'Egypt'),
  CONSTRAINT ck_order_street     CHECK (CHAR_LENGTH(TRIM(ship_street)) >= 5),
  CONSTRAINT ck_order_city       CHECK (ship_city IN ('Alexandria', 'Cairo', 'Giza', '6th of October', 'New Cairo', 'Sheikh Zayed', 'Aswan', 'Asyut', 'Banha',
                                    'Beni Suef', 'Damanhur', 'Damietta', 'El Alamein', 'El Arish', 'Faiyum', 'Hurghada', 'Ismailia',
                                    'Kafr El Sheikh', 'Luxor', 'Mansoura', 'Marsa Matruh', 'Minya', 'Port Said', 'Qena',
                                    'Sharm El Sheikh', 'Shebin El Kom', 'Sohag', 'Suez', 'Tanta', 'Zagazig')),
  CONSTRAINT ck_order_holder     CHECK (CHAR_LENGTH(TRIM(card_holder)) >= 3 AND card_holder NOT REGEXP '[0-9]')
) ENGINE = InnoDB;

-- unit_price is the price paid at the time of sale, not today's catalogue
-- price, so it is a fact of the order line (not derivable from sku).
CREATE TABLE order_item (
  order_id    INT UNSIGNED      NOT NULL,
  sku_id      INT UNSIGNED      NOT NULL,
  quantity    SMALLINT UNSIGNED NOT NULL,
  unit_price  DECIMAL(10,2)     NOT NULL,
  CONSTRAINT pk_order_item       PRIMARY KEY (order_id, sku_id),
  CONSTRAINT fk_oitem_order      FOREIGN KEY (order_id) REFERENCES customer_order (order_id)
                                 ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_oitem_sku        FOREIGN KEY (sku_id) REFERENCES sku (sku_id)
                                 ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_oitem_qty        CHECK (quantity > 0),
  CONSTRAINT ck_oitem_price      CHECK (unit_price > 0)
) ENGINE = InnoDB;

-- Indexes for searching and reports (foreign keys are indexed automatically).
CREATE INDEX ix_product_name       ON product (name);
CREATE INDEX ix_order_placed       ON customer_order (placed_at);
CREATE INDEX ix_sorder_status      ON supplier_order (status, placed_at);

-- =====================================================================
--  Views (derived data is computed, never stored)
-- =====================================================================
CREATE VIEW v_order_total AS
SELECT o.order_id,
       o.customer_id,
       o.placed_at,
       o.promo_id,
       SUM(i.quantity)                                AS items,
       SUM(i.quantity * i.unit_price)                 AS subtotal,
       o.discount_amount,
       SUM(i.quantity * i.unit_price) - o.discount_amount AS total
FROM customer_order o
JOIN order_item i ON i.order_id = o.order_id
GROUP BY o.order_id;

CREATE VIEW v_sku_stock AS
SELECT s.sku_id, s.product_id, p.name AS product_name, sp.supplier_id, sp.name AS house,
       s.size_ml, s.price, s.stock_qty, s.reorder_level, s.reorder_qty, p.is_active,
       CASE WHEN s.stock_qty = 0 THEN 'out'
            WHEN s.stock_qty < s.reorder_level THEN 'low'
            ELSE 'ok' END AS stock_status,
       (SELECT so.supplier_order_id FROM supplier_order so
         WHERE so.sku_id = s.sku_id AND so.status = 'pending' LIMIT 1) AS pending_order_id
FROM sku s
JOIN product  p  ON p.product_id = s.product_id
JOIN supplier sp ON sp.supplier_id = p.supplier_id;

CREATE VIEW v_promo_usage AS
SELECT pc.promo_id, pc.code, pc.discount_type, pc.discount_value, pc.max_uses,
       pc.starts_at, pc.ends_at, pc.is_active,
       COUNT(t.order_id)                    AS times_used,
       COUNT(DISTINCT t.customer_id)        AS customers,
       COALESCE(SUM(t.discount_amount), 0)  AS discount_given,
       COALESCE(SUM(t.total), 0)            AS revenue
FROM promo_code pc
LEFT JOIN v_order_total t ON t.promo_id = pc.promo_id
GROUP BY pc.promo_id;

-- =====================================================================
--  Triggers (business rules enforced inside the database)
-- =====================================================================
DELIMITER $$

-- T1. A customer row may only extend an account whose role is 'customer'.
CREATE TRIGGER trg_customer_role
BEFORE INSERT ON customer FOR EACH ROW
BEGIN
  IF (SELECT role FROM account WHERE account_id = NEW.customer_id) <> 'customer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only customer accounts can have customer details.';
  END IF;
END$$

-- T1b. An account keeps its role: a customer cannot become an admin (or back).
CREATE TRIGGER trg_account_role_fixed
BEFORE UPDATE ON account FOR EACH ROW
BEGIN
  IF NEW.role <> OLD.role THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An account cannot change between customer and admin.';
  END IF;
END$$

-- T2. Stock may never go below zero; say which bottle ran out.
CREATE TRIGGER trg_sku_no_negative_stock
BEFORE UPDATE ON sku FOR EACH ROW
BEGIN
  DECLARE v_msg VARCHAR(255);
  IF NEW.stock_qty < 0 THEN
    SELECT CONCAT('Not enough stock: only ', OLD.stock_qty, ' left of ', p.name, ' ', OLD.size_ml, ' ml.')
      INTO v_msg FROM product p WHERE p.product_id = OLD.product_id;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
  END IF;
END$$

-- T3. Automatic reorder: when a sale takes the stock of a SKU below its
--     reorder level, place a supplier order for reorder_qty bottles
--     (unless one is already pending for that SKU).
CREATE TRIGGER trg_sku_auto_reorder
AFTER UPDATE ON sku FOR EACH ROW
BEGIN
  IF NEW.stock_qty < NEW.reorder_level
     AND NEW.stock_qty < OLD.stock_qty
     AND NOT EXISTS (SELECT 1 FROM supplier_order
                      WHERE sku_id = NEW.sku_id AND status = 'pending') THEN
    INSERT INTO supplier_order (sku_id, quantity, status, placed_at, placed_by)
    VALUES (NEW.sku_id, NEW.reorder_qty, 'pending', NOW(), NULL);
  END IF;
END$$

-- T4. A new supplier order must start as pending, and only one pending
--     order per SKU may exist; the person placing it must be an admin.
CREATE TRIGGER trg_supplier_order_new
BEFORE INSERT ON supplier_order FOR EACH ROW
BEGIN
  IF NEW.status <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A supplier order must be placed as pending.';
  END IF;
  IF EXISTS (SELECT 1 FROM supplier_order WHERE sku_id = NEW.sku_id AND status = 'pending') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This size already has a pending supplier order.';
  END IF;
  IF NEW.placed_by IS NOT NULL
     AND (SELECT role FROM account WHERE account_id = NEW.placed_by) <> 'admin' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only admins can place supplier orders.';
  END IF;
END$$

-- T5. A supplier order can only move pending -> confirmed or pending -> cancelled,
--     once. The resolution time is stamped automatically.
CREATE TRIGGER trg_supplier_order_status
BEFORE UPDATE ON supplier_order FOR EACH ROW
BEGIN
  IF OLD.status <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This supplier order is already closed and cannot change.';
  END IF;
  IF NEW.sku_id <> OLD.sku_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The product of a supplier order cannot change.';
  END IF;
  IF NEW.status <> 'pending' AND NEW.resolved_at IS NULL THEN
    SET NEW.resolved_at = NOW();
  END IF;
  IF NEW.resolved_by IS NOT NULL
     AND (SELECT role FROM account WHERE account_id = NEW.resolved_by) <> 'admin' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only admins can confirm or cancel supplier orders.';
  END IF;
END$$

-- T6. Confirming a supplier order (the delivery arrived) adds its bottles to stock.
CREATE TRIGGER trg_supplier_order_received
AFTER UPDATE ON supplier_order FOR EACH ROW
BEGIN
  IF OLD.status = 'pending' AND NEW.status = 'confirmed' THEN
    UPDATE sku SET stock_qty = stock_qty + NEW.quantity WHERE sku_id = NEW.sku_id;
  END IF;
END$$

-- T7/T8. The cart cannot hold more bottles than are in stock, nor retired products.
CREATE TRIGGER trg_cart_check_insert
BEFORE INSERT ON cart_item FOR EACH ROW
BEGIN
  DECLARE v_stock INT; DECLARE v_active BOOLEAN; DECLARE v_msg VARCHAR(255);
  SELECT s.stock_qty, p.is_active INTO v_stock, v_active
    FROM sku s JOIN product p ON p.product_id = s.product_id WHERE s.sku_id = NEW.sku_id;
  IF NOT v_active THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This fragrance is no longer sold.';
  END IF;
  IF NEW.quantity > v_stock THEN
    SET v_msg = IF(v_stock = 0, 'This size is sold out right now.', CONCAT('Only ', v_stock, ' left in stock.'));
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
  END IF;
END$$

CREATE TRIGGER trg_cart_check_update
BEFORE UPDATE ON cart_item FOR EACH ROW
BEGIN
  DECLARE v_stock INT; DECLARE v_active BOOLEAN; DECLARE v_msg VARCHAR(255);
  SELECT s.stock_qty, p.is_active INTO v_stock, v_active
    FROM sku s JOIN product p ON p.product_id = s.product_id WHERE s.sku_id = NEW.sku_id;
  IF NOT v_active AND NEW.quantity > OLD.quantity THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This fragrance is no longer sold.';
  END IF;
  IF NEW.quantity > v_stock THEN
    SET v_msg = IF(v_stock = 0, 'This size is sold out right now.', CONCAT('Only ', v_stock, ' left in stock.'));
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
  END IF;
END$$

-- T8b. Only an admin can create a promo code.
CREATE TRIGGER trg_promo_creator
BEFORE INSERT ON promo_code FOR EACH ROW
BEGIN
  IF (SELECT role FROM account WHERE account_id = NEW.created_by) <> 'admin' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only admins can create promo codes.';
  END IF;
END$$

-- T9. An order may use a promo code only if the code is active, inside its
--     dates, under its usage limit and (if one per customer) not used before
--     by this customer. Checked against the order's own date.
CREATE TRIGGER trg_order_promo_rules
BEFORE INSERT ON customer_order FOR EACH ROW
BEGIN
  DECLARE v_active BOOLEAN; DECLARE v_start DATETIME; DECLARE v_end DATETIME;
  DECLARE v_max INT; DECLARE v_once BOOLEAN; DECLARE v_used INT;
  IF NEW.promo_id IS NOT NULL THEN
    SELECT is_active, starts_at, ends_at, max_uses, one_per_customer
      INTO v_active, v_start, v_end, v_max, v_once
      FROM promo_code WHERE promo_id = NEW.promo_id;
    IF NOT v_active THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This promo code is switched off.';
    END IF;
    IF NEW.placed_at < v_start OR NEW.placed_at > v_end THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This promo code is not valid on this date.';
    END IF;
    SELECT COUNT(*) INTO v_used FROM customer_order WHERE promo_id = NEW.promo_id;
    IF v_max IS NOT NULL AND v_used >= v_max THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This promo code has reached its usage limit.';
    END IF;
    IF v_once AND EXISTS (SELECT 1 FROM customer_order
                           WHERE promo_id = NEW.promo_id AND customer_id = NEW.customer_id) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You have already used this promo code.';
    END IF;
  END IF;
END$$

-- T10. Selling a bottle takes it out of stock. If there is not enough stock,
--      T2 stops the statement, and the checkout transaction rolls back.
CREATE TRIGGER trg_order_item_take_stock
AFTER INSERT ON order_item FOR EACH ROW
BEGIN
  -- CAST: quantity is unsigned; signed maths lets T2 report the shortage.
  UPDATE sku SET stock_qty = stock_qty - CAST(NEW.quantity AS SIGNED) WHERE sku_id = NEW.sku_id;
END$$

-- T11. Orders are history: once placed, an order and its lines can be neither
--      edited nor deleted (sales reports and stock stay true).
CREATE TRIGGER trg_order_item_frozen
BEFORE UPDATE ON order_item FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Order lines cannot be changed after checkout.';
END$$

CREATE TRIGGER trg_order_item_no_delete
BEFORE DELETE ON order_item FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Order lines cannot be deleted after checkout.';
END$$

CREATE TRIGGER trg_order_frozen
BEFORE UPDATE ON customer_order FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An order cannot be changed after checkout.';
END$$

CREATE TRIGGER trg_order_no_delete
BEFORE DELETE ON customer_order FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An order cannot be deleted after checkout.';
END$$

-- =====================================================================
--  Stored procedure: checkout as ONE transaction (all or nothing)
-- =====================================================================
-- Turns the customer's cart into an order: locks the bottles, prices the
-- lines, applies the promo code, takes the stock (via T10) and empties the
-- cart. Any failure (sold out, bad promo, ...) rolls everything back.
CREATE PROCEDURE sp_checkout (
  IN  p_customer_id  INT UNSIGNED,
  IN  p_promo_code   VARCHAR(20),
  IN  p_card_holder  VARCHAR(80),
  IN  p_card_last4   CHAR(4),
  IN  p_street       VARCHAR(120),
  IN  p_city         VARCHAR(60),
  IN  p_country      VARCHAR(60),
  OUT p_order_id     INT UNSIGNED
)
BEGIN
  DECLARE v_lines     INT DEFAULT 0;
  DECLARE v_subtotal  DECIMAL(10,2) DEFAULT 0;
  DECLARE v_promo_id  SMALLINT UNSIGNED DEFAULT NULL;
  DECLARE v_type      VARCHAR(7);
  DECLARE v_value     DECIMAL(10,2);
  DECLARE v_min       DECIMAL(10,2);
  DECLARE v_discount  DECIMAL(10,2) DEFAULT 0;
  DECLARE v_now       DATETIME DEFAULT NOW();
  DECLARE v_msg       VARCHAR(255);
  DECLARE v_done      BOOLEAN DEFAULT FALSE;
  DECLARE v_sku       INT UNSIGNED;
  DECLARE v_qty       SMALLINT UNSIGNED;
  DECLARE v_price     DECIMAL(10,2);
  DECLARE cur_cart CURSOR FOR
    SELECT c.sku_id, c.quantity, s.price
      FROM cart_item c JOIN sku s ON s.sku_id = c.sku_id
     WHERE c.customer_id = p_customer_id
     ORDER BY c.sku_id;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = TRUE;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  -- Lock every bottle in the cart so two customers cannot buy the last one.
  SELECT COUNT(*), COALESCE(SUM(c.quantity * s.price), 0)
    INTO v_lines, v_subtotal
    FROM cart_item c JOIN sku s ON s.sku_id = c.sku_id
   WHERE c.customer_id = p_customer_id
   FOR UPDATE;

  IF v_lines = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Your cart is empty.';
  END IF;

  IF EXISTS (SELECT 1 FROM cart_item c JOIN sku s ON s.sku_id = c.sku_id
               JOIN product p ON p.product_id = s.product_id
              WHERE c.customer_id = p_customer_id AND NOT p.is_active) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Your cart has a fragrance that is no longer sold.';
  END IF;

  -- Promo code: lock its row so its usage limit cannot be overrun.
  IF p_promo_code IS NOT NULL AND TRIM(p_promo_code) <> '' THEN
    SELECT promo_id, discount_type, discount_value, min_order_total
      INTO v_promo_id, v_type, v_value, v_min
      FROM promo_code WHERE code = UPPER(TRIM(p_promo_code))
      FOR UPDATE;
    IF v_promo_id IS NULL THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'That promo code does not exist.';
    END IF;
    IF v_subtotal < v_min THEN
      SET v_msg = CONCAT('This promo code needs an order of at least ', v_min, ' EGP.');
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
    END IF;
    SET v_discount = IF(v_type = 'percent', ROUND(v_subtotal * v_value / 100, 2), LEAST(v_value, v_subtotal));
  END IF;

  -- T9 validates the promo rules on this insert.
  INSERT INTO customer_order (customer_id, placed_at, promo_id, discount_amount,
                              ship_street, ship_city, ship_country, card_holder, card_last4)
  VALUES (p_customer_id, v_now, v_promo_id, v_discount,
          p_street, p_city, p_country, p_card_holder, p_card_last4);
  SET p_order_id = LAST_INSERT_ID();

  -- One order line per cart line, at today's price; T10 takes the stock.
  SET v_done = FALSE;   -- the promo lookup above may have raised NOT FOUND
  OPEN cur_cart;
  read_cart: LOOP
    FETCH cur_cart INTO v_sku, v_qty, v_price;
    IF v_done THEN LEAVE read_cart; END IF;
    INSERT INTO order_item (order_id, sku_id, quantity, unit_price)
    VALUES (p_order_id, v_sku, v_qty, v_price);
  END LOOP;
  CLOSE cur_cart;

  DELETE FROM cart_item WHERE customer_id = p_customer_id;

  COMMIT;
END$$

DELIMITER ;
