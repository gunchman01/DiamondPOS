# DiamondPOS v0.3.84 — Operations How To guide

Update the desktop stations to see Home → Operations → How To. No schema change, website upload or kiosk refresh is required for this guide.

46 searchable topics cover installation, setup, customers/items, printing, retail sales, returns/voids, accounts, work orders from check-in through pickup, warranty, receiving, QuickBooks, closeout, marketing and troubleshooting. ? Help remains the reference manual.

Publish release after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.84&target=main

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
git tag v0.3.84
git push origin v0.3.84
```
