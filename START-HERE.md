# DiamondPOS v0.3.86 — Google Drive / synced-folder backup copies

Update Store Server first, then tills. No new migration (schema48). This adds a synced-folder backup copy, not a direct Google API connection.

1. Install/sign in to the sync app on the Store Server and choose a locally available backup folder.
2. Open Settings → Backups → Additional backup folder. Browse on Store Server, or type its full server-side path from a till.
3. Test folder, Save backup settings, then Back Up Now.
4. Check Additional folder copy status, then confirm upload in your sync app/online account.

The usual local backups stay in place. Extra copies go into a store-specific DiamondPOS subfolder, use the saved retention count and retry on later backups if copying fails. Changing/disabling a destination leaves old files alone. Copy success does not prove upload completion. Pre-migration snapshots remain local; the live database is not moved/synced. Clear folder and save for local-only backups.

Publish release after main check-in:
https://github.com/gunchman01/DiamondPOS/releases/new?tag=v0.3.86&target=main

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
git tag v0.3.86
git push origin v0.3.86
```
