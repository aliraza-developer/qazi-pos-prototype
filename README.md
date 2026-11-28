# Qazi Books POS prototype

A local, buildless HTML/CSS/JavaScript prototype for Qazi Burhan Books Corner. It translates the demonstrated desktop POS into a focused billing interface with a product catalog, order panel, and clear navigation for back-office tasks.

## Run

Open `index.html` directly for the basic prototype, or serve the folder to enable the cached offline app shell:

```sh
python3 -m http.server 8776
```

Then visit `http://localhost:8776`. No dependencies, build, API key, CDN, account, or internet connection is required. The service worker requires localhost or HTTPS and an initial successful load. No GitHub remote or deployment is configured.

## Try the prototype

1. The first visit opens a sample draft with one book and two notebooks. Search by title, publisher, class, item code, or barcode. Press Enter to add an exact code or a single matching product.
2. Add products, adjust quantities, switch R1/R2/R3 prices, or apply a fixed order discount.
3. Select a customer for khata sales. Cash requires full payment; khata supports partial payment and adds the remainder to the customer account.
4. Confirm a sale. View or print the receipt, then check Sales history, Products, Customer khata, and Reports.
5. Open the top-right connection control, enable simulated offline mode, and complete a sale. It appears as Pending sync. Disable simulated offline mode to mark pending demo sales synced.
6. For actual browser-offline testing, first load through localhost and allow the service worker to install. Disconnect or use browser offline tools and reload. Cached screens and local sales continue to work.
7. In Purchases, receive one or more products against an invoice. Stock increases, weighted-average unit cost updates, and an unpaid purchase increases the supplier balance.
8. In Customer khata, open an account and receive a payment. Switch to Suppliers to record supplier payments.
9. Add or edit products, export catalog/sales/ledgers, edit store and receipt details, or reset the demo from Settings.

Keyboard shortcuts: `/` search, `F2` new sale, `F8` checkout, `?` help, `Esc` close dialog. On phones, use View order to switch between the catalog and bill.

## Included screens

- Point of sale: searchable catalog, categories, stock indicators, price tiers, customer selection, quantity controls, fixed discount, hold/resume one draft, cash/card/khata checkout, printable receipts.
- Sales history: searchable invoices, payment and synchronization status, receipt reprint, CSV export.
- Products: search, retail/regular/wholesale prices, stock, product create/edit, unique SKU/barcode checks, CSV export.
- Purchases: supplier invoice, multiple lines, cash/credit purchase, stock and cost updates, invoice details.
- Customer khata: customer and supplier accounts, opening balances, running ledger, payments, ledger CSV export.
- Reports: current period sales, transactions, average basket, gross profit, daily chart, category totals, CSV export.
- Settings: store details, receipt message, optional print after checkout, connection simulation, JSON export, demo reset.

## Data and boundaries

All data is synthetic and stored under `qazi-pos-prototype-v1` in this browser’s localStorage. Sample dates are relative to the current Karachi business date. The historical sample purchases/sales and opening balances represent an already operating shop; stock starts at the current sample on-hand position, not zero. New transactions update stock and account entries together in the demo state.

This is an interaction prototype, not a production POS or a payment system. “Synced” simulates server acceptance; there is no backend, payment gateway, bank connection, account authentication, staff authorization, or multi-device synchronization. Simulated offline mode and real browser network state are both respected. Product edits, purchases, customer creation, and standalone account payments require online mode; sales can continue offline. Offline khata uses a potentially stale local balance.

Card checkout records a payment already received externally. Receipts and reports exclude tax because a tax policy was not confirmed. Discounts are fixed amounts at order level. R1 retail, R2 regular, and R3 wholesale are prototype labels awaiting confirmation. Gross profit uses unit cost captured at sale time and excludes expenses. Product prices are captured in completed invoices; later edits do not reprice history. New purchases use weighted-average cost; the legacy system’s costing policy still needs confirmation.

The demo blocks quantities beyond this device’s stock and duplicate product codes/barcodes. It does not implement cross-device overselling, fiscal invoice rules, returns, reversals, purchase-cost allocation, overpayments, invoice settlement allocation, complete accounting, imports, backup restoration, or user roles. Exports are for review, not a complete disaster recovery system. Browser storage may be cleared or lost and is not production-grade transaction durability. Data is isolated by browser origin; changing ports or switching between file and HTTP creates a separate workspace.

## Files

- `index.html` — accessible application shell and dialog container.
- `styles.css` — responsive layout and visual system.
- `app.js` — sample data, navigation, local state, calculations, and interactions.
- `sw.js` — cached local application shell for offline reloads.
- `favicon.svg` — local brand mark.
- `tests/smoke.cjs` — browser workflow checks; uses Playwright if available.

## Check

```sh
node --check app.js
node --check sw.js
# With a local server running and Playwright installed:
node tests/smoke.cjs
```

Set `POS_URL`, `PLAYWRIGHT_CHROME`, or `PLAYWRIGHT_MODULE` when needed. Tests use an isolated browser context and never modify your normal demo data.

The repository is local only. No code or client information is pushed to GitHub.
