# How To maintenance / review scope

The guide is src/renderer/src/help/HOW_TO.md, opened from the Operations tile through App's howto route. It shares Help's Markdown rendering, search and contents navigation. This is workflow documentation based on code review, not a claim that every feature was physically exercised at the store or a security audit of every source line.

| Guide area | Sources checked |
| --- | --- |
| Setup/settings | Setup.tsx, Settings.tsx, DisplaySettings.tsx, MenuSettings.tsx, App.tsx, menus.ts |
| Retail/customer workflows | Sell.tsx, CustomerPicker.tsx, CustomerEditor.tsx, CustomerContactCheck.tsx, ReturnDialog.tsx, InlineReturnDialog.tsx, held.ts |
| Printers/designers | PrintSettings.tsx, CashDrawerSettings.tsx, ReceiptDesigner.tsx, LabelDesigner.tsx, printing.ts |
| Kiosk/intake | KioskSettings.tsx, KioskSignup.tsx, StaffRepairIntake.tsx, RepairIntakeSettings.tsx, kiosk.ts, staffIntake.ts, shared/repairIntake.ts |
| Repairs/fees/stages | WorkOrders.tsx, NewWorkOrder.tsx, WorkOrderTicket.tsx, WorkOrderSettings.tsx, shared/workorders.ts, server/workorders.ts |
| Approvals/notifications | ApprovalSettings.tsx, ServiceTextSettings.tsx, ticket channel preview/send controls |
| Warranty/accounts/history | WarrantyPanel.tsx, WarrantyReport.tsx, CustomerAccount.tsx, AccountBalancePicker.tsx, SalesHistory.tsx, VoidSaleDialog.tsx, CustomerEquipmentPanel.tsx |
| Inventory/receiving | Products.tsx, ItemEditor.tsx, ImportItems.tsx, Receiving.tsx, VendorEditor.tsx, receiving.ts, receivingWorkOrders.ts |
| Accounting | QuickBooks.tsx, QuickBooksQueue.tsx, AccountSync.tsx, VoidQueue.tsx; existing integration regression coverage |
| Operations | BackupSettings.tsx, HomeStatus.tsx, DailyCloseout.tsx, Reports.tsx, Marketing.tsx, MailerEditor.tsx, Updates.tsx |

## Verified distinctions

- Held stock is reserved when saved; completing checkout must not deduct it twice.
- Receiving matches are notices; the receiving match helper does not automatically advance repair stages.
- On the Bench is available and blocks missing required parts.
- Intake is not repair approval. Current ready-for-pickup checkout allows external agreement; document what was agreed.
- One shared kiosk has an active-session busy guard; existing-customer validation requires mobile/email, new signup mobile is still optional.
- Backups have schedule/retention/verification controls; no general restore button exists on the settings page.
- End of Day is a calendar-day snapshot and does not settle cards, lock/reset a shift, or run QuickBooks.
- POS records standalone card results; it does not operate the terminal.

## Validation

Content checks cover unique guide anchors, numbered procedures, retained context-help targets, live-server placeholder substitution and task discoverability. Typecheck/build validate the new route and raw Markdown imports. Existing regressions are run. Physical Windows walkthroughs/printer/terminal/QuickBooks/website actions were not performed for this documentation change.

When a screen, label or workflow changes, update the corresponding guide and reference section, then rerun the content checks. Retain historical snapshots/data rules in operational instructions.


## v0.3.85 addition
Added mechanic-phone procedure (47 total topics). Sources: mechanicMobile.ts, mechanicPage.ts, MechanicPhoneSettings.tsx, shared/mechanicMobile.ts and counter note revision checks in workorders.ts/WorkOrderTicket.tsx. Actual device keyboard dictation/visual behavior remains to verify at the store.


## v0.3.86 addition
Added synced-folder backup procedure (48 topics). Reviewed backup.ts, backupCopy.ts, BackupSettings.tsx, HomeStatus.tsx and server-only folder-picker IPC. Google Drive Stream/Mirror behavior checked against https://support.google.com/drive/answer/13401938 . Actual Windows folder picker/provider upload remains untested here; copy tests use local fixture directories and injected failures.
