# ShopLedger

## Stack

- Node.js with CommonJS, Express 4, and body-parser for JSON requests.
- Static HTML, CSS, and browser JavaScript in `public/`, served by `server.js`.
- File-backed storage in `data/db.json`.

## Module map

- `routes/customers.js` lists Khata accounts and records settlements.
- `routes/orders.js` lists, retrieves, creates, and cancels orders.
- `routes/products.js` lists catalog products and active coupons.
- `routes/reports.js` serves dashboard and GST reconciliation reports, pricing previews, and database export.
- `lib/coupons.js` normalizes and validates coupon codes and calculates discounts.
- `lib/dates.js` formats dates and derives fiscal-year labels.
- `lib/inventory.js` looks up products, checks sellable stock, deducts stock, releases holds, and summarizes inventory.
- `lib/invoice.js` recalculates invoice figures and renders printable HTML.
- `lib/ledger.js` manages Khata balances, order debits and reversals, and settlements.
- `lib/orders.js` adds, retrieves, filters, and cancels orders.
- `lib/pricing.js` calculates cart subtotals, discounts, GST, and totals.
- `lib/reports.js` builds dashboard summaries and compares invoice figures with stored order totals.
- `lib/store.js` reads and writes the JSON database and maintains its audit log.
- `lib/tax.js` resolves GST rates and splits tax into CGST and SGST.

## Commands

- Start the app with `node server.js` or `npm start`.
- Run tests with `node --test`. The package's `npm test` script is a failing placeholder.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`. Use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

- Cannot sell the last sellable unit. `inventory.check()` rejects quantities equal to sellable stock.
- Cancelling an order never restores physical stock. `orders.cancel()` calls `inventory.release()`, which looks for `productId` while saved lines use `id`. Even when a product matches, `release()` reduces `reserved` and leaves `stock` unchanged.
- Allowed files are `lib/inventory.js` and `lib/orders.js` (`cancel()` only).
