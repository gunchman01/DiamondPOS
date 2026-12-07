# Diamond POS How To

## Start here — choose a task

Open this guide from **Home → Operations → How To**. Use the contents list on the left, or search for a task such as cash sale, intake, estimate, parts, pickup, receipt or QuickBooks. Clear search to show every procedure again. **? Help** still opens the reference manual.

These steps describe the current application. A button may be disabled until you select a customer, unit or item, or until a request finishes. Unbuilt tiles show **coming soon**; Purchase Orders and PO List are not receiving workflows yet.

For a new installation, follow Set up the Store Server, Connect another till, Configure the store, Backups, Printers, Customers/items, Work order settings and QuickBooks. For daily use, start with Open the store, Make a simple cash sale, or Check in equipment.

**Training example:** select a test customer and a stocked item, sell one item, then check its receipt in Sales History. For a repair, check in one mower, collect or defer its fee, complete intake, prepare an estimate, record the decision, receive parts, repair it, review it, take payment and confirm pickup. Use a test company file for QuickBooks training; email/text/campaign sends are real actions.

## Set up the Store Server

**Where:** first launch on the one computer that will keep the store database.

1. Install Diamond POS and open it.
2. Choose **This is the Store Server**. Choose this role on only one computer. It can also be used for counter sales.
3. Enter a recognizable computer name, such as Store Server.
4. Click **Set up as Store Server**.
5. If Windows asks about network access, allow **Private networks** for the store network.
6. Open **Settings → This Computer**. Note the server address and pairing code displayed there. Give these to the person connecting the other tills.
7. Keep Diamond POS running on this PC while tills, kiosks, scheduled backups and server integrations are needed. Prevent the PC from sleeping during store hours.

**Check:** the top bar shows Connected. Home shows Store Server and backup status. Do not set up another Store Server to fix a disconnected till; reconnect that till to the existing server.

## Connect another till

**Before starting:** the Store Server must be running and this PC must be on the store network.

1. Install and open Diamond POS on the counter or back-office PC.
2. Choose **This is a Till**.
3. Enter a unique name, such as Front Counter 1. The till name identifies the station on receipts and reports.
4. Enter the Store Server address and pairing code from its **Settings → This Computer** page.
5. Click **Connect to Store Server**.
6. Confirm the top bar says Connected and the expected customers/items are visible.
7. Set this till's printers, display size and menu preferences. Those hardware/display choices are local to this computer.

**What is shared:** customer and item records, sales, receiving, work orders, intake questions, mechanics, store settings and integration configuration are held by the Store Server. Do not re-enter service API keys on each till. A QuickBooks bridge is a specific local option described in Connect QuickBooks.

**If connection fails:** verify the address, pairing code, Store Server app, private network/firewall and Wi-Fi/LAN connection. A till cannot save sales while disconnected.

## Configure the store, taxes and screen

**Where:** **Home → Operations → Settings**.

1. Open **Store**. Enter the business name, address, contact details and receipt footer. Save the settings.
2. Open **Taxes**. Add the sales tax locations/rates used by the store and choose the default. Review the displayed rate before saving.
3. Open **Menus** to choose and order this computer's shortcuts. The left menu remains available while you work.
4. Open **Display**. Use automatic fit first; adjust display sizing if needed on a 1920 × 1080 screen using Windows 125% scaling.
5. Open **This Computer** if the till needs a different name. Save the name.
6. Make a small test sale and check the store identity and tax in the receipt preview.

**Important:** QuickBooks tax mappings are a separate step. Adding a POS rate does not choose its matching QuickBooks sales tax item for you. Have the bookkeeper confirm which rate/location applies to a transaction.

## Set backup frequency and keep a good copy

**Where:** **Settings → Backups**, from any connected station.

1. Confirm the page shows the Store Server's backup folder and latest successful backup.
2. Choose **Backup frequency**: 15 minutes, 30 minutes, hourly, every 4 hours or every 24 hours.
3. Set **Recent copies to keep**. For example, 12 keeps the latest 12 managed snapshots; the time span depends on the chosen interval and extra backups.
4. Click **Save backup settings**.
5. Click **Back Up Now** and wait for successful verification.
6. Check **Last successful backup**, the latest verified file and the next scheduled time. Home's backup card also shows server status.
7. Before imports or major updates, make a fresh verified backup and keep a copy on another device/storage location according to the store's backup plan.

**Result:** settings apply to the server, not just the station where you changed them. Backups run while the Store Server app is open. Managed retention is applied after a new verified backup; special pre-migration and unrelated files are not deleted by that cleanup.

**Restoring:** there is no general Restore button on this settings page. Have the person responsible for the Store Server perform a controlled restore with all POS stations stopped, preserving the current database first. Do not replace a live database file while the server is running. After a restore, check balances, stock, recent sales and QuickBooks company/sync history before resuming integration.

## Send backup copies to Google Drive or another folder

**Where:** **Settings → Backups → Additional backup folder**. Configure the folder on the Store Server; no external hard drive/thumb drive or Google API key is required by DiamondPOS.

1. Install/sign in to your chosen desktop sync application on the Store Server, not just on a till.
2. Create a dedicated backup folder in the synced location. For Google Drive, prefer a locally available mirrored folder so local file access is available when the sync app/internet is unavailable. Google documents Stream/Mirror options at https://support.google.com/drive/answer/13401938 .
3. On the Store Server open **Settings → Backups**, then **Browse on Store Server…** and select that folder. From a till you can type the full path on the server instead; Browse is intentionally disabled there.
4. Click **Test folder**. The server creates/tests a private store subfolder and removes its probe file. Testing alone does not save the setting.
5. Click **Save backup settings**. The interval and retention count still apply to the local backup and additional copies. Changing folders does not move or delete the previous copies.
6. Click **Back Up Now**. This uses the saved folder, not an unsaved path in the field.
7. Wait for the verified local backup and **Additional folder copy status**. The actual destination is shown: a DiamondPOS store-specific subfolder beneath your selected folder, so another store's backups are not pruned.
8. Open your sync application and confirm it finishes uploading. DiamondPOS verifies the local snapshot and the copied file bytes; it cannot confirm that Google Drive/another provider has uploaded the file online.
9. Confirm the completed .db file appears in the online account. A .partial file is not a usable completed backup. Only sync completed backup copies; do not relocate/sync the live store.db database as the backup method.
10. Leave DiamondPOS and your sync app running as needed. Scheduled/startup/manual backups use the saved destination. A folder-copy failure keeps local backups working, shows a separate error on Home/Backup Settings, and retries on the next backup.
11. To disable extra copies, click **Clear folder**, then **Save backup settings**. Existing copied files remain. Local verified backups continue in the usual server folder.

**Retention:** each location keeps the configured recent-copy count after a new verified snapshot/copy. Only matching generated files in this store's destination subfolder are pruned. Manual files, other stores' subfolders, migration snapshots and partials are not automatically deleted. Provider synchronization can also synchronize the resulting deletions; use the retention count you actually want online.

**Cloud availability:** Drive quotas, sign-in, paused sync and upload progress are managed in the sync app. A successful folder test or copy means the server could write the file, not that it is already online. No direct Google account integration is performed by DiamondPOS.

## Choose printers and test them

**Where:** **Settings → Printing**, on each PC that prints.

1. Install the correct Windows printer driver and print a Windows test page first.
2. Choose the installed **Receipt printer** and the matching receipt width.
3. Choose the **Full-page printer** for work orders, worksheets and reports.
4. Choose the **Label printer** for price/work-order tags. Select the intended design, label size and copy settings.
5. Save the printer settings. Use the test buttons for a receipt, full page and label.
6. If a receipt printer only advances/cuts blank paper, try **Use Windows print dialog for receipts (driver compatibility)** and **Test receipt using Windows dialog**. Confirm the actual receipt printer in that dialog.
7. Inspect the right edge, readable text and label alignment before using it for customers.

**Store hardware:** select the actual installed Star TSP100 receipt printer and installed Zebra label printer names, not a model remembered from an earlier setup. ZPL in a printer name is a command language; it does not by itself identify label stock or printer media settings.

**Result:** printing remains a manual action. Choose the receipt printing option at checkout, Reprint last receipt, a ticket print button, or Print tags. Adding a work-order part does not automatically print a tag. A successful print-job status alone does not confirm readable paper came out; inspect the test.

## Customize receipts, labels and cash drawer

1. Open **Settings → Receipt Layout**. Choose the fields, order and sizes you want printed. Include alternate lookup if staff need ALU on customer receipts.
2. Review the customer-address setting. Selected-customer information can print on receipts; test with a serialized unit sale and a complete address.
3. Save the layout and print a sample receipt on the actual receipt printer.
4. Open **Settings → Label Designer**. Select or create the intended label design and arrange its fields. Save, select it under Printing and test on the actual label stock.
5. Open the cash-drawer configuration under **Settings → Printing**. Configure the command/shortcut for that station and enable it if used.
6. Test **Cash drawer** in the app header. The store's separate utility previously used `C:\Windows\System32\cmd.exe /c echo hello>com3`; use that only on the station where COM3 is the correct configured drawer port.

**Check:** choosing a label printer must not send labels to the Windows default laser printer. If F1 is configured for the drawer, use **? Help** to open the manual rather than relying on F1.

## Pair the customer kiosk and share it

**Before starting:** the kiosk device and Store Server must be on the same store network.

1. On the kiosk browser open **{kiosk_url}**. If this server has several addresses, use the reachable store-network address: {kiosk_urls}.
2. Keep the browser on the pairing screen and note its code.
3. On a till open **Settings → Customer Kiosk** and pair the device using the displayed code. Give it a recognizable name and choose its preferred till.
4. Confirm the device appears Online and returns to the store welcome screen.
5. Select a customer on a sale and choose **Validate on kiosk** to test an existing record, or use **New customer on kiosk** for a blank signup.
6. Check that the submitted record returns to the initiating station.

**One kiosk, several stations:** with exactly one paired kiosk, the Store Server and connected tills can all use it. Only one active customer form can use it at a time. Other stations see **Kiosk busy**, including the initiating station/task. Wait, then retry; a second request does not replace the customer's form. Submission, cancellation or the five-minute timeout releases it.

**After a kiosk feature update:** reload the kiosk browser and close old kiosk tabs. With multiple kiosks, review the preferred-till links in Settings instead of assuming every station uses the same device.

## Configure work order fees, mechanics and stages

**Where:** **Work Orders → Work order settings**.

1. Add the mechanics who will be assigned tickets. Remove a mechanic when they should no longer receive new assignments; historical assignments remain identifiable.
2. Set the estimate fee defaults by equipment category. Staff can edit or waive the fee during check-in.
3. Set the labor rate and applicable shop-supplies defaults. Review which equipment categories should receive them.
4. Choose stage colors and inspect the preview. Stage names remain the same when colors change.
5. Review customer email templates. Ready for Review and On the Bench are staff stages, not automatic customer messages.
6. Set the unanswered-estimate follow-up interval, such as 1 day, in **Estimate approvals & customer follow-up**.
7. Click the main **Save settings** button and reopen the page to confirm the values.
8. Configure service-text settings separately with **Save text settings** if using Mobile Text Alerts.

**Result:** fees, labor defaults, mechanics, colors and intake configuration are shared through the Store Server. Changing defaults does not retroactively rewrite an existing ticket's charges.

## Build mower and handheld intake questions

**Where:** **Work Order Settings → Customer kiosk · Repair intake questions**.

1. Choose the equipment category: Mowers, Handhelds or Other.
2. Add or edit each question's wording, answer type and Required setting. Use Yes/No, choices or text as appropriate.
3. Put prerequisite questions before the follow-ups that depend on them.
4. For a follow-up, set its display rule to the earlier question and answer that should reveal it.
5. To stop on a particular answer, set the question's finish rule. For a standard Does it run? first question, the shortcut **Set first question: No submits / Yes shows follow-ups** sets those rules for the chosen category.
6. Click the main **Save settings** button. Repeat for the other equipment category if needed.
7. Send a new test intake. Check both Yes and No, and change an earlier answer to confirm hidden follow-ups clear correctly.

**Kiosk behavior:** a configured finish answer such as No submits immediately when required visible questions are complete. The kiosk warns the customer about that selection. Not sure is not automatically a finish answer unless configured that way.

**Staff behavior:** **Enter / edit answers at till** follows the conditional questions but staff explicitly click **Save answers**. Previously submitted forms retain their recorded questions and answers. Editing a historical submission can retain its original question wording if the configuration has since changed.

## Configure email, online approvals and texts

1. Open **Settings → Email**. Enter the store's outgoing email account/server settings and save them. Send a test message and confirm delivery.
2. Open **Work Order Settings → Estimate approvals & customer follow-up**.
3. Enter the HTTPS approval website folder and matching integration key for the deployed approval service. The store's site is morethanmowers.com; use the actual deployed approval endpoint, not the home page.
4. Save and test the connection. Enable online approvals after the website connection is verified, then save again.
5. Set the follow-up interval and save. This reminder is for unanswered estimates, not a guarantee that a customer read the message.
6. For texting, find **Work-order texts — Mobile Text Alerts**. Enter the provider API key and store callback number, enable work-order texts and click **Save text settings**.
7. On a test work order, open the notification preview and select **Email**, **Text**, or both. Confirm the address/number and message before sending.

**Scope:** service texts are for estimate approval links and ready-for-pickup notices. Replies to texts or emails are not monitored by DiamondPOS. Customers use the approval link for the decision and call the store for questions. Provider STOP requests still apply. Entering a mobile/email does not automatically authorize marketing.

**If testing shows Unexpected token '<':** the URL returned HTML rather than the expected service response. Check the endpoint, redirect/sign-in/error page and hosting/PHP status. A website home page loading does not verify the approval API. Do not solve a hosting error by making private configuration/database files publicly downloadable.

## Connect QuickBooks Desktop Enterprise

**Before starting:** decide which PC actually runs the QuickBooks application and Web Connector, and open the intended company file. A company file can be on a network share; the bridge choice follows the QuickBooks application PC, not just the file's storage PC.

1. Open **Home → Operations → Sync w/ QuickBooks**.
2. If QuickBooks runs on the Store Server PC, download **Connector file: QuickBooks on the store server**.
3. If QuickBooks runs on a different PC, install Diamond POS there as a Till connected to the same Store Server. On that PC's QuickBooks page enable **Run the QuickBooks bridge**, keep Diamond POS open, and download **Connector file: QuickBooks on another PC**.
4. On the QuickBooks application PC, open the intended Enterprise company as Admin.
5. Open QuickBooks **File → Update Web Services**. In Web Connector choose **Add an application** and select the downloaded DiamondPOS.qwc file.
6. Approve the requested QuickBooks access. Use the access option described on the POS connection screen if unattended operation is needed.
7. Enter the password displayed on the POS QuickBooks page in Web Connector. Set Auto-Run if desired, then **Update Selected** to establish the connection and retrieve lists.
8. Confirm DiamondPOS shows the expected QuickBooks company name. Finish the mapping procedure below before enabling transaction sending.

**Check:** keep Web Connector running for scheduled runs, and keep the POS server and any remote bridge available. The POS does not run Web Connector for you. If a connector URL is unreachable, check the chosen direct/bridge file and the app running on that PC. Do not load duplicate connector registrations while troubleshooting an existing FileID/company-file mismatch; have the administrator resolve the registration against the intended company.

## Map taxes, income, accounts and payments to QuickBooks

**Where:** the QuickBooks page after a successful list refresh/connection.

1. Under **Where sales go in QuickBooks**, map each active POS tax location/rate to the corresponding QuickBooks sales tax item with the matching percentage. A sales tax item with a rate is different from a taxable/non-taxable code.
2. Choose the generic **POS General** income mapping for sales/parts/fees and **POS Labor** for labor, using the bookkeeper's selected income accounts.
3. Choose **Accounts Receivable** for customer on-account invoices and the warranty reimbursement receivable mapping as needed.
4. Map cash, check, card and Credit/Debit payment methods/deposit accounts shown on the screen.
5. Click **Save mapping** and resolve the listed missing settings.
6. Preview a day containing test transactions. Check names, totals, tax locations and account/warranty behavior.
7. Enable sending when the configuration is ready, run Web Connector, and compare actual test entries in the correct company file.

**New tax location later:** add the location/rate in POS, create/select the matching QuickBooks sales tax item, retrieve current lists through the connector, save its mapping and retry affected failures. Choosing a different tax rate at checkout alone is not enough to configure the QuickBooks mapping.

## Add or update a customer

**Where:** **Customer List** or the customer selector during a sale/repair.

1. Search first by name, phone or customer number to avoid another record for the same person.
2. Open an existing customer or choose **+ New customer**.
3. Enter names/company, mobile, email and address. Keep the mobile in Mobile, even when it is the same as their other phone.
4. Review account eligibility, terms and tax exemption only when appropriate for that customer. Staff control exemption details and card-copy status.
5. Save. Reopen the customer and verify the saved details.
6. For staff assistance during repair intake, use **Edit customer information** on the new or existing work order.

**Missing contact reminder:** selecting a customer for a sale, account payment or new repair warns if Mobile or Email is blank. Choose **Enter details**, **Send to kiosk**, or **Continue for now** if unavailable. Complete records do not show the reminder. This prompt is not a marketing subscription.

## Verify or create customer details on the kiosk

1. For an existing record, open that customer and choose **Validate on kiosk**, or select them on Make a Sale and use the same button.
2. Ask the customer to review the displayed information. They may **Accept details** or **Update details**.
3. Mobile and email are required for existing-customer validation. Missing details open for editing before acceptance.
4. The kiosk displays tax exemption for verification but does not let the customer change it. If wrong, the customer must tell the cashier, who updates the customer record.
5. Wait for the result at the station that sent the request. Complete any tax-card-copy step shown there.
6. For a completely new customer, choose **New customer on kiosk** from the customer flow rather than validating a different person's record. The blank signup creates a record only after submission.

**Check:** the returned name/customer number must be the intended person before continuing. If the kiosk is busy, retry after the current customer finishes. Cancelling a blank signup does not create a partial customer. New-signup Mobile remains optional; the existing-customer validation workflow requires it.

## Add items and vendors

1. Open **Vendor List**. Search for the supplier; add one if needed, enter contact/address, terms, account/reference information and notes, then save.
2. Open **Item List**. Search for the item before adding it.
3. Choose **+ Add item** or open the existing item.
4. Enter Item Number, item name, UPC and alternate lookup in their intended fields. Do not put the UPC into a name field to make scanning work.
5. Set price, cost, department, vendor, taxability, unit and inventory tracking as appropriate.
6. Enable **Use Serial #** for equipment whose serial number must be captured when sold. You do not need to enter every unit's serial when receiving ordinary stock.
7. Save and test the scanner/search on Make a Sale. A scanned item number/ALU with leading zeroes may match its equivalent stored number; check that the selected description is the correct item.
8. Right-click the Item List headings to select/reorder optional columns. On Make a Sale, use that screen's own column chooser for UPC, ALU, cost and related fields.

**Costs:** distinguish the current item cost, last received cost and current inventory average from the all-receiving-history comparison shown in cost details. They answer different questions; a history average is not automatically the value used for accounting inventory.

## Import an inventory spreadsheet

1. Make a verified backup before changing a large group of items.
2. Open **Item List → Import from Excel**. Choose the spreadsheet, or download the template first.
3. On **Match spreadsheet columns to POS fields**, select which spreadsheet column supplies each POS field. Use **Auto-match headings** as a starting point, then inspect every important mapping.
4. Map Item Number, item name, UPC, ALU, price, cost and quantity deliberately. Preserve leading zeroes in spreadsheet identifiers where required.
5. Choose whether to keep unmapped data as Other details and whether to update matching items or add new items only.
6. Read the preview, sample mapped values and row problems. Resolve duplicate identifiers or invalid prices/quantities before importing.
7. Confirm the import only after the preview is correct.
8. Open several imported items. Check scanner lookup, labels, prices and on-hand quantities against the spreadsheet.

**Bulk cleanup:** use the Item List or Customer List selection/delete workflow deliberately after a backup. Referenced records may be deactivated or blocked instead of erased. Do not treat bulk deletion as a way to remove completed financial history.

## Receive stock and print tags

**Where:** **Purchasing → Receiving History** or Receiving.

1. Start a new receiving voucher or open the appropriate draft.
2. Select/add the vendor and enter invoice number, invoice date, optional PO reference and notes.
3. Scan/search each delivered item and enter **Qty in** and **Cost each** from the actual delivery.
4. Review previous/average cost comparisons and any regular-price or cost updates.
5. Enter freight if needed. **Add freight to the items' cost** defaults off; leave it off unless you deliberately want freight included in item costs.
6. Save the draft if you are not ready. A draft is not posted stock.
7. Choose **Receive items…**, inspect the review, then confirm **Receive items**. Do not post a second voucher just because a label did not print.
8. Read any **Received parts match waiting work orders** notice. Open the matching ticket and review its remaining shortages before changing stages.
9. Continue to label options or use **Print tags** on the posted receiving. Choose items, quantities, design and the correct label printer, then print manually.

**Result:** posting adds stock and applies the selected cost/price updates. A waiting-parts notice is informational; it does not automatically approve, move or finish a ticket. Receiving one of two missing parts does not mean all required parts are available.

## Open the store each day

1. Start the Store Server and confirm it stays awake and connected.
2. Open the tills and check Connected, till name and expected version.
3. Check Home's backup and QuickBooks cards. Resolve an overdue/failed backup or disconnected integration with the responsible person.
4. Confirm the shared kiosk is online and the receipt/label printers have suitable stock.
5. Check open work orders: new customer decisions, **Needs customer call**, Waiting on Parts and Ready for Pick Up.
6. Confirm opening drawer cash using the store's counting procedure. The End of Day report later uses the opening amount you enter; it is not an automatic shift-start register.

## Make a simple cash sale

**Example:** one stocked part sold over the counter.

1. Open **Make a Sale** and check there is no unfinished prior sale loaded.
2. Select a customer if needed. Use the top name/phone search; type a few letters and choose the correct suggestion, or open the customer list.
3. Complete or defer any missing-mobile/email prompt.
4. Click **Scan or enter item information**. Scan the barcode, or type the item identifier/name and choose the intended result.
5. Confirm description, quantity, unit price and tax. Change quantity in the row or with the quantity controls. Zero removes the line.
6. Review the total and selected tax location. Leave the sale date/time at actual checkout unless a deliberate business-date override is needed.
7. Choose whether to **Print receipt**, then click **Cash**.
8. Enter the cash received, check the displayed change and confirm the payment.
9. Wait for the saved receipt confirmation. Give the customer change and the receipt if requested.
10. Check **Sales History** if you need to verify the transaction or reopen its receipt. Use **Reprint last receipt** for another copy.

**If checkout is unconfirmed:** keep the original checkout open and use **Check / retry original checkout**. Do not collect payment a second time or start another sale to guess whether it saved.

## Take a credit, debit or check payment

1. Build and review the sale as in Make a simple cash sale.
2. For a card, process the exact amount on the separate payment terminal first.
3. Wait for the terminal to show APPROVED. In DiamondPOS choose the card payment workflow, select **Credit** or **Debit**, and confirm.
4. For a check, choose **Check**, enter the check number and confirm the amount.
5. Wait for the saved receipt confirmation, then supply the receipt as requested.

**Important:** DiamondPOS records the payment; it does not charge/refund the standalone terminal. A POS confirmation is not a substitute for terminal approval. Conversely, terminal approval does not guarantee the POS checkout has saved—resolve an uncertain POS checkout using its original retry controls.

## Sell a serialized mower or handheld unit

1. Open Make a Sale and select the correct customer first.
2. Review their contact information and address. Complete any missing-contact reminder if possible.
3. Add the equipment item. Its item record must have **Use Serial #** enabled.
4. Scan/type the actual unit serial when prompted. Double-check it against the physical unit, not just a carton/model number.
5. Review the description, serial, price and tax. Use separate lines for distinct serialized units.
6. Complete payment or an eligible on-account sale.
7. Inspect the receipt, including customer address according to Receipt Layout settings.
8. Open the customer's equipment record and verify the unit is associated with them.

**Result:** a serialized sale requires a customer. Serial capture happens at sale. A future repair can select that unit instead of creating a duplicate.

## Change quantity, price, tax location or sale date

1. Select the intended sale line. Change its quantity directly or use **Change qty / F3** and the sale/return controls. Review whether the quantity is positive or negative.
2. Use the editable price for an authorized price adjustment. Confirm the resulting extended price and total before payment.
3. Select the appropriate POS tax location/rate in the sale totals. For exempt customers, review the exemption warning/card information rather than assuming every sale should be exempt.
4. For an event or deliberately recorded business date, open **Choose sale date and time** and set the intended timestamp. Review it on screen before checkout.
5. Complete the sale and inspect its receipt/history entry.

**Check:** keep the normal actual-checkout date unless an override is intended. End of Day separates business-date sales from money handled on the actual entry/refund date; those views can differ. QuickBooks needs a saved mapping for each tax location used.

## Hold, reopen or cancel an unfinished sale

1. Build the sale, select the customer if known, and choose the Hold workflow/F6. Enter a useful note and confirm **Hold receipt**.
2. Confirm the sale clears and appears in **Held Receipts**.
3. When ready, open Held Receipts and ring the chosen ticket up at the till. Check customer, quantities, current prices and totals before taking payment.
4. Complete checkout to finish it, or hold it again if still waiting.
5. To abandon an unfinished sale, choose **Cancel sale** and confirm. If it came from a hold, wait for the server's cancellation confirmation.
6. Use the Held Receipts deletion workflow when intentionally removing an unused hold, and verify it is gone.

**Inventory:** held inventory is reserved when the hold is saved; it is not freely available until released. Completed checkout does not deduct the same reservation twice. Cancelling/deleting the hold releases its reservation. Merely loading a held ticket is not the same as deleting it.

## Return an item or make an exchange

1. Open Make a Sale and add the returned item, including its serial when required.
2. Enter a negative quantity, such as -1, or choose **− Return** in Change quantity.
3. In the return dialog choose the reason and **Back to stock** or **Damaged — do not restock**.
4. If available, enter/find the original receipt and select its matching item. Confirm price, tax and quantity still eligible to return.
5. Choose **Apply return**. Check that the line is now a negative return.
6. For an exchange, add the replacement items and review the net amount payable/refundable.
7. Give/collect cash, or handle the card refund/charge separately on the terminal, then record the appropriate payment/refund in POS.
8. Verify the refund/exchange receipt in Sales History.

**No receipt:** the no-receipt workflow uses today's regular price and applicable tax, not an arbitrary prior price override. Follow the store's policy before confirming. Receipt-linked returns use the original paid amount/tax and cannot exceed the remaining returnable quantity. Work-order charges are not ordinary retail returns in this dialog.

## Void a completed sale

**Use when:** reversing an entire eligible receipt, rather than returning selected items.

1. Open **Sales History**, find the receipt and click its row.
2. Choose the void action and read the eligibility/result review.
3. Enter the reason, staff identification and **Payment handling note**.
4. Actually cancel/refund the payment separately as required, then confirm that step in the dialog. DiamondPOS does not operate the card terminal.
5. Review any legacy-stock acknowledgement or blocker before proceeding.
6. Confirm the void and wait for success. Check that the original receipt remains visible as voided.
7. Run QuickBooks Web Connector and inspect the void/sync status until both systems reflect the reversal.

**If blocked:** use the displayed reason; do not delete the sale or create an offsetting duplicate just to hide the warning. A void is audited and kept in history, not erased. Cash/card handling remains a real-world action even when the POS reversal is successful.

## Charge a purchase to a customer account

1. Open the customer record and enable account sales/terms only for an approved account customer. Save.
2. On Make a Sale select that exact customer and add the items.
3. Review amounts and taxes; confirm this is an on-account purchase, not cash/card paid now.
4. Click **Charge to account** and confirm the full amount. This option requires an eligible customer and sale.
5. Wait for the saved receipt. Check the customer's account balance/history.
6. Run Web Connector and inspect the corresponding customer invoice/Accounts Receivable result in QuickBooks.

**Result:** goods are sold and stock is consumed; the customer owes the balance. Charging to account is not a payment, and the invoice must not also be recorded as a paid cash/card receipt.

## Take payment on a customer account

1. On Make a Sale click **Take payment on account**.
2. Select the correct customer from those with a balance. Enter or verify missing contact information if prompted.
3. Review their balance and account history in the customer account window.
4. Enter the payment amount and method; process any actual card payment on the standalone terminal and enter required check/card details.
5. Confirm the account payment and wait for its saved result. Use the original retry action if the result is uncertain.
6. Print the account-payment receipt if requested.
7. Verify the reduced account balance and the payment entry in Sales History. Check QuickBooks account-payment synchronization after the connector runs.

**Result:** this is a payment against existing debt, not a new sale of the original items. Do not ring up the items again to collect the balance.

## Check in equipment for repair

**Where:** **Work Orders → + New work order**.

1. Search/select the customer. Complete or defer the missing-contact prompt; use **Edit customer information** if staff need to type their details.
2. Select their existing unit, or **+ Add a unit**. Enter the equipment type/category, brand/model and available identifying information.
3. If the serial is unavailable, save the available unit information and update it later with **Edit unit** or through the customer's equipment record.
4. Review the estimate fee for this ticket. Enter an adjusted amount, choose **No fee**, or restore **Use default**. Selecting another unit reloads that category's default.
5. Choose the intake route: type What's wrong with it and check in normally, **Check in & enter answers at till**, or **Check in & send questions to kiosk**. A questionnaire route can start without a staff-entered complaint.
6. If collecting the fee now, use the normal **Check in & collect $X at till** action after entering the complaint. Otherwise collect it later from the saved ticket.
7. Confirm the new WO number and unit/customer before printing or accepting another unit.

**Important:** questionnaire routes create the ticket first. Cancelling the questionnaire or finding the kiosk offline does not undo check-in. Open that saved ticket to continue; do not create another ticket for the same check-in.

## Complete or correct repair intake without the kiosk

1. Open the saved work order.
2. Under **Customer repair intake**, choose **Enter / edit answers at till**.
3. Ask the customer the displayed questions and type/select their answers. Conditional follow-ups appear according to earlier answers.
4. Click **Save answers**. This route does not auto-submit merely because No is selected.
5. Read the saved answers and reported issue. Correct inaccuracies through the same button.
6. Earlier submissions stay in history; the correction replaces the latest questionnaire block used in the reported issue/printout.
7. If staff also need to fix phone/email/address, use **Edit customer information** and save the customer separately.

**If save is refused:** cancel an active kiosk questionnaire first, or close/reopen the staff form if the unit, questions or latest answers changed elsewhere. Closed work orders do not allow intake changes. Staff assistance does not itself approve repair charges.

## Print the repair tag and mechanic worksheet

1. Open the checked-in ticket and confirm customer, unit, serial if known and reported issue/intake answers.
2. Click **Label** to print the unit's work-order tag on the configured label printer.
3. Click **Print estimate worksheet** for the full-page mechanic sheet. It includes customer/unit/WO identification, reported issue, compact questionnaire answers, findings space and parts-needed lines.
4. Choose the correct full-page printer in the print workflow and inspect the first page for fit.
5. Give the worksheet to the mechanic for handwritten findings and part numbers/names.
6. Enter those findings and charges back into the actual work order before preparing/sending the estimate.
7. Use the ticket's ordinary **Print** action for a populated work-order/estimate page; it is different from the blank mechanic worksheet.

**Outdoor identification:** ordinary thermal paper or labels can fade, darken or deteriorate outdoors. A printed POS tag is not guaranteed long-term weatherproof identification; use the store's durable outdoor identification method for equipment left outside.

## Prepare the estimate and assign a mechanic

1. Open the work order in **Needs Estimate**.
2. Choose **Assigned mechanic**, or leave Unassigned until the shop assigns the job.
3. Enter the diagnosis and relevant staff notes. Click **Save notes** before leaving.
4. Use **+ Part** to add required stocked parts and quantities. Check the red shortage indicators.
5. Use **+ Labor** to enter hours/charges at the intended rate; review any supplies and **+ Other** charges.
6. Check the actual estimate fee state: paid credit, unpaid fee or fee added to the bill. Avoid charging an already paid fee twice.
7. Review the full bill, tax, fee credit and balance. Click editable prices only when an adjustment is intended.
8. Review/print the estimate if needed, then send it for a decision or record the customer's decision through the supported staff workflow.

**Inventory:** tracked parts are reserved as soon as added to a work order, including while estimating/waiting for a decision. Approval does not deduct them again. A red part still needs attention even though its charge appears on the estimate.

## Send an estimate for approval and record the decision

1. Complete the current diagnosis, parts, labor and total on the ticket and save notes.
2. Click **Send estimate for decision**. For an updated estimate use **Send revised estimate** when offered.
3. Read the preview. If parts are unavailable, check the ordering/delay wording in the configured message.
4. Select **Email**, **Text**, or both. Verify the destination and that the requested channels are configured.
5. Click **Send estimate & start follow-up timer**. Confirm the send result, rather than assuming opening the preview sent it.
6. The customer uses the website link to approve or decline. Watch the ticket's recorded decision and the new-response notice in the header; open the notice to review it.
7. For a decision obtained by phone/in person, record the customer's agreement and use the supported staff stage/decision action. Do not label it as an online approval that never happened.
8. If repair details change, send a revised estimate or clearly confirm the current bill with the customer. Review any **needs sending/review** message before continuing.

**Result:** intake answers alone are not approval. An older approval does not certify a changed total. The current application can take ready-for-pickup payment after approval handled outside the website; staff still need an accurate record of what was agreed.

## Follow up an unanswered estimate

1. On Work Orders choose **Needs customer call**, or open the overdue ticket.
2. Read the estimate status and last send/decision information.
3. Call the customer using their verified contact details.
4. While it is still waiting on a decision, enter **Call / contact note** and choose **Remind again in days**.
5. Click **Record call & remind again**.
6. If a decision is given, record it and move the ticket through the correct decision workflow instead of only changing a reminder.

**Timing:** the follow-up threshold is configured in Work Order Settings and starts from the relevant successful estimate send. An open/click tracking signal is not the customer's repair decision.

## Handle waiting parts and move a job onto the bench

1. After approval, inspect every required part and its shortage indicator.
2. If parts are missing, move the ticket to **Waiting on Parts** and place the actual parts order using the store's ordering process.
3. Receive delivered stock through Receiving. Read the matching-work-order notice and open the ticket.
4. If only one of several missing parts arrived, keep the job in Waiting on Parts and review the remaining shortage.
5. Once all required parts are available and the job is approved, move it to **Approved to Fix** to show it is available for a mechanic.
6. Assign the mechanic and move it to **On the Bench** when work begins.
7. If another part is required, add it and return to Waiting on Parts as needed. Review any revised estimate/customer agreement.

**Important:** the receiving notice does not automatically change the stage. The app blocks moving onto the bench while required parts are still flagged short. Do not use a stage change as a substitute for receiving the actual delivered inventory.

## Open and dictate repair notes from a mechanic phone

**Before starting:** update the Store Server and tills to v0.3.85 or later. Keep the server running and connect the phone to store Wi-Fi.

1. On the POS open **Work Orders → Work order settings → Mechanic phone access**. Add the mechanic under Mechanics first if needed.
2. Open the displayed **http://server-address:4580/mechanic** address in the phone browser. Use the actual Store Server address shown, not localhost or the public store website.
3. In POS choose the mechanic and click **Create phone pairing code**. On the phone enter that one-use code and a recognizable phone name, then **Connect phone**. The code expires after ten minutes; generating another code for that mechanic replaces the prior pending code.
4. On the phone search by WO number (for example WO-000123), customer name, model or serial. The list shows up to 100 open jobs assigned to that mechanic or unassigned. Ask the counter to reassign a job held by another mechanic.
5. Open the ticket and read the reported issue, unit, serial and stage.
6. Tap **What's wrong / Diagnosis**. Use the microphone on the phone's keyboard to dictate what you found. Tap **What I did / Work performed** to describe the repair.
7. Review spelling, part numbers and accuracy, then tap **Save repair notes**. Nothing is saved automatically while speaking. No audio is captured or stored by DiamondPOS; dictation uses the phone/keyboard's settings and services.
8. Wait for **Repair notes saved to the POS**. Reopen/refresh the ticket in POS to see the saved notes; clean open tickets also refresh periodically.
9. If another station changed the notes, your unsaved text remains on the phone. Copy the edits you want, choose **Reload saved notes** and combine with the current version before saving. Reload/Back warns before discarding unsaved changes.
10. Finish parts, labor, stage changes and checkout in POS. Phone access does not expose payment settings, prices or the full customer record, and cannot edit closed/cancelled repairs.

**If the keyboard has no microphone:** enable dictation in the phone/keyboard settings or type normally. Availability and whether dictation needs internet depend on the phone. There is no separate transcription API key or browser microphone button in DiamondPOS.

**Remove access:** use **Remove phone access** in Work Order Settings or **Disconnect this phone** on the phone's work-order list. Removing a mechanic revokes their phones, even if the mechanic is later reactivated. Pairing lasts up to 90 days; pair again after expiry. Use this on the store network, not by exposing the POS port to the public internet. Update every till for the counter-side conflict checks; older tills must update before saving repair notes while mechanic phones are active.

## Finish the repair, notify the customer and check out

1. On the ticket, enter the actual work done, final parts and labor. Save notes and review the final amount/fee credit.
2. Move the job to **Ready for Review**. Have the responsible staff member check the repair, notes and charges.
3. Move it to **Ready for Pick Up** after review.
4. Open the customer notification preview, choose Email/Text/both, and send the ready-for-pickup notice. Changing a stage alone does not mean every channel was sent.
5. At collection, open the ticket and click **Ring up at till**. Confirm the WO number, customer, unit and balance due on Make a Sale.
6. Review the fee credit and any unpaid fee billed with the repair. Add extra retail items only if intended.
7. Collect cash/check/card or use an eligible account charge. A card must be approved separately on the terminal.
8. Wait for the receipt confirmation; print the receipt as requested.
9. Reopen the work order and confirm it is **Picked Up**. Verify the sale in Sales History and the unit's history under its customer.

**Result:** payment completes the repair checkout and preserves its link to the work order. In Shop time stops at recorded pickup, not when the next note is edited. Ready for Pick Up jobs still count as in the shop until collected.

## Handle estimate fees, declined repairs and cancellation

1. During check-in, set or waive the ticket's estimate fee deliberately. Defaults are only a starting point.
2. If unpaid, use the ticket's fee-payment action to collect it, or **Add estimate fee to bill** when it should be collected with the existing repair bill. Review the resulting balance.
3. If the repair proceeds, a paid fee is credited in the repair checkout.
4. If the customer declines, move through the **NOT FIXED** workflow. Review the fee state and arrange pickup; reserved parts are returned under that workflow's stock rules.
5. If the declined ticket has a paid fee and the customer is buying new instead, use **Buying new instead → credit $X at till** when applicable.
6. For a true cancellation, choose **Cancel work order**, enter the reason and acknowledge the displayed effects/reserved-parts handling before confirming.
7. Verify the cancelled ticket remains in the **Cancelled** filter/history. Do not create a retail return merely to remove an unpaid work order.

**Paid fees:** cancellation currently leaves already paid estimate receipts/payments in place; it does not automatically refund them. Check the displayed fee state and use the store's agreed process for any payment adjustment. Cancellation stops pending kiosk intake and invalidates local pending estimates; website invalidation needs successful communication with the approval service.

## Group several units from one customer

1. Check in the first unit normally and open its ticket.
2. In **Customer visit**, choose **+ Add another unit for this visit**.
3. Check in the next unit for that customer and repeat for the remaining equipment.
4. To join existing tickets, select an eligible ticket for the same customer and choose **Link existing ticket**.
5. Review each ticket's **1 of 3**, **2 of 3** or similar group position and use the linked ticket buttons to move between them.
6. Use **Remove this ticket from group** if a ticket was grouped incorrectly.

**Result:** a group organizes a visit; each unit still has its own work order, mechanic, estimate, approval, stage and payment. Grouping does not combine every bill into one charge automatically.

## Split a warranty repair between vendor and customer

**Before starting:** create the relevant vendor and an appropriate billing-customer record for the manufacturer/vendor payer; have the reimbursement arrangement confirmed.

1. Open the work order and build its actual parts/labor/other charges.
2. Open **Warranty / manufacturer billing**.
3. Select the warranty vendor, choose the billing customer for reimbursement, and enter the claim/reference.
4. Allocate the **Warranty share before tax** for the intended charges, or start with Cover all charges/Cover none and adjust.
5. Click **Save coverage**. Review customer and provider shares, tax and fee treatment on the ticket/checkout.
6. Complete the appropriate repair checkout. Collect only the customer's share; use the provider-billing workflow for a fully covered balance when shown.
7. Run the **Warranty by vendor** report to review completed coverage and follow reimbursement status in the appropriate account/QuickBooks records.

**QuickBooks:** customer on-account and warranty receivables need their saved mappings. A warranty allocation records who owes what; it does not mean the manufacturer has already paid.

## Find a receipt, customer unit or prior repair

1. Open **Sales History** for the one-line transaction list. Search by receipt/payment number, customer, till, work order or reference; use transaction type and dates to narrow the list.
2. Click a row to open its receipt/payment details. Sales, refunds, voids, work-order sales and account payments remain distinguishable.
3. Open **Customer List**, select the customer and review their equipment/service history.
4. On Work Orders use **Find equipment by serial** and enter the full serial to find its associated records and recent tickets.
5. For incomplete unit details, use **Edit unit** on the work order or edit that equipment under the customer, then save and recheck the record.

**Check:** returned/resold or inactive historical unit records may still be visible. Verify current ownership/customer before creating another repair.

## Retry failed QuickBooks transactions

1. Open **Sync w/ QuickBooks → Transaction sync queue** and choose Failed or search the affected receipt/customer.
2. Read the **QuickBooks / Details** explanation first. Grey selection boxes can mean the underlying configuration still blocks that transaction or a connector session is in progress.
3. Correct the stated cause: for example map the exact POS tax rate to a valid QuickBooks sales tax item, save the mapping and retrieve current lists through the connector.
4. Refresh the queue. Select the eligible affected transactions on the current page and click **Queue selected for sync**.
5. Run **Update Selected** in Web Connector and refresh the POS queue/status.
6. Compare the resulting transaction in the correct company file, including customer, tax and total.

**Missing previously confirmed invoice:** check that the correct company file is open and whether someone deleted/changed the QuickBooks entry. The app deliberately does not automatically recreate a previously confirmed missing invoice. Resolve the company/history mismatch before retrying; restoring a different company or deleting identifiers to force a resend risks duplicates.

## Count and save End of Day

**Where:** **Home → End of Day** or Reports' closeout area.

1. Select the date and a specific till, or **All tills — Store Close**. Use combined counts only when All tills is selected.
2. Click **Refresh / live report** and review business-date sales, refunds, voids, tax and actual-date payments.
3. Enter **Opening cash**, **Actual cash counted** and **Cash to leave in drawer**.
4. Enter other cash in/out only for unrecorded non-sale movements. Do not repeat refunds or account payments already included in the report.
5. Optionally enter the terminal net total and counted check total; enter **Counted by** and explanatory notes.
6. Review expected cash, over/short, cash deposit and terminal/check differences. Resolve unexplained differences before saving.
7. Save the closeout snapshot. If uncertain whether it saved, use the original retry action before making another snapshot.
8. Print the report and/or **Export to Excel**. Open a saved closeout to review that fixed snapshot later.
9. Settle the actual payment terminal, run Web Connector and check backups separately.

**Result:** a closeout is a saved calendar-day snapshot. It does not lock/reset the day, settle cards or send sales automatically. Later transactions require a new snapshot. Sales use the selected business date; cash/card/check movements use actual entry/refund dates, so deliberate backdating can make those totals differ.

## Run canned and custom reports

1. Open **Home → Operations → Reports**.
2. Choose a ready-made report from the library, or **+ Create custom report**.
3. Choose Sales, Inventory or Receiving data as appropriate, then select dates.
4. Choose columns, grouping, filters and sorting. Filters are combined as displayed; review them if nothing matches.
5. Run the report. After changing options, run it again before treating the results as current.
6. Save a useful custom report with a clear name so other tills can reuse it.
7. Export Excel/CSV or Print the displayed results.
8. For warranty detail use **Warranty by vendor**; for drawer reconciliation use End of Day rather than a generic sales total.

## Send and review a marketing campaign

1. Confirm outgoing email works under **Settings → Email** and that website marketing consent/tracking integration is configured if used.
2. Open **Marketing** and create a new mailer/campaign. Enter a recognizable internal name, subject and message or flyer.
3. Build the customer audience using the available criteria, including service-history categories where useful.
4. Review the recipient list/count. Marketing eligibility and unsubscribe choices must be respected; do not treat a service mobile/email requirement as marketing consent.
5. Use full HTTPS links in message text for clickable tracked links. A link drawn inside a flyer image is not a clickable text link.
6. Preview and **Send test** to yourself. Confirm appearance and destination links. Tests do not generate campaign activity tracking.
7. Recheck the live audience, then choose **Send to X customers** and confirm. This is a real send, not a draft save.
8. Watch the sending status and per-recipient results. If it stalls, inspect status/errors rather than starting an identical second campaign immediately.
9. Open campaign activity/dashboard for opens, clicks, charts and location estimates when configured.
10. Delete an old campaign only if its local report/history is no longer needed. Deletion preserves unsubscribe preferences and does not recall sent email.

**Interpretation:** opens are estimates and can be affected by image blocking, privacy/proxy fetching and automated link checks. Location is inferred, not proof of the person's location. The app cannot reliably tell you that an email was forwarded or deleted unread. Re-subscription uses the supported confirmation flow, not silently checking a box to override an unsubscribe.

## Install an update and verify it

1. Finish/hold unfinished sales and resolve any pending checkout before maintenance.
2. Make a verified server backup and read the release notes.
3. Open **Updates**, check for the intended published release and install on the Store Server first when required by its notes.
4. Restart it and confirm the displayed version and Connected status.
5. Update the tills and confirm they reconnect to the same store.
6. Reload kiosk browser pages when the update changes kiosk features.
7. Test the changed workflow and review Home backup/QuickBooks status before routine use.

**Source vs installer:** a code commit on GitHub is not itself a downloadable POS release. The release/tag build must produce the installer/update assets before the in-app updater can offer them. Do not repeatedly collect a payment or repost receiving just to test that an update installed.

## Troubleshoot a blocked task

| Symptom | What to do first |
| --- | --- |
| Server offline | Start/check the existing Store Server, address, pairing and network; do not create another store. |
| Cannot type | Open Help and try Restore keyboard focus; inspect any open dialog. If necessary restart only after resolving pending checkout state. |
| Sale toolbar covers an editor | Confirm the desktop station has the current layering fix (v0.3.83 or later), then reopen the editor. |
| Kiosk form looks old | Reload the browser, close old tabs and confirm the Store Server version, not just the till version. |
| Kiosk busy | Wait for submission/cancel/timeout, then retry from the initiating workflow. |
| Required contact label but blank details | Complete mobile/email on validation, or use staff editing from the contact reminder. |
| Receipt feeds/cuts blank | Verify Windows test page, selected printer/driver and Windows-dialog compatibility setting; inspect physical output. |
| Unconfirmed checkout | Use Check / retry original checkout; do not collect payment again. |
| QuickBooks tax failure | Map the specific POS rate to the matching QuickBooks tax item, save, retrieve lists and retry eligible queue entries. |
| Approval test returns HTML | Verify the actual service endpoint and hosting/PHP response, not just the site home page. |
| Parts arrived but ticket still waiting | Open the receiving match notice/ticket, check all shortages and manually move an approved job when ready. |
| Backup status overdue | Confirm Store Server remains open, saved schedule and latest backup error/folder availability. |

If the issue remains, use **Help → Open diagnostic logs** and record the exact screen, version, time, error and steps. Use **Feedback** for a clear description. Do not include customer payment details or service API keys in screenshots/log messages shared for support.
