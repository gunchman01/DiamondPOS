# DiamondPOS v0.3.81 — Staff intake and customer editing

Update Store Server first, then all tills. No database migration or website upload.

Staff can enter or correct repair intake answers without a kiosk. At new check-in, select customer and unit, then Check in & enter answers at till; the checked-in ticket remains if you cancel the questionnaire. Fees can be collected later from that ticket. On an open work order choose Customer repair intake → Enter / edit answers at till. Conditional questions still apply; staff click Save answers explicitly. Corrections create a new snapshot and history entry, retain earlier answers, and replace the latest questionnaire block in the reported issue used for printing. Closed tickets cannot be changed. Cancel any active kiosk questionnaire first. Concurrent equipment/answer changes require reopening the form.

Use Edit customer information on new or existing work orders to update contact details directly.

Publish release after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.81&target=main

## Git commands

Preserve local edits first.

```bash
cd /drives/c/dev/DiamondPOS
git status
git pull --ff-only origin main
npm ci
npm run typecheck
npm test
npm run build
```

Only if publishing via Git instead of the release page:

```bash
git tag v0.3.81
git push origin v0.3.81
```
