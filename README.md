# Qazi Books POS prototype

A local, buildless HTML/CSS/JavaScript prototype for Qazi Burhan Books Corner. It translates the demonstrated desktop POS into a focused billing interface with a product catalog, order panel, and clear navigation for back-office tasks.

## Run

Open `index.html` directly for the basic prototype, or serve the folder to enable the cached offline app shell:

```sh
python3 -m http.server 8776
```

Then visit `http://localhost:8776`. No dependencies, build, API key, CDN, account, or internet connection is required. The service worker requires localhost or HTTPS and an initial successful load. The source is backed by the private GitHub repository linked below. GitHub Pages is not currently enabled.

## Try the prototype

1. The first visit opens a sample draft with one book and two notebooks. Search by title, publisher, class, item code, or barcode. Press Enter to add an exact code or a single matching product.
2. Add products, adjust quantities, choose Regular, Discounted, or Wholesale for each item, or apply a fixed order discount. Adding a product or scanning its barcode always asks which selling price to use.
3. Select a customer for khata sales. Cash requires full payment; khata supports partial payment and adds the remainder to the customer account.
4. Confirm a sale. View or print the receipt, then check Sales history, Products, Customer khata, and Reports.
5. Open the top-right connection control, enable simulated offline mode, and complete a sale. It appears as Pending sync. Disable simulated offline mode to mark pending demo sales synced.
6. For actual browser-offline testing, first load through localhost and allow the service worker to install. Disconnect or use browser offline tools and reload. Cached screens and local sales continue to work.
7. In Purchases, receive one or more products against an invoice. Stock increases, weighted-average unit cost updates, and an unpaid purchase increases the supplier balance.
8. In Customer khata, open an account and receive a payment. Switch to Suppliers to record supplier payments.
9. Add or edit products, export catalog/sales/ledgers, edit store and receipt details, or reset the demo from Settings.

Keyboard shortcuts: `/` search, `F2` new sale, `F8` checkout, `?` help, `Esc` close dialog. On phones and smaller tablets, use Review order to move from the compact product list to the bill. Each added product opens a three-price choice; cancelling leaves the order unchanged. The price can be changed from its own order line.

## Included screens

- Point of sale: searchable catalog, categories, stock indicators, per-item price selection, customer selection, quantity controls, fixed discount, hold/resume one draft, cash/card/khata checkout, printable receipts.
- Sales history: searchable invoices, payment and synchronization status, receipt reprint, CSV export.
- Products: search, regular/discounted/wholesale prices, stock, product create/edit, unique SKU/barcode checks, CSV export.
- Product bundles: virtual bundle definitions, component selection, regular/discounted/wholesale bundle pricing, dynamic availability, CSV export.
- Purchases: supplier invoice, multiple lines, cash/credit purchase, stock and cost updates, invoice details.
- Customer khata: customer and supplier accounts, opening balances, running ledger, payments, ledger CSV export.
- Reports: current period sales, transactions, average basket, gross profit, daily chart, category totals, CSV export.
- Settings: store details, receipt message, optional print after checkout, connection simulation, JSON export, demo reset.

## Data and boundaries

All data is synthetic and stored under `qazi-pos-prototype-v1` in this browser’s localStorage. Sample dates are relative to the current Karachi business date. The historical sample purchases/sales and opening balances represent an already operating shop; stock starts at the current sample on-hand position, not zero. New transactions update stock and account entries together in the demo state.

This is an interaction prototype, not a production POS or a payment system. “Synced” simulates server acceptance; there is no backend, payment gateway, bank connection, real account authentication, server-enforced authorization, or multi-device synchronization. Simulated offline mode and real browser network state are both respected. Product edits, purchases, customer creation, and standalone account payments require online mode; sales can continue offline. Offline khata uses a potentially stale local balance.

Card checkout records a payment already received externally. Receipts and reports exclude tax because a tax policy was not confirmed. Discounts are fixed amounts at order level. R1 is Regular, R2 is Discounted, and R3 is Wholesale, following the user’s pricing clarification. Prices are chosen per line, not for the whole bill. Gross profit uses unit cost captured at sale time and excludes expenses. Product prices are captured in completed invoices; later edits do not reprice history. New purchases use weighted-average cost; the legacy system’s costing policy still needs confirmation.

The demo blocks quantities beyond this device’s stock and duplicate product codes/barcodes. It does not implement cross-device overselling, fiscal invoice rules, returns, reversals, purchase-cost allocation, overpayments, invoice settlement allocation, complete accounting, imports, backup restoration, or production identity management. Exports are for review, not a complete disaster recovery system. Browser storage may be cleared or lost and is not production-grade transaction durability. Data is isolated by browser origin; changing ports or switching between file and HTTP creates a separate workspace.

## Files

- `index.html` — accessible application shell and dialog container.
- `styles.css` — responsive layout and visual system.
- `app.js` — sample data, navigation, local state, calculations, and interactions.
- `sw.js` — cached local application shell for offline reloads.
- `favicon.svg` — local brand mark.
- `tests/smoke.cjs` — browser workflow checks; uses Playwright if available.
- `tests/bundles.cjs` — product bundle CRUD, virtual inventory, shared-component validation, snapshots, offline sales, RBAC, and responsive checks.

## Check

```sh
node --check app.js
node --check sw.js
# With a local server running and Playwright installed:
node tests/smoke.cjs
node tests/bundles.cjs
```

Set `POS_URL`, `PLAYWRIGHT_CHROME`, or `PLAYWRIGHT_MODULE` when needed. Tests use an isolated browser context and never modify your normal demo data.

The prototype source is stored in a private GitHub repository. Its sample product, customer, supplier and transaction data is synthetic.

## Roles and permissions

The prototype opens with demo login role selection. Use the account control in the header to switch demo identities. These controls demonstrate roles without real authentication.

| Capability | Salesman | Manager | Owner |
| --- | --- | --- | --- |
| Create, edit a draft, and complete sale invoices | Yes | No | Yes |
| View invoice history | No | All | All |
| Print just-completed checkout receipt | Yes | No checkout | Yes |
| Manage products and purchases | No | Yes | Yes |
| Manage product bundles | No | Yes | Yes |
| Manage customer/supplier accounts and payments | No | Yes | Yes |
| Select a customer at checkout | Yes | No checkout | Yes |
| Store and profit reports | No | Yes | Yes |
| Store settings and team-role assignments | No | No | Yes |

Owner can assign roles in Settings → Team & access. At least one Owner must remain. Store Owner is the super admin and can perform every action, including creating sales. Salesman can create sales with limited access; Manager cannot create sale invoices. Routes, actions, forms, shortcuts, and sale mutation functions check the current permission; restriction is not just a hidden button. Invoice records include the creating user and operator. Drafts and held orders are isolated by demo user, and salespeople cannot view or export sales history. Role changes and demo account selections are recorded locally in an access log.

The page and localStorage are under the browser user's control. These checks demonstrate intended RBAC behavior; production must authenticate users and enforce the same rules on every API and data query.

## Category evidence and hierarchy

The first version used sample groups (Books, Notebooks, Stationery, Accessories). These were not an exact legacy taxonomy. The video shows **Group / Category** and **Sub Group** as separate fields, with publisher, author, class, and unit as other dimensions.

- Around **02:30**, Item Coding visibly shows **COLOURING ITEMS** and a colour-pencil-related subgroup.
- Around **09:30**, Item Coding visibly shows **BOOKS**, a subgroup field, publisher, and class rows.
- The full category/subgroup catalog is not readable or fully demonstrated, so exact names and mappings cannot be recovered from this recording alone.

This version stores both `category` (legacy Group / Category) and `subgroup`, supports subgroup filtering in the catalog, and lets authorized staff edit either field. The sample Books and Colouring items groups reflect visible labels. Paper products, Stationery, Accessories, and the sample subgroups (School books, Workbooks, Notebooks, Registers, Ballpoints, Colour pencils, Book covers, Geometry sets) are proposed demo organization, **not verified transcriptions**. Confirm these or import the actual lists before implementation. Prices, product examples, stock levels, and account balances remain synthetic.

Existing browser data is upgraded in place: transaction history is retained, legacy draft lines acquire explicit price snapshots, and the current group/subgroup model is added. Reset demo restores the updated samples. Browser data remains tied to its origin.

## Responsive behavior

Desktop keeps the catalog and order side by side. At 900px and below, browsing and order review are separate steps with a clear Review order control. Phones show compact, full-width product rows, larger touch targets, role-appropriate bottom navigation, vertically stacked forms, and labeled record cards instead of wide tables. Group filters can scroll horizontally inside their own row. The permission comparison becomes labeled cards with a separate value for each role.

The smoke checks cover role-route/action/mutation restrictions, POS-only salesperson access, owner role changes, mixed per-line prices, barcode prompts, stock reconciliation, customer collections, purchasing, exports, actual offline recovery, and layouts from 320px through 1440px.

## Mobile navigation

The bottom bar contains only primary tasks plus **More**. Salesperson sees Point of sale only; Manager sees Sales history, Products and Purchases; Owner sees Point of sale, Sales history and Reports. The hamburger in the header or More opens the same side menu for additional role-permitted screens, connection status, demo account switching and help. Settings, khata and other secondary tasks stay out of the bottom bar. Selecting a destination closes the menu; Escape, the close button, and the backdrop dismiss it. Desktop retains the full sidebar.

## Design QA refinements

Summary cards now use a neutral surface, a small tinted icon, a large tabular numeral, and secondary labels. Currency is visually smaller than the amount. Hover adds a subtle lift and shadow without changing values or implying that cards are buttons; reduced-motion users get a static treatment. No invented growth percentages are shown. Long amounts and card text are checked across 320–1440px.

Page titles name the actual task. Metadata contrast, touch targets, search hints, receipt alignment, chart labels and phone safe-area spacing have been improved. Account, invoice, product and purchase lists paginate at eight records, with search resetting to the first page. This keeps long mobile lists manageable while exports still include the full permitted dataset.

Additional visual checks: `node tests/design-qa.cjs` (same Playwright environment options as the smoke test). These cover neutral card surfaces, hover state, value stability, large-number fit, responsive metric screens, reduced motion, pagination and search reset.

## Managed catalog hierarchy

The user-approved hierarchy is implemented in **Products → Hierarchy**. Groups contain subgroups, subgroups contain sellable products, and each product independently references Brand/Publisher and class/variant. The sample **Pencils → Colour pencils → Dux Colour Pencil Set** has **Dux** as its brand. POS and inventory can filter **Group → Subgroup → Brand/Publisher**. Brand is not duplicated as a category node, so the same brand can occur under multiple groups.

Owner and Manager can create and rename groups/subgroups. Names are unique per level (subgroups are unique within their parent), and renaming updates assigned catalog products using stable group/subgroup IDs. Completed invoice snapshots, quantities, and prices are preserved. Product forms require a valid subgroup belonging to the chosen group. Create the group/subgroup in Hierarchy before assigning it. Salesman can browse/filter the hierarchy but cannot manage it; edits require online mode, while existing classification is available to offline checkout.

The hierarchy tree shows product counts, brands/publishers, class/variant and stock. Expand a group to see its subgroups. Empty groups are retained for later product assignment. Group and subgroup management is available through a Products action rather than adding another bottom-bar destination.

The confirmed video labels **Books** and **Colouring items** remain; the full original taxonomy was not shown. **Pencils → Colour pencils → Dux** is the user-provided example. Remaining sample assignments are proposed, editable labels rather than an exact extraction from the video. Existing browser data is migrated without resetting transaction history.

Run `node tests/hierarchy.cjs` with the same Playwright environment as the other browser checks to verify linked selection, inventory filters, group creation, dependent subgroup validation, cascading renames, duplicate protection, permissions, persistence and phone layouts.

## Workspace header

The header shows connection/sync status on the left and the active demo user's name, avatar and role on the right. Page titles remain in the workspace, avoiding a duplicate Point of sale label on phones. Selecting the identity opens the account menu. The hamburger and More continue to open secondary navigation.

## Demo login and publishing

The entry screen offers Owner, Salesperson, and Inventory Manager accounts. Continue enters that account's permitted workspace; the account menu supports switching and logout. The demo session lasts in the current tab, survives reload, and signs out explicitly via Log out. Drafts remain isolated per user. These are public demo accounts without passwords; this client-side screen is not authentication or access protection.

Public source: https://github.com/aliraza-developer/qazi-pos-prototype

GitHub Pages serves the static app from main. GitHub Pages has no built-in password protection for this public site. Real protected access requires server-side authentication or a hosting access-control service.

## Owner dashboard

Owner login opens Dashboard, also available in desktop navigation and the mobile primary bar. It defaults to today (Asia/Karachi), with a date selector, daily sales after discounts, payments at checkout, invoice count, unpaid amounts at checkout, a seven-day daily sales trend, payment breakdown and six recent invoices with receipt actions. Reports, sales history, new sale and sync status are accessible from the overview. Other roles cannot open this screen. Existing transactions drive every value; no fabricated growth rates are shown. Later ledger collections are separate from invoice payments to avoid double counting. This browser demo includes its own pending invoices; a production central dashboard cannot include sales still offline on other devices.

Salesperson access is POS only: no sales history, dashboard, reports or sales exports, including their own past invoices. Checkout still displays and prints the just-completed receipt. Owner and Inventory Manager retain their existing history access.

Desktop navigation starts collapsed to a 76px icon rail. The header hamburger expands or collapses the sidebar, with accessible state and icon tooltips. The chosen state stays while navigating and resets to collapsed on a fresh page load. On phones, the hamburger continues opening the existing navigation drawer.

## Product bundles

Owner and Inventory Manager can create, view, edit, search, export, and activate/deactivate **Product bundles** from the **Product bundles** navigation link (`#bundles`, also accessible via **Products**). Each bundle combines multiple existing catalog products with configurable component quantities, a unique SKU, optional barcode, optional Group/Subgroup classification, and explicit Regular (`R1`), Discounted (`R2`), and Wholesale (`R3`) selling prices. Nested bundles are not supported.

Bundles are virtual sellable items and never store independent stock quantities. Available bundle quantity is calculated dynamically from current local component stock:

`availableBundles = min(floor(componentStock / requiredQuantity))`

Component costs and individual tier totals are calculated dynamically for comparison and update automatically when supplier purchases change component stock or weighted-average cost. Deactivating a component product is blocked while any active bundle depends on it.

In Point of sale, Salesperson and Owner can search bundles by name, SKU, or barcode, inspect included components, choose Regular/Discounted/Wholesale pricing per line, and sell bundles alongside individual products across cash, card, and khata workflows (online and offline). Aggregate component demand is validated across the entire order—including multiple bundles sharing components plus standalone lines—and revalidated atomically right before completing checkout so failed checkouts never partially mutate inventory or ledgers. Completed invoices capture immutable snapshots of the bundle name, selling price, component quantities, and component unit costs at the time of sale, rendering each bundle as a single priced receipt line with included components listed underneath and avoiding any revenue or cost double-counting in reports. Run `node tests/bundles.cjs` to verify bundle workflows end to end.
