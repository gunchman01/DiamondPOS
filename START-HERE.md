# DiamondPOS v0.3.83 — Customer editor layering

Update the Store Server and tills. No migration, website upload or kiosk reload needed for this desktop layering fix.

Customer editing now stays above the sale toolbar and selected-customer box. The missing-contact workflow keeps its editor/kiosk window above account dialogs too.

Publish release after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.83&target=main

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
git tag v0.3.83
git push origin v0.3.83
```
