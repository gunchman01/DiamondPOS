/**
 * Database migrations: each one changes the database schema a step at a time.
 *
 * RULES (these are what make "revert to previous version" safe):
 *  1. Never edit or delete a migration once it has been released. Add a new one.
 *  2. Only ADD things (tables, columns with defaults, indexes). Don't rename or
 *     drop columns that the previous version still reads.
 *  3. Remove old columns only several releases later, once no till runs a
 *     version that uses them (and raise MIN_CLIENT_VERSION at the same time).
 *
 * The server takes a backup copy of the database before applying any migration.
 */
export interface Migration {
  version: number
  name: string
  up: string
}

export const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial schema',
    up: `
      CREATE TABLE settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE products (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        sku         TEXT UNIQUE,
        barcode     TEXT UNIQUE,
        name        TEXT NOT NULL,
        price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
        active      INTEGER NOT NULL DEFAULT 1,
        created_at  TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE sales (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at   TEXT NOT NULL DEFAULT (datetime('now')),
        till_name    TEXT NOT NULL,
        total_cents  INTEGER NOT NULL,
        tax_cents    INTEGER NOT NULL,
        change_cents INTEGER NOT NULL DEFAULT 0,
        status       TEXT NOT NULL DEFAULT 'completed'
      );
      CREATE INDEX idx_sales_created_at ON sales(created_at);

      CREATE TABLE sale_items (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        sale_id          INTEGER NOT NULL REFERENCES sales(id),
        product_id       INTEGER REFERENCES products(id),
        name             TEXT NOT NULL,
        unit_price_cents INTEGER NOT NULL,
        qty              INTEGER NOT NULL,
        line_total_cents INTEGER NOT NULL
      );

      CREATE TABLE payments (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        sale_id      INTEGER NOT NULL REFERENCES sales(id),
        method       TEXT NOT NULL CHECK (method IN ('cash', 'card')),
        amount_cents INTEGER NOT NULL,
        reference    TEXT
      );

      INSERT INTO settings (key, value) VALUES
        ('store_name', 'My Store'),
        ('tax_rate', '0.15'),
        ('receipt_footer', 'Thank you for shopping with us!');
    `
  },
  {
    version: 2,
    name: 'sample products',
    up: `
      INSERT INTO products (sku, barcode, name, price_cents) VALUES
        ('COF-001', '9400000000011', 'Flat White', 550),
        ('COF-002', '9400000000028', 'Long Black', 480),
        ('BAK-001', '9400000000035', 'Blueberry Muffin', 450),
        ('BAK-002', '9400000000042', 'Cheese Scone', 520),
        ('DRK-001', '9400000000059', 'Bottled Water 600ml', 300),
        ('DRK-002', '9400000000066', 'Orange Juice 350ml', 420);
    `
  },
  {
    version: 3,
    name: 'quick pick flag on products',
    up: `
      ALTER TABLE products ADD COLUMN quick_pick INTEGER NOT NULL DEFAULT 0;
    `
  },
  {
    version: 4,
    name: 'full item details (inventory item form)',
    up: `
      ALTER TABLE products ADD COLUMN type TEXT NOT NULL DEFAULT 'inventory';
      ALTER TABLE products ADD COLUMN department TEXT;
      ALTER TABLE products ADD COLUMN description TEXT;
      ALTER TABLE products ADD COLUMN size TEXT;
      ALTER TABLE products ADD COLUMN attribute TEXT;
      ALTER TABLE products ADD COLUMN cost_cents INTEGER;
      ALTER TABLE products ADD COLUMN on_hand INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE products ADD COLUMN taxable INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE products ADD COLUMN quick_pick_group TEXT;
      ALTER TABLE products ADD COLUMN vendor TEXT;
      ALTER TABLE products ADD COLUMN order_cost_cents INTEGER;
      ALTER TABLE products ADD COLUMN reorder_point INTEGER;
      ALTER TABLE products ADD COLUMN alu TEXT;
      ALTER TABLE products ADD COLUMN unit_of_measure TEXT;
      ALTER TABLE products ADD COLUMN manufacturer TEXT;
      ALTER TABLE products ADD COLUMN print_tags INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE products ADD COLUMN unorderable INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE products ADD COLUMN use_serial INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE products ADD COLUMN earn_commission INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE products ADD COLUMN earn_rewards INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE products ADD COLUMN ship_weight REAL;
      ALTER TABLE products ADD COLUMN ship_height REAL;
      ALTER TABLE products ADD COLUMN ship_length REAL;
      ALTER TABLE products ADD COLUMN ship_width REAL;
      ALTER TABLE products ADD COLUMN comments TEXT;
      CREATE INDEX idx_products_alu ON products(alu);
    `
  },
  {
    version: 5,
    name: 'customers, and a customer on each sale',
    up: `
      CREATE TABLE customers (
        id                  INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name          TEXT,
        last_name           TEXT,
        title               TEXT,
        company             TEXT,
        track_as_company    INTEGER NOT NULL DEFAULT 0,
        phone               TEXT,
        mobile              TEXT,
        email               TEXT,
        ok_to_email         INTEGER NOT NULL DEFAULT 0,
        street              TEXT,
        street2             TEXT,
        city                TEXT,
        region              TEXT,
        postcode            TEXT,
        customer_no         TEXT UNIQUE,
        alt_phone           TEXT,
        alt_contact         TEXT,
        customer_type       TEXT,
        tax_exempt          INTEGER NOT NULL DEFAULT 0,
        discount_pct        REAL,
        accept_cheques      INTEGER NOT NULL DEFAULT 0,
        ship_same_as_billing INTEGER NOT NULL DEFAULT 1,
        ship_street         TEXT,
        ship_street2        TEXT,
        ship_city           TEXT,
        ship_region         TEXT,
        ship_postcode       TEXT,
        notes               TEXT,
        active              INTEGER NOT NULL DEFAULT 1,
        created_at          TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_customers_last_name ON customers(last_name);
      CREATE INDEX idx_customers_company ON customers(company);
      CREATE INDEX idx_customers_phone ON customers(phone);

      ALTER TABLE sales ADD COLUMN customer_id INTEGER REFERENCES customers(id);
      CREATE INDEX idx_sales_customer ON sales(customer_id);
    `
  },
  {
    version: 6,
    name: 'customer kiosks (iPad)',
    up: `
      CREATE TABLE kiosks (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT NOT NULL,
        till_name  TEXT NOT NULL,
        token      TEXT NOT NULL UNIQUE,
        paired_at  TEXT NOT NULL DEFAULT (datetime('now')),
        active     INTEGER NOT NULL DEFAULT 1
      );
      INSERT INTO settings (key, value) VALUES
        ('kiosk_welcome', 'Welcome! We''ll be with you in a moment.')
        ON CONFLICT(key) DO NOTHING;
    `
  },
  {
    version: 7,
    name: 'tax-exempt ID and card copied flag on customers',
    up: `
      ALTER TABLE customers ADD COLUMN tax_exempt_id TEXT;
      ALTER TABLE customers ADD COLUMN tax_exempt_card_copied INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE customers ADD COLUMN tax_exempt_expires TEXT; -- YYYY-MM-DD
    `
  },
  {
    version: 8,
    name: 'tax-exempt sales',
    up: `
      ALTER TABLE sales ADD COLUMN tax_exempt INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE sales ADD COLUMN tax_exempt_id TEXT;              -- Farm Tax ID used (kept for audits)
      ALTER TABLE sales ADD COLUMN tax_exempt_cents INTEGER NOT NULL DEFAULT 0; -- tax removed
    `
  },
  {
    version: 9,
    name: 'QuickBooks daily summary export',
    up: `
      -- Snapshot of each sold item's department and taxability, so past daily
      -- summaries don't change if an item is edited later
      ALTER TABLE sale_items ADD COLUMN department TEXT;
      ALTER TABLE sale_items ADD COLUMN taxable INTEGER;
      UPDATE sale_items SET
        department = (SELECT department FROM products p WHERE p.id = sale_items.product_id),
        taxable    = COALESCE((SELECT taxable FROM products p WHERE p.id = sale_items.product_id), 1);

      -- One row per day + payment method sent (or to be sent) to QuickBooks
      CREATE TABLE qb_exports (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        sale_date   TEXT NOT NULL,             -- YYYY-MM-DD (store local time)
        method      TEXT NOT NULL,             -- cash | card
        ref_number  TEXT NOT NULL UNIQUE,      -- e.g. POS261105C (Sales Receipt No. in QuickBooks)
        total_cents INTEGER NOT NULL,
        sale_count  INTEGER NOT NULL,
        status      TEXT NOT NULL DEFAULT 'pending', -- pending | sent | error
        txn_id      TEXT,
        error       TEXT,
        attempts    INTEGER NOT NULL DEFAULT 0,
        sent_at     TEXT,
        updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE (sale_date, method)
      );

      CREATE TABLE qb_log (
        id      INTEGER PRIMARY KEY AUTOINCREMENT,
        at      TEXT NOT NULL DEFAULT (datetime('now')),
        level   TEXT NOT NULL,                 -- info | warn | error
        message TEXT NOT NULL
      );
    `
  },
  {
    version: 10,
    name: 'marketing mailers',
    up: `
      CREATE TABLE marketing_campaigns (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT NOT NULL,
        subject    TEXT NOT NULL DEFAULT '',
        message    TEXT NOT NULL DEFAULT '',
        flyer      TEXT,                          -- data: URL of the flyer image
        audience   TEXT NOT NULL DEFAULT '{}',    -- JSON (rules, time window, customer types)
        status     TEXT NOT NULL DEFAULT 'draft', -- draft | sending | sent | cancelled
        last_error TEXT,                          -- e.g. mail server login failed (sending pauses)
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        sent_at    TEXT
      );
      -- One row per recipient once a mailer is sent (the email address is kept as it was)
      CREATE TABLE marketing_sends (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        campaign_id INTEGER NOT NULL REFERENCES marketing_campaigns(id),
        customer_id INTEGER NOT NULL REFERENCES customers(id),
        email       TEXT NOT NULL,
        status      TEXT NOT NULL DEFAULT 'pending', -- pending | sent | failed
        error       TEXT,
        sent_at     TEXT,
        UNIQUE (campaign_id, customer_id)
      );
      CREATE INDEX idx_marketing_sends_status ON marketing_sends(campaign_id, status);
      INSERT INTO settings (key, value) VALUES ('store_address', '') ON CONFLICT(key) DO NOTHING;
    `
  },
  {
    version: 11,
    name: 'work orders and customer units',
    up: `
      -- Equipment a customer owns (bought here with a serial number, or added for a repair)
      CREATE TABLE customer_units (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id   INTEGER NOT NULL REFERENCES customers(id),
        category      TEXT NOT NULL DEFAULT 'other',   -- handheld | mower | other
        unit_type     TEXT NOT NULL DEFAULT '',
        brand         TEXT NOT NULL DEFAULT '',
        model         TEXT NOT NULL DEFAULT '',
        serial        TEXT NOT NULL DEFAULT '',
        hours         REAL,                            -- mower hour meter (optional)
        purchased_here INTEGER NOT NULL DEFAULT 0,
        purchase_date TEXT,
        sale_id       INTEGER REFERENCES sales(id),
        notes         TEXT NOT NULL DEFAULT '',
        active        INTEGER NOT NULL DEFAULT 1,
        created_at    TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_units_customer ON customer_units(customer_id);
      CREATE INDEX idx_units_serial ON customer_units(serial);

      -- Serial number of a serialized item sold
      ALTER TABLE sale_items ADD COLUMN serial TEXT;

      CREATE TABLE work_orders (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id     INTEGER NOT NULL REFERENCES customers(id),
        unit_id         INTEGER NOT NULL REFERENCES customer_units(id),
        status          TEXT NOT NULL DEFAULT 'needs_estimate',
        problem         TEXT NOT NULL DEFAULT '',
        diagnosis       TEXT NOT NULL DEFAULT '',
        work_done       TEXT NOT NULL DEFAULT '',
        internal_notes  TEXT NOT NULL DEFAULT '',
        hours_in        REAL,
        last_emailed_at TEXT,
        last_emailed_status TEXT,
        created_at      TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_wo_status ON work_orders(status);
      CREATE INDEX idx_wo_customer ON work_orders(customer_id);

      CREATE TABLE work_order_lines (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        work_order_id    INTEGER NOT NULL REFERENCES work_orders(id),
        kind             TEXT NOT NULL,          -- part | labor | shop | misc
        product_id       INTEGER REFERENCES products(id),
        description      TEXT NOT NULL,
        qty              REAL NOT NULL DEFAULT 1, -- hours for labor
        unit_price_cents INTEGER NOT NULL DEFAULT 0,
        taxable          INTEGER NOT NULL DEFAULT 1,
        stock_taken      REAL NOT NULL DEFAULT 0  -- parts taken out of stock for this ticket
      );
      CREATE INDEX idx_wo_lines ON work_order_lines(work_order_id);

      CREATE TABLE work_order_history (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        work_order_id INTEGER NOT NULL REFERENCES work_orders(id),
        at            TEXT NOT NULL DEFAULT (datetime('now')),
        status        TEXT,
        note          TEXT NOT NULL,
        by_name       TEXT NOT NULL DEFAULT ''
      );
    `
  },
  {
    version: 12,
    name: 'estimate fees and paying for work orders at the till',
    up: `
      ALTER TABLE work_orders ADD COLUMN fee_cents INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE work_orders ADD COLUMN fee_status TEXT NOT NULL DEFAULT 'none'; -- none | unpaid | paid | applied | kept
      ALTER TABLE work_orders ADD COLUMN fee_sale_id INTEGER REFERENCES sales(id);
      ALTER TABLE work_orders ADD COLUMN fee_applied_sale_id INTEGER REFERENCES sales(id);
      ALTER TABLE work_orders ADD COLUMN sale_id INTEGER REFERENCES sales(id);  -- pick-up receipt
      ALTER TABLE sales ADD COLUMN work_order_id INTEGER REFERENCES work_orders(id);
    `
  },
  {
    version: 13,
    name: 'returns and refunds',
    up: `
      -- What each receipt line is: item = normal sale, wo = work order line, credit = estimate fee credit,
      -- return = an item coming back (negative qty, linked to the original receipt line when there was one),
      -- feekept = part of a refund not given back because the receipt had an estimate fee credit
      ALTER TABLE sale_items ADD COLUMN kind TEXT NOT NULL DEFAULT 'item';
      ALTER TABLE sale_items ADD COLUMN return_of_item_id INTEGER REFERENCES sale_items(id);
      ALTER TABLE sale_items ADD COLUMN return_of_sale_id INTEGER REFERENCES sales(id);
      ALTER TABLE sale_items ADD COLUMN return_reason TEXT;
      ALTER TABLE sale_items ADD COLUMN restocked INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE sale_items ADD COLUMN tax_cents INTEGER; -- tax included in a return line (negative)
      CREATE INDEX idx_sale_items_return_of ON sale_items(return_of_item_id);

      -- Older sales: mark work order / fee credit lines so they can't be returned at the till
      UPDATE sale_items SET kind = 'credit' WHERE product_id IS NULL AND line_total_cents < 0;
      UPDATE sale_items SET kind = 'wo'
        WHERE kind = 'item' AND (
          sale_id IN (SELECT sale_id FROM work_orders WHERE sale_id IS NOT NULL)
          OR (department IN ('Service Labor', 'Shop Supplies', 'Service Other', 'Estimate Fees')
              AND sale_id IN (SELECT id FROM sales WHERE work_order_id IS NOT NULL))
        );

      -- A return made without the original receipt (manager to check later)
      ALTER TABLE sales ADD COLUMN no_receipt_return INTEGER NOT NULL DEFAULT 0;
    `
  },
  {
    version: 14,
    name: 'feedback (enhancement requests and problems)',
    up: `
      CREATE TABLE feedback (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        kind        TEXT NOT NULL DEFAULT 'idea',     -- idea | problem | question
        subject     TEXT NOT NULL,
        message     TEXT NOT NULL,
        name        TEXT NOT NULL DEFAULT '',
        reply_email TEXT NOT NULL DEFAULT '',
        till_name   TEXT NOT NULL DEFAULT '',
        app_version TEXT NOT NULL DEFAULT '',
        screen      TEXT NOT NULL DEFAULT '',
        status      TEXT NOT NULL DEFAULT 'pending',  -- pending | sent | failed
        error       TEXT,
        sent_to     TEXT,
        sent_at     TEXT,
        created_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `
  },
  {
    version: 15,
    name: 'check payments',
    up: `
      -- The payments table only allowed cash and card. SQLite can't change that rule in place,
      -- so the table is copied into a new one that also allows 'check' (same columns, same data).
      CREATE TABLE payments_new (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        sale_id      INTEGER NOT NULL REFERENCES sales(id),
        method       TEXT NOT NULL CHECK (method IN ('cash', 'card', 'check')),
        amount_cents INTEGER NOT NULL,
        reference    TEXT
      );
      INSERT INTO payments_new (id, sale_id, method, amount_cents, reference)
        SELECT id, sale_id, method, amount_cents, reference FROM payments;
      DROP TABLE payments;
      ALTER TABLE payments_new RENAME TO payments;
      CREATE INDEX idx_payments_sale ON payments(sale_id);
    `
  },
  {
    version: 16,
    name: 'held receipts',
    up: `
      -- A sale built ahead of time and put on hold (e.g. a part was ordered) until the customer comes to pay
      CREATE TABLE held_sales (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER REFERENCES customers(id),
        note        TEXT NOT NULL DEFAULT '',
        items_json  TEXT NOT NULL,            -- [{ productId, qty, serial }]
        tax_exempt  INTEGER NOT NULL DEFAULT 0,
        till_name   TEXT NOT NULL DEFAULT '',
        status      TEXT NOT NULL DEFAULT 'held',   -- held | completed | deleted
        sale_id     INTEGER REFERENCES sales(id),
        created_at  TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX idx_held_status ON held_sales(status);
    `
  },
  {
    version: 17,
    name: 'sales tax added at checkout, multiple tax rates',
    up: `
      -- How each sale was taxed: older sales had tax-inclusive prices; from v0.3.16 tax is added at checkout
      ALTER TABLE sales ADD COLUMN tax_mode TEXT NOT NULL DEFAULT 'inclusive';
      ALTER TABLE sales ADD COLUMN tax_rate REAL;
      ALTER TABLE sales ADD COLUMN tax_rate_id TEXT;
      ALTER TABLE sales ADD COLUMN tax_rate_name TEXT;
      -- Older sales: remember the store rate they were taxed at
      UPDATE sales SET tax_rate = (SELECT CAST(value AS REAL) FROM settings WHERE key = 'tax_rate') WHERE tax_rate IS NULL;
    `
  },
  {
    version: 18,
    name: 'customer past due balance and custom field (QuickBooks POS import)',
    up: `
      ALTER TABLE customers ADD COLUMN past_due_cents INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE customers ADD COLUMN custom_field1 TEXT;
    `
  },
  {
    version: 19,
    name: 'item MSRP, custom prices 1-4 and other imported details (QuickBooks POS import)',
    up: `
      ALTER TABLE products ADD COLUMN msrp_cents INTEGER;
      ALTER TABLE products ADD COLUMN price1_cents INTEGER;
      ALTER TABLE products ADD COLUMN price2_cents INTEGER;
      ALTER TABLE products ADD COLUMN price3_cents INTEGER;
      ALTER TABLE products ADD COLUMN price4_cents INTEGER;
      -- Other columns from an imported sheet that have data but no field of their own (JSON object)
      ALTER TABLE products ADD COLUMN extra_json TEXT;
    `
  },
  {
    version: 20,
    name: 'receiving (items received from vendors, average cost)',
    up: `
      CREATE TABLE receivings (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        status          TEXT NOT NULL DEFAULT 'draft',   -- draft | posted
        vendor          TEXT NOT NULL DEFAULT '',
        invoice_no      TEXT NOT NULL DEFAULT '',
        po_number       TEXT NOT NULL DEFAULT '',
        invoice_date    TEXT,
        received_by     TEXT NOT NULL DEFAULT '',
        freight_cents   INTEGER NOT NULL DEFAULT 0,
        freight_to_cost INTEGER NOT NULL DEFAULT 1,
        notes           TEXT NOT NULL DEFAULT '',
        till_name       TEXT NOT NULL DEFAULT '',
        created_at      TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
        posted_at       TEXT
      );
      CREATE INDEX idx_receivings_status ON receivings(status);

      CREATE TABLE receiving_lines (
        id                 INTEGER PRIMARY KEY AUTOINCREMENT,
        receiving_id       INTEGER NOT NULL REFERENCES receivings(id),
        product_id         INTEGER NOT NULL REFERENCES products(id),
        qty                REAL NOT NULL,
        unit_cost_cents    INTEGER NOT NULL,
        note               TEXT NOT NULL DEFAULT '',
        -- snapshot when posted
        prev_on_hand       REAL,
        prev_avg_cents     INTEGER,
        prev_order_cents   INTEGER,
        prev_price_cents   INTEGER,
        landed_cost_cents  INTEGER,
        new_avg_cents      INTEGER,
        new_price_cents    INTEGER,
        cost_updated       INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX idx_receiving_lines_rv ON receiving_lines(receiving_id);
      CREATE INDEX idx_receiving_lines_product ON receiving_lines(product_id);

      ALTER TABLE products ADD COLUMN last_received_at TEXT;
    `
  },
  {
    version: 21,
    name: 'price changed at the till (regular price kept on the sale line)',
    up: `
      ALTER TABLE sale_items ADD COLUMN regular_price_cents INTEGER;
    `
  },
  {
    version: 22,
    name: 'checkout recovery and individual QuickBooks exports',
    up: `
      CREATE TABLE checkout_requests (
        request_id TEXT PRIMARY KEY,
        request_hash TEXT NOT NULL,
        sale_id INTEGER NOT NULL UNIQUE REFERENCES sales(id)
      );
      CREATE TABLE qb_sale_exports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sale_id INTEGER NOT NULL UNIQUE REFERENCES sales(id),
        customer_name TEXT NOT NULL,
        sale_date TEXT NOT NULL,
        method TEXT NOT NULL,
        ref_number TEXT NOT NULL UNIQUE,
        total_cents INTEGER NOT NULL,
        sale_count INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'pending',
        txn_id TEXT,
        error TEXT,
        attempts INTEGER NOT NULL DEFAULT 0,
        sent_at TEXT,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      -- Review the start date before enabling the changed export format.
      UPDATE settings SET value = json_set(value, '$.enabled', json('false'))
        WHERE key = 'qb_config' AND json_valid(value);
    `
  },
  { version: 23, name: 'optional card brand on payments', up: `ALTER TABLE payments ADD COLUMN card_brand TEXT CHECK(card_brand IS NULL OR card_brand IN ('unknown','visa','mastercard','discover','amex','other'));` },
  { version: 24, name: 'vendor list and stable receiving links', up: `
    CREATE TABLE vendors (
      id INTEGER PRIMARY KEY AUTOINCREMENT, company_name TEXT NOT NULL COLLATE NOCASE UNIQUE,
      title TEXT NOT NULL DEFAULT '', first_name TEXT NOT NULL DEFAULT '', last_name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '', website TEXT NOT NULL DEFAULT '', street TEXT NOT NULL DEFAULT '', street2 TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '', region TEXT NOT NULL DEFAULT '', postcode TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', mobile TEXT NOT NULL DEFAULT '',
      net_days INTEGER NOT NULL DEFAULT 0, discount_percent REAL NOT NULL DEFAULT 0, discount_days INTEGER NOT NULL DEFAULT 0,
      account_number TEXT NOT NULL DEFAULT '', alt_phone TEXT NOT NULL DEFAULT '', alt_contact TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1, notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    ALTER TABLE products ADD COLUMN vendor_id INTEGER REFERENCES vendors(id);
    ALTER TABLE receivings ADD COLUMN vendor_id INTEGER REFERENCES vendors(id);
    INSERT INTO vendors (company_name) SELECT MIN(TRIM(v)) FROM (
      SELECT vendor AS v FROM products UNION ALL SELECT vendor AS v FROM receivings
    ) WHERE TRIM(COALESCE(v,'')) <> '' GROUP BY TRIM(v) COLLATE NOCASE;
    UPDATE products SET vendor_id=(SELECT id FROM vendors WHERE company_name=TRIM(products.vendor) COLLATE NOCASE) WHERE TRIM(COALESCE(vendor,''))<>'';
    UPDATE receivings SET vendor_id=(SELECT id FROM vendors WHERE company_name=TRIM(receivings.vendor) COLLATE NOCASE) WHERE TRIM(COALESCE(vendor,''))<>'';
    CREATE INDEX idx_products_vendor ON products(vendor_id);
    CREATE INDEX idx_receivings_vendor ON receivings(vendor_id);
  ` },
  { version: 25, name: 'audited sale voids and inventory movement snapshot', up: `
    ALTER TABLE sale_items ADD COLUMN stock_removed REAL;
    CREATE TABLE sale_voids (
      sale_id INTEGER PRIMARY KEY REFERENCES sales(id),reason TEXT NOT NULL,voided_by TEXT NOT NULL,till_name TEXT NOT NULL,
      voided_at TEXT NOT NULL DEFAULT (datetime('now')),payment_note TEXT NOT NULL,stock_json TEXT NOT NULL,
      qb_status TEXT NOT NULL CHECK(qb_status IN ('not_needed','pending','confirmed','error')),
      qb_txn_id TEXT,qb_error TEXT,qb_confirmed_at TEXT
    );
    CREATE INDEX idx_voids_qb_status ON sale_voids(qb_status);
  ` },
  { version: 26, name: 'estimate approvals and follow-up audit', up: `
    CREATE TABLE work_order_estimates (
      id TEXT PRIMARY KEY,work_order_id INTEGER NOT NULL REFERENCES work_orders(id),revision INTEGER NOT NULL,
      hash TEXT NOT NULL,snapshot_json TEXT NOT NULL,state TEXT NOT NULL,service_id TEXT NOT NULL,
      sent_at TEXT,decision_at TEXT,decision_by TEXT,comment TEXT,follow_up_at TEXT,remote_cancelled INTEGER NOT NULL DEFAULT 0,
      UNIQUE(work_order_id,revision)
    );
    CREATE INDEX idx_estimates_pending ON work_order_estimates(state,work_order_id);
  ` },
  { version: 27, name: 'retire On the Bench work order stage', up: `
    INSERT INTO work_order_history(work_order_id,status,note,by_name)
      SELECT id,'approved','On the Bench stage retired; moved to Approved to Fix. Existing inventory deductions preserved.','System update'
      FROM work_orders WHERE status='on_bench';
    UPDATE work_orders SET status='approved',updated_at=datetime('now') WHERE status='on_bench';
  ` },
  { version: 28, name: 'customer account invoices payments and immediate stock reservations', up: `
    ALTER TABLE customers ADD COLUMN on_account_enabled INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE customers ADD COLUMN account_terms_days INTEGER NOT NULL DEFAULT 30;
    ALTER TABLE sales ADD COLUMN on_account INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE account_invoices (
      sale_id INTEGER PRIMARY KEY REFERENCES sales(id),customer_id INTEGER NOT NULL REFERENCES customers(id),
      ref_number TEXT NOT NULL UNIQUE,due_date TEXT NOT NULL,customer_name TEXT,
      status TEXT NOT NULL DEFAULT 'pending',txn_id TEXT,error TEXT,qb_balance_cents INTEGER,qb_pos_paid_cents INTEGER NOT NULL DEFAULT 0,qb_checked_at TEXT
    );
    CREATE INDEX idx_account_invoices_customer ON account_invoices(customer_id);
    CREATE TABLE account_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,request_id TEXT NOT NULL UNIQUE,request_hash TEXT NOT NULL,
      customer_id INTEGER NOT NULL REFERENCES customers(id),amount_cents INTEGER NOT NULL CHECK(amount_cents>0),
      method TEXT NOT NULL CHECK(method IN ('cash','card','check')),reference TEXT,card_brand TEXT,by_name TEXT NOT NULL,till_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),status TEXT NOT NULL DEFAULT 'pending',txn_id TEXT,error TEXT
    );
    CREATE TABLE account_allocations (
      payment_id INTEGER NOT NULL REFERENCES account_payments(id),sale_id INTEGER NOT NULL REFERENCES account_invoices(sale_id),amount_cents INTEGER NOT NULL CHECK(amount_cents>0),PRIMARY KEY(payment_id,sale_id)
    );
    ALTER TABLE held_sales ADD COLUMN request_id TEXT;
    ALTER TABLE held_sales ADD COLUMN request_hash TEXT;
    CREATE UNIQUE INDEX idx_held_request_id ON held_sales(request_id) WHERE request_id IS NOT NULL;
    CREATE INDEX idx_account_alloc_sale ON account_allocations(sale_id);
    CREATE INDEX idx_account_payments_customer ON account_payments(customer_id);
    CREATE TABLE held_stock (held_id INTEGER NOT NULL REFERENCES held_sales(id),product_id INTEGER NOT NULL REFERENCES products(id),qty REAL NOT NULL,PRIMARY KEY(held_id,product_id));
    CREATE INDEX idx_held_stock_product ON held_stock(product_id);
    INSERT INTO held_stock(held_id,product_id,qty)
      SELECT h.id,p.id,SUM(CAST(json_extract(j.value,'$.qty') AS REAL))
      FROM held_sales h JOIN json_each(CASE WHEN json_valid(h.items_json) THEN h.items_json ELSE '[]' END) j
      JOIN products p ON p.id=json_extract(j.value,'$.productId')
      WHERE h.status='held' AND p.type='inventory' AND CAST(json_extract(j.value,'$.qty') AS REAL)>0 GROUP BY h.id,p.id;
    UPDATE products SET on_hand=on_hand-COALESCE((SELECT SUM(h.qty) FROM held_stock h WHERE h.product_id=products.id),0);
    UPDATE products SET on_hand=on_hand-COALESCE((SELECT SUM(l.qty-l.stock_taken) FROM work_order_lines l JOIN work_orders w ON w.id=l.work_order_id
      WHERE l.product_id=products.id AND l.kind='part' AND w.status NOT IN ('closed','not_fixed')),0) WHERE type='inventory';
    UPDATE work_order_lines SET stock_taken=qty WHERE kind='part' AND product_id IN (SELECT id FROM products WHERE type='inventory')
      AND work_order_id IN (SELECT id FROM work_orders WHERE status NOT IN ('closed','not_fixed'));
  ` },
  { version: 29, name: 'sale business date and original entry timestamp', up: `
    ALTER TABLE sales ADD COLUMN recorded_at TEXT;
    ALTER TABLE sales ADD COLUMN date_overridden INTEGER NOT NULL DEFAULT 0;
    UPDATE sales SET recorded_at=created_at;
    ALTER TABLE held_sales ADD COLUMN sale_at TEXT;
  ` },
  {version:30,name:'saved end of day reconciliation snapshots',up:`
    CREATE TABLE end_day_closeouts(id INTEGER PRIMARY KEY AUTOINCREMENT,request_id TEXT NOT NULL UNIQUE,request_hash TEXT NOT NULL,business_date TEXT NOT NULL,till_name TEXT,saved_at TEXT NOT NULL,snapshot_json TEXT NOT NULL);
    CREATE INDEX idx_end_day_date ON end_day_closeouts(business_date);
  `},
 {version:31,name:'persistent marketing suppression and outbound opt-out sync',up:`
  CREATE TABLE marketing_suppressions(email TEXT PRIMARY KEY,unsubscribed_at TEXT NOT NULL,source TEXT NOT NULL);
  CREATE TABLE marketing_consent_outbox(email TEXT PRIMARY KEY);
 `},
 {version:32,name:'marketing delivery engagement events',up:`
  ALTER TABLE marketing_sends ADD COLUMN tracking_key TEXT;
  ALTER TABLE marketing_sends ADD COLUMN tracking_active INTEGER NOT NULL DEFAULT 0;
  CREATE UNIQUE INDEX idx_marketing_tracking_key ON marketing_sends(tracking_key) WHERE tracking_key IS NOT NULL;
  CREATE TABLE marketing_activity(event_key TEXT PRIMARY KEY,send_id INTEGER NOT NULL REFERENCES marketing_sends(id) ON DELETE CASCADE,kind TEXT NOT NULL CHECK(kind IN ('open','click')),at TEXT NOT NULL,url TEXT);
  CREATE INDEX idx_marketing_activity_send ON marketing_activity(send_id,kind,at);
 `},
 {version:33,name:'confirmed marketing re-subscription and request audit',up:`
  ALTER TABLE marketing_consent_outbox ADD COLUMN intent TEXT NOT NULL DEFAULT 'optout';
  ALTER TABLE marketing_consent_outbox ADD COLUMN change_id TEXT;
  CREATE TABLE marketing_consent_confirmations(request_id TEXT PRIMARY KEY,email TEXT NOT NULL,confirmed_at TEXT NOT NULL,website_url TEXT NOT NULL);
  CREATE TABLE marketing_subscription_requests(request_id TEXT PRIMARY KEY,email TEXT NOT NULL,requested_at TEXT NOT NULL,sent_at TEXT,status TEXT NOT NULL DEFAULT 'queued',error TEXT);
 `},
 {version:34,name:'coarse campaign activity geography',up:`
  ALTER TABLE marketing_activity ADD COLUMN location_json TEXT;
  CREATE INDEX idx_marketing_activity_time ON marketing_activity(send_id,at);
 `},
 {version:35,name:'manual work-order SMS send audit and recovery',up:`
  CREATE TABLE service_sms(request_id TEXT PRIMARY KEY,request_hash TEXT NOT NULL,work_order_id INTEGER NOT NULL REFERENCES work_orders(id),stage TEXT NOT NULL,recipient TEXT NOT NULL,body TEXT NOT NULL,permission_at TEXT NOT NULL,by_name TEXT NOT NULL,provider_account TEXT NOT NULL,provider_sid TEXT,status TEXT NOT NULL,segments INTEGER,error TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
  CREATE INDEX idx_service_sms_wo ON service_sms(work_order_id,created_at);
 `},
 {version:36,name:'work order mechanic assignments',up:`
 CREATE TABLE mechanics(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL COLLATE NOCASE UNIQUE,active INTEGER NOT NULL DEFAULT 1);
 ALTER TABLE work_orders ADD COLUMN mechanic_id INTEGER REFERENCES mechanics(id);
 `},
 {version:37,name:'customer visit work order groups',up:`
 ALTER TABLE work_orders ADD COLUMN group_id INTEGER REFERENCES work_orders(id);
 CREATE INDEX idx_work_order_group ON work_orders(group_id);
 `},
 {version:38,name:'credit and debit payment classification',up:`
 ALTER TABLE payments ADD COLUMN card_type TEXT CHECK(card_type IS NULL OR card_type IN ('credit','debit'));
 `},
 {version:39,name:'alternate lookup snapshot on receipts',up:`
 ALTER TABLE sale_items ADD COLUMN alu_snapshot TEXT;
 `},
 {version:40,name:'persistent unread estimate responses',up:`
 CREATE TABLE estimate_notifications(estimate_id TEXT PRIMARY KEY,work_order_id INTEGER NOT NULL REFERENCES work_orders(id),decision TEXT NOT NULL,review INTEGER NOT NULL DEFAULT 0,received_at TEXT NOT NULL DEFAULT (datetime('now')),seen_at TEXT);
 `}
,
 {version:41,name:'manual work order notification results',up:`
 CREATE TABLE work_order_notifications(request_id TEXT PRIMARY KEY,work_order_id INTEGER NOT NULL REFERENCES work_orders(id),request_json TEXT NOT NULL,result_json TEXT,created_at TEXT NOT NULL DEFAULT (datetime('now')));
 `},
 {version:42,name:'customer service text permission',up:`
 ALTER TABLE customers ADD COLUMN ok_to_service_text INTEGER NOT NULL DEFAULT 0 CHECK(ok_to_service_text IN (0,1));
 `},
 {version:43,name:'customer billing address on saved receipts',up:`
 ALTER TABLE sales ADD COLUMN customer_address_snapshot TEXT;
 `},
 {version:44,name:'receivable mappings and split warranty billing',up:`
 ALTER TABLE account_invoices ADD COLUMN ar_account TEXT;
 ALTER TABLE account_invoices ADD COLUMN receivable_kind TEXT NOT NULL DEFAULT 'customer';
 ALTER TABLE work_orders ADD COLUMN warranty_vendor_id INTEGER REFERENCES vendors(id);
 ALTER TABLE work_orders ADD COLUMN warranty_payer_id INTEGER REFERENCES customers(id);
 ALTER TABLE work_orders ADD COLUMN warranty_claim TEXT NOT NULL DEFAULT '';
 ALTER TABLE work_order_lines ADD COLUMN warranty_cents INTEGER NOT NULL DEFAULT 0 CHECK(warranty_cents>=0);
 CREATE TABLE warranty_checkouts(work_order_id INTEGER PRIMARY KEY REFERENCES work_orders(id),request_id TEXT NOT NULL UNIQUE,customer_sale_id INTEGER REFERENCES sales(id),provider_sale_id INTEGER NOT NULL UNIQUE REFERENCES sales(id),vendor_id INTEGER NOT NULL REFERENCES vendors(id),payer_id INTEGER NOT NULL REFERENCES customers(id),claim_reference TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (datetime('now')));
 `}
 ,{version:45,name:'one day default estimate follow-up',up:`
 UPDATE settings SET value=json_set(value,'$.afterDays',1)
 WHERE key='approval_config' AND json_valid(value) AND json_extract(value,'$.afterDays')=3;
 `}
 ,{version:46,name:'work order customer repair questionnaires',up:`
 CREATE TABLE work_order_intakes(id TEXT PRIMARY KEY,work_order_id INTEGER NOT NULL REFERENCES work_orders(id),unit_id INTEGER NOT NULL REFERENCES customer_units(id),customer_id INTEGER NOT NULL REFERENCES customers(id),category TEXT NOT NULL,unit_label TEXT NOT NULL,questions_json TEXT NOT NULL,answers_json TEXT NOT NULL,submitted_at TEXT NOT NULL);
 CREATE INDEX work_order_intakes_ticket ON work_order_intakes(work_order_id,submitted_at);
 `}
 ,{version:47,name:'audited work order cancellation',up:`
 CREATE TABLE work_order_cancellations(work_order_id INTEGER PRIMARY KEY REFERENCES work_orders(id),reason TEXT NOT NULL,by_name TEXT NOT NULL,cancelled_at TEXT NOT NULL,fee_status TEXT NOT NULL,fee_cents INTEGER NOT NULL,fee_sale_id INTEGER REFERENCES sales(id),stock_json TEXT NOT NULL);
 `}
 ,{version:48,name:'paired mechanic phones',up:`
 CREATE TABLE mechanic_devices(id INTEGER PRIMARY KEY AUTOINCREMENT,mechanic_id INTEGER NOT NULL REFERENCES mechanics(id),name TEXT NOT NULL,token_hash TEXT NOT NULL UNIQUE,created_at TEXT NOT NULL,last_seen_at TEXT,expires_at TEXT NOT NULL,revoked_at TEXT);
 `}
]

export const LATEST_SCHEMA_VERSION = Math.max(...migrations.map((m) => m.version))
