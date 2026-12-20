# Maison: E-Commerce Order Processing System

Alexandria National University · Introduction to Database Systems · Fall 2026

[**Live website**](https://maison-web-production-ea1ff7fe.up.railway.app/) · [**Full report**](report.pdf)

Maison is an online perfume store in Egypt. Its 3D showroom has a shelf for each of ten perfume houses, from Afnan to Versace. The catalogue includes **50 fragrances** across **127 bottle options**. Each size has its own price, stock count and reorder level.

Customers can search by scent note, choose a bottle size, apply a promo code and review past orders. Admins manage the catalogue, track stock, confirm deliveries and view sales reports.

**Built with** MySQL 8 · Node.js and Express · React, Vite and Three.js

![Maison shop and fragrance catalogue](screenshots/01-shop.jpg)

## Contents

1. [Team](#team)
2. [Features](#features)
3. [Entity–relationship diagram](#entityrelationship-diagram)
4. [Database design](#database-design)
5. [How to run it](#how-to-run-it)
6. [Test logins, card and promo codes](#test-logins-card-and-promo-codes)
7. [Project files](#project-files)
8. [Screenshots](#screenshots)

## Team

| Team member | Student ID |
|---|---|
| Abdelrahman Hazem | 2304275 |
| Abdelrahman Adel | 2304028 |
| Youssef Mosaad | 2304034 |
| Mohamed El Sayed | 2304061 |

## Features

The labels T1–T11 refer to the [database triggers](#triggers).

| # | Requirement | In the website | In the database |
|---|---|---|---|
| A1 | Add and edit fragrances | Dashboard → Products → New product or Edit | One transaction saves the product, bottle sizes and scent notes in `product`, `sku`, `note` and `product_note` |
| A2 | Monitor stock by bottle size | Dashboard → Stock | `v_sku_stock` shows availability and reorder levels. T2 prevents negative stock |
| A3 | Place and confirm supplier orders | Dashboard → Supplier orders → New supplier order or Mark received | `supplier_order` and T3–T6 handle reorders and deliveries |
| A4 | Create and manage promo codes | Dashboard → Promo codes | `promo_code`, `v_promo_usage`, T8b and T9 |
| A5 | View sales and inventory reports | Dashboard → Reports | Queries show daily and monthly sales, the top 5 customers, top 10 best sellers, pending orders, promo usage and frequently reordered sizes |
| C1 | Register, log in and edit an account | Sign up, Log in and Account | `account` and `customer` store login and delivery details. T1 and T1b enforce roles |
| C2 | Browse and search fragrances | Showroom and Shop → Search and filters | Joins match names, houses, scent families, concentrations and notes. `v_sku_stock` shows availability |
| C3 | Save and edit the shopping bag | Bag → Change quantity or remove a bottle | `cart_item` keeps the bag between visits. T7 and T8 check availability |
| C4 | Apply a promo code and place an order | Checkout → Delivery, promo code and card details | `sp_checkout` locks rows and runs the order in one transaction with T9 and T10 |
| C5 | Review past orders | Orders → Select an order | `v_order_total` calculates totals. T11 protects saved orders and their lines |

## Entity–relationship diagram

![Maison database entities and their relationships](ERD.png)

The diagram uses crow’s-foot notation. One fragrance can have several bottle sizes, and each size has its own stock record. Open the [vector diagram](ERD.svg) to zoom in on the keys and relationships.

## Database design

The `maison_store` database has **13 tables, 3 views, 16 triggers and 1 stored procedure**.

### Relational schema

**Bold** marks primary key columns. An arrow (→) points to the table that a foreign key references.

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

Section 5 of the [report](report.pdf) explains how the schema reaches third normal form (3NF) and Boyce–Codd normal form (BCNF).

- **1NF** — Each bottle size has its own `sku` row. Each scent note and its layer have a separate `product_note` row for the fragrance.
- **2NF** — In `order_item`, the quantity and price paid depend on both the order and the bottle size.
- **3NF** — The `supplier` table holds each house’s contact details. Every fragrance from that house references the same supplier.

### Constraints and transactions

- **Constraints** keep email addresses unique and check delivery cities, phone numbers, prices and stock levels.
- **Checkout** locks the selected bottle sizes, checks stock and any promo code, saves the order and clears the bag. If any step fails, MySQL rolls back the transaction.
- **Order history** keeps the delivery address and the price paid at checkout. Later changes to the customer’s address or the catalogue price leave past orders intact.
- **Account and product updates** use transactions to keep related rows in sync.

### Triggers

| # | Rule |
|---|---|
| T1, T1b | Only customer accounts can have a customer profile. An account keeps its original role. |
| T2 | Stock cannot fall below zero. |
| T3 | When stock decreases below the reorder level, MySQL places a supplier order unless one is already pending for that size. |
| T4, T5 | Each size can have one pending supplier order. An admin can confirm or cancel it once. |
| T6 | Confirming a delivery adds the bottles to stock. |
| T7, T8 | Adding or updating a bag item checks that the fragrance is active and enough bottles are available. |
| T8b | Only admins can create promo codes. |
| T9 | A promo code must be active, within its dates and available under its overall and per-customer limits. |
| T10 | Each order line deducts the number of bottles sold from stock. |
| T11 | MySQL blocks edits and deletions of placed orders and their lines. |

### Views

| View | What it shows |
|---|---|
| `v_order_total` | Bottle count, subtotal, discount and final total for each order |
| `v_sku_stock` | Stock for each size, its status (out, low or ok) and any pending supplier order |
| `v_promo_usage` | Uses, distinct customers, total discounts and revenue for each promo code |

## How to run it

Install **MySQL 8.0.16 or newer** and **Node.js 18 or newer** with npm. The project was tested with MySQL 8.0.46 and Node.js 24.

### 1. Create the database

> **Warning** — `database_DDL.sql` drops and recreates `maison_store`. Back up any existing data you want to keep before running it.

Open a terminal in the folder containing both SQL files. Run the DDL first to create the schema, then the DML to load the sample data. Enter your MySQL password when prompted.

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

**MySQL Workbench** — Choose **File → Open SQL Script** and run `database_DDL.sql`, then `database_DML.sql`. Use an account with permission to create the database, triggers and stored procedure.

If your terminal cannot find `mysql`, use the full path to the executable or run the scripts in Workbench.

### 2. Connect the website

For a fresh Windows setup, run these commands from the project folder.

```powershell
cd website
copy .env.example .env
```

On macOS or Linux, use `cp .env.example .env` after entering `website/`. If you already have a `.env` file, keep it and check the settings.

In `website/.env`, set `DB_PASSWORD` to your MySQL password and change `DB_USER` if you use a different account from `root`.

### 3. Install and start

Run these commands inside `website/`.

```bash
npm install
npm start
```

Open [Maison on localhost](http://localhost:3000). Press `Ctrl + C` to stop the server. If the connection fails, check that MySQL is running, that `maison_store` exists and that the credentials in `.env` are correct.

### Other commands

| Command in `website/` | What it does |
|---|---|
| `npm run dev` | Starts the API and the [development site](http://localhost:5180) with live reload |
| `npm run build` | Builds the React front end in `website/dist/` |

### Order emails (optional)

To email order details to admins, add a [Resend](https://resend.com) API key to `website/.env` and restart the server.

```ini
RESEND_API_KEY=re_...
ORDER_EMAIL_TO=you@example.com
```

Leave `ORDER_EMAIL_TO` empty to notify every admin. Without an API key, checkout still works and the server skips sending email.

## Test logins, card and promo codes

These accounts come from [the sample data](database_DML.sql) for your local copy.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@maison.test` | `Maison#Admin26` |
| Admin | `omar.admin@maison.test` | `Maison#Admin26` |
| Customer | `salma.nabil@gmail.com` | `Maison#2026` |
| Customer | `youssefkamal95@yahoo.com` | `Maison#2026` |

All sample customers use `Maison#2026`.

**Test card** — Use `4242 4242 4242 4242`, a future expiry date and any three-digit security code. Checkout checks the number with the Luhn algorithm and saves only its last four digits along with the cardholder’s name.

Promo dates are relative to when you load the sample data. These results apply just after import.

| Promo code | Result |
|---|---|
| `WELCOME10` | 10% off, once per customer |
| `NILE500` | 500 EGP off orders of at least 4,000 EGP, once per customer and up to 40 uses overall |
| `OUDNIGHTS25` | The promotion starts 12 days after import |
| `RAMADAN20` | The promotion has expired |
| `FIRSTSPRAY15` | Customers have already used all five discounts |
| `STAFF30` | An admin has paused the code |

### Tips for testing

- Salma has already used `WELCOME10` and `NILE500`. Try either code with her account to see the rejection, then use a new account to test the discount.
- Sign up with a supported email provider such as Gmail or Outlook, an Egyptian mobile number and a city from the delivery list.
- On the login and sign-up screens, pull the desk lamp’s cord to hide or reveal the form.

## Project files

| File or folder | What it contains |
|---|---|
| [report.pdf](report.pdf) | Project features, ERD, schema, normalization, constraints, report queries and screen walkthroughs |
| [database_DDL.sql](database_DDL.sql) | Database definition, tables, constraints, views, triggers and checkout procedure |
| [database_DML.sql](database_DML.sql) | 10 suppliers, 50 fragrances, 127 bottle options, 18 accounts, 240 past orders and 6 promo codes |
| [ERD.png](ERD.png) and [ERD.svg](ERD.svg) | Entity–relationship diagram in raster and vector formats |
| [screenshots/](screenshots/) | 27 desktop and 10 phone screenshots |
| [website/client/](website/client/) | React storefront, 3D showroom, admin dashboard and [bottle images](website/client/public/bottles/) |
| [website/server/](website/server/) | Express API, MySQL connection and order emails |
| [website/shared/](website/shared/) | Validation rules shared by the client and server |
| [website/.env.example](website/.env.example) | Database and server configuration template |
| [website/railway.json](website/railway.json) | Build and start commands for Railway |

## Screenshots

### Shop and account

#### Shop

![Shop](screenshots/01-shop.jpg)

#### 3D showroom

![3D showroom](screenshots/02-showroom.jpg)

#### Search results

![Search results](screenshots/03-search.jpg)

#### Catalogue filters

![Catalogue filters](screenshots/04-filter.jpg)

#### Fragrance and bottle sizes

![Fragrance and bottle sizes](screenshots/05-product.jpg)

#### Log in

![Log in](screenshots/06-login.jpg)

#### Sign up

![Sign up](screenshots/07-signup.jpg)

#### Sold-out fragrance

![Sold-out fragrance](screenshots/09-sold-out.jpg)

### Bag, checkout and orders

#### Shopping bag

![Shopping bag](screenshots/08-cart.jpg)

#### Refused promo code

![Refused promo code](screenshots/10-checkout-promo-refused.jpg)

#### Checkout

![Checkout](screenshots/11-checkout.jpg)

#### Order confirmation

![Order confirmation](screenshots/12-order-placed.jpg)

#### Account details

![Account details](screenshots/13-account.jpg)

#### Past orders

![Past orders](screenshots/14-orders.jpg)

### Admin dashboard

#### Overview

![Overview](screenshots/15-admin-overview.jpg)

#### Products

![Products](screenshots/16-admin-products.jpg)

#### Edit a fragrance

![Edit a fragrance](screenshots/17-admin-product-edit.jpg)

#### Add a fragrance

![Add a fragrance](screenshots/18-admin-product-new.jpg)

#### Stock by bottle size

![Stock by bottle size](screenshots/19-admin-stock.jpg)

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
| ![Home on a phone](screenshots/24-phone-home.jpg) | ![Showroom on a phone](screenshots/25-phone-showroom.jpg) | ![Product on a phone](screenshots/26-phone-product.jpg) | ![Orders on a phone](screenshots/27-phone-orders.jpg) |

| Admin overview | Stock | Reports | Product editor |
|---|---|---|---|
| ![Admin overview on a phone](screenshots/28-phone-admin-overview.jpg) | ![Stock on a phone](screenshots/29-phone-admin-stock.jpg) | ![Reports on a phone](screenshots/30-phone-admin-reports.jpg) | ![Product editor on a phone](screenshots/31-phone-admin-product-edit.jpg) |

### Opening film

Scroll down the home page to move through the film. It plays once per browser tab. To replay it, append `/#/?intro=1` to the site address or [replay the film locally](http://localhost:3000/#/?intro=1).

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
