# DiamondPOS v0.3.82 — Missing customer contact reminder

Update Store Server first, then tills. No new database migration or website upload.

When selecting a customer in Make a Sale, payment on account, or new repair check-in, missing mobile/email details trigger a reminder identifying the missing fields. Choose Enter details to edit the existing record, Send to kiosk for customer validation, or Continue for now if the information is unavailable. A complete record shows no prompt. Dismissing avoids repeated prompts during that selection; removing/selecting another customer resets it. Kiosk validation still requires both fields and respects the shared-kiosk busy guard. The reminder does not grant marketing permission.

Publish release after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.82&target=main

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
git tag v0.3.82
git push origin v0.3.82
```
