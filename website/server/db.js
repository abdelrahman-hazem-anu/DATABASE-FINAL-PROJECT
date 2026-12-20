import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

// MySQL 8 logs in with caching_sha2_password. The first login after MySQL restarts needs the server's
// public key, which may only be fetched where nobody can sit in between: MySQL on this same computer,
// or Railway's private network (*.railway.internal). Without this the site cannot reconnect after a restart.
const DB_HOST = process.env.DB_HOST || 'localhost';
const TRUSTED_HOST = ['localhost', '127.0.0.1', '::1'].includes(DB_HOST) || DB_HOST.endsWith('.railway.internal');

export const pool = mysql.createPool({
  host: DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  allowPublicKeyRetrieval: TRUSTED_HOST,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'maison_store',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4_0900_ai_ci', // same collation as the tables and views
  decimalNumbers: true, // DECIMAL columns come back as numbers
});

/** Run one statement and return its rows. */
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * Run several statements as ONE transaction: all succeed or none do.
 * fn receives a connection; anything it throws rolls the transaction back.
 */
export async function transaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Friendly text for each CHECK constraint, shown when the database rejects a value.
const CHECK_MESSAGES = {
  ck_account_email: 'Enter a valid email address.',
  ck_account_email_provider: 'Use an email from a real provider such as Gmail, Yahoo, Outlook or iCloud.',
  ck_account_email_lower: 'Email addresses are saved in lower case.',
  ck_account_names: 'Names can only use letters, spaces, hyphens and apostrophes (at least 2 letters).',
  ck_account_hash: 'The password could not be stored safely. Please try again.',
  ck_customer_phone: 'Enter an Egyptian mobile number, like 010 1234 5678.',
  ck_customer_country: 'We deliver inside Egypt only.',
  ck_customer_street: 'Enter the full street address (at least 5 characters).',
  ck_customer_city: 'Pick a city from the list.',
  ck_supplier_email: 'Enter a valid supplier email.',
  ck_supplier_phone: 'Enter the supplier phone in international form, like +33 1 42 68 53 00.',
  ck_supplier_text: 'Supplier name, city, country and contact need at least 2 characters each.',
  ck_supplier_lead: 'Lead time must be between 1 and 90 days.',
  ck_family_name: 'A scent family needs a name.',
  ck_note_name: 'Notes need a name of at least 2 letters, without digits.',
  ck_product_conc: 'Pick a concentration from the list.',
  ck_product_year: 'Launch year must be between 1900 and 2100.',
  ck_product_hex: 'Colour must look like #7A1E3A.',
  ck_product_name: 'The product needs a name.',
  ck_product_desc: 'The description needs at least 20 characters.',
  ck_sku_size: 'Bottle size must be between 2 and 500 ml.',
  ck_sku_price: 'Price must be more than 0.',
  ck_sku_stock: 'Stock cannot be negative.',
  ck_sku_level: 'Reorder level cannot be negative.',
  ck_sku_reorder_qty: 'Reorder quantity must be larger than the reorder level, and at most 1000.',
  ck_sorder_qty: 'A supplier order is for 1 to 1000 bottles.',
  ck_promo_code_fmt: 'Codes use 3–20 capital letters or digits, no spaces.',
  ck_promo_type: 'Discount type must be percent or fixed.',
  ck_promo_value: 'A percent discount must be between 1 and 90; a fixed one more than 0.',
  ck_promo_min: 'Minimum order cannot be negative.',
  ck_promo_max_uses: 'Usage limit must be at least 1, or empty for unlimited.',
  ck_promo_dates: 'The end date must be after the start date.',
  ck_promo_desc: 'The promo needs a description of at least 5 characters.',
  ck_promo_fixed: 'A fixed discount needs a minimum order at least as large as the discount.',
  ck_cart_qty: 'You can have between 1 and 10 bottles of one size in your cart.',
  ck_order_last4: 'Card number is not valid.',
  ck_order_country: 'We deliver inside Egypt only.',
  ck_order_street: 'Enter the full street address (at least 5 characters).',
  ck_order_city: 'Pick a city from the list.',
  ck_order_holder: 'Write the name as it is printed on the card.',
  ck_account_role: 'Role must be customer or admin.',
  ck_product_audience: 'Choose Men, Women or Unisex.',
  ck_pnote_layer: 'Choose top, heart or base for each note.',
  ck_sorder_status: 'A supplier order is pending, confirmed or cancelled.',
  ck_sorder_resolved: 'A finished supplier order needs the time it was resolved.',
  ck_sorder_dates: 'A supplier order cannot be resolved before it was placed.',
  ck_order_discount: 'The discount cannot be negative.',
  ck_order_promo_disc: 'A discount needs a promo code.',
  ck_oitem_qty: 'Order at least 1 bottle.',
  ck_oitem_price: 'Order line prices must be more than 0.',
};

// Friendly text for each foreign key, shown when a linked record is missing.
const FK_MESSAGES = {
  fk_product_supplier: 'Pick a house / supplier from the list.',
  fk_product_family: 'Pick a scent family from the list.',
  fk_sorder_sku: 'That bottle size does not exist.',
  fk_cart_sku: 'That bottle size does not exist.',
  fk_oitem_sku: 'That bottle size does not exist.',
  fk_order_promo: 'That promo code does not exist.',
};

/** Turn a MySQL error into { status, message } for the API. */
export function describeDbError(err) {
  if (!err || !err.errno) return null;
  switch (err.errno) {
    case 1644: // SIGNAL SQLSTATE '45000' from a trigger or procedure
      return { status: 400, message: err.sqlMessage };
    case 3819: { // CHECK constraint violated
      const name = (err.sqlMessage.match(/'([^']+)'/) || [])[1];
      return { status: 400, message: CHECK_MESSAGES[name] || 'One of the values is not allowed.' };
    }
    case 1062: { // duplicate key
      const m = err.sqlMessage;
      if (m.includes('uq_account_email')) return { status: 409, message: 'An account with this email already exists.' };
      if (m.includes('uq_promo_code')) return { status: 409, message: 'A promo code with this name already exists.' };
      if (m.includes('uq_product_name_house')) return { status: 409, message: 'This house already has a fragrance with that name.' };
      if (m.includes('uq_sku_product_size')) return { status: 409, message: 'This fragrance already has that bottle size.' };
      if (m.includes('uq_supplier')) return { status: 409, message: 'A supplier with this name or email already exists.' };
      return { status: 409, message: 'That already exists.' };
    }
    case 1451: return { status: 409, message: 'This record is used elsewhere and cannot be removed.' };
    case 1452: { // foreign key: say which list the value should come from
      const m = err.sqlMessage;
      const which = Object.keys(FK_MESSAGES).find(k => m.includes(k));
      return { status: 400, message: which ? FK_MESSAGES[which] : 'A linked record does not exist.' };
    }
    case 1264: return { status: 400, message: 'One of the numbers is out of range.' };
    case 1048: return { status: 400, message: 'A required field is missing.' };
    case 1406: return { status: 400, message: 'One of the values is too long.' };
    default: return null;
  }
}
