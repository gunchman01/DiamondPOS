# DiamondPOS v0.3.79 — Shared kiosk and customer validation

Update Store Server first, then all tills. Reload the kiosk browser. No new database migration or website upload.

One paired kiosk can serve the Store Server and four tills. An active signup, validation or repair questionnaire stays with its initiating station; other requests show Kiosk busy with station/task and a manual retry. Completion, cancellation or the five-minute timeout releases it. No queue or forced takeover. Existing-customer validation requires a valid mobile phone number and email, including Accept details; incomplete contacts open for editing. Tax exemption remains read-only and contact collection does not grant marketing permission. New signup mobile stays optional.

Publish release after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.79&target=main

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
git tag v0.3.79
git push origin v0.3.79
```
