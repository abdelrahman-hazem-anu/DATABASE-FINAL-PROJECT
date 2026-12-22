# Maison: E-Commerce Order Processing System

Alexandria National University · Faculty of Engineering · Introduction to Database Systems · Fall 2026

**Live website:** https://maison-web-production-ea1ff7fe.up.railway.app/  
**Full report:** [report.pdf](report.pdf)

Maison is an online perfume store in Egypt. It sells 50 fragrances from 10 perfume houses, with 127 different bottle options. Each bottle size has its own price, available stock and reorder level. The website includes an interactive 3D showroom where customers can explore fragrances from different perfume houses.

Customers search and filter the catalogue, select bottle sizes, fill their shopping bag and pay by card. Admins manage fragrances, stock, supplier orders, promo codes and sales reports, on a computer or a phone.

**Built with:** MySQL 8 · Node.js and Express · React, Vite and Three.js

![Maison shop](screenshots/01-shop.jpg)

## Contents

1. [Team, roles and contributions](#team-roles-and-contributions)
2. [Features](#features)
3. [Entity–relationship diagram](#entityrelationship-diagram)
4. [Database design](#database-design)
5. [How to run it](#how-to-run-it)
6. [Test logins, card and promo codes](#test-logins-card-and-promo-codes)
7. [Project files](#project-files)
8. [Screenshots](#screenshots)

## Team, roles and contributions

| Member | ID | Role | What they did |
|---|---|---|---|
| Abdelrahman Hazem | 2304275 | Database design and fragrance catalogue | Designed the ER diagram, developed the relational schema, normalized the database and implemented fragrance search and filtering. |
| Abdelrahman Adel | 2304028 | Inventory and supplier management | Developed the stock dashboard, implemented bottle-size inventory management and created triggers for automatic reordering and supplier deliveries. |
| Youssef Mosaad | 2304034 | Customer accounts and order processing | Implemented registration, login, shopping bag functionality and the `sp_checkout` stored procedure for secure transaction processing. |
| Mohamed El Sayed | 2304061 | Promo codes and sales reporting | Developed the promo code management dashboard, implemented discount validation rules and created sales, customer ranking and inventory report queries. |

**Help from outside the team and AI tools:** ChatGPT assisted with README preparation and formatting.

## Features

T1–T11 are the [triggers](#triggers) listed under Database design.

| # | Requirement | In the website | In the database |
|---|---|---|---|
| A1 | Add and update fragrances | Dashboard → Products → New product / Edit | `product`, `sku`, `note`, `product_note` (one transaction) |
| A2 | Track stock and reorder levels | Dashboard → Stock | `v_sku_stock`, T2 (no negative stock) |
| A3 | Place and confirm supplier orders | Dashboard → Supplier orders → New supplier order / Mark received | T3 auto-reorder, T4–T6 (confirmation adds stock) |
| A4 | Promo codes | Dashboard → Promo codes | `promo_code`, `v_promo_usage`, T8b, T9 |
| A5 | Reports | Dashboard → Reports | Monthly sales, daily sales, top 5 customers, top 10 best sellers, pending orders, promo usage and frequently reordered bottle sizes |
| C1 | Sign up, log in, log out, edit account | Sign up / Log in / Account | `account`, `customer`, T1, T1b and validation constraints |
| C2 | Search and browse fragrances | Showroom and Shop → Search and filters | Joins over `product`, `supplier`, `scent_family`, `sku`, `note` and `product_note` |
| C3 | Shopping bag | Bag | `cart_item`, T7/T8 (stock and active-product checks) |
| C4 | Checkout, payment and promo code | Checkout | `sp_checkout`: one transaction with row locks, T9, T10 |
| C5 | Past orders | Orders | `v_order_total`, T11 (orders cannot be changed or deleted) |

## Entity–relationship diagram

![Entity-relationship diagram in Chen notation](ERD-Chen.png)

The diagram uses Chen notation and shows 10 entities and 13 relationships. Rectangles are entities, diamonds are relationships and ovals are attributes. Underlined attributes are keys, dashed ovals are derived, and a double line means total participation. Foreign keys are not drawn, because the diamonds already show the links.

Three relationships are many-to-many and become tables of their own: `HAS_NOTE` is `product_note`, `IN_BAG` is `cart_item` and `CONTAINS` is `order_item`. That makes 13 tables.

Each fragrance can have multiple bottle sizes, with independent prices and stock quantities. Fragrances can also share scent notes through the `HAS_NOTE` relationship.

The same design with every table, column and type is in section 3 of [report.pdf](report.pdf).

## Database design

The database `maison_store` has **13 tables, 3 views, 16 triggers and 1 stored procedure**.

### Relational schema

Primary keys are in **bold**. → marks a foreign key.

- `account` (**account_id**, email, password_hash, role, first_name, last_name, created_at)
- `customer` (**customer_id** → account, phone, street, city, country)
- `supplier` (**supplier_id**, name, city, country, contact_name, email, phone, lead_days)
- `scent_family` (**family_id**, name, description)
- `product` (**product_id**, name, supplier_id → supplier, family_id → scent_family, concentration, audience, launch_year, description, accent_hex, is_active, created_at)
- `sku` (**sku_id**, product_id → product, size_ml, price, stock_qty, reorder_level, reorder_qty)
- `note` (**note_id**, name)
- `product_note` (**product_id** → product, **note_id** → note, layer)
- `supplier_order` (**supplier_order_id**, sku_id → sku, quantity, status, placed_at, placed_by → account, resolved_at, resolved_by → account)
- `promo_code` (**promo_id**, code, description, discount_type, discount_value, min_order_total, max_uses, one_per_customer, starts_at, ends_at, is_active, created_by → account, created_at)
- `cart_item` (**customer_id** → customer, **sku_id** → sku, quantity, added_at)
- `customer_order` (**order_id**, customer_id → customer, placed_at, promo_id → promo_code, discount_amount, ship_street, ship_city, ship_country, card_holder, card_last4)
- `order_item` (**order_id** → customer_order, **sku_id** → sku, quantity, unit_price)

### Normalization

The database is designed to satisfy third normal form (3NF) and Boyce–Codd normal form (BCNF).

- **1NF:** Multiple bottle sizes and fragrance notes are separated into individual rows in `sku` and `product_note`.
- **2NF:** Order quantities and purchase prices depend on the complete composite key of `order_item`.
- **3NF:** Supplier details, scent families and fragrance information are stored separately to eliminate transitive dependencies.
- **BCNF:** The schema is designed so that every determinant is a candidate key.

The step-by-step explanation is in section 5 of [report.pdf](report.pdf).

### Constraints and transactions

- **Constraints:** Primary, foreign, unique and CHECK constraints maintain valid database values.
- **Triggers:** Prevent negative stock, automate reordering, update stock upon delivery, enforce promo rules and protect completed orders.
- **Checkout:** `sp_checkout` processes the entire order in one transaction and locks the required rows to prevent customers from purchasing the same remaining bottle.
- **Order history:** Delivery addresses and purchase prices are saved at checkout to preserve historical order information.
- **Other transactions:** Account changes and fragrance editing keep related database records synchronized.

### Triggers

| # | Rule |
|---|---|
| T1, T1b | Only customer accounts can have customer profiles, and account roles cannot be changed. |
| T2 | Prevents stock quantities from becoming negative. |
| T3 | Automatically places a supplier order when stock drops below the reorder level and no pending order exists. |
| T4, T5 | Allows only one pending supplier order per bottle size and controls order status changes. |
| T6 | Adds delivered bottles to available stock when a supplier order is confirmed. |
| T7, T8 | Checks product availability and stock quantities when shopping bag items are added or updated. |
| T8b | Restricts promo code creation to administrators. |
| T9 | Validates promo code dates, activation status and usage limits. |
| T10 | Deducts purchased quantities from stock when order items are inserted. |
| T11 | Prevents updates and deletions of completed orders and their order items. |

### Views

| View | What it shows |
|---|---|
| `v_order_total` | Total bottle quantity, subtotal, discount and final amount for each order |
| `v_sku_stock` | Available stock, stock status, reorder levels and pending supplier orders for every bottle size |
| `v_promo_usage` | Promo code usage, unique customers, total discounts and generated revenue |

## How to run it

Install **MySQL 8.0.16 or newer** and **Node.js 18 or newer** with npm.

The project was tested with MySQL 8.0.46 and Node.js 24.

### 1. Create the database

> **Warning:** Running `database_DDL.sql` drops and recreates `maison_store`. Back up any existing data before running it.

Open a terminal in the project folder containing both SQL files.

Run the DDL file first to create the database structure, followed by the DML file to insert the sample data.

**Command Prompt, macOS or Linux**

```bash
mysql -u root -p < database_DDL.sql
mysql -u root -p maison_store < database_DML.sql
```

**Windows PowerShell**

```powershell
mysql -u root -p -e "source database_DDL.sql"
mysql -u root -p maison_store -e "source database_DML.sql"
```

**MySQL Workbench**

1. Select File → Open SQL Script.
2. Open and execute `database_DDL.sql`.
3. Open and execute `database_DML.sql`.
4. Refresh the Schemas panel.
5. Confirm that `maison_store` appears.

Use a MySQL account with permission to create databases, triggers and stored procedures.

If the `mysql` command is unavailable, use the full executable path or run the scripts through MySQL Workbench.

### 2. Connect the website

From the project folder, run the following commands.

**Windows**

```powershell
cd website
copy .env.example .env
```

**macOS or Linux**

```bash
cd website
cp .env.example .env
```

If a `.env` file already exists, keep it and verify its settings.

Open `website/.env` in a text editor and enter your MySQL password in `DB_PASSWORD`. Change `DB_USER` if your MySQL username is different from `root`.

### 3. Install and start

Inside the `website/` folder, run:

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

Press `Ctrl + C` to stop the server.

If the website cannot connect to the database, check that MySQL is running, the `maison_store` database exists and the credentials in `.env` are correct.

### Other commands

| Command in `website/` | What it does |
|---|---|
| `npm run dev` | Starts the API and development website at [http://localhost:5180](http://localhost:5180) with live reload |
| `npm run build` | Builds the React application inside `website/dist/` |
| `npm run server` | Starts the Express server |
| `npm run client` | Starts the Vite development server |

### Order emails (optional)

The website supports order notifications through [Resend](https://resend.com).

Add the following settings to `website/.env` and restart the server.

```ini
RESEND_API_KEY=re_...
ORDER_EMAIL_TO=you@example.com
```

Leave `ORDER_EMAIL_TO` empty to notify all administrators.

Checkout continues to work without an API key, with email notifications disabled.

## Test logins, card and promo codes

These accounts are included in [database_DML.sql](database_DML.sql) for local testing.

On the live website the customer logins work, but the two sample admin accounts are refused because their passwords are public. Use a local copy to try the admin dashboard.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@maison.test` | `Maison#Admin26` |
| Admin | `omar.admin@maison.test` | `Maison#Admin26` |
| Customer | `salma.nabil@gmail.com` | `Maison#2026` |
| Customer | `youssefkamal95@yahoo.com` | `Maison#2026` |

All sample customer accounts use `Maison#2026`.

**Test card**

| Field | Value |
|---|---|
| Card number | `4242 4242 4242 4242` |
| Expiry date | Any future date |
| CVV | Any three digits |
| Cardholder name | Any valid name |

The checkout process validates the card number using the Luhn algorithm. The database stores only the cardholder's name and the last four digits of the card.

**Promo codes**

Promo code dates are calculated relative to the database import date. The following results apply immediately after importing the sample data.

| Promo code | Result |
|---|---|
| `WELCOME10` | 10% discount, once per customer |
| `NILE500` | 500 EGP discount on orders of at least 4,000 EGP, once per customer with a maximum of 40 uses |
| `OUDNIGHTS25` | Scheduled to start 12 days after import |
| `RAMADAN20` | Expired promo code |
| `FIRSTSPRAY15` | All five available uses have been consumed |
| `STAFF30` | Disabled by an administrator |

### Tips for testing

- Salma has already used `WELCOME10` and `NILE500`. Use her account to test discount rejection.
- Create a new customer account to test successful promo code application.
- Register using a supported email provider, an Egyptian mobile number and a city from the available delivery list.
- Pull the desk lamp's cord on the login and registration screens to reveal or hide the form.

## Project files

| File or folder | What it contains |
|---|---|
| [report.pdf](report.pdf) | Project requirements, ERD, relational schema, normalization, constraints, report queries and website screenshots |
| [database_DDL.sql](database_DDL.sql) | Database creation, 13 tables, constraints, 3 views, 16 triggers and the checkout stored procedure |
| [database_DML.sql](database_DML.sql) | Sample data containing 10 suppliers, 50 fragrances, 127 bottle options, 18 accounts, 240 previous orders and 6 promo codes |
| [ERD-Chen.png](ERD-Chen.png) | Entity–relationship diagram in Chen notation |
| [Maison-ERD.drawio](Maison-ERD.drawio) | The same design as tables with columns and types, editable in draw.io |
| [screenshots/](screenshots/) | 37 website screenshots, including 27 desktop and 10 mobile screenshots |
| [website/client/](website/client/) | React storefront, interactive 3D showroom and administration dashboard |
| [website/client/public/bottles/](website/client/public/bottles/) | Fragrance bottle images |
| [website/server/](website/server/) | Express API, database connection and order notification functionality |
| [website/shared/](website/shared/) | Validation rules shared between the front end and back end |
| [website/.env.example](website/.env.example) | Database and server configuration template |
| [website/package.json](website/package.json) | Project dependencies and execution commands |
| [website/railway.json](website/railway.json) | Railway deployment configuration |

## Screenshots

### Shop and account

#### Shop

![Shop](screenshots/01-shop.jpg)

#### 3D showroom

![3D showroom](screenshots/02-showroom.jpg)

#### Search

![Search](screenshots/03-search.jpg)

#### Filters

![Filters](screenshots/04-filter.jpg)

#### Product page

![Product page](screenshots/05-product.jpg)

#### Sold-out product

![Sold-out product](screenshots/09-sold-out.jpg)

#### Log in

![Log in](screenshots/06-login.jpg)

#### Sign up

![Sign up](screenshots/07-signup.jpg)

### Shopping bag, checkout and orders

#### Shopping bag

![Shopping bag](screenshots/08-cart.jpg)

#### Refused promo code

![Refused promo code](screenshots/10-checkout-promo-refused.jpg)

#### Checkout

![Checkout](screenshots/11-checkout.jpg)

#### Order placed

![Order placed](screenshots/12-order-placed.jpg)

#### Account

![Account](screenshots/13-account.jpg)

#### Past orders

![Past orders](screenshots/14-orders.jpg)

### Admin dashboard

#### Overview

![Overview](screenshots/15-admin-overview.jpg)

#### Products

![Products](screenshots/16-admin-products.jpg)

#### Edit a product

![Edit a product](screenshots/17-admin-product-edit.jpg)

#### New product

![New product](screenshots/18-admin-product-new.jpg)

#### Stock

![Stock](screenshots/19-admin-stock.jpg)

#### Supplier orders

![Supplier orders](screenshots/20-admin-supplier-orders.jpg)

#### Promo codes

![Promo codes](screenshots/21-admin-promos.jpg)

#### New promo code

![New promo code](screenshots/22-admin-promo-new.jpg)

#### Reports

![Reports](screenshots/23-admin-reports.jpg)

### On a phone

| Home | Showroom | Product | Orders |
|---|---|---|---|
| ![Home](screenshots/24-phone-home.jpg) | ![Showroom](screenshots/25-phone-showroom.jpg) | ![Product](screenshots/26-phone-product.jpg) | ![Orders](screenshots/27-phone-orders.jpg) |

| Admin overview | Stock | Reports | Product editor |
|---|---|---|---|
| ![Admin overview](screenshots/28-phone-admin-overview.jpg) | ![Stock](screenshots/29-phone-admin-stock.jpg) | ![Reports](screenshots/30-phone-admin-reports.jpg) | ![Product editor](screenshots/31-phone-admin-product-edit.jpg) |

### Opening animation

Scroll down the home page to move through the opening animation. It plays once per browser tab.

To replay it, append `/#/?intro=1` to the website address or [replay the animation locally](http://localhost:3000/#/?intro=1).

#### Eros

![Eros](screenshots/32-film-eros.jpg)

#### Scandal

![Scandal](screenshots/33-film-scandal.jpg)

#### Ultra Male

![Ultra Male](screenshots/34-film-ultra-male.jpg)

#### Showroom shelf

![Showroom shelf](screenshots/35-film-shelf.jpg)

| Eros | Scandal |
|---|---|
| ![Eros on a phone](screenshots/36-phone-film-eros.jpg) | ![Scandal on a phone](screenshots/37-phone-film-scandal.jpg) |
